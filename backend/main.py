import time

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from utils.logger import logging  
logger = logging.getLogger("acenext")

from routers.auth import router as auth_router
from routers.session import router as session_router
from interview_mode.quesGeneration.router import router as questions_router
from interview_mode.audioTranscription.router import router as audio_router
from interview_mode.emotionAnalyzer.router import router as emotion_router
from interview_mode.evaluation.router import router as evaluation_router


app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Request/Response logging middleware ──────────────
@app.middleware("http")
async def log_requests(request: Request, call_next):
    start = time.perf_counter()
    logger.info(f"--> {request.method} {request.url.path}")
    try:
        response = await call_next(request)
    except Exception as exc:
        duration_ms = (time.perf_counter() - start) * 1000
        logger.error(
            f"!!! {request.method} {request.url.path} unhandled "
            f"{type(exc).__name__}: {exc} ({duration_ms:.1f}ms)"
        )
        raise
    duration_ms = (time.perf_counter() - start) * 1000
    log_level = logger.warning if response.status_code >= 400 else logger.info
    log_level(
        f"<-- {request.method} {request.url.path} "
        f"{response.status_code} ({duration_ms:.1f}ms)"
    )
    return response


app.include_router(auth_router)
app.include_router(session_router)
app.include_router(questions_router)
app.include_router(audio_router)
app.include_router(emotion_router)
app.include_router(evaluation_router)

