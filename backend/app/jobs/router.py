from uuid import UUID

from fastapi import APIRouter

from app.core.auth import CurrentUser
from app.core.db import SessionDep, get_owned
from app.core.models import JobTarget
from app.jobs.schemas import CoverageOut, JobDetail, JobIn, JobOut, JobRequirements
from app.jobs.service import (
    compute_coverage,
    create_job_target,
    list_user_jobs,
    remove_job_target,
    update_job_requirements,
)

router = APIRouter(prefix="/jobs", tags=["jobs"])


@router.post("", status_code=201, response_model=JobOut)
async def create_job(body: JobIn, user: CurrentUser, session: SessionDep):
    return await create_job_target(session, user.id, body.jd_text)


@router.get("", response_model=list[JobOut])
async def list_jobs(user: CurrentUser, session: SessionDep):
    return await list_user_jobs(session, user.id)


@router.get("/{job_id}", response_model=JobDetail)
async def get_job(job_id: UUID, user: CurrentUser, session: SessionDep):
    return await get_owned(session, JobTarget, job_id, user.id)


@router.patch("/{job_id}", response_model=JobOut)
async def update_job(job_id: UUID, body: JobRequirements, user: CurrentUser, session: SessionDep):
    return await update_job_requirements(session, job_id, user.id, body)


@router.delete("/{job_id}", status_code=204)
async def delete_job(job_id: UUID, user: CurrentUser, session: SessionDep) -> None:
    await remove_job_target(session, job_id, user.id)


@router.get("/{job_id}/coverage", response_model=CoverageOut)
async def get_coverage(job_id: UUID, resume_id: UUID, user: CurrentUser, session: SessionDep):
    return await compute_coverage(session, job_id, resume_id, user.id)
