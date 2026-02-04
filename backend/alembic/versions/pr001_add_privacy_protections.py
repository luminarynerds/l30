"""Add comprehensive patron privacy protections (GDPR/CCPA/COPPA compliant)

Revision ID: pr001_add_privacy_protections
Revises: v1_add_external_resources
Create Date: 2026-02-04 14:30:00.000000

This migration adds:
1. SensitivityLevel enum for catalog items
2. sensitivity_level column to catalog_items table
3. discreet_receipts column to users table
4. allow_staff_access_to_history column to users table
5. notification_frequency column to users table
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'pr001_add_privacy_protections'
down_revision = 'v1_add_external_resources'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create SensitivityLevel enum type
    sensitivitylevel_enum = postgresql.ENUM(
        'public', 'sensitive', 'confidential',
        name='sensitivitylevel'
    )
    sensitivitylevel_enum.create(op.get_bind(), checkfirst=True)

    # Add sensitivity_level column to catalog_items
    op.add_column(
        'catalog_items',
        sa.Column(
            'sensitivity_level',
            sa.Enum('public', 'sensitive', 'confidential', name='sensitivitylevel'),
            nullable=False,
            server_default='public'
        )
    )

    # Add privacy-related columns to users table
    op.add_column(
        'users',
        sa.Column('discreet_receipts', sa.Boolean(), nullable=False, server_default=sa.true())
    )

    op.add_column(
        'users',
        sa.Column('allow_staff_access_to_history', sa.Boolean(), nullable=False, server_default=sa.false())
    )

    op.add_column(
        'users',
        sa.Column('notification_frequency', sa.String(20), nullable=False, server_default='instant')
    )


def downgrade() -> None:
    # Remove columns from users table
    op.drop_column('users', 'notification_frequency')
    op.drop_column('users', 'allow_staff_access_to_history')
    op.drop_column('users', 'discreet_receipts')

    # Remove sensitivity_level column from catalog_items
    op.drop_column('catalog_items', 'sensitivity_level')

    # Drop enum type
    op.execute("DROP TYPE IF EXISTS sensitivitylevel")
