"""lock down alembic version table

Alembic's own bookkeeping table lives in the public schema too, so Supabase's public API could
read or change it. Row Level Security with no policies closes that, like every other table.

Revision ID: 3c9f5ab14153
Revises: f60feb380e26
Create Date: 2026-12-04

"""
from typing import Sequence, Union

from alembic import op

# revision identifiers, used by Alembic.
revision: str = '3c9f5ab14153'
down_revision: Union[str, Sequence[str], None] = 'f60feb380e26'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("alter table alembic_version enable row level security")


def downgrade() -> None:
    op.execute("alter table alembic_version disable row level security")
