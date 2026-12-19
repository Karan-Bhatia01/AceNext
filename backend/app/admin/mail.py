"""Email campaigns. Sending runs separately: python -m app.admin.mail. A database lock serializes senders."""

import asyncio
import logging
from typing import Literal
from uuid import UUID

import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.admin.common import Admin, Page, audit, one, page_offset, rows
from app.admin.schemas import CampaignOut, DeliveryEvent, DeliveryOut, MailStatus, Ok, Queued
from app.core.config import get_settings
from app.core.db import SessionDep, SessionLocal

router = APIRouter()
RESEND_URL = "https://api.resend.com/emails"
MAX_ATTEMPTS = 3
SENDER_IDLE_SECONDS = (
    60  # no progress for this long while emails wait means the sender isn't running
)
log = logging.getLogger(__name__)

Subject = Field(min_length=1, max_length=180, pattern=r"^[^\r\n]+$")
Body = Field(min_length=1, max_length=20000)


class Campaign(BaseModel):
    id: UUID
    subject: str = Subject
    body: str = Body
    recipients: list[UUID] = Field(max_length=500)
    everyone: bool
    confirmed: Literal[True]


class TestEmail(BaseModel):
    subject: str = Subject
    body: str = Body


def configured() -> bool:
    settings = get_settings()
    return bool(
        settings.resend_api_key
        and settings.mail_from
        and settings.public_api_url.startswith("https://")
    )


async def send_email(
    client: httpx.AsyncClient,
    to: str,
    subject: str,
    body: str,
    idempotency_key: str | None = None,
    email_headers: dict | None = None,
) -> httpx.Response:
    settings = get_settings()
    request_headers = {"Authorization": "Bearer " + settings.resend_api_key}
    if idempotency_key:
        request_headers["Idempotency-Key"] = idempotency_key
    message = {"from": settings.mail_from, "to": [to], "subject": subject, "text": body}
    if email_headers:
        message["headers"] = email_headers
    return await client.post(RESEND_URL, headers=request_headers, json=message)


async def mail_status(db) -> dict:
    status = await one(
        db,
        f"""SELECT count(*) FILTER (WHERE status = 'queued') AS queued,
               max(updated_at) FILTER (WHERE attempts > 0) AS last_sent_at,
               coalesce(max(updated_at) FILTER (WHERE attempts > 0)
                        > now() - interval '{SENDER_IDLE_SECONDS} seconds', false) AS recently_active
        FROM acenext.deliveries""",
    )
    return {
        "configured": configured(),
        "sender_running": status["recently_active"] or not status["queued"],
        "queued": status["queued"],
        "last_sent_at": status["last_sent_at"],
    }


@router.get("/campaigns/status", response_model=MailStatus)
async def sender_status(db: SessionDep):
    return await mail_status(db)


@router.post("/campaigns/test", response_model=Ok)
async def send_test(body: TestEmail, actor: Admin):
    """Send the draft to the admin's own address, to check how it reads in a real inbox."""
    if not configured():
        raise HTTPException(
            503, "Email isn't set up yet. Add the Resend key, sender and public API URL."
        )
    async with httpx.AsyncClient(timeout=15) as client:
        try:
            response = await send_email(client, actor.email, "[Test] " + body.subject, body.body)
        except httpx.RequestError as exc:
            raise HTTPException(502, "Couldn't reach the email service. Try again.") from exc
    if not response.is_success:
        raise HTTPException(
            502, "The email service refused the test. Check the sender address in Resend."
        )
    return {"ok": True}


@router.post("/campaigns", response_model=Queued)
async def queue(body: Campaign, actor: Admin, db: SessionDep):
    if not body.body.strip() or not body.subject.strip() or body.everyone == bool(body.recipients):
        raise HTTPException(422, "Add a subject and message, and choose one audience.")
    if not configured():
        raise HTTPException(
            503, "Email isn't set up yet. Add the Resend key, sender and public API URL."
        )
    inserted = await rows(
        db,
        """INSERT INTO acenext.campaigns(id, subject, body) VALUES(:id, :subject, :body)
        ON CONFLICT DO NOTHING RETURNING id""",
        id=body.id,
        subject=body.subject,
        body=body.body,
    )
    if not inserted:
        raise HTTPException(409, "Already sent. Check the campaign history.")
    result = await db.execute(
        text("""INSERT INTO acenext.deliveries(campaign_id, user_id, consent)
        SELECT :id, person.id, account.token
        FROM acenext.directory person JOIN acenext.accounts account ON account.id = person.id
        WHERE person.subscribed AND NOT person.suspended
          AND (:everyone OR person.id = ANY(CAST(:ids AS uuid[])))"""),
        {"id": body.id, "everyone": body.everyone, "ids": body.recipients},
    )
    if not result.rowcount:
        raise HTTPException(422, "None of these people are subscribed any more.")
    await audit(db, actor, "Queued campaign", body.id)
    return {"queued": result.rowcount}


