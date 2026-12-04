from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    full_name: str | None
    terms_accepted_at: datetime | None


class ProfileUpdate(BaseModel):
    full_name: str = Field(min_length=1, max_length=200)
