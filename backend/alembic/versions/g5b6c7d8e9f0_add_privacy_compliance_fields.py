"""Add privacy compliance fields (COPPA/GDPR)

Revision ID: g5b6c7d8e9f0
Revises: f4a5b6c7d8e9
Create Date: 2026-01-27 12:00:00.000000

This migration adds fields required for privacy compliance:
- COPPA: Age verification and parental consent for minors
- GDPR: Account deletion request tracking
"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'g5b6c7d8e9f0'
down_revision = 'f4a5b6c7d8e9'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # COPPA compliance fields
    op.add_column('users', sa.Column('date_of_birth', sa.Date(), nullable=True))
    op.add_column('users', sa.Column(
        'parent_guardian_id',
        sa.Integer(),
        sa.ForeignKey('users.id', ondelete='SET NULL'),
        nullable=True
    ))
    op.add_column('users', sa.Column(
        'parental_consent_given',
        sa.Boolean(),
        nullable=False,
        server_default='false'
    ))
    op.add_column('users', sa.Column(
        'parental_consent_date',
        sa.DateTime(timezone=True),
        nullable=True
    ))
    op.add_column('users', sa.Column(
        'parental_consent_email',
        sa.String(255),
        nullable=True
    ))
    op.add_column('users', sa.Column(
        'parental_consent_token',
        sa.String(255),
        nullable=True
    ))
    op.add_column('users', sa.Column(
        'parental_consent_token_expires',
        sa.DateTime(timezone=True),
        nullable=True
    ))

    # GDPR compliance fields
    op.add_column('users', sa.Column(
        'deletion_requested_at',
        sa.DateTime(timezone=True),
        nullable=True
    ))
    op.add_column('users', sa.Column(
        'deletion_scheduled_for',
        sa.DateTime(timezone=True),
        nullable=True
    ))

    # Create indexes for lookup efficiency
    op.create_index(
        'ix_users_parent_guardian_id',
        'users',
        ['parent_guardian_id']
    )
    op.create_index(
        'ix_users_parental_consent_token',
        'users',
        ['parental_consent_token']
    )
    op.create_index(
        'ix_users_deletion_scheduled_for',
        'users',
        ['deletion_scheduled_for'],
        postgresql_where=sa.text('deletion_scheduled_for IS NOT NULL')
    )


def downgrade() -> None:
    # Remove indexes
    op.drop_index('ix_users_deletion_scheduled_for', table_name='users')
    op.drop_index('ix_users_parental_consent_token', table_name='users')
    op.drop_index('ix_users_parent_guardian_id', table_name='users')

    # Remove GDPR fields
    op.drop_column('users', 'deletion_scheduled_for')
    op.drop_column('users', 'deletion_requested_at')

    # Remove COPPA fields
    op.drop_column('users', 'parental_consent_token_expires')
    op.drop_column('users', 'parental_consent_token')
    op.drop_column('users', 'parental_consent_email')
    op.drop_column('users', 'parental_consent_date')
    op.drop_column('users', 'parental_consent_given')
    op.drop_column('users', 'parent_guardian_id')
    op.drop_column('users', 'date_of_birth')
