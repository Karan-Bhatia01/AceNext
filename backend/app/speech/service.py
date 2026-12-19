"""ElevenLabs (the interviewer's voice) and AssemblyAI (live transcription) calls."""

import httpx

from app.admin.monitor import record
from app.core.config import get_settings
from app.speech.schemas import VoiceOut


class SpeechServiceError(Exception):
    """A speech provider failed. The message is safe to show the user."""


# The voice list rarely changes, so it's fetched once per server start.
_voices: list[VoiceOut] | None = None
_http: httpx.AsyncClient | None = None


def _client() -> httpx.AsyncClient:
    global _http
    if _http is None or _http.is_closed:
        _http = httpx.AsyncClient(timeout=20)
    return _http


async def close_client() -> None:
    if _http is not None and not _http.is_closed:
        await _http.aclose()


def _describe(labels: dict) -> str:
    parts = [labels.get("gender"), labels.get("accent"), labels.get("age")]
    return ", ".join(part.replace("_", " ").capitalize() for part in parts if part)


async def list_voices() -> list[VoiceOut]:
    """ElevenLabs' ready-made voices that come with a free preview clip."""
    global _voices
    if _voices is None:
        response = await _client().get(
            "https://api.elevenlabs.io/v1/voices",
            headers={"xi-api-key": get_settings().elevenlabs_api_key},
            timeout=15,
        )
        if response.status_code != 200:
            raise SpeechServiceError("Couldn't load interviewer voices right now.")
        _voices = [
            VoiceOut(
                voice_id=voice["voice_id"],
                name=voice["name"].split(" - ")[0],
                description=_describe(voice.get("labels") or {}),
                preview_url=voice["preview_url"],
            )
            for voice in response.json()["voices"]
            if voice.get("category") == "premade" and voice.get("preview_url")
        ]
    return _voices


async def synthesize(text: str, voice_id: str) -> bytes:
    """The interviewer's line as MP3, using ElevenLabs' fastest model (about 0.3 s for a sentence)."""
    response = await _client().post(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}",
        params={"output_format": "mp3_22050_32"},
        headers={"xi-api-key": get_settings().elevenlabs_api_key},
        json={"text": text, "model_id": "eleven_flash_v2_5"},
    )
    if response.status_code != 200:
        # Usually the free monthly credits ran out. The browser's voice takes over.
        raise SpeechServiceError("The interviewer's voice is unavailable right now.")
    record("ElevenLabs", "characters", len(text))
    return response.content


async def create_transcription_token() -> str:
    """A short-lived token the browser uses to stream microphone audio straight to AssemblyAI."""
    response = await _client().get(
        "https://streaming.assemblyai.com/v3/token",
        params={"expires_in_seconds": 60},
        headers={"Authorization": get_settings().assemblyai_api_key},
        timeout=15,
    )
    if response.status_code != 200:
        raise SpeechServiceError("Live transcription is unavailable right now.")
    record("AssemblyAI", "sessions")
    return response.json()["token"]
