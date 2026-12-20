import asyncio
from contextlib import asynccontextmanager

from fastapi import APIRouter, Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.accounts.router import router as accounts_router
from app.admin import community, content, mail, operations
from app.admin.common import require_admin
from app.admin.monitor import flush, flush_forever, monitor
from app.core import health, supabase_api
from app.core.config import get_settings
from app.core.db import engine
from app.core.llm import LLMError
from app.interviews.router import router as interviews_router
from app.jobs.router import router as jobs_router
from app.reports.router import router as reports_router
from app.resumes.parser import ResumeFileError
from app.resumes.router import router as resumes_router
from app.speech.router import router as speech_router
from app.speech.service import SpeechServiceError
from app.speech.service import close_client as close_speech_client


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Keep older installations usable until the admin migration is applied.
    async with engine.connect() as conn:
        _app.state.admin_ready = await conn.scalar(
            text("SELECT to_regnamespace('acenext') IS NOT NULL")
        )
    flusher = asyncio.create_task(flush_forever())
    yield
    flusher.cancel()
    await flush()
    await close_speech_client()
    await supabase_api.close_client()
    await engine.dispose()


app = FastAPI(title="AceNext API", lifespan=lifespan)

app.middleware("http")(monitor)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[get_settings().frontend_origin],
    allow_methods=["*"],
    allow_headers=["*"],
)

admin = APIRouter(prefix="/admin", dependencies=[Depends(require_admin)], tags=["admin"])


@admin.get("/access")
async def access():
    return {"admin": True}


for module in (content, operations, mail):
    admin.include_router(module.router)
app.include_router(admin)
app.include_router(community.router)
app.include_router(health.router)
app.include_router(accounts_router)
app.include_router(resumes_router)
app.include_router(jobs_router)
app.include_router(interviews_router)
app.include_router(reports_router)
app.include_router(speech_router)


@app.exception_handler(ResumeFileError)
async def bad_resume_file(_request: Request, exc: ResumeFileError) -> JSONResponse:
    _request.state.failure = "Resume parsing"
    return JSONResponse(status_code=422, content={"detail": str(exc)})


@app.exception_handler(LLMError)
@app.exception_handler(SpeechServiceError)
async def provider_unavailable(_request: Request, exc: Exception) -> JSONResponse:
    _request.state.failure = "AI" if isinstance(exc, LLMError) else "Speech"
    return JSONResponse(status_code=502, content={"detail": str(exc)})
