"""Running an interview: starting it, recording each turn, and deciding what comes next."""

from collections import OrderedDict
from datetime import UTC, datetime
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.models import Interview, JobTarget, Profile, Resume, Turn
from app.interviews.planner import (
    CLOSING,
    QUESTIONS_FOR_LENGTH,
    SKIPPED,
    InterviewPlan,
    PlannedQuestion,
    allowed_actions,
    decide_turn,
    opening_line,
    plan_interview,
)
from app.interviews.question_banks import pick_preset_questions
from app.interviews.schemas import InterviewOut, InterviewSettings, SessionOut, TurnOut
from app.jobs.schemas import JobRequirements
from app.resumes.schemas import ResumeProfile
from app.speech import service as speech

SPEAKER_LABEL = {"interviewer": "Interviewer", "candidate": "Candidate"}
QUESTION_DURATION_SECONDS = 60

# Recent interviewer audio, so a replay or page refresh doesn't pay ElevenLabs (or the budget) twice.
AUDIO_CACHE_SIZE = 64
_audio_cache: OrderedDict[UUID, bytes] = OrderedDict()


def elapsed_seconds(interview: Interview) -> int:
    if interview.started_at is None:
        return 0
    end = interview.ended_at or datetime.now(UTC)
    return max(0, round((end - interview.started_at).total_seconds()))


def question_seconds_left(interview: Interview, turns: list[Turn]) -> int:
    if interview.status != "live":
        return QUESTION_DURATION_SECONDS
    last_interviewer = next((t for t in reversed(turns) if t.speaker == "interviewer"), None)
    if last_interviewer is None:
        return QUESTION_DURATION_SECONDS
    spent = (datetime.now(UTC) - last_interviewer.created_at).total_seconds()
    return max(0, round(QUESTION_DURATION_SECONDS - spent))


def seconds_left(interview: Interview) -> float:
    total = InterviewSettings.model_validate(interview.settings).duration_minutes * 60.0
    if interview.started_at is None:
        return total
    return total - (datetime.now(UTC) - interview.started_at).total_seconds()


def voice_for(interview: Interview) -> str:
    if interview.settings["mode"] != "voice":
        return "none"
    return get_settings().tts_provider


async def load_turns(session: AsyncSession, interview: Interview) -> list[Turn]:
    query = select(Turn).where(Turn.interview_id == interview.id).order_by(Turn.seq)
    return list((await session.scalars(query)).all())


async def build_session_view(session: AsyncSession, interview: Interview) -> SessionOut:
    turns = await load_turns(session, interview)
    return SessionOut(
        interview=InterviewOut.model_validate(interview),
        turns=[TurnOut.model_validate(t) for t in turns],
        seconds_left=max(0, round(seconds_left(interview))),
        elapsed_seconds=elapsed_seconds(interview),
        question_seconds_left=question_seconds_left(interview, turns),
        voice=voice_for(interview),
    )


def add_turn(
    session: AsyncSession,
    interview: Interview,
    turns: list[Turn],
    speaker: str,
    kind: str,
    question_index: int,
    text: str,
) -> Turn:
    turn = Turn(
        interview_id=interview.id,
        seq=len(turns) + 1,
        speaker=speaker,
        kind=kind,
        question_index=question_index,
        text=text,
    )
    session.add(turn)
    turns.append(turn)
    return turn


async def start_interview(session: AsyncSession, interview: Interview, user: Profile) -> None:
    """Plan the questions and say the opening line. Starting twice does nothing the second time."""
    if interview.status != "ready":
        return
    settings = InterviewSettings.model_validate(interview.settings)
    if settings.preset_company and settings.preset_role:
        count = QUESTIONS_FOR_LENGTH[settings.duration_minutes]
        try:
            role_label, picked = pick_preset_questions(
                settings.preset_company,
                settings.preset_role,
                count,
                settings.kind,
                settings.include_behavioural,
            )
        except KeyError as exc:
            raise HTTPException(status_code=400, detail="Unknown company or role preset.") from exc
        plan = InterviewPlan(questions=[PlannedQuestion(**q) for q in picked])
        name = user.full_name
    else:
        resume = await session.get(Resume, interview.resume_id) if interview.resume_id else None
        job = await session.get(JobTarget, interview.job_id) if interview.job_id else None
        if resume is None or job is None:
            raise HTTPException(
                status_code=409,
                detail="The resume or job for this interview was deleted. Please set up a new one.",
            )
        requirements = JobRequirements.model_validate(job.requirements)
        profile = ResumeProfile.model_validate(resume.profile)
        plan = await plan_interview(profile, requirements, settings)
        role_label = requirements.title
        name = user.full_name or profile.full_name  # account name, else the one on the resume

    interview.plan = {**plan.model_dump(), "role": role_label}
    interview.status = "live"
    interview.started_at = datetime.now(UTC)
    text = opening_line(name, settings, role_label, plan.questions[0].question)
    add_turn(session, interview, [], "interviewer", "opening", 0, text)
    await session.commit()


