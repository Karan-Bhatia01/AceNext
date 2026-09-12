import logging
import asyncio
from fastapi import APIRouter, HTTPException, Depends, File, UploadFile, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
from bson import ObjectId

from database.database import sessions_collection
from database.auth import decode_token
from .analyzer import analyze_frame

logger = logging.getLogger("acenext.emotion")
router = APIRouter(prefix="/interview", tags=["emotion"])
security = HTTPBearer()

executor = ThreadPoolExecutor(max_workers=2)


# ── Analyze single frame (called repeatedly during interview) ──
@router.post("/analyze-frame")
async def analyze_emotion_frame(
    session_id: str = Form(...),
    frame: UploadFile = File(...),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    payload = decode_token(credentials.credentials)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid token")

    frame_bytes = await frame.read()  # stays in memory, never written to disk

    loop = asyncio.get_event_loop()
    result = await loop.run_in_executor(executor, analyze_frame, frame_bytes)

    if "error" in result:
        return {"skipped": True}  # no face detected, just skip silently

    clean_scores = {k: float(v) for k, v in result["scores"].items()}

    sessions_collection.update_one(
        {"_id": ObjectId(session_id), "user_id": payload["sub"]},
        {"$push": {"emotion_log": {
            "dominant_emotion": str(result["dominant_emotion"]),
            "scores": clean_scores
        }}}
    )

    return {"dominant_emotion": result["dominant_emotion"]}


# ── Finalize: aggregate emotion_log into a summary, then clean up ──
@router.post("/finalize-emotion")
async def finalize_emotion(
    session_id: str = Form(...),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    payload = decode_token(credentials.credentials)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid token")

    session = sessions_collection.find_one({"_id": ObjectId(session_id), "user_id": payload["sub"]})
    log = session.get("emotion_log", []) if session else []

    if not log:
        return {"message": "No emotion data collected"}

    dominant_counts = Counter(e["dominant_emotion"] for e in log)

    avg_scores = {}
    for emotion in log[0]["scores"]:
        avg_scores[emotion] = round(sum(e["scores"][emotion] for e in log) / len(log), 2)

    sessions_collection.update_one(
        {"_id": ObjectId(session_id)},
        {
            "$set": {
                "emotion_result": {
                    "emotion_summary": dict(dominant_counts),
                    "average_scores": avg_scores,
                    "frames_analyzed": len(log)
                }
            },
            "$unset": {"emotion_log": ""}
        }
    )

    logger.info(f"Emotion finalized: session={session_id} frames={len(log)}")

    return {"message": "finalized", "emotion_summary": dict(dominant_counts)}