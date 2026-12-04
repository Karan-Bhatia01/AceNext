import asyncio
from logging.config import fileConfig

from alembic import context
from sqlalchemy.ext.asyncio import create_async_engine

from app.core.config import get_settings
from app.core.db import async_url
from app.core.models import Base

if context.config.config_file_name:
    fileConfig(context.config.config_file_name)


def run_migrations(connection) -> None:
    context.configure(connection=connection, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()


async def main() -> None:
    # Migrations go through the session pooler (port 5432), which supports everything Alembic does.
    engine = create_async_engine(async_url(get_settings().migration_database_url))
    async with engine.connect() as connection:
        await connection.run_sync(run_migrations)
    await engine.dispose()


asyncio.run(main())
