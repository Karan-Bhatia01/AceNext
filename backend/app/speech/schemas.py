from pydantic import BaseModel


class VoiceOut(BaseModel):
    voice_id: str
    name: str
    description: str
    preview_url: str


class SpeechToken(BaseModel):
    token: str
