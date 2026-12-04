from fastapi import APIRouter

from app.accounts.schemas import ProfileOut, ProfileUpdate
from app.accounts.service import accept_terms_once, delete_account, export_account, update_full_name
from app.core.auth import CurrentUser
from app.core.db import SessionDep

router = APIRouter(prefix="/me", tags=["account"])


@router.get("", response_model=ProfileOut)
async def get_profile(user: CurrentUser):
    return user


@router.patch("", response_model=ProfileOut)
async def update_profile(body: ProfileUpdate, user: CurrentUser, session: SessionDep):
    return await update_full_name(session, user, body.full_name)


@router.post("/accept-terms", response_model=ProfileOut)
async def accept_terms(user: CurrentUser, session: SessionDep):
    return await accept_terms_once(session, user)


@router.get("/export")
async def export_my_data(user: CurrentUser, session: SessionDep) -> dict:
    return await export_account(session, user)


@router.delete("", status_code=204)
async def delete_my_account(user: CurrentUser, session: SessionDep) -> None:
    await delete_account(session, user)
