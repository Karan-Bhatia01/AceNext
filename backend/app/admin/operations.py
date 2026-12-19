from datetime import UTC, date, datetime, time, timedelta
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.admin.common import Admin, Page, audit, contains, one, page_offset, rows
from app.admin.content import Search
from app.admin.mail import mail_status
from app.admin.schemas import (
    Analytics,
    AuditOut,
    IssueGroup,
    Ok,
    ServiceHealth,
    UserInterview,
    UserOut,
)
from app.core.auth import forget_suspension
from app.core.config import get_settings
from app.core.db import SessionDep

router = APIRouter()
State = Literal["open", "in progress", "resolved"]
ERRORS_FOR_WARNING = 1  # in the last hour
ERRORS_FOR_DOWN = 5


@router.get("/users", response_model=list[UserOut])
async def users(
    db: SessionDep,
    q: Search = "",
    status: Literal["all", "active", "suspended", "eligible"] = "all",
    page: int = Page,
):
    return await rows(
        db,
        """SELECT person.*, stats.interviews, stats.last_active, stats.average_score
        FROM acenext.directory person
        LEFT JOIN LATERAL (
            SELECT count(*) AS interviews, max(interview.created_at) AS last_active,
                   round(avg(CAST(report.content->>'overall' AS numeric)), 1) AS average_score
            FROM interviews interview
            LEFT JOIN reports report ON report.interview_id = interview.id
            WHERE interview.user_id = person.id
        ) stats ON true
        WHERE concat_ws(' ', person.full_name, person.email) ILIKE :q
          AND (:status = 'all'
               OR (:status = 'active' AND NOT person.suspended)
               OR (:status = 'suspended' AND person.suspended)
               OR (:status = 'eligible' AND person.subscribed AND NOT person.suspended))
        ORDER BY person.created_at DESC, person.id LIMIT 25 OFFSET :skip""",
        q=contains(q),
        status=status,
        skip=page_offset(page),
    )


@router.get("/users/{user_id}/interviews", response_model=list[UserInterview])
async def user_interviews(user_id: UUID, db: SessionDep, page: int = Page):
    """A read-only list of someone's interviews, for answering support questions."""
    return await rows(
        db,
        """SELECT interview.id, interview.status, interview.created_at,
               coalesce(interview.plan->>'role', job.requirements->>'title',
                        interview.settings->>'preset_role') AS role,
               coalesce(job.requirements->>'company', interview.settings->>'preset_company') AS company,
               CAST(report.content->>'overall' AS numeric) AS overall
        FROM interviews interview
        LEFT JOIN job_targets job ON job.id = interview.job_id
        LEFT JOIN reports report ON report.interview_id = interview.id
        WHERE interview.user_id = :id
        ORDER BY interview.created_at DESC LIMIT 25 OFFSET :skip""",
        id=user_id,
        skip=page_offset(page),
    )


class Suspension(BaseModel):
    suspended: bool


@router.patch("/users/{user_id}", response_model=Ok)
async def suspend(user_id: UUID, body: Suspension, actor: Admin, db: SessionDep):
    result = await rows(
        db,
        """INSERT INTO acenext.accounts(id, suspended)
        SELECT id, :value FROM acenext.directory WHERE id = :id AND NOT is_admin
        ON CONFLICT(id) DO UPDATE SET suspended = excluded.suspended WHERE NOT accounts.is_admin
        RETURNING id""",
        id=user_id,
        value=body.suspended,
    )
    if not result:
        raise HTTPException(409, "Admins can't be suspended.")
    forget_suspension(user_id)
    return await audit(
        db, actor, "Suspended account" if body.suspended else "Reactivated account", user_id
    )


@router.get("/audit", response_model=list[AuditOut])
async def history(db: SessionDep, page: int = Page):
    """Admin actions, with the names of the people and things involved instead of raw IDs."""
    return await rows(
        db,
        """SELECT entry.*, coalesce(actor.full_name, actor.email) AS actor_name,
               coalesce(company.name, left(question.question, 90), left(notice.message, 90),
                        person.email, campaign.subject, recipient.email) AS target_label
        FROM acenext.audit entry
        LEFT JOIN acenext.directory actor ON actor.id = entry.actor
        LEFT JOIN acenext.companies company ON company.id::text = entry.target
        LEFT JOIN acenext.questions question ON question.id::text = entry.target
        LEFT JOIN acenext.announcements notice ON notice.id::text = entry.target
        LEFT JOIN acenext.directory person ON person.id::text = entry.target
        LEFT JOIN acenext.campaigns campaign ON campaign.id::text = entry.target
        LEFT JOIN acenext.deliveries delivery ON delivery.id::text = entry.target
        LEFT JOIN acenext.directory recipient ON recipient.id = delivery.user_id
        ORDER BY entry.id DESC LIMIT 25 OFFSET :skip""",
        skip=page_offset(page),
    )


@router.get("/issues", response_model=list[IssueGroup])
async def issues(db: SessionDep, status: State | Literal["all"] = "all", page: int = Page):
    """Identical issues grouped into one row with a count, newest first."""
    return await rows(
        db,
        """SELECT category, message, status, (array_agg(severity ORDER BY created_at DESC))[1] AS severity, count(*) AS count,
               min(created_at) AS first_seen, max(created_at) AS last_seen
        FROM acenext.issues WHERE :status = 'all' OR status = :status
        GROUP BY category, message, status
        ORDER BY last_seen DESC LIMIT 25 OFFSET :skip""",
        status=status,
        skip=page_offset(page),
    )


