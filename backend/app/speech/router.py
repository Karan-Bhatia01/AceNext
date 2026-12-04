from fastapi import APIRouter

from app.core.auth import CurrentUser
from app.speech.schemas import SpeechToken, VoiceOut
from app.speech.service import create_transcription_token, list_voices

router = APIRouter(tags=["speech"])


@router.get("/voices", response_model=list[VoiceOut])
async def get_voices(_user: CurrentUser):
    return await list_voices()


@router.post("/speech/token", response_model=SpeechToken)
async def get_speech_token(_user: CurrentUser):
    return SpeechToken(token=await create_transcription_token())
