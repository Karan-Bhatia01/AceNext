from typing import Annotated

from fastapi import Depends, HTTPException, Query
from sqlalchemy import text

from app.core.auth import CurrentUser
from app.core.db import SessionDep
from app.core.models import Profile


async def rows(db, sql, **params) -> list[dict]:
    return [dict(row) for row in (await db.execute(text(sql), params)).mappings()]


async def one(db, sql, **params) -> dict:
    result = await rows(db, sql, **params)
    if not result:
        raise HTTPException(404, "Record not found")
    return result[0]


def contains(search: str) -> str:
    """An ILIKE pattern that matches the text literally, so % and _ aren't wildcards."""
    escaped = search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return f"%{escaped}%"


Page = Query(1, ge=1, le=100000)


def page_offset(page: int, size: int = 25) -> int:
    return (page - 1) * size


async def require_admin(user: CurrentUser, db: SessionDep):
    if not await db.scalar(
        text("SELECT is_admin AND NOT suspended FROM acenext.accounts WHERE id=:id"),
        {"id": user.id},
    ):
        raise HTTPException(403, "Administrator access required")
    return user


Admin = Annotated[Profile, Depends(require_admin)]


async def audit(db, actor, action, target):
    await db.execute(
        text("INSERT INTO acenext.audit(actor,action,target) VALUES (:actor,:action,:target)"),
        {"actor": actor.id, "action": action, "target": str(target)},
    )
    await db.commit()
    return {"ok": True}
