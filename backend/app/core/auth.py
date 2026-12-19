import asyncio
from time import monotonic
from typing import Annotated
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import text
from sqlalchemy.dialects.postgresql import insert

from app.core.config import get_settings
from app.core.db import SessionDep
from app.core.models import Profile

bearer = HTTPBearer(auto_error=False)

# Supabase signs login tokens with a private key and publishes the public keys here.
# The list is kept for an hour; a token signed with a new key triggers a fresh download at once.
JWKS_CACHE_SECONDS = 3600
jwks_client = jwt.PyJWKClient(
    f"{get_settings().supabase_url}/auth/v1/.well-known/jwks.json", lifespan=JWKS_CACHE_SECONDS
)


# Whether each user is suspended, remembered briefly so normal requests skip a database query.
# Suspending someone clears their entry, so it takes effect at once on this server.
SUSPENSION_CACHE_SECONDS = 30
_suspensions: dict[UUID, tuple[bool, float]] = {}


async def is_suspended(session, user_id: UUID) -> bool:
    cached = _suspensions.get(user_id)
    if cached and monotonic() - cached[1] < SUSPENSION_CACHE_SECONDS:
        return cached[0]
    suspended = bool(
        await session.scalar(
            text("SELECT suspended FROM acenext.accounts WHERE id=:id"), {"id": user_id}
        )
    )
    _suspensions[user_id] = (suspended, monotonic())
    return suspended


def forget_suspension(user_id: UUID) -> None:
    _suspensions.pop(user_id, None)


def verify_token(token: str) -> dict:
    """Check a Supabase access token's signature, expiry and audience, and return its claims."""
    signing_key = jwks_client.get_signing_key_from_jwt(token)
    # leeway: allow 30s of clock difference between this machine and Supabase's servers.
    return jwt.decode(
        token, signing_key.key, algorithms=["ES256"], audience="authenticated", leeway=30
    )


async def get_current_user(
    request: Request,
    session: SessionDep,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> Profile:
    if credentials is None:
        raise HTTPException(status_code=401, detail="Not signed in")

    try:
        # Fetching the public keys is a blocking call, so it runs off the event loop.
        claims = await asyncio.to_thread(verify_token, credentials.credentials)
    except jwt.PyJWTError as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired session") from exc

    user_id = UUID(claims["sub"])
    if getattr(request.app.state, "admin_ready", True) and await is_suspended(session, user_id):
        raise HTTPException(403, "Your account is suspended. Contact support.")
    profile = await session.get(Profile, user_id)
    if profile is None:
        # First request from this user: create their profile. "Do nothing" on conflict
        # covers two first requests arriving at the same time.
        await session.execute(
            insert(Profile)
            .values(id=user_id, email=claims.get("email", ""))
            .on_conflict_do_nothing()
        )
        await session.commit()
        profile = await session.get(Profile, user_id)
    return profile


CurrentUser = Annotated[Profile, Depends(get_current_user)]
