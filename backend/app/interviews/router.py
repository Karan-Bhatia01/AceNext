from uuid import UUID

from fastapi import APIRouter, Response

from app.core.auth import CurrentUser
from app.core.db import SessionDep, get_owned
from app.core.models import Interview
from app.interviews.history import (
    create_interview_record,
    list_interview_summaries,
    remove_interview,
)
from app.interviews.question_banks import list_presets
from app.interviews.schemas import (
    AnswerIn,
    AnswerOut,
    InterviewIn,
    InterviewOut,
    InterviewSummary,
    PresetCompanyOut,
    SessionOut,
    TurnOut,
)
from app.interviews.session import (
    answer_question,
    build_session_view,
    end_interview,
    start_interview,
    synthesize_turn_audio,
)

router = APIRouter(prefix="/interviews", tags=["interviews"])


@router.post("", status_code=201, response_model=InterviewOut)
async def create_interview(body: InterviewIn, user: CurrentUser, session: SessionDep):
    return await create_interview_record(session, user.id, body)


@router.get("", response_model=list[InterviewSummary])
async def list_interviews(user: CurrentUser, session: SessionDep):
    return await list_interview_summaries(session, user.id)


@router.get("/presets", response_model=list[PresetCompanyOut])
async def get_presets(_user: CurrentUser):
    return list_presets()


@router.get("/{interview_id}", response_model=InterviewOut)
async def get_interview(interview_id: UUID, user: CurrentUser, session: SessionDep):
    return await get_owned(session, Interview, interview_id, user.id)


@router.delete("/{interview_id}", status_code=204)
async def delete_interview(interview_id: UUID, user: CurrentUser, session: SessionDep) -> None:
    await remove_interview(session, interview_id, user.id)


@router.get("/{interview_id}/session", response_model=SessionOut)
async def get_session(interview_id: UUID, user: CurrentUser, session: SessionDep):
    """Everything the interview room needs, including after a page refresh."""
    return await build_session_view(session, await get_owned(session, Interview, interview_id, user.id))


@router.post("/{interview_id}/start", response_model=SessionOut)
async def start(interview_id: UUID, user: CurrentUser, session: SessionDep):
    interview = await get_owned(session, Interview, interview_id, user.id)
    # Lock the row so a second start waits, then sees the interview is already live.
    await session.refresh(interview, with_for_update=True)
    await start_interview(session, interview, user)
    return await build_session_view(session, interview)


@router.post("/{interview_id}/answer", response_model=AnswerOut)
async def answer(interview_id: UUID, body: AnswerIn, user: CurrentUser, session: SessionDep):
    interview = await get_owned(session, Interview, interview_id, user.id)
    # Lock the row so two quick submissions can't both be treated as the next answer.
    await session.refresh(interview, with_for_update=True)
    metrics = body.model_dump(include={"delivery", "face"}, exclude_none=True) or None
    reply, done = await answer_question(session, interview, body.text, metrics)
    return AnswerOut(turn=TurnOut.model_validate(reply), done=done)


@router.post("/{interview_id}/end", response_model=SessionOut)
async def end(interview_id: UUID, user: CurrentUser, session: SessionDep):
    interview = await get_owned(session, Interview, interview_id, user.id)
    await end_interview(session, interview)
    return await build_session_view(session, interview)


@router.get("/{interview_id}/turns/{turn_id}/audio")
async def turn_audio(interview_id: UUID, turn_id: UUID, user: CurrentUser, session: SessionDep) -> Response:
    interview = await get_owned(session, Interview, interview_id, user.id)
    audio = await synthesize_turn_audio(session, interview, turn_id)
    return Response(content=audio, media_type="audio/mpeg")