@router.get("/campaigns", response_model=list[CampaignOut])
async def campaigns(db: SessionDep, page: int = Page):
    return await rows(
        db,
        """SELECT campaign.*, count(delivery.id) AS total,
               count(*) FILTER (WHERE delivery.status = 'accepted') AS accepted,
               count(*) FILTER (WHERE delivery.status = 'failed') AS failed,
               count(*) FILTER (WHERE delivery.status = 'skipped') AS skipped,
               count(*) FILTER (WHERE delivery.status = 'queued') AS queued
        FROM acenext.campaigns campaign
        LEFT JOIN acenext.deliveries delivery ON delivery.campaign_id = campaign.id
        GROUP BY campaign.id ORDER BY campaign.created_at DESC LIMIT 25 OFFSET :skip""",
        skip=page_offset(page),
    )


@router.get("/campaigns/{campaign_id}", response_model=list[DeliveryOut])
async def deliveries(campaign_id: UUID, db: SessionDep, page: int = Page):
    return await rows(
        db,
        """SELECT delivery.id, delivery.user_id, person.email, delivery.status, delivery.provider_id,
               delivery.provider_event, delivery.attempts, delivery.updated_at
        FROM acenext.deliveries delivery
        LEFT JOIN acenext.directory person ON person.id = delivery.user_id
        WHERE delivery.campaign_id = :id ORDER BY person.email, delivery.id LIMIT 25 OFFSET :skip""",
        id=campaign_id,
        skip=page_offset(page),
    )


@router.post("/deliveries/{delivery_id}/refresh", response_model=DeliveryEvent)
async def refresh(delivery_id: UUID, actor: Admin, db: SessionDep):
    delivery = await one(
        db,
        "SELECT provider_id FROM acenext.deliveries WHERE id=:id AND status='accepted'",
        id=delivery_id,
    )
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get(
                f"{RESEND_URL}/{delivery['provider_id']}",
                headers={"Authorization": "Bearer " + get_settings().resend_api_key},
            )
            response.raise_for_status()
            event = response.json()["last_event"]
    except (httpx.HTTPError, KeyError, ValueError) as exc:
        raise HTTPException(
            502, "Couldn't check this email. Make sure the Resend key can read emails."
        ) from exc
    await db.execute(
        text("UPDATE acenext.deliveries SET provider_event=:event WHERE id=:id"),
        {"event": event, "id": delivery_id},
    )
    await audit(db, actor, "Checked delivery", delivery_id)
    return {"event": event}


async def deliver(db, client: httpx.AsyncClient) -> None:
    """Send the next waiting email, at most one a second across all senders."""
    if not await db.scalar(text("SELECT pg_try_advisory_xact_lock(749104081)")):
        return
    pending = await rows(
        db,
        """SELECT delivery.*, campaign.subject, campaign.body, person.email,
               coalesce(person.subscribed AND NOT person.suspended AND delivery.consent = account.token,
                        false) AS eligible
        FROM acenext.deliveries delivery
        JOIN acenext.campaigns campaign ON campaign.id = delivery.campaign_id
        LEFT JOIN acenext.directory person ON person.id = delivery.user_id
        LEFT JOIN acenext.accounts account ON account.id = delivery.user_id
        WHERE delivery.status = 'queued'
          AND (delivery.attempts = 0 OR delivery.updated_at < now() - interval '1 minute')
          AND NOT EXISTS (SELECT 1 FROM acenext.deliveries
                          WHERE attempts > 0 AND updated_at > clock_timestamp() - interval '1 second')
        ORDER BY delivery.updated_at LIMIT 1 FOR UPDATE OF delivery""",
    )
    if not pending:
        return
    job = pending[0]
    status = "skipped"  # unsubscribed or suspended since the campaign was queued
    provider_id = None
    if job["eligible"]:
        link = f"{get_settings().public_api_url.rstrip('/')}/unsubscribe?token={job['consent']}"
        try:
            response = await send_email(
                client,
                job["email"],
                job["subject"],
                job["body"] + "\n\nUnsubscribe: " + link,
                idempotency_key=str(job["id"]),
                email_headers={
                    "List-Unsubscribe": f"<{link}>",
                    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
                },
            )
            if response.is_success:
                provider_id = response.json()["id"]
                status = "accepted"
            elif response.status_code == 429 or response.status_code >= 500:
                status = "queued"
            else:
                status = "failed"
        except (httpx.RequestError, ValueError, KeyError):
            status = "queued"
        if status == "queued" and job["attempts"] + 1 >= MAX_ATTEMPTS:
            status = "failed"
    await one(
        db,
        """UPDATE acenext.deliveries SET status=:status, attempts=attempts+1,
        provider_id=:provider, updated_at=clock_timestamp() WHERE id=:id RETURNING id""",
        id=job["id"],
        status=status,
        provider=provider_id,
    )
    await db.commit()


async def worker() -> None:
    if not configured():
        raise SystemExit("Missing Resend settings")
    async with httpx.AsyncClient(timeout=15) as client:
        while True:
            try:
                async with SessionLocal() as db:
                    await deliver(db, client)
            except SQLAlchemyError:
                log.warning("Campaign database unavailable. Retrying shortly.")
                await asyncio.sleep(10)
            await asyncio.sleep(1.1)


if __name__ == "__main__":
    asyncio.run(worker())
