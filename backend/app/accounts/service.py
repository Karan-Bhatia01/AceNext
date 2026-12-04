from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.accounts.schemas import ProfileOut
from app.core import supabase_api
from app.core.models import Interview, JobTarget, Profile, Resume, Turn
from app.interviews.schemas import InterviewOut, TurnOut
from app.jobs.schemas import JobOut
from app.resumes.schemas import ResumeOut


async def update_full_name(session: AsyncSession, user: Profile, full_name: str) -> Profile:
    user.full_name = full_name
    await session.commit()
    return user


async def accept_terms_once(session: AsyncSession, user: Profile) -> Profile:
    if user.terms_accepted_at is None:
        user.terms_accepted_at = datetime.now(UTC)
        await session.commit()
    return user


async def export_account(session: AsyncSession, user: Profile) -> dict:
    resumes = await session.scalars(select(Resume).where(Resume.user_id == user.id))
    jobs = await session.scalars(select(JobTarget).where(JobTarget.user_id == user.id))
    interviews = list(await session.scalars(select(Interview).where(Interview.user_id == user.id)))

    transcripts: dict = {}
    if interviews:
        turns = await session.scalars(
            select(Turn).where(Turn.interview_id.in_([i.id for i in interviews])).order_by(Turn.seq)
        )
        for turn in turns:
            transcripts.setdefault(turn.interview_id, []).append(TurnOut.model_validate(turn).model_dump(mode="json"))

    return {
        "profile": ProfileOut.model_validate(user).model_dump(mode="json"),
        "resumes": [ResumeOut.model_validate(r).model_dump(mode="json") for r in resumes],
        "job_targets": [JobOut.model_validate(j).model_dump(mode="json") for j in jobs],
        "interviews": [
            {**InterviewOut.model_validate(i).model_dump(mode="json"), "transcript": transcripts.get(i.id, [])}
            for i in interviews
        ],
    }


async def delete_account(session: AsyncSession, user: Profile) -> None:
    """Delete the user's files, then their data (everything else goes with the profile), then their login."""
    paths = await session.scalars(select(Resume.storage_path).where(Resume.user_id == user.id))
    await supabase_api.delete_files("resumes", list(paths))

    await session.delete(user)
    await session.commit()

    await supabase_api.delete_auth_user(user.id)
