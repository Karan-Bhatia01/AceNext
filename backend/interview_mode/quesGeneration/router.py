from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from bson import ObjectId

from database.database import sessions_collection
from database.auth import decode_token
from .generator import generate_questions

router = APIRouter()
security = HTTPBearer()

class QuestionContext(BaseModel):
    session_id: str
    role: str
    company: str
    experience: str
    skills: str
    jd: str
    resume: str

@router.post("/interview/generate-questions")
async def get_questions(
    data: QuestionContext,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    payload = decode_token(credentials.credentials)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid token")

    questions = generate_questions(data.dict(exclude={"session_id"}))
    if not questions:
        raise HTTPException(status_code=500, detail="Failed to generate questions")

    # Persist questions so /interview/evaluate can read them later
    sessions_collection.update_one(
        {"_id": ObjectId(data.session_id), "user_id": payload["sub"]},
        {"$set": {"generated_questions": questions}}
    )

    return {"questions": questions}