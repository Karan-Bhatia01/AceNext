"""interview session and turns

Revision ID: 431be797462a
Revises: b79696388579
Create Date: 2026-12-04 13:12:34.579572

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '431be797462a'
down_revision: Union[str, Sequence[str], None] = 'b79696388579'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table('turns',
    sa.Column('id', sa.Uuid(), nullable=False),
    sa.Column('interview_id', sa.Uuid(), nullable=False),
    sa.Column('seq', sa.Integer(), nullable=False),
    sa.Column('speaker', sa.String(length=12), nullable=False),
    sa.Column('kind', sa.String(length=16), nullable=False),
    sa.Column('question_index', sa.Integer(), nullable=False),
    sa.Column('text', sa.Text(), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['interview_id'], ['interviews.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('interview_id', 'seq')
    )
    op.create_index(op.f('ix_turns_interview_id'), 'turns', ['interview_id'], unique=False)
    op.add_column('interviews', sa.Column('plan', postgresql.JSONB(astext_type=sa.Text()), nullable=True))
    op.add_column('interviews', sa.Column('started_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('interviews', sa.Column('ended_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('interviews', sa.Column('voice_characters_used', sa.Integer(), server_default='0', nullable=False))
    op.execute("alter table turns enable row level security")


def downgrade() -> None:
    op.drop_column('interviews', 'voice_characters_used')
    op.drop_column('interviews', 'ended_at')
    op.drop_column('interviews', 'started_at')
    op.drop_column('interviews', 'plan')
    op.drop_index(op.f('ix_turns_interview_id'), table_name='turns')
    op.drop_table('turns')
