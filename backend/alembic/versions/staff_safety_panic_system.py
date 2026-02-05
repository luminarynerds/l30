"""
Add comprehensive staff safety and panic system

Creates tables for:
- Panic alerts with confidentiality protections
- Staff incident reporting with good-faith protections
- Retaliation prevention policies
- Anonymous incident pattern tracking
- Staff protection measures
- Support resources
- Data retention policies

This implements complete staff protection features as specified in the panic system requirements.

Revision ID: staff_safety_001
Revises: manga_cataloging_efficiency
Create Date: 2026-02-05
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'staff_safety_001'
down_revision: Union[str, None] = 'manga_cataloging_efficiency'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enum types for staff safety
    panic_alert_status_enum = postgresql.ENUM(
        'activated', 'acknowledged', 'responded', 'resolved', 'false_alarm',
        name='panic_alert_status_enum',
        create_type=True
    )
    panic_alert_status_enum.create(op.get_bind(), checkfirst=True)

    incident_type_enum = postgresql.ENUM(
        'threat', 'harassment', 'assault', 'discrimination', 'theft',
        'unsafe_conditions', 'retaliation', 'other',
        name='incident_type_enum',
        create_type=True
    )
    incident_type_enum.create(op.get_bind(), checkfirst=True)

    incident_severity_enum = postgresql.ENUM(
        'low', 'medium', 'high', 'critical',
        name='incident_severity_enum',
        create_type=True
    )
    incident_severity_enum.create(op.get_bind(), checkfirst=True)

    incident_status_enum = postgresql.ENUM(
        'reported', 'under_review', 'action_taken', 'closed', 'escalated',
        name='incident_status_enum',
        create_type=True
    )
    incident_status_enum.create(op.get_bind(), checkfirst=True)

    anonymity_level_enum = postgresql.ENUM(
        'identified', 'semi_anonymous', 'fully_anonymous',
        name='anonymity_level_enum',
        create_type=True
    )
    anonymity_level_enum.create(op.get_bind(), checkfirst=True)

    # Create panic_alerts table
    op.create_table(
        'panic_alerts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('staff_id', sa.Integer(), nullable=False),
        sa.Column('activated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('location', sa.String(200), nullable=True),
        sa.Column('status', panic_alert_status_enum, server_default='activated', nullable=False),
        sa.Column('responder_id', sa.Integer(), nullable=True),
        sa.Column('acknowledged_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('responded_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('response_notes', sa.Text(), nullable=True),
        sa.Column('union_notified', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('union_notified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('data_retention_expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_deleted', sa.Boolean(), nullable=False, server_default='false'),
        sa.ForeignKeyConstraint(['staff_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['responder_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_panic_alerts_staff_id', 'panic_alerts', ['staff_id'])
    op.create_index('ix_panic_alerts_status', 'panic_alerts', ['status'])

    # Create staff_incident_reports table
    op.create_table(
        'staff_incident_reports',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('reporting_staff_id', sa.Integer(), nullable=False),
        sa.Column('incident_type', incident_type_enum, nullable=False),
        sa.Column('incident_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('incident_location', sa.String(200), nullable=True),
        sa.Column('severity', incident_severity_enum, server_default='medium', nullable=False),
        sa.Column('status', incident_status_enum, server_default='reported', nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('witness_ids', postgresql.JSON(), nullable=True),
        sa.Column('anonymity_level', anonymity_level_enum, server_default='identified', nullable=False),
        sa.Column('is_good_faith', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('good_faith_reason', sa.String(500), nullable=True),
        sa.Column('management_response', sa.Text(), nullable=True),
        sa.Column('management_response_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('responded_by_id', sa.Integer(), nullable=True),
        sa.Column('accessed_by_ids', postgresql.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now(), nullable=True),
        sa.Column('union_notified', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('union_notified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('data_retention_expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_deleted', sa.Boolean(), nullable=False, server_default='false'),
        sa.ForeignKeyConstraint(['reporting_staff_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['responded_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_staff_incident_reports_reporting_staff_id', 'staff_incident_reports', ['reporting_staff_id'])
    op.create_index('ix_staff_incident_reports_incident_type', 'staff_incident_reports', ['incident_type'])
    op.create_index('ix_staff_incident_reports_status', 'staff_incident_reports', ['status'])

    # Create anonymous_incident_patterns table
    op.create_table(
        'anonymous_incident_patterns',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('incident_type', incident_type_enum, nullable=False),
        sa.Column('location', sa.String(200), nullable=True),
        sa.Column('date_start', sa.DateTime(timezone=True), nullable=False),
        sa.Column('date_end', sa.DateTime(timezone=True), nullable=False),
        sa.Column('report_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('average_severity', sa.String(50), nullable=True),
        sa.Column('pattern_summary', sa.Text(), nullable=True),
        sa.Column('recommended_actions', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_anonymous_incident_patterns_incident_type', 'anonymous_incident_patterns', ['incident_type'])
    op.create_index('ix_anonymous_incident_patterns_location', 'anonymous_incident_patterns', ['location'])

    # Create retaliation_prevention_policies table
    op.create_table(
        'retaliation_prevention_policies',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False, unique=True),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('policy_type', sa.String(100), nullable=False),
        sa.Column('effective_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('key_provisions', postgresql.JSON(), nullable=True),
        sa.Column('applicable_to_roles', postgresql.JSON(), nullable=True),
        sa.Column('violation_consequences', sa.Text(), nullable=True),
        sa.Column('union_agreement_reference', sa.String(500), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now(), nullable=True),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )

    # Create staff_protection_measures table
    op.create_table(
        'staff_protection_measures',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('staff_id', sa.Integer(), nullable=False),
        sa.Column('measure_type', sa.String(100), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('incident_report_id', sa.Integer(), nullable=True),
        sa.Column('effective_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('expected_end_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('effectiveness_notes', sa.Text(), nullable=True),
        sa.Column('review_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('approved_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now(), nullable=True),
        sa.ForeignKeyConstraint(['staff_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['incident_report_id'], ['staff_incident_reports.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['approved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_staff_protection_measures_staff_id', 'staff_protection_measures', ['staff_id'])

    # Create staff_support_resources table
    op.create_table(
        'staff_support_resources',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('resource_type', sa.String(100), nullable=False),
        sa.Column('phone', sa.String(20), nullable=True),
        sa.Column('email', sa.String(255), nullable=True),
        sa.Column('website', sa.String(500), nullable=True),
        sa.Column('text_number', sa.String(20), nullable=True),
        sa.Column('hours', sa.String(500), nullable=True),
        sa.Column('is_available_24_7', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_anonymous', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('is_union_resource', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )

    # Create data_retention_policies table
    op.create_table(
        'data_retention_policies',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False, unique=True),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('data_type', sa.String(100), nullable=False),
        sa.Column('retention_years', sa.Integer(), nullable=False, server_default='3'),
        sa.Column('retention_description', sa.String(500), nullable=True),
        sa.Column('deletion_method', sa.String(100), nullable=False, server_default='soft_delete'),
        sa.Column('has_legal_hold_exception', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('has_union_agreement_exception', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('effective_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now(), nullable=True),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )


def downgrade() -> None:
    # Drop tables in reverse order of creation
    op.drop_table('data_retention_policies')
    op.drop_table('staff_support_resources')
    op.drop_table('staff_protection_measures')
    op.drop_table('retaliation_prevention_policies')
    op.drop_table('anonymous_incident_patterns')
    op.drop_table('staff_incident_reports')
    op.drop_table('panic_alerts')

    # Drop enum types
    op.execute('DROP TYPE IF EXISTS panic_alert_status_enum')
    op.execute('DROP TYPE IF EXISTS incident_type_enum')
    op.execute('DROP TYPE IF EXISTS incident_severity_enum')
    op.execute('DROP TYPE IF EXISTS incident_status_enum')
    op.execute('DROP TYPE IF EXISTS anonymity_level_enum')
