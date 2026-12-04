from uuid import UUID

from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from app.core.auth import CurrentUser
from app.core.db import SessionDep, get_owned
from app.core.models import Interview, Report
from app.interviews.session import load_turns
from app.reports.service import write_report

router = APIRouter(prefix="/interviews", tags=["reports"])


@router.get("/{interview_id}/report")
async def get_report(interview_id: UUID, user: CurrentUser, session: SessionDep) -> dict:
    interview = await get_owned(session, Interview, interview_id, user.id)
    report = await session.scalar(select(Report).where(Report.interview_id == interview.id))
    if report is None:
        raise HTTPException(status_code=404, detail="This report hasn't been written yet.")
    return report.content


@router.post("/{interview_id}/report")
async def create_report(interview_id: UUID, user: CurrentUser, session: SessionDep) -> dict:
    """Writes the report once the interview is over. Asking again returns the same report."""
    interview = await get_owned(session, Interview, interview_id, user.id)
    # Lock the interview so two concurrent requests (e.g. StrictMode) don't both generate the report.
    await session.refresh(interview, with_for_update=True)
    if interview.status != "completed":
        raise HTTPException(status_code=409, detail="Finish the interview first.")
    existing = await session.scalar(select(Report).where(Report.interview_id == interview.id))
    if existing:
        return existing.content

    content = await write_report(interview, await load_turns(session, interview))
    session.add(Report(interview_id=interview.id, content=content))
    await session.commit()
    return content
