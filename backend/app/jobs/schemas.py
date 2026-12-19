from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class JobRequirements(BaseModel):
    """What we pull out of a job description. Skills are short names like "Python"."""

    title: str
    company: str | None = None
    seniority: str | None = None
    must_have: list[str] = []
    nice_to_have: list[str] = []


class JobIn(BaseModel):
    jd_text: str = Field(min_length=50, max_length=20_000)


class JobOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    requirements: JobRequirements
    created_at: datetime


class SkillCoverage(BaseModel):
    covered: list[str]
    missing: list[str]


class CoverageOut(BaseModel):
    must_have: SkillCoverage
    nice_to_have: SkillCoverage


class JobDetail(JobOut):
    """One job with the description as the user pasted it, for previewing it."""

    jd_text: str
