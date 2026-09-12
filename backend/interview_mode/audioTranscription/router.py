import logging
import os
import shutil
import asyncio
from fastapi import APIRouter, HTTPException, Depends, File, UploadFile, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from concurrent.futures import ThreadPoolExecutor

from database.database import sessions_collection
from database.auth import decode_token
from .transcriber import transcribe_audio

logger = logging.getLogger("acenext.audio")
router = APIRouter(prefix="/interview", tags=["audio"])
security = HTTPBearer()

executor = ThreadPoolExecutor(max_workers=2)

@router.post("/transcribe")
async def transcribe_interview_audio(
    session_id: str = Form(...),
    audio: UploadFile = File(...),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    payload = decode_token(credentials.credentials)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid token")

    # Save temp file
    temp_dir = "temp_audio"
    os.makedirs(temp_dir, exist_ok=True)
    file_path = f"{temp_dir}/{payload['sub']}_{session_id}.webm"

    with open(file_path, "wb") as f:
        shutil.copyfileobj(audio.file, f)

    logger.info(f"Audio received: user={payload['sub']} session={session_id} size={os.path.getsize(file_path)}B")

    # Run transcription in background thread (async, non-blocking)
    loop = asyncio.get_event_loop()
    result = await loop.run_in_executor(executor, transcribe_audio, file_path)

    os.remove(file_path)

    if "error" in result:
        logger.error(f"Transcription failed: {result['error']}")
        raise HTTPException(status_code=500, detail=result["error"])

    sessions_collection.update_one(
        {"_id": __import__("bson").ObjectId(session_id), "user_id": payload["sub"]},
        {"$set": {
            "interview_results": {
                "transcript_text": result["transcript_text"],
                "sentiment": result["sentiment"],
                "highlights": result["highlights"]
            }
        }}
    )
    logger.info(f"Transcript stored: session={session_id} chars={len(result['transcript_text'])}")

    return {
        "message": "transcribed",
        "transcript_text": result["transcript_text"],
        "sentiment": result["sentiment"],
        "highlights": result["highlights"]
    }