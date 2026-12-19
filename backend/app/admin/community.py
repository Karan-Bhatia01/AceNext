from uuid import UUID

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import HTMLResponse
from pydantic import BaseModel
from sqlalchemy import text

from app.admin.common import one, rows
from app.admin.content import Notice
from app.core.auth import CurrentUser
from app.core.db import SessionDep

router = APIRouter(tags=["community"])


@router.get("/community")
async def community(user: CurrentUser, db: SessionDep, page: int = Query(1, ge=1, le=100000)):
    info = await one(
        db, "SELECT subscribed,is_admin FROM acenext.directory WHERE id=:id", id=user.id
    )
    return {
        **info,
        "announcements": await rows(
            db, "SELECT * FROM acenext.announcements ORDER BY created_at DESC LIMIT 5"
        ),
        "questions": await rows(
            db,
            """SELECT q.id,c.name AS company,q.role,q.difficulty,q.category,q.question,q.publish_at
       FROM acenext.questions q JOIN acenext.companies c ON c.id=q.company_id
       WHERE q.publish_at<=now() ORDER BY publish_at DESC,q.id LIMIT 5 OFFSET :skip""",
            skip=(page - 1) * 5,
        ),
    }


@router.post("/community/questions/{item_id}")
async def reveal(item_id: UUID, user: CurrentUser, db: SessionDep):
    answer = await one(
        db,
        "SELECT answer,explanation FROM acenext.questions WHERE id=:id AND publish_at<=now() FOR SHARE",
        id=item_id,
    )
    await db.execute(
        text(
            "INSERT INTO acenext.engagement(question_id,user_id) VALUES(:id,:user) ON CONFLICT DO NOTHING"
        ),
        {"id": item_id, "user": user.id},
    )
    await db.commit()
    return answer


@router.post("/feedback")
async def feedback(body: Notice, user: CurrentUser, db: SessionDep):
    await db.execute(
        text(
            "INSERT INTO acenext.issues(category,severity,message) VALUES('Feedback','low',:message)"
        ),
        {"message": body.message},
    )
    await db.commit()
    return {"ok": True}


class Preference(BaseModel):
    subscribed: bool


@router.put("/subscription")
async def subscribe(body: Preference, user: CurrentUser, db: SessionDep):
    result = await rows(
        db,
        """INSERT INTO acenext.accounts(id,subscribed_email)
     SELECT id,CASE WHEN :subscribe THEN email END FROM auth.users
     WHERE id=:id AND (NOT :subscribe OR (email_confirmed_at IS NOT NULL AND email IS NOT NULL))
     ON CONFLICT(id) DO UPDATE SET subscribed_email=excluded.subscribed_email,token=gen_random_uuid() RETURNING id""",
        id=user.id,
        subscribe=body.subscribed,
    )
    if not result:
        raise HTTPException(409, "Confirm your email before subscribing")
    await db.commit()
    return {"ok": True}


@router.get("/unsubscribe", response_class=HTMLResponse)
async def confirm_unsubscribe(token: UUID):
    return f'<form method="post" action="?token={token}"><button>Unsubscribe from AceNext emails</button></form>'


@router.post("/unsubscribe", response_class=HTMLResponse)
async def unsubscribe(token: UUID, db: SessionDep):
    await db.execute(
        text(
            "UPDATE acenext.accounts SET subscribed_email=NULL,token=gen_random_uuid() WHERE token=:token"
        ),
        {"token": token},
    )
    await db.commit()
    return "Unsubscribe request processed."
