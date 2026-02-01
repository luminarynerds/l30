"""add_content_flagging_tables

Revision ID: add_content_flagging_tables
Revises: add_event_review_moderation
Create Date: 2026-02-01

Creates tables for AI-powered content flagging system:
- content_flags: Stores flagged content with confidence scores
- flag_analysis_results: Detailed analysis results per category
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'add_content_flagging_tables'
down_revision: Union[str, None] = 'add_event_review_moderation'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create FlagType enum
    op.execute("""
        CREATE TYPE flagtype AS ENUM (
            'SPAM',
            'HATE_SPEECH',
            'EXCESSIVE_CAPS',
            'SUSPICIOUS_PATTERN',
            'OFF_TOPIC',
            'DUPLICATE'
        )
    """)

    # Create FlagStatus enum
    op.execute("""
        CREATE TYPE flagstatus AS ENUM (
            'PENDING',
            'RESOLVED',
            'FALSE_POSITIVE',
            'FALSE_NEGATIVE'
        )
    """)

    # Create content_flags table
    op.create_table(
        'content_flags',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('review_id', sa.Integer(), nullable=False),
        sa.Column('review_type', sa.String(50), nullable=False),
        sa.Column('flag_type', sa.Enum('SPAM', 'HATE_SPEECH', 'EXCESSIVE_CAPS',
                                        'SUSPICIOUS_PATTERN', 'OFF_TOPIC', 'DUPLICATE',
                                        name='flagtype'), nullable=False),
        sa.Column('confidence_score', sa.Integer(), nullable=False),
        sa.Column('analysis_details', sa.JSON(), nullable=True),
        sa.Column('status', sa.Enum('PENDING', 'RESOLVED', 'FALSE_POSITIVE',
                                     'FALSE_NEGATIVE', name='flagstatus'),
                 nullable=False, server_default='PENDING'),
        sa.Column('resolved_by', sa.String(255), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolution_notes', sa.Text(), nullable=True),
        sa.Column('is_correct_flag', sa.Boolean(), nullable=True),
        sa.Column('staff_feedback', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.CheckConstraint('confidence_score >= 0 AND confidence_score <= 100',
                          name='check_confidence_score_range'),
        sa.CheckConstraint('review_type IN (\'event_review\', \'indie_review\', \'cannabis_review\', \'other\')',
                          name='check_review_type_valid'),
    )

    # Create indexes on content_flags
    op.create_index('ix_content_flags_review_id', 'content_flags', ['review_id'])
    op.create_index('ix_content_flags_review_type', 'content_flags', ['review_type'])
    op.create_index('ix_content_flags_flag_type', 'content_flags', ['flag_type'])
    op.create_index('ix_content_flags_confidence_score', 'content_flags', ['confidence_score'])
    op.create_index('ix_content_flags_status', 'content_flags', ['status'])
    op.create_index('ix_content_flags_resolved_by', 'content_flags', ['resolved_by'])
    op.create_index('ix_content_flags_created_at', 'content_flags', ['created_at'])

    # Create flag_analysis_results table
    op.create_table(
        'flag_analysis_results',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('content_flag_id', sa.Integer(), nullable=False),
        sa.Column('flag_category', sa.Enum('SPAM', 'HATE_SPEECH', 'EXCESSIVE_CAPS',
                                            'SUSPICIOUS_PATTERN', 'OFF_TOPIC', 'DUPLICATE',
                                            name='flagtype'), nullable=False),
        sa.Column('category_score', sa.Integer(), nullable=False),
        sa.Column('evidence', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['content_flag_id'], ['content_flags.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.CheckConstraint('category_score >= 0 AND category_score <= 100',
                          name='check_category_score_range'),
    )

    # Create indexes on flag_analysis_results
    op.create_index('ix_flag_analysis_results_content_flag_id', 'flag_analysis_results',
                   ['content_flag_id'])
    op.create_index('ix_flag_analysis_results_flag_category', 'flag_analysis_results',
                   ['flag_category'])


def downgrade() -> None:
    # Drop indexes on flag_analysis_results
    op.drop_index('ix_flag_analysis_results_flag_category', 'flag_analysis_results')
    op.drop_index('ix_flag_analysis_results_content_flag_id', 'flag_analysis_results')

    # Drop flag_analysis_results table
    op.drop_table('flag_analysis_results')

    # Drop indexes on content_flags
    op.drop_index('ix_content_flags_created_at', 'content_flags')
    op.drop_index('ix_content_flags_resolved_by', 'content_flags')
    op.drop_index('ix_content_flags_status', 'content_flags')
    op.drop_index('ix_content_flags_confidence_score', 'content_flags')
    op.drop_index('ix_content_flags_flag_type', 'content_flags')
    op.drop_index('ix_content_flags_review_type', 'content_flags')
    op.drop_index('ix_content_flags_review_id', 'content_flags')

    # Drop content_flags table
    op.drop_table('content_flags')

    # Drop enums
    op.execute("DROP TYPE flagstatus")
    op.execute("DROP TYPE flagtype")
