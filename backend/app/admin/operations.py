from datetime import UTC, date, datetime, timedelta
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from app.admin.common import Admin, audit, one, rows
from app.admin.content import Search
from app.core.config import get_settings
from app.core.db import SessionDep

router = APIRouter()
Page = Query(1, ge=1, le=100000)


@router.get("/users")
async def users(
    db: SessionDep,
    q: Search = "",
    status: Literal["all", "active", "suspended", "eligible"] = "all",
    page: int = Page,
):
    return await rows(
        db,
        """SELECT d.*,(SELECT count(*) FROM interviews i WHERE i.user_id=d.id) interviews
     FROM acenext.directory d WHERE concat_ws(' ',full_name,email) ILIKE :q AND
     (:status='all' OR (:status='active' AND NOT suspended) OR (:status='suspended' AND suspended)
      OR (:status='eligible' AND subscribed AND NOT suspended))
     ORDER BY created_at DESC,id LIMIT 25 OFFSET :skip""",
        q=f"%{q}%",
        status=status,
        skip=(page - 1) * 25,
    )


class Suspension(BaseModel):
    suspended: bool


@router.patch("/users/{user_id}")
async def suspend(user_id: UUID, body: Suspension, actor: Admin, db: SessionDep):
    result = await rows(
        db,
        """INSERT INTO acenext.accounts(id,suspended)
      SELECT id,:value FROM acenext.directory WHERE id=:id AND NOT is_admin
      ON CONFLICT(id) DO UPDATE SET suspended=excluded.suspended WHERE NOT accounts.is_admin RETURNING id""",
        id=user_id,
        value=body.suspended,
    )
    if not result:
        raise HTTPException(409, "Choose an existing non-admin account")
    return await audit(
        db, actor, "Suspended account" if body.suspended else "Reactivated account", user_id
    )


@router.get("/audit")
async def history(db: SessionDep, page: int = Page):
    return await rows(
        db,
        "SELECT * FROM acenext.audit ORDER BY id DESC LIMIT 25 OFFSET :skip",
        skip=(page - 1) * 25,
    )


State = Literal["open", "in progress", "resolved"]


@router.get("/issues")
async def issues(db: SessionDep, status: State | Literal["all"] = "all", page: int = Page):
    return await rows(
        db,
        """SELECT * FROM acenext.issues WHERE :status='all' OR status=:status
      ORDER BY created_at DESC,id LIMIT 25 OFFSET :skip""",
        status=status,
        skip=(page - 1) * 25,
    )


class Resolution(BaseModel):
    status: State


@router.patch("/issues/{item_id}")
async def resolve(item_id: UUID, body: Resolution, actor: Admin, db: SessionDep):
    await one(
        db,
        "UPDATE acenext.issues SET status=:status WHERE id=:id RETURNING id",
        status=body.status,
        id=item_id,
    )
    return await audit(db, actor, "Set issue " + body.status, item_id)


@router.get("/analytics")
async def analytics(db: SessionDep, start: date | None = None, end: date | None = None):
    end = end or datetime.now(UTC).date()
    if start is None and end.toordinal() < 30:
        raise HTTPException(422, "Invalid date range")
    start = start or end - timedelta(days=29)
    if not 0 <= (end - start).days < 366 or end == date.max:
        raise HTTPException(422, "Choose 1 to 366 days in chronological order")
    params = {
        "lo": datetime.combine(start, datetime.min.time(), UTC),
        "hi": datetime.combine(end + timedelta(days=1), datetime.min.time(), UTC),
    }
    span = "created_at>=:lo AND created_at<:hi"
    totals = await one(
        db,
        f"""SELECT (SELECT count(*) FROM acenext.directory) AS users,
       (SELECT count(*) FROM acenext.directory WHERE {span}) AS registrations,
       (SELECT count(*) FROM acenext.questions WHERE publish_at<=now()) AS published,
       (SELECT count(*) FROM acenext.engagement WHERE {span}) AS reveals,
       count(*) AS interviews,count(*) FILTER (WHERE status='completed') AS completed,
       (SELECT count(DISTINCT user_id) FROM (SELECT user_id FROM interviews WHERE {span}
        UNION SELECT user_id FROM acenext.engagement WHERE {span}
        UNION SELECT i.user_id FROM turns t JOIN interviews i ON i.id=t.interview_id WHERE t.created_at>=:lo AND t.created_at<:hi) u) AS active,
       (SELECT round(avg(CAST(content->>'overall' AS numeric)),2) FROM reports WHERE {span}) AS score
       FROM interviews WHERE {span}""",
        **params,
    )
    report = {
        "totals": totals,
        "daily": await rows(
            db,
            f"""SELECT CAST(created_at AT TIME ZONE 'UTC' AS date) AS day,count(*) AS count
        FROM acenext.directory WHERE {span} GROUP BY 1 ORDER BY 1""",
            **params,
        ),
        "types": await rows(
            db,
            f"""SELECT settings->>'kind' AS name,count(*) AS count FROM interviews
         WHERE {span} GROUP BY 1 ORDER BY 2 DESC""",
            **params,
        ),
        "engagement": await rows(
            db,
            """SELECT q.question AS name,count(*) AS count FROM acenext.engagement e
        JOIN acenext.questions q ON q.id=e.question_id WHERE e.created_at>=:lo AND e.created_at<:hi
        GROUP BY q.id ORDER BY 2 DESC LIMIT 10""",
            **params,
        ),
        "usage": await rows(
            db,
            f"""SELECT provider,unit,count(*) AS calls,sum(units) AS units FROM acenext.usage
        WHERE {span} GROUP BY provider,unit ORDER BY provider""",
            **params,
        ),
    }
    for item in report["usage"]:
        rate = get_settings().usage_usd_per_1000.get(item["provider"])
        item["usd"] = None if rate is None else round(rate * item["units"] / 1000, 6)
    return report
