from collections.abc import AsyncIterator
from typing import Annotated
from uuid import UUID, uuid4

from fastapi import Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import get_settings


def async_url(url: str) -> str:
    """Supabase gives a plain postgresql:// URL; SQLAlchemy needs to be told to use asyncpg."""
    return url.replace("postgresql://", "postgresql+asyncpg://", 1)


def connection_options(url: str) -> dict:
    """
    Use Supabase's session pooler (port 5432): it keeps prepared statements, so each query is one
    network round trip. The transaction pooler (port 6543) can't, so statement caching has to be
    switched off there, which roughly triples the cost of every query.
    """
    if ":6543/" not in url:
        return {}
    return {
        "statement_cache_size": 0,
        "prepared_statement_cache_size": 0,
        "prepared_statement_name_func": lambda: f"__asyncpg_{uuid4()}__",
    }


engine = create_async_engine(
    async_url(get_settings().database_url),
    pool_pre_ping=True,
    connect_args=connection_options(get_settings().database_url),
)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)


async def get_session() -> AsyncIterator[AsyncSession]:
    async with SessionLocal() as session:
        yield session


SessionDep = Annotated[AsyncSession, Depends(get_session)]


async def get_owned[T](session: AsyncSession, model: type[T], item_id: UUID, user_id: UUID) -> T:
    """Load a row that belongs to the user. Someone else's row looks the same as a missing one."""
    item = await session.get(model, item_id)
    if item is None or item.user_id != user_id:
        raise HTTPException(status_code=404, detail="Not found")
    return item
