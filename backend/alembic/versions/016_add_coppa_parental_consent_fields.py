"""
Add COPPA parental consent fields to users table

Adds columns required for Children's Online Privacy Protection Act
compliance: parental consent tracking, parent/guardian contact info,
and consent verification tokens.

Revision ID: 016_add_coppa_parental_consent_fields
Revises: 015_add_knowledge_base_timestamps
Create Date: 2026-02-25
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '016_add_coppa_parental_consent_fields'
down_revision: Union[str, None] = '015_add_knowledge_base_timestamps'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Date of birth for age verification
    op.add_column('users', sa.Column(
        'date_of_birth', sa.Date(), nullable=True
    ))

    # Parent/guardian relationship (self-referential FK)
    op.add_column('users', sa.Column(
        'parent_guardian_id', sa.Integer(),
        sa.ForeignKey('users.id', ondelete='SET NULL'),
        nullable=True
    ))
    op.create_index('ix_users_parent_guardian_id', 'users', ['parent_guardian_id'])

    # Parental consent tracking
    op.add_column('users', sa.Column(
        'parental_consent_given', sa.Boolean(),
        server_default=sa.text('false'), nullable=False
    ))
    op.add_column('users', sa.Column(
        'parental_consent_date', sa.DateTime(timezone=True), nullable=True
    ))
    op.add_column('users', sa.Column(
        'parental_consent_method', sa.String(50), nullable=True
    ))

    # Parent/guardian contact information
    op.add_column('users', sa.Column(
        'parental_consent_email', sa.String(255), nullable=True
    ))
    op.add_column('users', sa.Column(
        'parent_guardian_name', sa.String(200), nullable=True
    ))

    # Consent verification token (for email-based consent flow)
    op.add_column('users', sa.Column(
        'parental_consent_token', sa.String(255), nullable=True
    ))
    op.create_index('ix_users_parental_consent_token', 'users', ['parental_consent_token'])
    op.add_column('users', sa.Column(
        'parental_consent_token_expires', sa.DateTime(timezone=True), nullable=True
    ))


def downgrade() -> None:
    op.drop_index('ix_users_parental_consent_token', table_name='users')
    op.drop_column('users', 'parental_consent_token_expires')
    op.drop_column('users', 'parental_consent_token')
    op.drop_column('users', 'parent_guardian_name')
    op.drop_column('users', 'parental_consent_email')
    op.drop_column('users', 'parental_consent_method')
    op.drop_column('users', 'parental_consent_date')
    op.drop_column('users', 'parental_consent_given')
    op.drop_index('ix_users_parent_guardian_id', table_name='users')
    op.drop_column('users', 'parent_guardian_id')
    op.drop_column('users', 'date_of_birth')
