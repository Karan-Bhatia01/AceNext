"""Calls to Supabase's Storage and Auth admin APIs, made with the secret key (server only)."""

from uuid import UUID

import httpx

from app.core.config import get_settings

_http: httpx.AsyncClient | None = None


def _client() -> httpx.AsyncClient:
    global _http
    if _http is None or _http.is_closed:
        settings = get_settings()
        _http = httpx.AsyncClient(
            base_url=settings.supabase_url,
            headers={"apikey": settings.supabase_secret_key},
            timeout=30,
        )
    return _http


async def close_client() -> None:
    if _http is not None and not _http.is_closed:
        await _http.aclose()


async def upload_file(bucket: str, path: str, data: bytes, content_type: str) -> None:
    response = await _client().post(
        f"/storage/v1/object/{bucket}/{path}",
        content=data,
        headers={"content-type": content_type},
    )
    response.raise_for_status()


async def download_file(bucket: str, path: str) -> bytes:
    response = await _client().get(f"/storage/v1/object/{bucket}/{path}")
    response.raise_for_status()
    return response.content


async def delete_files(bucket: str, paths: list[str]) -> None:
    if not paths:
        return
    response = await _client().request(
        "DELETE", f"/storage/v1/object/{bucket}", json={"prefixes": paths}
    )
    response.raise_for_status()


async def delete_auth_user(user_id: UUID) -> None:
    response = await _client().delete(f"/auth/v1/admin/users/{user_id}")
    if response.status_code != 404:  # already gone is fine
        response.raise_for_status()
