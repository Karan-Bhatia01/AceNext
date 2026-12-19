from uuid import UUID

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import HTMLResponse
from pydantic import BaseModel
from sqlalchemy import text

from app.admin.common import one, rows
from app.admin.content import Answer, Notice
from app.admin.schemas import CommunityFeed, Ok
from app.core.auth import CurrentUser
from app.core.db import SessionDep

router = APIRouter(tags=["community"])


@router.get("/community", response_model=CommunityFeed)
async def community(user: CurrentUser, db: SessionDep, page: int = Query(1, ge=1, le=100000)):
    info = await one(
        db, "SELECT subscribed,is_admin FROM acenext.directory WHERE id=:id", id=user.id
    )
    return {
        **info,
        "announcements": await rows(
            db,
            "SELECT id, message, created_at FROM acenext.announcements ORDER BY created_at DESC LIMIT 5",
        ),
        "questions": await rows(
            db,
            """SELECT q.id,c.name AS company,q.role,q.difficulty,q.category,q.question,q.publish_at
       FROM acenext.questions q JOIN acenext.companies c ON c.id=q.company_id
       WHERE q.publish_at<=now() ORDER BY publish_at DESC,q.id LIMIT 5 OFFSET :skip""",
            skip=(page - 1) * 5,
        ),
    }


@router.post("/community/questions/{item_id}", response_model=Answer)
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


@router.post("/feedback", response_model=Ok)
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


@router.put("/subscription", response_model=Ok)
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


def page(title: str, body: str) -> str:
    """A small branded page for the links people open from their email."""
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>{title} · AceNext</title>
<style>
:root{{color-scheme:light dark;--bg:#fafafa;--card:#fff;--fg:#0a0a0a;--muted:#666;--line:#eaeaea}}
@media (prefers-color-scheme:dark){{:root{{--bg:#000;--card:#111;--fg:#ededed;--muted:#a1a1a1;--line:#262626}}}}
body{{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--bg);color:var(--fg);
font:15px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;padding:16px;box-sizing:border-box}}
main{{max-width:420px;width:100%;background:var(--card);border:1px solid var(--line);border-radius:24px;
padding:36px 32px;text-align:center}}
.logo{{font-weight:800;letter-spacing:-.03em;font-size:20px}}
h1{{font-size:22px;letter-spacing:-.02em;margin:24px 0 8px}}p{{color:var(--muted);margin:0 0 24px}}
button{{font:inherit;font-weight:600;border:0;border-radius:999px;padding:12px 24px;cursor:pointer;
background:var(--fg);color:var(--bg)}}
</style></head><body><main><div class="logo">AceNext</div>{body}</main></body></html>"""


@router.get("/unsubscribe", response_class=HTMLResponse)
async def confirm_unsubscribe(token: UUID):
    return page(
        "Unsubscribe",
        f"""<h1>Stop AceNext emails?</h1><p>You won't get product updates or practice questions by email.
        You can turn them back on from your dashboard.</p>
        <form method="post" action="?token={token}"><button>Unsubscribe</button></form>""",
    )


@router.post("/unsubscribe", response_class=HTMLResponse)
async def unsubscribe(token: UUID, db: SessionDep):
    await db.execute(
        text(
            "UPDATE acenext.accounts SET subscribed_email=NULL,token=gen_random_uuid() WHERE token=:token"
        ),
        {"token": token},
    )
    await db.commit()
    return page(
        "Unsubscribed",
        "<h1>You're unsubscribed</h1><p>We won't email you again. You can close this page.</p>",
    )
