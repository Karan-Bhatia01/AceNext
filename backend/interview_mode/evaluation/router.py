import logging
from fastapi import APIRouter, HTTPException, Depends, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from bson import ObjectId

from database.database import sessions_collection
from database.auth import decode_token
from .evaluator import generate_report

logger = logging.getLogger("acenext.evaluation")
router = APIRouter(prefix="/interview", tags=["evaluation"])
security = HTTPBearer()


@router.post("/evaluate")
async def evaluate_interview(
    session_id: str = Form(...),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    payload = decode_token(credentials.credentials)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid token")

    session = sessions_collection.find_one({"_id": ObjectId(session_id), "user_id": payload["sub"]})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    interview_results = session.get("interview_results", {})
    transcript = interview_results.get("transcript_text", "")
    emotion_summary = session.get("emotion_result", {}).get("emotion_summary", {})
    questions = session.get("generated_questions", [])

    if not transcript:
        raise HTTPException(status_code=400, detail="No transcript found for this session")

    report = generate_report(
        questions=questions,
        transcript=transcript,
        emotion_summary=emotion_summary,
        role=session.get("role", ""),
        company=session.get("company", "")
    )

    if "error" in report:
        raise HTTPException(status_code=500, detail=report["error"])

    sessions_collection.update_one(
        {"_id": ObjectId(session_id)},
        {"$set": {"performance_report": report, "status": "EVALUATED"}}
    )
    logger.info(f"Report generated: session={session_id} overall={report.get('overall')}")

    return {"message": "evaluated", "report": report}