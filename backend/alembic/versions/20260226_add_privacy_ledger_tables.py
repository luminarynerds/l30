"""Add privacy ledger tables for data subject rights compliance.

Creates three tables to support privacy law compliance:
- consent_records: Immutable ledger of consent given/withdrawn
- data_sharing_logs: Tracks third-party data sharing events
- data_correction_logs: Edit trail for patron data corrections

Revision ID: 20260226_privacy_ledger
Revises: ff6c1d5e9b2a
Create Date: 2026-02-26 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '20260226_privacy_ledger'
down_revision: Union[str, None] = 'ff6c1d5e9b2a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


# Enum values for creation
CONSENT_TYPE_VALUES = (
    'ACCOUNT_CREATION', 'READING_HISTORY_TRACKING', 'EMAIL_NOTIFICATIONS',
    'SMS_NOTIFICATIONS', 'MARKETING_COMMUNICATIONS', 'DATA_ANALYTICS',
    'THIRD_PARTY_SHARING', 'PARENTAL_CONSENT', 'PHOTO_RELEASE',
    'EVENT_PHOTOGRAPHY', 'STAFF_ACCESS_TO_HISTORY',
)
CONSENT_METHOD_VALUES = (
    'WEB_FORM', 'IN_PERSON', 'EMAIL_CONFIRMATION', 'PHONE',
    'PAPER_FORM', 'API', 'IMPLICIT_ACCOUNT_CREATION',
)
CONSENT_STATUS_VALUES = ('GRANTED', 'WITHDRAWN', 'EXPIRED')
DATA_SHARING_PURPOSE_VALUES = (
    'LAW_ENFORCEMENT_REQUEST', 'INTERLIBRARY_LOAN', 'OVERDRIVE_SYNC',
    'PAYMENT_PROCESSING', 'EMAIL_DELIVERY', 'SMS_DELIVERY', 'ANALYTICS',
    'CONSORTIUM_SHARING', 'COLLECTION_AGENCY', 'INSURANCE_CLAIM',
    'LEGAL_COMPLIANCE',
)
CORRECTION_STATUS_VALUES = ('PENDING', 'APPROVED', 'APPLIED', 'REJECTED')


def upgrade() -> None:
    """Create privacy ledger tables and associated enums."""

    # Create PostgreSQL enums
    consenttype_enum = sa.Enum(
        *CONSENT_TYPE_VALUES, name='consenttype', create_type=False,
    )
    consentmethod_enum = sa.Enum(
        *CONSENT_METHOD_VALUES, name='consentmethod', create_type=False,
    )
    consentstatus_enum = sa.Enum(
        *CONSENT_STATUS_VALUES, name='consentstatus', create_type=False,
    )
    datasharingpurpose_enum = sa.Enum(
        *DATA_SHARING_PURPOSE_VALUES, name='datasharingpurpose', create_type=False,
    )
    correctionstatus_enum = sa.Enum(
        *CORRECTION_STATUS_VALUES, name='correctionstatus', create_type=False,
    )

    # Create enums first (PostgreSQL-specific)
    bind = op.get_bind()
    if bind.dialect.name == 'postgresql':
        consenttype_enum.create(bind, checkfirst=True)
        consentmethod_enum.create(bind, checkfirst=True)
        consentstatus_enum.create(bind, checkfirst=True)
        datasharingpurpose_enum.create(bind, checkfirst=True)
        correctionstatus_enum.create(bind, checkfirst=True)

    # ===== consent_records =====
    op.create_table(
        'consent_records',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('consent_type', consenttype_enum, nullable=False),
        sa.Column('status', consentstatus_enum, nullable=False),
        sa.Column('method', consentmethod_enum, nullable=False),
        sa.Column('policy_version', sa.String(50), nullable=True),
        sa.Column('ip_address', sa.String(45), nullable=True),
        sa.Column('user_agent', sa.String(500), nullable=True),
        sa.Column('details', sa.dialects.postgresql.JSON(), nullable=True),
        sa.Column('recorded_by_staff_id', sa.Integer(), nullable=True),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['recorded_by_staff_id'], ['users.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_consent_records_id', 'consent_records', ['id'])
    op.create_index('ix_consent_records_user_id', 'consent_records', ['user_id'])
    op.create_index('ix_consent_records_created_at', 'consent_records', ['created_at'])
    op.create_index('ix_consent_records_user_type', 'consent_records', ['user_id', 'consent_type'])
    op.create_index('ix_consent_records_user_status', 'consent_records', ['user_id', 'status'])

    # ===== data_sharing_logs =====
    op.create_table(
        'data_sharing_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('recipient_name', sa.String(255), nullable=False),
        sa.Column('recipient_type', sa.String(100), nullable=True),
        sa.Column('purpose', datasharingpurpose_enum, nullable=False),
        sa.Column('data_categories', sa.dialects.postgresql.JSON(), nullable=False),
        sa.Column('legal_basis', sa.String(255), nullable=True),
        sa.Column('reference_id', sa.String(255), nullable=True),
        sa.Column('reference_type', sa.String(100), nullable=True),
        sa.Column('patron_notified', sa.Boolean(), server_default='false', nullable=False),
        sa.Column('patron_notified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('shared_by_staff_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['shared_by_staff_id'], ['users.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_data_sharing_logs_id', 'data_sharing_logs', ['id'])
    op.create_index('ix_data_sharing_logs_user_id', 'data_sharing_logs', ['user_id'])
    op.create_index('ix_data_sharing_logs_created_at', 'data_sharing_logs', ['created_at'])
    op.create_index('ix_data_sharing_user_created', 'data_sharing_logs', ['user_id', 'created_at'])

    # ===== data_correction_logs =====
    op.create_table(
        'data_correction_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('field_name', sa.String(100), nullable=False),
        sa.Column('old_value', sa.Text(), nullable=True),
        sa.Column('new_value', sa.Text(), nullable=True),
        sa.Column('reason', sa.Text(), nullable=False),
        sa.Column('status', correctionstatus_enum, nullable=False, server_default='PENDING'),
        sa.Column('requested_by_user_id', sa.Integer(), nullable=True),
        sa.Column('processed_by_staff_id', sa.Integer(), nullable=True),
        sa.Column('processed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('staff_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['requested_by_user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['processed_by_staff_id'], ['users.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_data_correction_logs_id', 'data_correction_logs', ['id'])
    op.create_index('ix_data_correction_logs_user_id', 'data_correction_logs', ['user_id'])
    op.create_index('ix_data_correction_logs_created_at', 'data_correction_logs', ['created_at'])
    op.create_index('ix_data_correction_user_created', 'data_correction_logs', ['user_id', 'created_at'])
    op.create_index('ix_data_correction_status', 'data_correction_logs', ['status'])


def downgrade() -> None:
    """Drop privacy ledger tables and enums."""
    op.drop_table('data_correction_logs')
    op.drop_table('data_sharing_logs')
    op.drop_table('consent_records')

    # Drop enums (PostgreSQL only)
    bind = op.get_bind()
    if bind.dialect.name == 'postgresql':
        for enum_name in ('correctionstatus', 'datasharingpurpose',
                          'consentstatus', 'consentmethod', 'consenttype'):
            sa.Enum(name=enum_name).drop(bind, checkfirst=True)
