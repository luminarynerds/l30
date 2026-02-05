"""Add comprehensive partner collaboration features

This migration adds support for partner collaboration features:
1. shared_events table - shared event calendar coordination
2. resource_sharing_requests table - resource sharing requests
3. co_sponsored_programs & program_sessions tables - program tracking
4. partner_contact_directory table - enhanced contact management
5. partnership_meetings table - meeting documentation
6. partnership_agreements & agreement_amendments tables - MOU tracking
7. joint_grant_opportunities table - grant tracking
8. partner_impact_reports & impact_metrics tables - impact reporting
9. partner_recognition table - recognition tracking
10. thank_you_messages table - appreciation messages

Revision ID: pc001
Revises: wrm001
Create Date: 2026-02-05 17:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'pc001'
down_revision: Union[str, None] = 'wrm001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create shared_events table
    op.create_table(
        'shared_events',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=300), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('event_type', sa.String(length=50), nullable=False),
        sa.Column('event_date', sa.Date(), nullable=False),
        sa.Column('start_time', sa.String(length=10), nullable=True),
        sa.Column('end_time', sa.String(length=10), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='planned'),
        sa.Column('is_public', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('location', sa.String(length=500), nullable=True),
        sa.Column('virtual_meeting_url', sa.String(length=500), nullable=True),
        sa.Column('organizing_partner_id', sa.Integer(), nullable=False),
        sa.Column('co_organizing_partner_ids', postgresql.ARRAY(sa.Integer()), nullable=False, server_default='{}'),
        sa.Column('expected_attendance', sa.Integer(), nullable=True),
        sa.Column('target_audience', sa.String(length=200), nullable=True),
        sa.Column('materials_needed', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('budget', sa.Float(), nullable=True),
        sa.Column('actual_attendance', sa.Integer(), nullable=True),
        sa.Column('outcomes', sa.Text(), nullable=True),
        sa.Column('lessons_learned', sa.Text(), nullable=True),
        sa.Column('follow_up_actions', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['organizing_partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_shared_events_date', 'shared_events', ['event_date'])
    op.create_index('ix_shared_events_status_date', 'shared_events', ['status', 'event_date'])
    op.create_index('ix_shared_events_partner', 'shared_events', ['organizing_partner_id'])

    # Create resource_sharing_requests table
    op.create_table(
        'resource_sharing_requests',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=300), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('resource_type', sa.String(length=50), nullable=False),
        sa.Column('requesting_partner_id', sa.Integer(), nullable=False),
        sa.Column('providing_partner_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='pending'),
        sa.Column('quantity', sa.Integer(), nullable=True),
        sa.Column('unit', sa.String(length=50), nullable=True),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('end_date', sa.Date(), nullable=True),
        sa.Column('specific_items', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('cost_estimate', sa.Float(), nullable=True),
        sa.Column('budget_approved', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('requester_user_id', sa.Integer(), nullable=True),
        sa.Column('contact_name', sa.String(length=200), nullable=True),
        sa.Column('contact_email', sa.String(length=255), nullable=True),
        sa.Column('contact_phone', sa.String(length=30), nullable=True),
        sa.Column('approval_notes', sa.Text(), nullable=True),
        sa.Column('approved_by_id', sa.Integer(), nullable=True),
        sa.Column('approved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('delivery_date', sa.Date(), nullable=True),
        sa.Column('return_date', sa.Date(), nullable=True),
        sa.Column('delivery_location', sa.String(length=500), nullable=True),
        sa.Column('completion_notes', sa.Text(), nullable=True),
        sa.Column('satisfaction_rating', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['requesting_partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['providing_partner_id'], ['outreach_partners.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['requester_user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['approved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_resource_requests_requesting_partner', 'resource_sharing_requests', ['requesting_partner_id'])
    op.create_index('ix_resource_requests_status', 'resource_sharing_requests', ['status'])
    op.create_index('ix_resource_requests_dates', 'resource_sharing_requests', ['start_date', 'end_date'])

    # Create co_sponsored_programs table
    op.create_table(
        'co_sponsored_programs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=300), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('program_type', sa.String(length=100), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='in_development'),
        sa.Column('lead_partner_id', sa.Integer(), nullable=False),
        sa.Column('co_sponsor_partner_ids', postgresql.ARRAY(sa.Integer()), nullable=False, server_default='{}'),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('end_date', sa.Date(), nullable=True),
        sa.Column('target_audience', sa.String(length=200), nullable=True),
        sa.Column('goals', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('expected_reach', sa.Integer(), nullable=True),
        sa.Column('total_budget', sa.Float(), nullable=True),
        sa.Column('library_contribution', sa.Float(), nullable=True),
        sa.Column('partner_contributions', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.Column('program_manager_id', sa.Integer(), nullable=True),
        sa.Column('partner_leads', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.Column('participants', sa.Integer(), nullable=True),
        sa.Column('completion_rate', sa.Float(), nullable=True),
        sa.Column('outcomes_achieved', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('impact_summary', sa.Text(), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['lead_partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['program_manager_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_co_sponsored_programs_lead_partner', 'co_sponsored_programs', ['lead_partner_id'])
    op.create_index('ix_co_sponsored_programs_status', 'co_sponsored_programs', ['status'])
    op.create_index('ix_co_sponsored_programs_dates', 'co_sponsored_programs', ['start_date', 'end_date'])

    # Create program_sessions table
    op.create_table(
        'program_sessions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('program_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=300), nullable=False),
        sa.Column('session_number', sa.Integer(), nullable=True),
        sa.Column('session_date', sa.Date(), nullable=False),
        sa.Column('start_time', sa.String(length=10), nullable=True),
        sa.Column('end_time', sa.String(length=10), nullable=True),
        sa.Column('location', sa.String(length=500), nullable=True),
        sa.Column('format', sa.String(length=50), nullable=True),
        sa.Column('virtual_url', sa.String(length=500), nullable=True),
        sa.Column('expected_attendance', sa.Integer(), nullable=True),
        sa.Column('actual_attendance', sa.Integer(), nullable=True),
        sa.Column('lead_facilitator_id', sa.Integer(), nullable=True),
        sa.Column('co_facilitators', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('session_notes', sa.Text(), nullable=True),
        sa.Column('outcomes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['program_id'], ['co_sponsored_programs.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['lead_facilitator_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_program_sessions_program_date', 'program_sessions', ['program_id', 'session_date'])

    # Create partner_contact_directory table
    op.create_table(
        'partner_contact_directory',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('first_name', sa.String(length=100), nullable=False),
        sa.Column('last_name', sa.String(length=100), nullable=False),
        sa.Column('title', sa.String(length=150), nullable=True),
        sa.Column('department', sa.String(length=150), nullable=True),
        sa.Column('email', sa.String(length=255), nullable=True),
        sa.Column('phone', sa.String(length=30), nullable=True),
        sa.Column('mobile', sa.String(length=30), nullable=True),
        sa.Column('fax', sa.String(length=30), nullable=True),
        sa.Column('expertise_areas', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('language_skills', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('preferred_contact_method', sa.String(length=50), nullable=True),
        sa.Column('best_time_to_contact', sa.String(length=100), nullable=True),
        sa.Column('receives_notifications', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('roles', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('is_primary', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_backup', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('last_contact_date', sa.Date(), nullable=True),
        sa.Column('address', sa.String(length=500), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_partner_directory_partner_name', 'partner_contact_directory', ['partner_id', 'last_name', 'first_name'])
    op.create_index('ix_partner_directory_email', 'partner_contact_directory', ['email'])

    # Create partnership_meetings table
    op.create_table(
        'partnership_meetings',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('meeting_type', sa.String(length=50), nullable=False),
        sa.Column('title', sa.String(length=300), nullable=False),
        sa.Column('meeting_date', sa.Date(), nullable=False),
        sa.Column('start_time', sa.String(length=10), nullable=True),
        sa.Column('end_time', sa.String(length=10), nullable=True),
        sa.Column('location', sa.String(length=500), nullable=True),
        sa.Column('format', sa.String(length=50), nullable=True),
        sa.Column('meeting_url', sa.String(length=500), nullable=True),
        sa.Column('attendees', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('library_attendees', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('agenda', sa.Text(), nullable=True),
        sa.Column('topics_discussed', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('decisions_made', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('meeting_notes', sa.Text(), nullable=False),
        sa.Column('next_steps', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('action_items', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('follow_up_date', sa.Date(), nullable=True),
        sa.Column('follow_up_notes', sa.Text(), nullable=True),
        sa.Column('attachments', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('recorded_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['recorded_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_partnership_meetings_partner_date', 'partnership_meetings', ['partner_id', 'meeting_date'])
    op.create_index('ix_partnership_meetings_type', 'partnership_meetings', ['meeting_type'])

    # Create partnership_agreements table
    op.create_table(
        'partnership_agreements',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('agreement_type', sa.String(length=100), nullable=False),
        sa.Column('title', sa.String(length=300), nullable=False),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='draft'),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('end_date', sa.Date(), nullable=True),
        sa.Column('renewal_date', sa.Date(), nullable=True),
        sa.Column('scope_of_work', sa.Text(), nullable=True),
        sa.Column('objectives', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('responsibilities', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.Column('financial_terms', sa.Text(), nullable=True),
        sa.Column('library_signatory', sa.String(length=200), nullable=True),
        sa.Column('partner_signatory', sa.String(length=200), nullable=True),
        sa.Column('document_url', sa.String(length=500), nullable=True),
        sa.Column('document_filename', sa.String(length=300), nullable=True),
        sa.Column('draft_created_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('submitted_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('signed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('approved_by_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['approved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_partnership_agreements_partner', 'partnership_agreements', ['partner_id'])
    op.create_index('ix_partnership_agreements_status', 'partnership_agreements', ['status'])
    op.create_index('ix_partnership_agreements_dates', 'partnership_agreements', ['start_date', 'end_date'])

    # Create agreement_amendments table
    op.create_table(
        'agreement_amendments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('agreement_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=300), nullable=False),
        sa.Column('amendment_number', sa.Integer(), nullable=True),
        sa.Column('changes_summary', sa.Text(), nullable=False),
        sa.Column('effective_date', sa.Date(), nullable=False),
        sa.Column('document_url', sa.String(length=500), nullable=True),
        sa.Column('approved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('approved_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['agreement_id'], ['partnership_agreements.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['approved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )

    # Create joint_grant_opportunities table
    op.create_table(
        'joint_grant_opportunities',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=300), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('funding_source', sa.String(length=300), nullable=False),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='identified'),
        sa.Column('partner_ids', postgresql.ARRAY(sa.Integer()), nullable=False, server_default='{}'),
        sa.Column('total_funding_available', sa.Float(), nullable=True),
        sa.Column('amount_requested', sa.Float(), nullable=True),
        sa.Column('library_requesting', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('grant_deadline', sa.Date(), nullable=True),
        sa.Column('notification_date', sa.Date(), nullable=True),
        sa.Column('project_start_date', sa.Date(), nullable=True),
        sa.Column('project_end_date', sa.Date(), nullable=True),
        sa.Column('project_description', sa.Text(), nullable=True),
        sa.Column('goals_and_outcomes', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('budget_details', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.Column('grant_lead_id', sa.Integer(), nullable=True),
        sa.Column('partner_leads', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.Column('awarded_amount', sa.Float(), nullable=True),
        sa.Column('award_date', sa.Date(), nullable=True),
        sa.Column('award_letter_url', sa.String(length=500), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('lessons_learned', sa.Text(), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['grant_lead_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_joint_grant_opportunities_status', 'joint_grant_opportunities', ['status'])
    op.create_index('ix_joint_grant_opportunities_deadline', 'joint_grant_opportunities', ['grant_deadline'])

    # Create partner_impact_reports table
    op.create_table(
        'partner_impact_reports',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('reporting_period_start', sa.Date(), nullable=False),
        sa.Column('reporting_period_end', sa.Date(), nullable=False),
        sa.Column('programs_delivered', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('program_sessions', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_participants', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('resources_shared_value', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('volunteer_hours', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('staff_hours_contributed', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('unique_people_served', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('underserved_population_served', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('outcomes_achieved', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('success_stories', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('impact_summary', sa.Text(), nullable=True),
        sa.Column('highlights', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('challenges_and_solutions', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('estimated_value_provided', sa.Float(), nullable=True),
        sa.Column('cost_savings_generated', sa.Float(), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('reviewed_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['reviewed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('partner_id', 'reporting_period_start', 'reporting_period_end', name='uq_impact_report_period')
    )
    op.create_index('ix_partner_impact_reports_partner', 'partner_impact_reports', ['partner_id'])
    op.create_index('ix_partner_impact_reports_period', 'partner_impact_reports', ['reporting_period_start', 'reporting_period_end'])

    # Create impact_metrics table
    op.create_table(
        'impact_metrics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('report_id', sa.Integer(), nullable=False),
        sa.Column('metric_type', sa.String(length=50), nullable=False),
        sa.Column('metric_name', sa.String(length=200), nullable=False),
        sa.Column('target_value', sa.Float(), nullable=True),
        sa.Column('actual_value', sa.Float(), nullable=False),
        sa.Column('unit', sa.String(length=50), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('data_source', sa.String(length=200), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.ForeignKeyConstraint(['report_id'], ['partner_impact_reports.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )

    # Create partner_recognition table
    op.create_table(
        'partner_recognition',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('recognition_type', sa.String(length=50), nullable=False),
        sa.Column('title', sa.String(length=300), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('recognition_date', sa.Date(), nullable=False),
        sa.Column('announcement_date', sa.Date(), nullable=True),
        sa.Column('reason', sa.Text(), nullable=False),
        sa.Column('accomplishments', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('presented_by', sa.String(length=200), nullable=True),
        sa.Column('presented_by_id', sa.Integer(), nullable=True),
        sa.Column('certificate_issued', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('certificate_url', sa.String(length=500), nullable=True),
        sa.Column('award_name', sa.String(length=300), nullable=True),
        sa.Column('featured_in', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('media_urls', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('attendees', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('outcome_notes', sa.Text(), nullable=True),
        sa.Column('photos_url', sa.String(length=500), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['presented_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_partner_recognition_partner', 'partner_recognition', ['partner_id'])
    op.create_index('ix_partner_recognition_date', 'partner_recognition', ['recognition_date'])
    op.create_index('ix_partner_recognition_type', 'partner_recognition', ['recognition_type'])

    # Create thank_you_messages table
    op.create_table(
        'thank_you_messages',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_id', sa.Integer(), nullable=False),
        sa.Column('contact_id', sa.Integer(), nullable=True),
        sa.Column('subject', sa.String(length=300), nullable=False),
        sa.Column('message_body', sa.Text(), nullable=False),
        sa.Column('message_type', sa.String(length=50), nullable=True),
        sa.Column('sent_date', sa.Date(), nullable=False),
        sa.Column('sent_by_id', sa.Integer(), nullable=True),
        sa.Column('sent_to_email', sa.String(length=255), nullable=True),
        sa.Column('sent_to_name', sa.String(length=200), nullable=True),
        sa.Column('reason', sa.Text(), nullable=True),
        sa.Column('acknowledgement_of', sa.String(length=500), nullable=True),
        sa.Column('received_confirmation', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('response_received', sa.DateTime(timezone=True), nullable=True),
        sa.Column('response_text', sa.Text(), nullable=True),
        sa.Column('requires_follow_up', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('follow_up_date', sa.Date(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['partner_id'], ['outreach_partners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['contact_id'], ['partner_contact_directory.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['sent_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_thank_you_messages_partner', 'thank_you_messages', ['partner_id'])
    op.create_index('ix_thank_you_messages_sent_date', 'thank_you_messages', ['sent_date'])


def downgrade() -> None:
    op.drop_index('ix_thank_you_messages_sent_date', table_name='thank_you_messages')
    op.drop_index('ix_thank_you_messages_partner', table_name='thank_you_messages')
    op.drop_table('thank_you_messages')
    op.drop_index('ix_partner_recognition_type', table_name='partner_recognition')
    op.drop_index('ix_partner_recognition_date', table_name='partner_recognition')
    op.drop_index('ix_partner_recognition_partner', table_name='partner_recognition')
    op.drop_table('partner_recognition')
    op.drop_table('impact_metrics')
    op.drop_index('ix_partner_impact_reports_period', table_name='partner_impact_reports')
    op.drop_index('ix_partner_impact_reports_partner', table_name='partner_impact_reports')
    op.drop_table('partner_impact_reports')
    op.drop_index('ix_joint_grant_opportunities_deadline', table_name='joint_grant_opportunities')
    op.drop_index('ix_joint_grant_opportunities_status', table_name='joint_grant_opportunities')
    op.drop_table('joint_grant_opportunities')
    op.drop_table('agreement_amendments')
    op.drop_index('ix_partnership_agreements_dates', table_name='partnership_agreements')
    op.drop_index('ix_partnership_agreements_status', table_name='partnership_agreements')
    op.drop_index('ix_partnership_agreements_partner', table_name='partnership_agreements')
    op.drop_table('partnership_agreements')
    op.drop_index('ix_partnership_meetings_type', table_name='partnership_meetings')
    op.drop_index('ix_partnership_meetings_partner_date', table_name='partnership_meetings')
    op.drop_table('partnership_meetings')
    op.drop_index('ix_partner_directory_email', table_name='partner_contact_directory')
    op.drop_index('ix_partner_directory_partner_name', table_name='partner_contact_directory')
    op.drop_table('partner_contact_directory')
    op.drop_index('ix_program_sessions_program_date', table_name='program_sessions')
    op.drop_table('program_sessions')
    op.drop_index('ix_co_sponsored_programs_dates', table_name='co_sponsored_programs')
    op.drop_index('ix_co_sponsored_programs_status', table_name='co_sponsored_programs')
    op.drop_index('ix_co_sponsored_programs_lead_partner', table_name='co_sponsored_programs')
    op.drop_table('co_sponsored_programs')
    op.drop_index('ix_resource_requests_dates', table_name='resource_sharing_requests')
    op.drop_index('ix_resource_requests_status', table_name='resource_sharing_requests')
    op.drop_index('ix_resource_requests_requesting_partner', table_name='resource_sharing_requests')
    op.drop_table('resource_sharing_requests')
    op.drop_index('ix_shared_events_partner', table_name='shared_events')
    op.drop_index('ix_shared_events_status_date', table_name='shared_events')
    op.drop_index('ix_shared_events_date', table_name='shared_events')
    op.drop_table('shared_events')