class IssueUpdate(BaseModel):
    category: str
    message: str
    status: State
    new_status: State


@router.patch("/issues", response_model=Ok)
async def resolve(body: IssueUpdate, actor: Admin, db: SessionDep):
    """Move a whole group of identical issues to a new status."""
    updated = await rows(
        db,
        """UPDATE acenext.issues SET status = :new_status
        WHERE category = :category AND message = :message AND status = :status RETURNING id""",
        **body.model_dump(),
    )
    if not updated:
        raise HTTPException(404, "These issues were already updated. Refresh the list.")
    return await audit(
        db, actor, f"Set {len(updated)} {body.category} issues {body.new_status}", body.message
    )


async def totals(db, lo: datetime, hi: datetime) -> dict:
    span = "created_at >= :lo AND created_at < :hi"
    return await one(
        db,
        f"""SELECT
            (SELECT count(*) FROM acenext.directory WHERE created_at < :hi) AS users,
            (SELECT count(*) FROM acenext.directory WHERE {span}) AS registrations,
            (SELECT count(*) FROM acenext.questions WHERE publish_at < :hi) AS published,
            (SELECT count(*) FROM acenext.engagement WHERE {span}) AS reveals,
            count(*) AS interviews,
            count(*) FILTER (WHERE status = 'completed') AS completed,
            (SELECT count(DISTINCT user_id) FROM (
                SELECT user_id FROM interviews WHERE {span}
                UNION SELECT user_id FROM acenext.engagement WHERE {span}
                UNION SELECT interview.user_id FROM turns turn
                      JOIN interviews interview ON interview.id = turn.interview_id
                      WHERE turn.created_at >= :lo AND turn.created_at < :hi
            ) active_users) AS active,
            (SELECT round(avg(CAST(content->>'overall' AS numeric)), 2) FROM reports WHERE {span}) AS score
        FROM interviews WHERE {span}""",
        lo=lo,
        hi=hi,
    )


@router.get("/analytics", response_model=Analytics)
async def analytics(db: SessionDep, start: date | None = None, end: date | None = None):
    end = end or datetime.now(UTC).date()
    start = start or end - timedelta(days=29)
    days = (end - start).days + 1
    if not 1 <= days <= 366:
        raise HTTPException(422, "Choose a range of 1 to 366 days, with the start before the end.")
    lo = datetime.combine(start, time.min, UTC)
    hi = lo + timedelta(days=days)
    params = {"lo": lo, "hi": hi}
    span = "created_at >= :lo AND created_at < :hi"

    usage = await rows(
        db,
        f"""SELECT provider, unit, count(*) AS calls, sum(units) AS units FROM acenext.usage
        WHERE {span} GROUP BY provider, unit ORDER BY provider""",
        **params,
    )
    rates = get_settings().usage_usd_per_1000
    for item in usage:
        rate = rates.get(item["provider"])
        item["usd"] = None if rate is None else round(rate * item["units"] / 1000, 6)

    return {
        "totals": await totals(db, lo, hi),
        "previous": await totals(db, lo - (hi - lo), lo),
        "daily": await rows(
            db,
            f"""SELECT CAST(created_at AT TIME ZONE 'UTC' AS date) AS day, count(*) AS count
            FROM acenext.directory WHERE {span} GROUP BY 1 ORDER BY 1""",
            **params,
        ),
        "types": await rows(
            db,
            f"""SELECT settings->>'kind' AS name, count(*) AS count FROM interviews
            WHERE {span} GROUP BY 1 ORDER BY 2 DESC""",
            **params,
        ),
        "engagement": await rows(
            db,
            """SELECT question.question AS name, count(*) AS count FROM acenext.engagement viewed
            JOIN acenext.questions question ON question.id = viewed.question_id
            WHERE viewed.created_at >= :lo AND viewed.created_at < :hi
            GROUP BY question.id ORDER BY 2 DESC LIMIT 10""",
            **params,
        ),
        "usage": usage,
    }


def _from_errors(name: str, errors: int, what: str) -> dict:
    if errors >= ERRORS_FOR_DOWN:
        return {
            "name": name,
            "status": "down",
            "detail": f"{errors} {what} failures in the last hour",
        }
    if errors >= ERRORS_FOR_WARNING:
        return {
            "name": name,
            "status": "warning",
            "detail": f"{errors} {what} failure{'s' * (errors > 1)} in the last hour",
        }
    return {"name": name, "status": "ok", "detail": "No failures in the last hour"}


@router.get("/health", response_model=list[ServiceHealth])
async def health(db: SessionDep):
    """A plain answer to "is everything working?", from the last hour of recorded failures."""
    recent = {
        row["category"]: row["count"]
        for row in await rows(
            db,
            """SELECT category, count(*) AS count FROM acenext.issues
            WHERE created_at > now() - interval '1 hour' GROUP BY category""",
        )
    }
    mail = await mail_status(db)
    if not mail["configured"]:
        email = {"name": "Email", "status": "off", "detail": "Not set up yet"}
    elif mail["queued"] and not mail["sender_running"]:
        email = {
            "name": "Email",
            "status": "down",
            "detail": f"{mail['queued']} emails waiting. Start the sender.",
        }
    else:
        email = {"name": "Email", "status": "ok", "detail": "Ready to send"}
    return [
        {"name": "Database", "status": "ok", "detail": "Connected"},
        _from_errors("AI", recent.get("AI", 0), "AI"),
        _from_errors("Speech", recent.get("Speech", 0), "speech"),
        email,
    ]
