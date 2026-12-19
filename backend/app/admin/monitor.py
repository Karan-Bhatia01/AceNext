"""Record only route templates and counts. Never log request bodies or provider errors."""

import logging
from contextvars import ContextVar

from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.db import SessionLocal

usage = ContextVar("usage", default=None)


def record(provider, unit, amount=1):
    events = usage.get()
    if events is not None:
        events.append({"provider": provider, "unit": unit, "units": amount})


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
        if request.url.path.startswith(
            ("/admin", "/community/", "/feedback", "/subscription", "/unsubscribe")
        ):
            return JSONResponse(
                {"detail": "Apply the admin migration and restart the API."}, status_code=503
            )
        return await call_next(request)
    events = []
    token = usage.set(events)
    status = 500
    try:
        response = await call_next(request)
        if request.url.path.startswith(("/admin", "/community", "/unsubscribe")):
            response.headers["Cache-Control"] = "private, no-store"
            response.headers["Referrer-Policy"] = "no-referrer"
        status = response.status_code
        return response
    finally:
        usage.reset(token)
        path = getattr(request.scope.get("route"), "path", "")
        categories = []
        if status >= 500 or (path and status >= 400 and status not in (401, 403, 404)):
            categories.append("API")
            if "/interviews" in path and status >= 500:
                categories.append("Failed interview")
            if status >= 500 and path.startswith(("/speech", "/voices")):
                categories.append("Speech")
            if category := getattr(request.state, "failure", None):
                categories.append(category)
        if categories or events:
            try:
                async with SessionLocal() as db:
                    for category in set(categories):
                        await db.execute(
                            text("""INSERT INTO acenext.issues(category,severity,message)
                         VALUES(:category,:severity,:message)"""),
                            {
                                "category": category,
                                "severity": "high" if status >= 500 else "medium",
                                "message": f"{request.method} {path} ({status})",
                            },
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
                logging.getLogger(__name__).warning("Unable to persist request metrics")
