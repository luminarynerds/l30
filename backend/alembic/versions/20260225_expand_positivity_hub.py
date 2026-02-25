"""
Expand positivity hub with advocacy, patron submissions, and moderation.

Merges all current heads, then adds columns to positivity_entries:
- flagged_for_advocacy, flagged_by_id, flagged_at (advocacy pipeline)
- source, patron_name, patron_email (patron submissions)
- moderation_status, moderated_by_id, moderated_at, moderation_note (moderation)
- Makes user_id nullable for patron submissions

Revision ID: 20260225_expand_positivity_hub
Revises: 015_add_knowledge_base_timestamps, 099_pto_comprehensive_system,
         20260225_smart_hold_shelf, 20260225_attendance, 20260225_purchase_requests
Create Date: 2026-02-25 18:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '20260225_expand_positivity_hub'
down_revision: Union[str, Sequence[str]] = (
    '015_add_knowledge_base_timestamps',
    '099_pto_comprehensive_system',
    '20260225_smart_hold_shelf',
    '20260225_attendance',
    '20260225_purchase_requests',
)
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('positivity_entries', sa.Column('flagged_for_advocacy', sa.Boolean(), server_default=sa.text('false'), nullable=False))
    op.add_column('positivity_entries', sa.Column('flagged_by_id', sa.Integer(), nullable=True))
    op.add_column('positivity_entries', sa.Column('flagged_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('positivity_entries', sa.Column('source', sa.String(20), server_default='staff', nullable=False))
    op.add_column('positivity_entries', sa.Column('patron_name', sa.String(255), nullable=True))
    op.add_column('positivity_entries', sa.Column('patron_email', sa.String(255), nullable=True))
    op.add_column('positivity_entries', sa.Column('moderation_status', sa.String(20), server_default='approved', nullable=False))
    op.add_column('positivity_entries', sa.Column('moderated_by_id', sa.Integer(), nullable=True))
    op.add_column('positivity_entries', sa.Column('moderated_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('positivity_entries', sa.Column('moderation_note', sa.Text(), nullable=True))
    op.alter_column('positivity_entries', 'user_id', existing_type=sa.Integer(), nullable=True)
    op.create_foreign_key('fk_positivity_flagged_by', 'positivity_entries', 'users', ['flagged_by_id'], ['id'], ondelete='SET NULL')
    op.create_foreign_key('fk_positivity_moderated_by', 'positivity_entries', 'users', ['moderated_by_id'], ['id'], ondelete='SET NULL')
    op.create_index('ix_positivity_entries_flagged', 'positivity_entries', ['flagged_for_advocacy'])
    op.create_index('ix_positivity_entries_source', 'positivity_entries', ['source'])
    op.create_index('ix_positivity_entries_moderation', 'positivity_entries', ['moderation_status'])


def downgrade() -> None:
    op.drop_index('ix_positivity_entries_moderation', table_name='positivity_entries')
    op.drop_index('ix_positivity_entries_source', table_name='positivity_entries')
    op.drop_index('ix_positivity_entries_flagged', table_name='positivity_entries')
    op.drop_constraint('fk_positivity_moderated_by', 'positivity_entries', type_='foreignkey')
    op.drop_constraint('fk_positivity_flagged_by', 'positivity_entries', type_='foreignkey')
    op.alter_column('positivity_entries', 'user_id', existing_type=sa.Integer(), nullable=False)
    op.drop_column('positivity_entries', 'moderation_note')
    op.drop_column('positivity_entries', 'moderated_at')
    op.drop_column('positivity_entries', 'moderated_by_id')
    op.drop_column('positivity_entries', 'moderation_status')
    op.drop_column('positivity_entries', 'patron_email')
    op.drop_column('positivity_entries', 'patron_name')
    op.drop_column('positivity_entries', 'source')
    op.drop_column('positivity_entries', 'flagged_at')
    op.drop_column('positivity_entries', 'flagged_by_id')
    op.drop_column('positivity_entries', 'flagged_for_advocacy')
