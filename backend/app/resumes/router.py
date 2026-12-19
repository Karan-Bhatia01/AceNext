from uuid import UUID

from fastapi import APIRouter, Response, UploadFile

from app.core.auth import CurrentUser
from app.core.db import SessionDep, get_owned
from app.core.models import Resume
from app.resumes.parser import MAX_RESUME_BYTES
from app.resumes.schemas import ResumeDetail, ResumeOut, ResumeProfile
from app.resumes.service import (
    confirm_resume_profile,
    create_resume,
    list_user_resumes,
    read_resume_file,
    remove_resume,
)

router = APIRouter(prefix="/resumes", tags=["resumes"])


@router.post("", status_code=201, response_model=ResumeOut)
async def upload_resume(file: UploadFile, user: CurrentUser, session: SessionDep):
    filename = (file.filename or "resume")[:255]
    # Read one extra byte so oversized files are caught cleanly without loading huge payloads.
    data = await file.read(MAX_RESUME_BYTES + 1)
    content_type = file.content_type or "application/octet-stream"
    return await create_resume(session, user.id, filename, data, content_type)


@router.get("", response_model=list[ResumeOut])
async def list_resumes(user: CurrentUser, session: SessionDep):
    return await list_user_resumes(session, user.id)


@router.get("/{resume_id}", response_model=ResumeDetail)
async def get_resume(resume_id: UUID, user: CurrentUser, session: SessionDep):
    return await get_owned(session, Resume, resume_id, user.id)


@router.get("/{resume_id}/file")
async def get_resume_file(resume_id: UUID, user: CurrentUser, session: SessionDep) -> Response:
    """The original uploaded file, so the user can preview or download it."""
    data, media_type = await read_resume_file(session, resume_id, user.id)
    return Response(
        content=data, media_type=media_type, headers={"Cache-Control": "private, no-store"}
    )


@router.patch("/{resume_id}", response_model=ResumeOut)
async def confirm_resume(
    resume_id: UUID, body: ResumeProfile, user: CurrentUser, session: SessionDep
):
    return await confirm_resume_profile(session, resume_id, user.id, body)


@router.delete("/{resume_id}", status_code=204)
async def delete_resume(resume_id: UUID, user: CurrentUser, session: SessionDep) -> None:
    await remove_resume(session, resume_id, user.id)
