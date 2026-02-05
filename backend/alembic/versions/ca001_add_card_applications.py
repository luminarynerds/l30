"""
Add library card applications table

Revision ID: ca001_add_card_applications
Revises: 00_000_merge_all_branches_consolidate
Create Date: 2026-02-03

Adds tables for library card application workflow:
- library_card_applications: Applications for library cards requiring staff approval
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'ca001_add_card_applications'
down_revision: Union[str, None] = '00_000_merge_all_branches_consolidate'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enum type for card application status
    op.execute("""
        CREATE TYPE cardapplicationstatus AS ENUM (
            'pending', 'under_review', 'approved', 'denied'
        )
    """)

    # Create library_card_applications table
    op.create_table(
        'library_card_applications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('first_name', sa.String(100), nullable=False),
        sa.Column('last_name', sa.String(100), nullable=False),
        sa.Column('email', sa.String(255), nullable=False),
        sa.Column('phone', sa.String(20), nullable=True),
        sa.Column('date_of_birth', sa.DateTime(timezone=True), nullable=True),
        sa.Column('address_line1', sa.String(200), nullable=False),
        sa.Column('address_line2', sa.String(200), nullable=True),
        sa.Column('city', sa.String(100), nullable=False),
        sa.Column('state', sa.String(50), nullable=False),
        sa.Column('zip_code', sa.String(20), nullable=False),
        sa.Column('id_type', sa.String(50), nullable=True),
        sa.Column('id_number_last4', sa.String(4), nullable=True),
        sa.Column('status', sa.Enum('pending', 'under_review', 'approved', 'denied', name='cardapplicationstatus', create_type=False), nullable=False, server_default='pending'),
        sa.Column('submitted_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('reviewed_by_id', sa.Integer(), nullable=True),
        sa.Column('reviewed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('review_notes', sa.Text(), nullable=True),
        sa.Column('denial_reason', sa.Text(), nullable=True),
        sa.Column('assigned_card_number', sa.String(50), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['reviewed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.UniqueConstraint('assigned_card_number', name='uq_card_applications_assigned_card_number')
    )

    # Create indexes
    op.create_index('ix_card_applications_id', 'library_card_applications', ['id'])
    op.create_index('ix_card_applications_user_id', 'library_card_applications', ['user_id'])
    op.create_index('ix_card_applications_email', 'library_card_applications', ['email'])
    op.create_index('ix_card_applications_status_submitted', 'library_card_applications', ['status', 'submitted_at'])
    op.create_index('ix_card_applications_email_status', 'library_card_applications', ['email', 'status'])
    op.create_index('ix_card_applications_assigned_card', 'library_card_applications', ['assigned_card_number'])


def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_card_applications_assigned_card', table_name='library_card_applications')
    op.drop_index('ix_card_applications_email_status', table_name='library_card_applications')
    op.drop_index('ix_card_applications_status_submitted', table_name='library_card_applications')
    op.drop_index('ix_card_applications_email', table_name='library_card_applications')
    op.drop_index('ix_card_applications_user_id', table_name='library_card_applications')
    op.drop_index('ix_card_applications_id', table_name='library_card_applications')

    # Drop table
    op.drop_table('library_card_applications')

    # Drop enum
    op.execute("DROP TYPE cardapplicationstatus")
