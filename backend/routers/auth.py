import logging

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from bson import ObjectId

from models.models import SignupModel, LoginModel
from database.database import users_collection
from database.auth import hash_password, verify_password, create_token, decode_token

logger = logging.getLogger("acenext.auth")

router = APIRouter(prefix="/auth", tags=["auth"])
security = HTTPBearer()


# ── Signup ──────────────────────────────────────────
@router.post("/signup")
async def signup(data: SignupModel):
    logger.info(f"Signup attempt: {data.email}")

    if data.password != data.confirm_password:
        logger.warning(f"Signup rejected (password mismatch): {data.email}")
        raise HTTPException(status_code=400, detail="Passwords do not match")

    existing = users_collection.find_one({"email": data.email})
    if existing:
        logger.warning(f"Signup rejected (email already registered): {data.email}")
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed = hash_password(data.password)
    result = users_collection.insert_one({"email": data.email, "password": hashed})
    logger.info(f"DB INSERT users -> _id={result.inserted_id} email={data.email}")

    token = create_token({"sub": str(result.inserted_id), "email": data.email})
    logger.info(f"Signup success: {data.email} (id={result.inserted_id})")
    return {"id": str(result.inserted_id), "email": data.email, "token": token}


# ── Login ────────────────────────────────────────────
@router.post("/login")
async def login(data: LoginModel):
    logger.info(f"Login attempt: {data.email}")

    user = users_collection.find_one({"email": data.email})
    if not user or not verify_password(data.password, user["password"]):
        logger.warning(f"Login failed (invalid credentials): {data.email}")
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_token({"sub": str(user["_id"]), "email": data.email})
    logger.info(f"Login success: {data.email} (id={user['_id']})")
    return {"id": str(user["_id"]), "email": data.email, "token": token}


# ── Me ───────────────────────────────────────────────
@router.get("/me")
async def get_me(credentials: HTTPAuthorizationCredentials = Depends(security)):
    payload = decode_token(credentials.credentials)
    if not payload:
        logger.warning("GET /auth/me rejected (invalid token)")
        raise HTTPException(status_code=401, detail="Invalid token")

    user = users_collection.find_one({"_id": ObjectId(payload["sub"])})
    if not user:
        logger.warning(f"GET /auth/me - user not found: id={payload['sub']}")
        raise HTTPException(status_code=404, detail="User not found")

    logger.info(f"Profile fetched: {user['email']} (id={user['_id']})")
    return {"id": str(user["_id"]), "email": user["email"]}