"""turn metrics and reports

Revision ID: f60feb380e26
Revises: 431be797462a
Create Date: 2026-12-04

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = 'f60feb380e26'
down_revision: Union[str, Sequence[str], None] = '431be797462a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table('reports',
    sa.Column('id', sa.Uuid(), nullable=False),
    sa.Column('interview_id', sa.Uuid(), nullable=False),
    sa.Column('content', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['interview_id'], ['interviews.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('interview_id')
    )
    op.add_column('turns', sa.Column('metrics', postgresql.JSONB(astext_type=sa.Text()), nullable=True))
    op.execute("alter table reports enable row level security")


def downgrade() -> None:
    op.drop_column('turns', 'metrics')
    op.drop_table('reports')
