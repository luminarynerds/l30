"""
Add legal collections table for scenario-based content bundles

This migration creates the legal_collections table to support Phase 1 expansion
of legal resources. Collections bundle related forms, guides, clinics, and
providers into guided journeys for specific legal situations.

Revision ID: legal002
Revises: legal001
Create Date: 2026-02-04
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision: str = 'legal002'
down_revision: Union[str, None] = 'legal001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create legal_collections table."""
    op.create_table(
        'legal_collections',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(300), nullable=False, index=True),
        sa.Column('slug', sa.String(150), nullable=False, unique=True, index=True),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('situation', sa.String(100), nullable=False, index=True),
        sa.Column('guide_ids', JSONB(), nullable=False, server_default='[]'),
        sa.Column('form_ids', JSONB(), nullable=False, server_default='[]'),
        sa.Column('clinic_ids', JSONB(), nullable=False, server_default='[]'),
        sa.Column('provider_ids', JSONB(), nullable=False, server_default='[]'),
        sa.Column('glossary_term_ids', JSONB(), nullable=False, server_default='[]'),
        sa.Column('estimated_time_minutes', sa.Integer(), nullable=True),
        sa.Column('complexity_level', sa.String(50), nullable=True),
        sa.Column('success_outcomes', JSONB(), nullable=False, server_default='[]'),
        sa.Column('reading_level', sa.String(50), nullable=False, server_default='college'),
        sa.Column('step_by_step_summary', JSONB(), nullable=False, server_default='[]'),
        sa.Column('icon', sa.String(50), nullable=True),
        sa.Column('color_code', sa.String(20), nullable=True),
        sa.Column('available_languages', JSONB(), nullable=False, server_default='[]'),
        sa.Column('view_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('click_through_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('completion_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('helpful_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('unhelpful_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('is_published', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_featured', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('display_order', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id')
    )

    # Create indices
    op.create_index('ix_legal_collection_situation', 'legal_collections', ['situation'])
    op.create_index('ix_legal_collection_featured', 'legal_collections', ['is_featured', 'display_order'])
    op.create_index('ix_legal_collection_published', 'legal_collections', ['is_published'])


def downgrade() -> None:
    """Drop legal_collections table."""
    op.drop_index('ix_legal_collection_published', 'legal_collections')
    op.drop_index('ix_legal_collection_featured', 'legal_collections')
    op.drop_index('ix_legal_collection_situation', 'legal_collections')
    op.drop_table('legal_collections')
