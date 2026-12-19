from datetime import datetime
from typing import Literal, Self
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class InterviewSettings(BaseModel):
    kind: Literal["technical", "behavioural", "mixed"]
    duration_minutes: Literal[3, 5]  # short while we are on free API tiers
    difficulty: Literal["warm-up", "standard", "tough"]
    mode: Literal["voice", "text"]
    voice_id: str | None = Field(default=None, max_length=64)
    preset_company: str | None = Field(default=None, max_length=64)
    preset_role: str | None = Field(default=None, max_length=120)
    include_behavioural: bool = False


class PresetCompanyOut(BaseModel):
    id: str
    company: str
    roles: list[str]


class InterviewIn(BaseModel):
    resume_id: UUID | None = None
    job_id: UUID | None = None
    settings: InterviewSettings
    recording_consent: bool = False

    @model_validator(mode="after")
    def validate_source_and_voice(self) -> Self:
        has_preset = bool(self.settings.preset_company and self.settings.preset_role)
        has_custom = self.resume_id is not None and self.job_id is not None
        if not has_preset and not has_custom:
            raise ValueError("Choose a company preset, or provide both a resume and a job.")
        if self.settings.mode == "voice":
            if not self.settings.voice_id:
                raise ValueError("Pick an interviewer voice.")
            if not self.recording_consent:
                raise ValueError("A voice interview records your answers, so consent is required.")
        return self


class InterviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    resume_id: UUID | None
    job_id: UUID | None
    settings: InterviewSettings
    status: str
    created_at: datetime


class TurnOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    speaker: Literal["interviewer", "candidate"]
    kind: str
    question_index: int
    text: str


class SessionOut(BaseModel):
    interview: InterviewOut
    turns: list[TurnOut]
    seconds_left: int
    elapsed_seconds: int
    question_seconds_left: int
    voice: Literal["elevenlabs", "browser", "none"]


class DeliveryIn(BaseModel):
    """How an answer was spoken, measured in the browser from the transcript's word timings."""

    words: int = Field(ge=0, le=5000)
    speaking_seconds: float = Field(ge=0, le=900)
    long_pauses: int = Field(ge=0, le=500)
    longest_pause_seconds: float = Field(ge=0, le=900)
    start_delay_seconds: float = Field(ge=0, le=900)
    filler_count: int = Field(ge=0, le=2000)


class FaceIn(BaseModel):
    """Camera signals measured in the browser. Shares of all camera samples taken during the answer."""

    samples: int = Field(ge=0, le=100_000)
    face_present_ratio: float = Field(ge=0, le=1)
    facing_ratio: float = Field(ge=0, le=1)


class AnswerIn(BaseModel):
    text: str = Field(max_length=5000)  # empty means the candidate skipped the question
    delivery: DeliveryIn | None = None
    face: FaceIn | None = None


class AnswerOut(BaseModel):
    turn: TurnOut
    done: bool


class InterviewSummary(BaseModel):
    """One row of the interview history: enough to list, filter and chart without more requests."""

    id: UUID
    status: str
    created_at: datetime
    settings: InterviewSettings
    role: str | None
    company: str | None
    overall: float | None  # from the report, once written
    scores: dict[str, float] | None  # average of each scored dimension across answers
