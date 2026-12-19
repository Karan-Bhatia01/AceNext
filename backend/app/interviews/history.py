from datetime import UTC, datetime
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.db import get_owned
from app.core.models import Interview, JobTarget, Report, Resume
from app.interviews.question_banks import QUESTION_BANKS
from app.interviews.schemas import InterviewIn, InterviewSummary


async def check_daily_limit(session: AsyncSession, user_id: UUID) -> None:
    """Interviews cost real money in AI calls, so each user gets a few per day."""
    start_of_day = datetime.now(UTC).replace(hour=0, minute=0, second=0, microsecond=0)
    created_today = await session.scalar(
        select(func.count())
        .select_from(Interview)
        .where(Interview.user_id == user_id, Interview.created_at >= start_of_day)
    )
    limit = get_settings().max_interviews_per_day
    if created_today >= limit:
        raise HTTPException(
            status_code=429, detail=f"You can set up {limit} interviews a day. Come back tomorrow."
        )


async def create_interview_record(session: AsyncSession, user_id: UUID, body: InterviewIn) -> Interview:
    preset_company = body.settings.preset_company
    preset_role = body.settings.preset_role
    if preset_company and preset_role:
        bank = QUESTION_BANKS.get(preset_company)
        if bank is None or preset_role not in bank["roles"]:
            raise HTTPException(status_code=400, detail="Unknown company or role preset.")
    else:
        if body.resume_id is None or body.job_id is None:
            raise HTTPException(status_code=400, detail="Select a resume and job, or pick a preset.")
        resume = await get_owned(session, Resume, body.resume_id, user_id)
        await get_owned(session, JobTarget, body.job_id, user_id)
        if not resume.confirmed:
            raise HTTPException(status_code=400, detail="Confirm your resume details first.")
    await check_daily_limit(session, user_id)

    interview = Interview(
        user_id=user_id,
        resume_id=None if (preset_company and preset_role) else body.resume_id,
        job_id=None if (preset_company and preset_role) else body.job_id,
        settings=body.settings.model_dump(),
        consented_at=datetime.now(UTC) if body.recording_consent else None,
    )
    session.add(interview)
    await session.commit()
    await session.refresh(interview)
    return interview


def score_averages(report: dict) -> dict[str, float] | None:
    """The mean of each dimension (relevance, specificity, structure) across scored answers."""
    scored = [q["scores"] for q in report.get("questions", []) if q.get("scores")]
    if not scored:
        return None
    return {key: round(sum(s[key] for s in scored) / len(scored), 1) for key in scored[0]}


async def list_interview_summaries(session: AsyncSession, user_id: UUID) -> list[InterviewSummary]:
    """Every interview, newest first, with its role and report scores in one query."""
    query = (
        select(Interview, JobTarget.requirements, Report.content)
        .outerjoin(JobTarget, JobTarget.id == Interview.job_id)
        .outerjoin(Report, Report.interview_id == Interview.id)
        .where(Interview.user_id == user_id)
        .order_by(Interview.created_at.desc())
    )
    summaries = []
    for interview, requirements, report in (await session.execute(query)).all():
        requirements = requirements or {}
        preset_id = interview.settings.get("preset_company")
        preset_bank = QUESTION_BANKS.get(preset_id) if preset_id else None
        summaries.append(
            InterviewSummary(
                id=interview.id,
                status=interview.status,
                created_at=interview.created_at,
                settings=interview.settings,
                # The job may have been deleted since; the plan keeps a copy of the role.
                role=requirements.get("title")
                or (interview.plan or {}).get("role")
                or interview.settings.get("preset_role"),
                company=requirements.get("company") or (preset_bank["company"] if preset_bank else None),
                overall=report.get("overall") if report else None,
                scores=score_averages(report) if report else None,
            )
        )
    return summaries


async def remove_interview(session: AsyncSession, interview_id: UUID, user_id: UUID) -> None:
    interview = await get_owned(session, Interview, interview_id, user_id)
    await session.delete(interview)
    await session.commit()
