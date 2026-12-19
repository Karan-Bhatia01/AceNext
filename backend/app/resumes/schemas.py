from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class Role(BaseModel):
    title: str
    company: str | None = None
    period: str | None = None


class Project(BaseModel):
    name: str
    summary: str = ""
    tech: list[str] = []


class ResumeProfile(BaseModel):
    """What we pull out of a resume. The user reviews and corrects it before it's used."""

    full_name: str | None = None
    headline: str | None = None
    years_experience: float | None = None
    skills: list[str] = []
    roles: list[Role] = []
    projects: list[Project] = []


class ResumeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    filename: str
    profile: ResumeProfile
    confirmed: bool
    created_at: datetime


class ResumeDetail(ResumeOut):
    """One resume with the text read from the file, for previewing it."""

    text: str
