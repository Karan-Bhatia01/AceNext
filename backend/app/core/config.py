from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict

ENV_FILE = Path(__file__).resolve().parent.parent.parent / ".env"


class Settings(BaseSettings):
    """All config comes from backend/.env. A missing required value stops the app at startup."""

    model_config = SettingsConfigDict(env_file=ENV_FILE, extra="ignore")

    environment: Literal["development", "production"] = "development"
    frontend_origin: str = "http://localhost:5173"

    supabase_url: str
    supabase_secret_key: str
    database_url: str
    migration_database_url: str

    usage_usd_per_1000: dict[str, float] = {}
    resend_api_key: str = ""
    mail_from: str = ""
    public_api_url: str = ""

    groq_api_key: str
    groq_model: str = "openai/gpt-oss-120b"  # accurate: reading resumes, planning questions
    groq_turn_model: str = "qwen/qwen3.8-27b"  # fast: choosing the next thing to say mid-interview
    assemblyai_api_key: str
    elevenlabs_api_key: str
    tts_provider: Literal["elevenlabs", "browser"] = "elevenlabs"

    max_interviews_per_day: int = 5
    # Free ElevenLabs credits are limited. Past this, the browser's own voice takes over.
    max_voice_characters_per_interview: int = 1500


@lru_cache
def get_settings() -> Settings:
    return Settings()