async def answer_question(
    session: AsyncSession, interview: Interview, answer: str, metrics: dict | None = None
) -> tuple[Turn, bool]:
    """Record the candidate's answer (and delivery metrics), then generate the interviewer's reply."""
    if interview.status != "live":
        raise HTTPException(status_code=409, detail="This interview isn't running.")

    plan = InterviewPlan.model_validate(interview.plan)
    turns = await load_turns(session, interview)
    index = next((t.question_index for t in reversed(turns) if t.speaker == "interviewer"), 0)
    candidate = add_turn(session, interview, turns, "candidate", "answer", index, answer.strip())
    candidate.metrics = metrics

    next_index = index + 1
    next_question = plan.questions[next_index].question if next_index < len(plan.questions) else None
    remaining = seconds_left(interview)

    if remaining <= 0:
        kind, text, reply_index = "closing", CLOSING, index
    elif not answer.strip():
        if next_question:
            kind, text, reply_index = "question", f"{SKIPPED} {next_question}", next_index
        else:
            kind, text, reply_index = "closing", CLOSING, index
    else:
        follow_ups_used = sum(1 for t in turns if t.kind == "follow_up" and t.question_index == index)
        clarifications_used = sum(1 for t in turns if t.kind == "clarify" and t.question_index == index)
        exchange = [(SPEAKER_LABEL[t.speaker], t.text) for t in turns if t.question_index == index]
        decision = await decide_turn(
            role=interview.plan["role"],
            difficulty=interview.settings["difficulty"],
            question=plan.questions[index],
            exchange=exchange,
            allowed=allowed_actions(follow_ups_used, clarifications_used, remaining),
        )
        if decision.action in ("follow_up", "clarify"):
            kind, text, reply_index = decision.action, decision.reply, index
        elif next_question:
            kind, text, reply_index = "question", f"{decision.reply} {next_question}", next_index
        else:
            kind, text, reply_index = "closing", CLOSING, index

    reply = add_turn(session, interview, turns, "interviewer", kind, reply_index, text)
    finished = kind == "closing"
    if finished:
        interview.status = "completed"
        interview.ended_at = datetime.now(UTC)
    await session.commit()
    return reply, finished


async def end_interview(session: AsyncSession, interview: Interview) -> None:
    """The candidate ended early."""
    if interview.status == "live":
        interview.status = "completed"
        interview.ended_at = datetime.now(UTC)
        await session.commit()


async def synthesize_turn_audio(session: AsyncSession, interview: Interview, turn_id: UUID) -> bytes:
    """Speak one interviewer turn within the interview's character budget."""
    turn = await session.get(Turn, turn_id)
    if turn is None or turn.interview_id != interview.id or turn.speaker != "interviewer":
        raise HTTPException(status_code=404, detail="Not found")
    if voice_for(interview) != "elevenlabs":
        raise HTTPException(status_code=409, detail="This interview uses the browser's voice.")
    if turn_id in _audio_cache:
        _audio_cache.move_to_end(turn_id)
        return _audio_cache[turn_id]
    if interview.voice_characters_used + len(turn.text) > get_settings().max_voice_characters_per_interview:
        raise HTTPException(status_code=429, detail="The voice budget for this interview is used up.")

    audio = await speech.synthesize(turn.text, interview.settings["voice_id"])
    interview.voice_characters_used += len(turn.text)
    await session.commit()
    _audio_cache[turn_id] = audio
    if len(_audio_cache) > AUDIO_CACHE_SIZE:
        _audio_cache.popitem(last=False)
    return audio
