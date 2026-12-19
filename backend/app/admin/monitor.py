"""Record only route templates and counts. Never log request bodies or provider errors.

Usage and issues are collected in memory and written in one batch every few seconds,
so a busy interview doesn't cost an extra database write on every turn.
"""

import asyncio
import logging
from contextvars import ContextVar

from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.db import SessionLocal

FLUSH_EVERY_SECONDS = 5
ADMIN_ONLY_PATHS = ("/admin", "/community/", "/feedback", "/subscription", "/unsubscribe")
PRIVATE_PATHS = ("/admin", "/community", "/unsubscribe")

usage = ContextVar("usage", default=None)
_pending_usage: list[dict] = []
_pending_issues: list[dict] = []
log = logging.getLogger(__name__)


def record(provider, unit, amount=1):
    events = usage.get()
    if events is not None:
        events.append({"provider": provider, "unit": unit, "units": amount})


def _issue_categories(request, path: str, status: int) -> set[str]:
    if not (status >= 500 or (path and status >= 400 and status not in (401, 403, 404))):
        return set()
    categories = {"API"}
    if "/interviews" in path and status >= 500:
        categories.add("Failed interview")
    if status >= 500 and path.startswith(("/speech", "/voices")):
        categories.add("Speech")
    if failure := getattr(request.state, "failure", None):
        categories.add(failure)
    return categories


async def flush() -> None:
    """Write everything collected so far. Kept in memory for the next try if the database is down."""
    if not _pending_usage and not _pending_issues:
        return
    issues, events = _pending_issues[:], _pending_usage[:]
    try:
        async with SessionLocal() as db:
            if issues:
                await db.execute(
                    text(
                        "INSERT INTO acenext.issues(category,severity,message) VALUES(:category,:severity,:message)"
                    ),
                    issues,
                )
            if events:
                await db.execute(
                    text(
                        "INSERT INTO acenext.usage(provider,unit,units) VALUES(:provider,:unit,:units)"
                    ),
                    events,
                )
            await db.commit()
    except (SQLAlchemyError, OSError, TimeoutError):
        log.warning("Unable to persist request metrics")
        return
    del _pending_issues[: len(issues)]
    del _pending_usage[: len(events)]


async def flush_forever() -> None:
    while True:
        await asyncio.sleep(FLUSH_EVERY_SECONDS)
        await flush()


async def monitor(request, call_next):
    if not getattr(request.app.state, "admin_ready", True):
        if request.url.path == "/community":
            return JSONResponse(
                {
                    "announcements": [],
                    "questions": [],
                    "is_admin": False,
                    "subscribed": False,
                    "disabled": True,
                }
            )
        if request.url.path.startswith(ADMIN_ONLY_PATHS):
            return JSONResponse(
                {"detail": "Apply the admin migration and restart the API."}, status_code=503
            )
        return await call_next(request)

    events = []
    token = usage.set(events)
    status = 500
    try:
        response = await call_next(request)
        if request.url.path.startswith(PRIVATE_PATHS):
            response.headers["Cache-Control"] = "private, no-store"
            response.headers["Referrer-Policy"] = "no-referrer"
        status = response.status_code
        return response
    finally:
        usage.reset(token)
        path = getattr(request.scope.get("route"), "path", "")
        severity = "high" if status >= 500 else "medium"
        for category in _issue_categories(request, path, status):
            _pending_issues.append(
                {
                    "category": category,
                    "severity": severity,
                    "message": f"{request.method} {path} ({status})",
                }
            )
        _pending_usage.extend(events)
