import logging
from datetime import datetime

from fastapi import APIRouter, HTTPException, Depends, File, UploadFile, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from database.database import sessions_collection, fs
from database.auth import decode_token
from interview_mode.quesGeneration.resume_parser import extract_resume_text

logger = logging.getLogger("acenext.session")

router = APIRouter(prefix="/session", tags=["session"])
security = HTTPBearer()


# ── Create Session ───────────────────────────────────
@router.post("/create")
async def create_session(credentials: HTTPAuthorizationCredentials = Depends(security)):
    payload = decode_token(credentials.credentials)
    if not payload:
        logger.warning("POST /session/create rejected (invalid token)")
        raise HTTPException(status_code=401, detail="Invalid token")

    result = sessions_collection.insert_one({
        "user_id": payload["sub"],
        "created_at": datetime.utcnow(),
        "resume_filename": None,
        "jd_text": None,
        "fraud_result": None,
        "match_score": None,
        "skill_gaps": [],
        "interview_results": None,
        "performance_report": None,
        "status": "IN_PROGRESS"
    })
    logger.info(f"DB INSERT sessions -> _id={result.inserted_id} user_id={payload['sub']}")
    logger.info(f"Session created: id={result.inserted_id} user={payload['sub']}")
    return {"session_id": str(result.inserted_id)}


# ── Get All Sessions ─────────────────────────────────
@router.get("/all")
async def get_sessions(credentials: HTTPAuthorizationCredentials = Depends(security)):
    payload = decode_token(credentials.credentials)
    if not payload:
        logger.warning("GET /session/all rejected (invalid token)")
        raise HTTPException(status_code=401, detail="Invalid token")

    sessions = list(sessions_collection.find(
        {"user_id": payload["sub"]},
        sort=[("created_at", -1)]
    ))
    logger.info(f"DB FIND sessions -> user_id={payload['sub']} count={len(sessions)}")

    for s in sessions:
        s["_id"] = str(s["_id"])
        s["created_at"] = s["created_at"].isoformat()

    total = len(sessions)
    avg_match = round(
        sum(s["match_score"] for s in sessions if s.get("match_score")) / total, 1
    ) if total else 0
    avg_overall = round(
        sum(s["performance_report"]["overall"]
            for s in sessions if s.get("performance_report")) / total, 1
    ) if total else 0

    fraud_flagged = sum(
        1 for s in sessions
        if s.get("fraud_result") and s["fraud_result"].get("is_fraud")
    )
    logger.info(
        f"Session stats computed for user={payload['sub']}: "
        f"total={total}, avg_match_score={avg_match}, avg_overall_score={avg_overall}, "
        f"fraud_flagged={fraud_flagged}"
    )

    return {
        "stats": {
            "total_sessions": total,
            "avg_match_score": avg_match,
            "avg_overall_score": avg_overall,
        },
        "sessions": sessions
    }


# ── Save Target Parameters + Resume + JD ─────────────
@router.post("/target")
async def save_target(
    resume: UploadFile = File(...),
    jd_text: str = Form(...),
    role: str = Form(...),
    company: str = Form(...),
    experience: str = Form(...),
    skills: str = Form(...),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    payload = decode_token(credentials.credentials)
    if not payload:
        logger.warning("POST /session/target rejected (invalid token)")
        raise HTTPException(status_code=401, detail="Invalid token")

    logger.info(
        f"Target params received: user={payload['sub']} role={role} "
        f"company={company} experience={experience}"
    )

    file_data = await resume.read()

    # Extract plain text from resume for downstream use (question generation, matching)
    resume_text = extract_resume_text(file_data, resume.filename)
    logger.info(
        f"Resume parsed: user={payload['sub']} filename={resume.filename} "
        f"extracted_chars={len(resume_text)}"
    )

    # Store resume in GridFS
    file_id = fs.put(
        file_data,
        filename=resume.filename,
        content_type=resume.content_type,
        user_id=payload["sub"]
    )
    logger.info(
        f"DB INSERT gridfs -> file_id={file_id} filename={resume.filename} "
        f"size={len(file_data)}B user_id={payload['sub']}"
    )

    # NOTE: fraud_result / match_score are not computed yet (models pending,
    # see Next Up). Once the Fraud Detector and Resume-JD Matcher are wired
    # in here, log their outputs alongside this insert, e.g.:
    #   logger.info(f"Fraud check: user={payload['sub']} result={fraud_result}")
    #   logger.info(f"Match score: user={payload['sub']} score={match_score}")
    result = sessions_collection.insert_one({
        "user_id": payload["sub"],
        "created_at": datetime.utcnow(),
        "type": "target_parameters",
        "resume_filename": resume.filename,
        "resume_file_id": str(file_id),
        "resume_text": resume_text,
        "jd_text": jd_text,
        "role": role,
        "company": company,
        "experience": experience,
        "skills": skills,
        "status": "COMPLETED"
    })
    logger.info(
        f"DB INSERT sessions -> _id={result.inserted_id} user_id={payload['sub']} "
        f"type=target_parameters"
    )
    logger.info(f"Target session saved: id={result.inserted_id} user={payload['sub']}")
    return {"message": "saved"}