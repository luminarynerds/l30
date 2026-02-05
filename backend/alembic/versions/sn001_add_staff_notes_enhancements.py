"""Add staff notes enhancements: templates, preferences, audit trail

Revision ID: sn001
Revises: ps001_add_patron_segmentation_tables
Create Date: 2026-02-04 14:00:00.000000

This migration adds:
1. NotePriority enum and priority field to PatronNote
2. Branch visibility controls to PatronNote
3. NoteAudit table for audit trail tracking
4. NoteTemplate table for quick note creation
5. PatronPreference table for patron preferences (large print, fragile items, etc.)
6. is_fragile and handling_instructions fields to ItemCopy
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic
revision = 'sn001'
down_revision = 'ps001_add_patron_segmentation_tables'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create NotePriority enum type
    notepriority_enum = postgresql.ENUM('low', 'normal', 'high', 'urgent', name='notepriority')
    notepriority_enum.create(op.get_bind(), checkfirst=True)

    # Add columns to patron_notes table
    op.add_column('patron_notes', sa.Column(
        'priority',
        sa.Enum('low', 'normal', 'high', 'urgent', name='notepriority'),
        server_default='normal',
        nullable=False
    ))
    op.add_column('patron_notes', sa.Column(
        'is_branch_shared',
        sa.Boolean(),
        server_default=False,
        nullable=False
    ))
    op.add_column('patron_notes', sa.Column(
        'visible_to_branch_ids',
        sa.String(500),
        nullable=True
    ))

    # Create note_audits table
    op.create_table(
        'note_audits',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('note_id', sa.Integer(), nullable=False),
        sa.Column('action', sa.String(50), nullable=False),
        sa.Column('changed_by_id', sa.Integer(), nullable=True),
        sa.Column('previous_content', sa.Text(), nullable=True),
        sa.Column('new_content', sa.Text(), nullable=True),
        sa.Column('previous_priority', sa.String(20), nullable=True),
        sa.Column('new_priority', sa.String(20), nullable=True),
        sa.Column('previous_category', sa.String(50), nullable=True),
        sa.Column('new_category', sa.String(50), nullable=True),
        sa.Column('change_reason', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['note_id'], ['patron_notes.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['changed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_note_audits_changed_by_id'), 'note_audits', ['changed_by_id'])
    op.create_index(op.f('ix_note_audits_note_id'), 'note_audits', ['note_id'])

    # Create note_templates table
    op.create_table(
        'note_templates',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('content_template', sa.Text(), nullable=False),
        sa.Column('category', sa.Enum('general', 'accommodation_needs', 'incident', 'follow_up', 'patron_preference', 'other', name='notecategory'), server_default='general', nullable=False),
        sa.Column('priority', sa.Enum('low', 'normal', 'high', 'urgent', name='notepriority'), server_default='normal', nullable=False),
        sa.Column('usage_count', sa.Integer(), server_default='0', nullable=False),
        sa.Column('last_used_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_active', sa.Boolean(), server_default=True, nullable=False),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_note_templates_category'), 'note_templates', ['category'])

    # Create patron_preferences table
    op.create_table(
        'patron_preferences',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=False),
        sa.Column('prefers_large_print', sa.Boolean(), server_default=False, nullable=False),
        sa.Column('prefers_audio_format', sa.Boolean(), server_default=False, nullable=False),
        sa.Column('prefers_braille', sa.Boolean(), server_default=False, nullable=False),
        sa.Column('handle_fragile_items_with_care', sa.Boolean(), server_default=False, nullable=False),
        sa.Column('limited_mobility_assistance_needed', sa.Boolean(), server_default=False, nullable=False),
        sa.Column('needs_extra_time_checkout', sa.Boolean(), server_default=False, nullable=False),
        sa.Column('preference_notes', sa.Text(), nullable=True),
        sa.Column('set_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['set_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('patron_id')
    )
    op.create_index(op.f('ix_patron_preferences_patron_id'), 'patron_preferences', ['patron_id'])

    # Add columns to item_copies table
    op.add_column('item_copies', sa.Column(
        'is_fragile',
        sa.Boolean(),
        server_default=False,
        nullable=False
    ))
    op.add_column('item_copies', sa.Column(
        'handling_instructions',
        sa.Text(),
        nullable=True
    ))

    # Add index for priority in patron_notes for quick filtering
    op.create_index(op.f('ix_patron_notes_priority'), 'patron_notes', ['priority'])


def downgrade() -> None:
    # Drop indexes
    op.drop_index(op.f('ix_patron_notes_priority'), table_name='patron_notes')

    # Remove columns from item_copies
    op.drop_column('item_copies', 'handling_instructions')
    op.drop_column('item_copies', 'is_fragile')

    # Drop patron_preferences table
    op.drop_index(op.f('ix_patron_preferences_patron_id'), table_name='patron_preferences')
    op.drop_table('patron_preferences')

    # Drop note_templates table
    op.drop_index(op.f('ix_note_templates_category'), table_name='note_templates')
    op.drop_table('note_templates')

    # Drop note_audits table
    op.drop_index(op.f('ix_note_audits_changed_by_id'), table_name='note_audits')
    op.drop_index(op.f('ix_note_audits_note_id'), table_name='note_audits')
    op.drop_table('note_audits')

    # Remove columns from patron_notes
    op.drop_column('patron_notes', 'visible_to_branch_ids')
    op.drop_column('patron_notes', 'is_branch_shared')
    op.drop_column('patron_notes', 'priority')

    # Drop enum types
    notepriority_enum = postgresql.ENUM('low', 'normal', 'high', 'urgent', name='notepriority')
    notepriority_enum.drop(op.get_bind(), checkfirst=True)
