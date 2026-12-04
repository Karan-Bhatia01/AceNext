from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.accounts.router import router as accounts_router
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
    yield
    await close_speech_client()
    await supabase_api.close_client()
    await engine.dispose()


app = FastAPI(title="AceNext API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[get_settings().frontend_origin],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(accounts_router)
app.include_router(resumes_router)
app.include_router(jobs_router)
app.include_router(interviews_router)
app.include_router(reports_router)
app.include_router(speech_router)


@app.exception_handler(ResumeFileError)
async def bad_resume_file(_request: Request, exc: ResumeFileError) -> JSONResponse:
    return JSONResponse(status_code=422, content={"detail": str(exc)})


@app.exception_handler(LLMError)
@app.exception_handler(SpeechServiceError)
async def provider_unavailable(_request: Request, exc: Exception) -> JSONResponse:
    return JSONResponse(status_code=502, content={"detail": str(exc)})
