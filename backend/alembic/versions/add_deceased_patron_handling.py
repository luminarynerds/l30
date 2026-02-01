"""Add deceased patron handling fields

This migration adds fields required for deceased patron lifecycle management:
- patron_status enum for account lifecycle (active, suspended, blocked, deceased)
- date_of_death for recording when patron passed
- deceased_marked_at/by for audit trail
- estate contact fields for follow-up on outstanding items/fines
- estate_followup_required flag for items requiring estate attention

Revision ID: add_deceased_patron_handling
Revises: add_patron_merge_audit
Create Date: 2026-02-01
"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'add_deceased_patron_handling'
down_revision = 'add_patron_merge_audit'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create the patronstatus enum type
    op.execute("CREATE TYPE patronstatus AS ENUM ('active', 'suspended', 'blocked', 'deceased')")

    # Add patron_status column with default 'active'
    op.add_column(
        'users',
        sa.Column(
            'patron_status',
            sa.Enum('active', 'suspended', 'blocked', 'deceased', name='patronstatus', create_type=False),
            nullable=False,
            server_default='active'
        )
    )

    # Add deceased handling fields
    op.add_column('users', sa.Column('date_of_death', sa.Date(), nullable=True))
    op.add_column('users', sa.Column('deceased_marked_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('users', sa.Column('deceased_marked_by_id', sa.Integer(), nullable=True))

    # Add estate contact fields
    op.add_column('users', sa.Column('estate_contact_name', sa.String(200), nullable=True))
    op.add_column('users', sa.Column('estate_contact_email', sa.String(255), nullable=True))
    op.add_column('users', sa.Column('estate_contact_phone', sa.String(20), nullable=True))

    # Add estate followup fields
    op.add_column(
        'users',
        sa.Column('estate_followup_required', sa.Boolean(), nullable=False, server_default='false')
    )
    op.add_column('users', sa.Column('estate_followup_notes', sa.Text(), nullable=True))

    # Create index for efficient queries on patron_status
    op.create_index('ix_users_patron_status', 'users', ['patron_status'])

    # Create partial index for deceased patrons requiring followup
    op.create_index(
        'ix_users_estate_followup',
        'users',
        ['estate_followup_required'],
        postgresql_where=sa.text("estate_followup_required = true")
    )


def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_users_estate_followup', table_name='users')
    op.drop_index('ix_users_patron_status', table_name='users')

    # Drop columns
    op.drop_column('users', 'estate_followup_notes')
    op.drop_column('users', 'estate_followup_required')
    op.drop_column('users', 'estate_contact_phone')
    op.drop_column('users', 'estate_contact_email')
    op.drop_column('users', 'estate_contact_name')
    op.drop_column('users', 'deceased_marked_by_id')
    op.drop_column('users', 'deceased_marked_at')
    op.drop_column('users', 'date_of_death')
    op.drop_column('users', 'patron_status')

    # Drop the enum type
    op.execute("DROP TYPE patronstatus")
