"""Add content flagging tables for AI-powered review analysis.

Revision ID: cf001
Revises: rv001
Create Date: 2026-02-01

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'cf001'
down_revision = 'add_content_flagging_tables'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Create content flagging tables."""

    # Create enum types for PostgreSQL
    flagtype_enum = postgresql.ENUM(
        'SPAM', 'HATE_SPEECH', 'EXCESSIVE_CAPS', 'SUSPICIOUS_PATTERN',
        'OFF_TOPIC', 'DUPLICATE', 'INAPPROPRIATE',
        name='flagtype',
        create_type=False
    )
    flagtype_enum.create(op.get_bind(), checkfirst=True)

    flagstatus_enum = postgresql.ENUM(
        'PENDING', 'RESOLVED', 'FALSE_POSITIVE', 'FALSE_NEGATIVE',
        name='flagstatus',
        create_type=False
    )
    flagstatus_enum.create(op.get_bind(), checkfirst=True)

    # Create content_flags table
    op.create_table(
        'content_flags',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('review_id', sa.Integer(), nullable=False),
        sa.Column('review_type', sa.String(50), nullable=False),
        sa.Column('flag_type', sa.Enum('SPAM', 'HATE_SPEECH', 'EXCESSIVE_CAPS', 'SUSPICIOUS_PATTERN', 'OFF_TOPIC', 'DUPLICATE', 'INAPPROPRIATE', name='flagtype', create_type=False), nullable=False),
        sa.Column('confidence_score', sa.Integer(), nullable=False),
        sa.Column('analysis_details', sa.JSON(), nullable=False),
        sa.Column('status', sa.Enum('PENDING', 'RESOLVED', 'FALSE_POSITIVE', 'FALSE_NEGATIVE', name='flagstatus', create_type=False), nullable=False, server_default='PENDING'),
        sa.Column('resolved_by', sa.String(255), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolution_notes', sa.Text(), nullable=True),
        sa.Column('is_correct_flag', sa.Boolean(), nullable=True),
        sa.Column('staff_feedback', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now(), nullable=True),
        sa.CheckConstraint('confidence_score >= 0 AND confidence_score <= 100', name='check_confidence_score_range'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_review_flag', 'content_flags', ['review_id', 'flag_type'])
    op.create_index('idx_status_created', 'content_flags', ['status', 'created_at'])
    op.create_index(op.f('ix_content_flags_confidence_score'), 'content_flags', ['confidence_score'])
    op.create_index(op.f('ix_content_flags_flag_type'), 'content_flags', ['flag_type'])
    op.create_index(op.f('ix_content_flags_review_id'), 'content_flags', ['review_id'])
    op.create_index(op.f('ix_content_flags_review_type'), 'content_flags', ['review_type'])
    op.create_index(op.f('ix_content_flags_status'), 'content_flags', ['status'])

    # Create flag_analysis_results table
    op.create_table(
        'flag_analysis_results',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('content_flag_id', sa.Integer(), nullable=False),
        sa.Column('flag_category', sa.Enum('SPAM', 'HATE_SPEECH', 'EXCESSIVE_CAPS', 'SUSPICIOUS_PATTERN', 'OFF_TOPIC', 'DUPLICATE', 'INAPPROPRIATE', name='flagtype', create_type=False), nullable=False),
        sa.Column('category_score', sa.Integer(), nullable=False),
        sa.Column('evidence', sa.JSON(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.CheckConstraint('category_score >= 0 AND category_score <= 100', name='check_category_score_range'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_flag_analysis_results_content_flag_id'), 'flag_analysis_results', ['content_flag_id'])
    op.create_index(op.f('ix_flag_analysis_results_flag_category'), 'flag_analysis_results', ['flag_category'])

    # Create flag_statistics table
    op.create_table(
        'flag_statistics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('total_flags_created', sa.Integer(), server_default='0'),
        sa.Column('spam_flags', sa.Integer(), server_default='0'),
        sa.Column('hate_speech_flags', sa.Integer(), server_default='0'),
        sa.Column('caps_flags', sa.Integer(), server_default='0'),
        sa.Column('pattern_flags', sa.Integer(), server_default='0'),
        sa.Column('off_topic_flags', sa.Integer(), server_default='0'),
        sa.Column('duplicate_flags', sa.Integer(), server_default='0'),
        sa.Column('inappropriate_flags', sa.Integer(), server_default='0'),
        sa.Column('flags_resolved', sa.Integer(), server_default='0'),
        sa.Column('false_positives', sa.Integer(), server_default='0'),
        sa.Column('false_negatives', sa.Integer(), server_default='0'),
        sa.Column('avg_confidence_score', sa.Float(), nullable=True),
        sa.Column('high_confidence_flags', sa.Integer(), server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('date', name='uq_flag_statistics_date')
    )
    op.create_index(op.f('ix_flag_statistics_date'), 'flag_statistics', ['date'])


def downgrade() -> None:
    """Drop content flagging tables."""

    op.drop_index(op.f('ix_flag_statistics_date'), table_name='flag_statistics')
    op.drop_table('flag_statistics')

    op.drop_index(op.f('ix_flag_analysis_results_flag_category'), table_name='flag_analysis_results')
    op.drop_index(op.f('ix_flag_analysis_results_content_flag_id'), table_name='flag_analysis_results')
    op.drop_table('flag_analysis_results')

    op.drop_index('idx_status_created', table_name='content_flags')
    op.drop_index('idx_review_flag', table_name='content_flags')
    op.drop_index(op.f('ix_content_flags_status'), table_name='content_flags')
    op.drop_index(op.f('ix_content_flags_review_type'), table_name='content_flags')
    op.drop_index(op.f('ix_content_flags_review_id'), table_name='content_flags')
    op.drop_index(op.f('ix_content_flags_flag_type'), table_name='content_flags')
    op.drop_index(op.f('ix_content_flags_confidence_score'), table_name='content_flags')
    op.drop_table('content_flags')

    # Drop enum types
    sa.Enum(name='flagstatus').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='flagtype').drop(op.get_bind(), checkfirst=True)
