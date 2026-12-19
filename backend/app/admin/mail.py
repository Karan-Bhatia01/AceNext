"""Run with python -m app.admin.mail. A database lock serializes senders."""

import asyncio
import logging
from typing import Literal
from uuid import UUID

import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.admin.common import Admin, audit, one, rows
from app.admin.operations import Page
from app.core.config import get_settings
from app.core.db import SessionDep, SessionLocal

router = APIRouter()


class Campaign(BaseModel):
    id: UUID
    subject: str = Field(min_length=1, max_length=180, pattern=r"^[^\r\n]+$")
    body: str = Field(min_length=1, max_length=20000)
    recipients: list[UUID] = Field(max_length=500)
    everyone: bool
    confirmed: Literal[True]


def configured():
    s = get_settings()
    return bool(s.resend_api_key and s.mail_from and s.public_api_url.startswith("https://"))


@router.post("/campaigns")
async def queue(body: Campaign, actor: Admin, db: SessionDep):
    if not body.body.strip() or not body.subject.strip() or body.everyone == bool(body.recipients):
        raise HTTPException(422, "Provide content and choose one audience")
    if not configured():
        raise HTTPException(503, "Configure Resend, a sender and the public HTTPS API URL first")
    inserted = await rows(
        db,
        """INSERT INTO acenext.campaigns(id,subject,body) VALUES(:id,:subject,:body)
      ON CONFLICT DO NOTHING RETURNING id""",
        id=body.id,
        subject=body.subject,
        body=body.body,
    )
    if not inserted:
        raise HTTPException(409, "Already submitted. Check campaign history.")
    result = await db.execute(
        text("""INSERT INTO acenext.deliveries(campaign_id,user_id,consent)
       SELECT :id,d.id,a.token FROM acenext.directory d JOIN acenext.accounts a ON d.id=a.id
       WHERE d.subscribed AND NOT d.suspended AND (:everyone OR d.id=ANY(CAST(:ids AS uuid[])))"""),
        {"id": body.id, "everyone": body.everyone, "ids": body.recipients},
    )
    if not result.rowcount:
        raise HTTPException(422, "No eligible subscribers")
    await audit(db, actor, "Queued campaign", body.id)
    return {"queued": result.rowcount}


@router.get("/campaigns")
async def campaigns(db: SessionDep, page: int = Page):
    return await rows(
        db,
        """SELECT c.*,count(*) AS total,
        count(*) FILTER(WHERE status='accepted') AS accepted,count(*) FILTER(WHERE status='failed') AS failed,
        count(*) FILTER(WHERE status='skipped') AS skipped,count(*) FILTER(WHERE status='queued') AS queued
        FROM acenext.campaigns c JOIN acenext.deliveries d ON c.id=d.campaign_id GROUP BY c.id
        ORDER BY c.created_at DESC LIMIT 25 OFFSET :skip""",
        skip=(page - 1) * 25,
    )


@router.get("/campaigns/{item_id}")
async def deliveries(item_id: UUID, db: SessionDep, page: int = Page):
    return await rows(
        db,
        """SELECT id,user_id,status,provider_id,provider_event,attempts,updated_at FROM acenext.deliveries
        WHERE campaign_id=:id ORDER BY id LIMIT 25 OFFSET :skip""",
        id=item_id,
        skip=(page - 1) * 25,
    )


@router.post("/deliveries/{delivery_id}/refresh")
async def refresh(delivery_id: UUID, actor: Admin, db: SessionDep):
    delivery = await one(
        db,
        "SELECT provider_id FROM acenext.deliveries WHERE id=:id AND status='accepted'",
        id=delivery_id,
    )
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get(
                "https://api.resend.com/emails/" + delivery["provider_id"],
                headers={"Authorization": "Bearer " + get_settings().resend_api_key},
            )
            response.raise_for_status()
            event = response.json()["last_event"]
    except (httpx.HTTPError, KeyError, ValueError) as exc:
        raise HTTPException(
            502, "Unable to read this delivery. Check Resend read access and retry."
        ) from exc
    await db.execute(
        text("UPDATE acenext.deliveries SET provider_event=:event WHERE id=:id"),
        {"event": event, "id": delivery_id},
    )
    await audit(db, actor, "Checked delivery", delivery_id)
    return {"event": event}


async def deliver(db, client):
    s = get_settings()
    if not await db.scalar(text("SELECT pg_try_advisory_xact_lock(749104081)")):
        return
    pending = await rows(
        db,
        """SELECT d.*,c.subject,c.body,u.email,
        coalesce(u.subscribed AND NOT u.suspended AND d.consent=a.token,false) AS eligible
        FROM acenext.deliveries d JOIN acenext.campaigns c ON c.id=d.campaign_id
        LEFT JOIN acenext.directory u ON u.id=d.user_id LEFT JOIN acenext.accounts a ON a.id=d.user_id
        WHERE d.status='queued' AND (d.attempts=0 OR d.updated_at<now()-interval '1 minute')
        AND NOT EXISTS (SELECT 1 FROM acenext.deliveries WHERE attempts>0 AND updated_at>clock_timestamp()-interval '1 second')
        ORDER BY d.updated_at LIMIT 1 FOR UPDATE OF d""",
    )
    if not pending:
        return
    job = pending[0]
    status = "skipped"
    provider_id = None
    if job["eligible"]:
        link = f"{s.public_api_url.rstrip('/')}/unsubscribe?token={job['consent']}"
        try:
            response = await client.post(
                "https://api.resend.com/emails",
                headers={
                    "Authorization": "Bearer " + s.resend_api_key,
                    "Idempotency-Key": str(job["id"]),
                },
                json={
                    "from": s.mail_from,
                    "to": [job["email"]],
                    "subject": job["subject"],
                    "text": job["body"] + "\n\nUnsubscribe: " + link,
                    "headers": {
                        "List-Unsubscribe": f"<{link}>",
                        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
                    },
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
        if status == "queued" and job["attempts"] >= 2:
            status = "failed"
    await one(
        db,
        """UPDATE acenext.deliveries SET status=:status,attempts=attempts+1,
      provider_id=:provider,updated_at=clock_timestamp() WHERE id=:id RETURNING id""",
        id=job["id"],
        status=status,
        provider=provider_id,
    )
    await db.commit()


async def worker():
    if not configured():
        raise SystemExit("Missing Resend settings")
    async with httpx.AsyncClient(timeout=15) as client:
        while True:
            try:
                async with SessionLocal() as db:
                    await deliver(db, client)
            except SQLAlchemyError:
                logging.getLogger(__name__).warning(
                    "Campaign database unavailable. Retrying shortly."
                )
                await asyncio.sleep(10)
            await asyncio.sleep(1.1)


if __name__ == "__main__":
    asyncio.run(worker())
