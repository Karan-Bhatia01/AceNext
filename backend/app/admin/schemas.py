"""What the admin and community routes send back, so the API docs and the frontend agree."""

from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel


class Ok(BaseModel):
    ok: bool = True


class CompanyOut(BaseModel):
    id: UUID
    name: str
    questions: int = 0


class QuestionOut(BaseModel):
    id: UUID
    company_id: UUID
    company: str
    role: str
    category: str
    difficulty: str
    question: str
    answer: str
    explanation: str
    publish_at: datetime | None
    created_at: datetime
    status: Literal["draft", "scheduled", "published"]


class ScheduledQuestion(BaseModel):
    id: UUID
    company: str
    role: str
    category: str
    publish_at: datetime


class NoticeOut(BaseModel):
    id: UUID
    message: str
    created_at: datetime


class UserOut(BaseModel):
    id: UUID
    email: str | None
    full_name: str | None
    created_at: datetime
    is_admin: bool
    suspended: bool
    subscribed: bool
    interviews: int
    last_active: datetime | None
    average_score: float | None


class UserInterview(BaseModel):
    id: UUID
    status: str
    created_at: datetime
    role: str | None
    company: str | None
    overall: float | None


class AuditOut(BaseModel):
    id: int
    action: str
    target: str
    target_label: str | None
    actor: UUID
    actor_name: str | None
    created_at: datetime


class IssueGroup(BaseModel):
    category: str
    severity: str
    message: str
    status: Literal["open", "in progress", "resolved"]
    count: int
    first_seen: datetime
    last_seen: datetime


class Totals(BaseModel):
    users: int
    registrations: int
    published: int
    reveals: int
    interviews: int
    completed: int
    active: int
    score: float | None


class DailyCount(BaseModel):
    day: date
    count: int


class NamedCount(BaseModel):
    name: str | None
    count: int


class ProviderUsage(BaseModel):
    provider: str
    unit: str
    calls: int
    units: int
    usd: float | None


class Analytics(BaseModel):
    totals: Totals
    previous: Totals
    daily: list[DailyCount]
    types: list[NamedCount]
    engagement: list[NamedCount]
    usage: list[ProviderUsage]


class ServiceHealth(BaseModel):
    name: str
    status: Literal["ok", "warning", "down", "off"]
    detail: str


class CampaignOut(BaseModel):
    id: UUID
    subject: str
    body: str
    created_at: datetime
    total: int
    queued: int
    accepted: int
    failed: int
    skipped: int


class DeliveryOut(BaseModel):
    id: UUID
    user_id: UUID | None
    email: str | None
    status: str
    provider_id: str | None
    provider_event: str | None
    attempts: int
    updated_at: datetime


class MailStatus(BaseModel):
    configured: bool
    sender_running: bool
    queued: int
    last_sent_at: datetime | None


class Queued(BaseModel):
    queued: int


class DeliveryEvent(BaseModel):
    event: str


class PracticeQuestion(BaseModel):
    id: UUID
    company: str
    role: str
    difficulty: str
    category: str
    question: str
    publish_at: datetime


class CommunityFeed(BaseModel):
    is_admin: bool
    subscribed: bool
    announcements: list[NoticeOut]
    questions: list[PracticeQuestion]
