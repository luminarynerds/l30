"""
Add legal resource center tables

This migration creates comprehensive tables for self-service legal resources:

1. Legal Topics - Hierarchical taxonomy of legal subjects
2. Legal Forms - Self-service court forms with metadata
3. Legal Form Packets - Bundles of related forms
4. Legal Guides - Step-by-step instructions
5. Legal Service Providers - Legal aid directory
6. Legal Clinics - Free legal clinic scheduling
7. Court Locations - Court information center
8. Form Finder Wizard - Guided questionnaire system
9. Legal Glossary - Plain language definitions
10. Deadline Calculator - Response deadline tools
11. Know Your Rights - Situational guides
12. Emergency Resources - Crisis hotlines
13. Fee Waiver Eligibility - Income-based fee waiver info
14. Expungement Eligibility - Record clearing eligibility
15. Content Feedback - User feedback system
16. Usage Statistics - Anonymized analytics

Revision ID: legal001
Revises: od001
Create Date: 2026-01-29
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import ARRAY, JSONB

revision: str = 'legal001'
down_revision: Union[str, None] = '_001_reconciliation_mark_applied'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create legal resource center tables."""

    # Create enums
    op.execute("""
        CREATE TYPE formdifficulty AS ENUM (
            'easy', 'moderate', 'complex', 'requires_attorney'
        )
    """)

    op.execute("""
        CREATE TYPE formstatus AS ENUM (
            'active', 'superseded', 'archived', 'draft'
        )
    """)

    op.execute("""
        CREATE TYPE guidereadinglevel AS ENUM (
            'elementary', 'middle_school', 'high_school', 'college'
        )
    """)

    op.execute("""
        CREATE TYPE providertype AS ENUM (
            'legal_aid', 'pro_bono', 'law_school_clinic', 'bar_association',
            'court_self_help', 'nonprofit', 'sliding_scale', 'hotline', 'online_service'
        )
    """)

    op.execute("""
        CREATE TYPE clinicstatus AS ENUM (
            'scheduled', 'registration_open', 'registration_closed',
            'in_progress', 'completed', 'cancelled'
        )
    """)

    op.execute("""
        CREATE TYPE legal_registrationstatus AS ENUM (
            'pending', 'confirmed', 'waitlisted', 'cancelled', 'no_show', 'attended'
        )
    """)

    op.execute("""
        CREATE TYPE courttype AS ENUM (
            'superior', 'district', 'municipal', 'small_claims', 'family',
            'juvenile', 'probate', 'traffic', 'federal_district',
            'federal_bankruptcy', 'appeals'
        )
    """)

    op.execute("""
        CREATE TYPE formcompletionstatus AS ENUM (
            'in_progress', 'completed', 'abandoned'
        )
    """)

    op.execute("""
        CREATE TYPE wizardsessionstatus AS ENUM (
            'in_progress', 'completed', 'abandoned', 'referred_to_help'
        )
    """)

    op.execute("""
        CREATE TYPE emergencyresourcetype AS ENUM (
            'hotline', 'shelter', 'crisis_center', 'emergency_filing', 'police'
        )
    """)

    op.execute("""
        CREATE TYPE feedbacktype AS ENUM (
            'helpful', 'not_helpful', 'outdated', 'broken_link',
            'suggestion', 'content_request'
        )
    """)

    op.execute("""
        CREATE TYPE deadlinetype AS ENUM (
            'response', 'appeal', 'filing', 'statute_of_limitations',
            'motion', 'discovery'
        )
    """)

    # Legal Topics (hierarchical taxonomy)
    op.create_table(
        'legal_topics',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('slug', sa.String(100), nullable=False, unique=True),
        sa.Column('description', sa.Text()),
        sa.Column('parent_id', sa.Integer(), sa.ForeignKey('legal_topics.id', ondelete='SET NULL')),
        sa.Column('display_order', sa.Integer(), default=0),
        sa.Column('icon', sa.String(100)),
        sa.Column('color', sa.String(7)),
        sa.Column('is_active', sa.Boolean(), nullable=False, default=True),
        sa.Column('is_featured', sa.Boolean(), default=False),
        sa.Column('keywords', ARRAY(sa.String()), default=[]),
        sa.Column('meta_description', sa.String(300)),
        sa.Column('related_resources', JSONB(), default=[]),
        sa.Column('view_count', sa.Integer(), default=0),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True)),
        sa.Column('created_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL')),
    )
    op.create_index('ix_legal_topics_slug', 'legal_topics', ['slug'])
    op.create_index('ix_legal_topics_parent_order', 'legal_topics', ['parent_id', 'display_order'])

    # Legal Forms
    op.create_table(
        'legal_forms',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('form_number', sa.String(100)),
        sa.Column('topic_id', sa.Integer(), sa.ForeignKey('legal_topics.id', ondelete='SET NULL')),
        sa.Column('category', sa.String(100)),
        sa.Column('subcategory', sa.String(100)),
        sa.Column('jurisdiction', sa.String(100), nullable=False),
        sa.Column('jurisdiction_code', sa.String(20)),
        sa.Column('court_type', sa.String(50)),
        sa.Column('court_name', sa.String(200)),
        sa.Column('description', sa.Text()),
        sa.Column('when_to_use', sa.Text()),
        sa.Column('who_should_use', sa.Text()),
        sa.Column('plain_language_title', sa.String(300)),
        sa.Column('form_url', sa.String(500)),
        sa.Column('instructions_url', sa.String(500)),
        sa.Column('example_url', sa.String(500)),
        sa.Column('page_count', sa.Integer()),
        sa.Column('filing_fee', sa.Float()),
        sa.Column('fee_waiver_form_id', sa.Integer(), sa.ForeignKey('legal_forms.id', ondelete='SET NULL')),
        sa.Column('difficulty_level', sa.Enum('easy', 'moderate', 'complex', 'requires_attorney', name='formdifficulty', create_type=False), default='moderate'),
        sa.Column('estimated_completion_time', sa.Integer()),
        sa.Column('notarization_required', sa.Boolean(), default=False),
        sa.Column('signature_requirements', sa.Text()),
        sa.Column('languages_available', ARRAY(sa.String()), default=['English']),
        sa.Column('screen_reader_friendly', sa.Boolean(), default=False),
        sa.Column('large_print_available', sa.Boolean(), default=False),
        sa.Column('fillable_pdf', sa.Boolean(), default=False),
        sa.Column('version', sa.String(50)),
        sa.Column('effective_date', sa.Date()),
        sa.Column('last_updated', sa.Date()),
        sa.Column('change_notes', sa.Text()),
        sa.Column('status', sa.Enum('active', 'superseded', 'archived', 'draft', name='formstatus', create_type=False), default='active', nullable=False),
        sa.Column('superseded_by_id', sa.Integer(), sa.ForeignKey('legal_forms.id', ondelete='SET NULL')),
        sa.Column('related_form_ids', JSONB(), default=[]),
        sa.Column('common_mistakes', JSONB(), default=[]),
        sa.Column('tips', JSONB(), default=[]),
        sa.Column('field_help', JSONB(), default={}),
        sa.Column('download_count', sa.Integer(), default=0),
        sa.Column('view_count', sa.Integer(), default=0),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True)),
        sa.Column('created_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('last_reviewed_at', sa.DateTime(timezone=True)),
        sa.Column('last_reviewed_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL')),
    )
    op.create_index('ix_legal_forms_form_number', 'legal_forms', ['form_number'])
    op.create_index('ix_legal_forms_jurisdiction_status', 'legal_forms', ['jurisdiction', 'status'])
    op.create_index('ix_legal_forms_topic_status', 'legal_forms', ['topic_id', 'status'])

    # Legal Form Packets
    op.create_table(
        'legal_form_packets',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('name', sa.String(300), nullable=False),
        sa.Column('slug', sa.String(150), nullable=False, unique=True),
        sa.Column('topic_id', sa.Integer(), sa.ForeignKey('legal_topics.id', ondelete='SET NULL')),
        sa.Column('description', sa.Text()),
        sa.Column('use_case', sa.Text()),
        sa.Column('who_should_use', sa.Text()),
        sa.Column('checklist', JSONB(), default=[]),
        sa.Column('filing_sequence', JSONB(), default=[]),
        sa.Column('total_filing_fee', sa.Float()),
        sa.Column('estimated_total_time', sa.Integer()),
        sa.Column('timeline_description', sa.Text()),
        sa.Column('cost_breakdown', JSONB(), default=[]),
        sa.Column('instructions', sa.Text()),
        sa.Column('related_guide_ids', JSONB(), default=[]),
        sa.Column('jurisdiction', sa.String(100)),
        sa.Column('court_addresses', JSONB(), default=[]),
        sa.Column('is_active', sa.Boolean(), nullable=False, default=True),
        sa.Column('download_count', sa.Integer(), default=0),
        sa.Column('view_count', sa.Integer(), default=0),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True)),
        sa.Column('created_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL')),
    )
    op.create_index('ix_legal_form_packets_slug', 'legal_form_packets', ['slug'])

    # Legal Form Packet Items (association table)
    op.create_table(
        'legal_form_packet_items',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('packet_id', sa.Integer(), sa.ForeignKey('legal_form_packets.id', ondelete='CASCADE'), nullable=False),
        sa.Column('form_id', sa.Integer(), sa.ForeignKey('legal_forms.id', ondelete='CASCADE'), nullable=False),
        sa.Column('order', sa.Integer(), default=0),
        sa.Column('instructions', sa.Text()),
        sa.Column('is_required', sa.Boolean(), default=True),
        sa.Column('conditional_notes', sa.Text()),
        sa.UniqueConstraint('packet_id', 'form_id', name='uq_packet_form'),
    )
    op.create_index('ix_legal_form_packet_items_packet_order', 'legal_form_packet_items', ['packet_id', 'order'])

    # Legal Guides
    op.create_table(
        'legal_guides',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('title', sa.String(300), nullable=False),
        sa.Column('slug', sa.String(150), nullable=False, unique=True),
        sa.Column('topic_id', sa.Integer(), sa.ForeignKey('legal_topics.id', ondelete='SET NULL')),
        sa.Column('summary', sa.Text()),
        sa.Column('content', sa.Text()),
        sa.Column('reading_level', sa.Enum('elementary', 'middle_school', 'high_school', 'college', name='guidereadinglevel', create_type=False), default='middle_school'),
        sa.Column('steps', JSONB(), default=[]),
        sa.Column('related_form_ids', JSONB(), default=[]),
        sa.Column('related_guide_ids', JSONB(), default=[]),
        sa.Column('related_resource_urls', JSONB(), default=[]),
        sa.Column('flowchart_data', JSONB()),
        sa.Column('flowchart_image_url', sa.String(500)),
        sa.Column('timeline_description', sa.Text()),
        sa.Column('cost_breakdown', JSONB(), default=[]),
        sa.Column('common_scenarios', JSONB(), default=[]),
        sa.Column('when_need_lawyer', sa.Text()),
        sa.Column('complexity_warning_signs', JSONB(), default=[]),
        sa.Column('video_url', sa.String(500)),
        sa.Column('video_transcript', sa.Text()),
        sa.Column('printable_checklist', JSONB(), default=[]),
        sa.Column('languages_available', ARRAY(sa.String()), default=['English']),
        sa.Column('is_published', sa.Boolean(), nullable=False, default=False),
        sa.Column('is_featured', sa.Boolean(), default=False),
        sa.Column('view_count', sa.Integer(), default=0),
        sa.Column('helpful_count', sa.Integer(), default=0),
        sa.Column('not_helpful_count', sa.Integer(), default=0),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True)),
        sa.Column('published_at', sa.DateTime(timezone=True)),
        sa.Column('created_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('last_reviewed_at', sa.DateTime(timezone=True)),
        sa.Column('last_reviewed_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL')),
    )
    op.create_index('ix_legal_guides_slug', 'legal_guides', ['slug'])
    op.create_index('ix_legal_guides_topic_published', 'legal_guides', ['topic_id', 'is_published'])

    # Legal Service Providers
    op.create_table(
        'legal_service_providers',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('name', sa.String(300), nullable=False),
        sa.Column('slug', sa.String(150), nullable=False, unique=True),
        sa.Column('provider_type', sa.Enum('legal_aid', 'pro_bono', 'law_school_clinic', 'bar_association', 'court_self_help', 'nonprofit', 'sliding_scale', 'hotline', 'online_service', name='providertype', create_type=False), nullable=False),
        sa.Column('description', sa.Text()),
        sa.Column('services', JSONB(), default=[]),
        sa.Column('topic_ids', JSONB(), default=[]),
        sa.Column('eligibility_criteria', sa.Text()),
        sa.Column('income_limits', sa.Text()),
        sa.Column('income_limit_percentage', sa.Integer()),
        sa.Column('geographic_restrictions', sa.Text()),
        sa.Column('other_requirements', sa.Text()),
        sa.Column('phone', sa.String(30)),
        sa.Column('phone_toll_free', sa.String(30)),
        sa.Column('email', sa.String(255)),
        sa.Column('website', sa.String(500)),
        sa.Column('address_line1', sa.String(200)),
        sa.Column('address_line2', sa.String(200)),
        sa.Column('city', sa.String(100)),
        sa.Column('state', sa.String(50)),
        sa.Column('zip_code', sa.String(20)),
        sa.Column('hours', JSONB(), default={}),
        sa.Column('hours_notes', sa.Text()),
        sa.Column('languages_spoken', ARRAY(sa.String()), default=['English']),
        sa.Column('accepts_walkins', sa.Boolean(), default=False),
        sa.Column('appointment_required', sa.Boolean(), default=True),
        sa.Column('wheelchair_accessible', sa.Boolean(), default=True),
        sa.Column('virtual_services', sa.Boolean(), default=False),
        sa.Column('specializations', ARRAY(sa.String()), default=[]),
        sa.Column('special_populations', ARRAY(sa.String()), default=[]),
        sa.Column('is_active', sa.Boolean(), nullable=False, default=True),
        sa.Column('is_verified', sa.Boolean(), default=False),
        sa.Column('verified_at', sa.DateTime(timezone=True)),
        sa.Column('view_count', sa.Integer(), default=0),
        sa.Column('referral_count', sa.Integer(), default=0),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True)),
        sa.Column('created_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL')),
    )
    op.create_index('ix_legal_service_providers_slug', 'legal_service_providers', ['slug'])
    op.create_index('ix_legal_service_providers_type_active', 'legal_service_providers', ['provider_type', 'is_active'])

    # Legal Clinics
    op.create_table(
        'legal_clinics',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('title', sa.String(300), nullable=False),
        sa.Column('topic_id', sa.Integer(), sa.ForeignKey('legal_topics.id', ondelete='SET NULL')),
        sa.Column('description', sa.Text()),
        sa.Column('provider_id', sa.Integer(), sa.ForeignKey('legal_service_providers.id', ondelete='SET NULL')),
        sa.Column('date', sa.Date(), nullable=False),
        sa.Column('start_time', sa.String(10), nullable=False),
        sa.Column('end_time', sa.String(10), nullable=False),
        sa.Column('timezone', sa.String(50), default='America/Los_Angeles'),
        sa.Column('is_virtual', sa.Boolean(), default=False),
        sa.Column('virtual_link', sa.String(500)),
        sa.Column('virtual_platform', sa.String(100)),
        sa.Column('location_name', sa.String(200)),
        sa.Column('location_address', sa.Text()),
        sa.Column('location_room', sa.String(100)),
        sa.Column('capacity', sa.Integer(), default=20),
        sa.Column('current_registrations', sa.Integer(), default=0),
        sa.Column('waitlist_capacity', sa.Integer(), default=10),
        sa.Column('current_waitlist', sa.Integer(), default=0),
        sa.Column('registration_required', sa.Boolean(), default=True),
        sa.Column('registration_opens', sa.DateTime(timezone=True)),
        sa.Column('registration_closes', sa.DateTime(timezone=True)),
        sa.Column('status', sa.Enum('scheduled', 'registration_open', 'registration_closed', 'in_progress', 'completed', 'cancelled', name='clinicstatus', create_type=False), default='scheduled', nullable=False),
        sa.Column('eligibility_notes', sa.Text()),
        sa.Column('what_to_bring', JSONB(), default=[]),
        sa.Column('languages_available', ARRAY(sa.String()), default=['English']),
        sa.Column('interpreter_available', sa.Boolean(), default=False),
        sa.Column('follow_up_resources', JSONB(), default=[]),
        sa.Column('wheelchair_accessible', sa.Boolean(), default=True),
        sa.Column('asl_interpreter', sa.Boolean(), default=False),
        sa.Column('attorney_names', ARRAY(sa.String()), default=[]),
        sa.Column('volunteer_count', sa.Integer(), default=0),
        sa.Column('internal_notes', sa.Text()),
        sa.Column('public_notes', sa.Text()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True)),
        sa.Column('created_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL')),
    )
    op.create_index('ix_legal_clinics_date', 'legal_clinics', ['date'])
    op.create_index('ix_legal_clinics_date_status', 'legal_clinics', ['date', 'status'])
    op.create_index('ix_legal_clinics_topic', 'legal_clinics', ['topic_id'])

    # Legal Clinic Registrations
    op.create_table(
        'legal_clinic_registrations',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('clinic_id', sa.Integer(), sa.ForeignKey('legal_clinics.id', ondelete='CASCADE'), nullable=False),
        sa.Column('patron_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('email', sa.String(255)),
        sa.Column('phone', sa.String(30)),
        sa.Column('preferred_contact', sa.String(20), default='email'),
        sa.Column('status', sa.Enum('pending', 'confirmed', 'waitlisted', 'cancelled', 'no_show', 'attended', name='legal_registrationstatus', create_type=False), default='pending', nullable=False),
        sa.Column('waitlist_position', sa.Integer()),
        sa.Column('accessibility_needs', sa.Text()),
        sa.Column('language_preference', sa.String(50), default='English'),
        sa.Column('interpreter_needed', sa.Boolean(), default=False),
        sa.Column('issue_description', sa.Text()),
        sa.Column('confirmation_sent', sa.Boolean(), default=False),
        sa.Column('confirmation_sent_at', sa.DateTime(timezone=True)),
        sa.Column('reminder_sent', sa.Boolean(), default=False),
        sa.Column('reminder_sent_at', sa.DateTime(timezone=True)),
        sa.Column('checked_in_at', sa.DateTime(timezone=True)),
        sa.Column('follow_up_needed', sa.Boolean(), default=False),
        sa.Column('follow_up_notes', sa.Text()),
        sa.Column('feedback_rating', sa.Integer()),
        sa.Column('feedback_comments', sa.Text()),
        sa.Column('feedback_submitted_at', sa.DateTime(timezone=True)),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True)),
    )
    op.create_index('ix_legal_clinic_reg_clinic_status', 'legal_clinic_registrations', ['clinic_id', 'status'])
    op.create_index('ix_legal_clinic_reg_patron', 'legal_clinic_registrations', ['patron_id'])

    # Court Locations
    op.create_table(
        'court_locations',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('name', sa.String(300), nullable=False),
        sa.Column('code', sa.String(50)),
        sa.Column('court_type', sa.Enum('superior', 'district', 'municipal', 'small_claims', 'family', 'juvenile', 'probate', 'traffic', 'federal_district', 'federal_bankruptcy', 'appeals', name='courttype', create_type=False), nullable=False),
        sa.Column('jurisdiction', sa.String(100), nullable=False),
        sa.Column('jurisdiction_code', sa.String(20)),
        sa.Column('address_line1', sa.String(200), nullable=False),
        sa.Column('address_line2', sa.String(200)),
        sa.Column('city', sa.String(100), nullable=False),
        sa.Column('state', sa.String(50), nullable=False),
        sa.Column('zip_code', sa.String(20), nullable=False),
        sa.Column('phone', sa.String(30)),
        sa.Column('phone_clerk', sa.String(30)),
        sa.Column('phone_self_help', sa.String(30)),
        sa.Column('fax', sa.String(30)),
        sa.Column('email', sa.String(255)),
        sa.Column('website', sa.String(500)),
        sa.Column('general_hours', JSONB(), default={}),
        sa.Column('filing_hours', JSONB(), default={}),
        sa.Column('self_help_hours', JSONB(), default={}),
        sa.Column('holiday_closures', JSONB(), default=[]),
        sa.Column('has_self_help_center', sa.Boolean(), default=False),
        sa.Column('self_help_services', JSONB(), default=[]),
        sa.Column('self_help_appointment_required', sa.Boolean(), default=False),
        sa.Column('self_help_appointment_url', sa.String(500)),
        sa.Column('e_filing_available', sa.Boolean(), default=False),
        sa.Column('e_filing_url', sa.String(500)),
        sa.Column('e_filing_instructions', sa.Text()),
        sa.Column('what_to_bring', JSONB(), default=[]),
        sa.Column('dress_code', sa.Text()),
        sa.Column('prohibited_items', JSONB(), default=[]),
        sa.Column('parking_info', sa.Text()),
        sa.Column('parking_cost', sa.String(100)),
        sa.Column('wheelchair_accessible', sa.Boolean(), default=True),
        sa.Column('accessibility_notes', sa.Text()),
        sa.Column('remote_hearings_available', sa.Boolean(), default=False),
        sa.Column('remote_hearing_platform', sa.String(100)),
        sa.Column('remote_hearing_instructions', sa.Text()),
        sa.Column('latitude', sa.Float()),
        sa.Column('longitude', sa.Float()),
        sa.Column('directions_notes', sa.Text()),
        sa.Column('is_active', sa.Boolean(), nullable=False, default=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True)),
        sa.Column('created_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL')),
    )
    op.create_index('ix_court_locations_code', 'court_locations', ['code'])
    op.create_index('ix_court_locations_type_state', 'court_locations', ['court_type', 'state'])

    # Form Completion Sessions
    op.create_table(
        'form_completion_sessions',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('session_token', sa.String(64), nullable=False, unique=True),
        sa.Column('patron_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('form_id', sa.Integer(), sa.ForeignKey('legal_forms.id', ondelete='SET NULL')),
        sa.Column('packet_id', sa.Integer(), sa.ForeignKey('legal_form_packets.id', ondelete='SET NULL')),
        sa.Column('anonymous_mode', sa.Boolean(), nullable=False, default=True),
        sa.Column('started_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('last_activity_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('completed_at', sa.DateTime(timezone=True)),
        sa.Column('status', sa.Enum('in_progress', 'completed', 'abandoned', name='formcompletionstatus', create_type=False), default='in_progress', nullable=False),
        sa.Column('current_step', sa.Integer(), default=1),
        sa.Column('total_steps', sa.Integer()),
        sa.Column('device_type', sa.String(50)),
        sa.Column('help_requested', sa.Boolean(), default=False),
        sa.Column('help_type', sa.String(100)),
    )
    op.create_index('ix_form_completion_sessions_token', 'form_completion_sessions', ['session_token'])
    op.create_index('ix_form_completion_form_status', 'form_completion_sessions', ['form_id', 'status'])

    # Form Finder Wizard Sessions
    op.create_table(
        'form_finder_wizard_sessions',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('session_token', sa.String(64), nullable=False, unique=True),
        sa.Column('patron_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('status', sa.Enum('in_progress', 'completed', 'abandoned', 'referred_to_help', name='wizardsessionstatus', create_type=False), default='in_progress', nullable=False),
        sa.Column('current_step', sa.String(100)),
        sa.Column('answers', JSONB(), default={}),
        sa.Column('recommended_form_ids', JSONB(), default=[]),
        sa.Column('recommended_packet_ids', JSONB(), default=[]),
        sa.Column('recommended_guide_ids', JSONB(), default=[]),
        sa.Column('jurisdiction_state', sa.String(50)),
        sa.Column('jurisdiction_county', sa.String(100)),
        sa.Column('court_type_determined', sa.String(50)),
        sa.Column('started_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('completed_at', sa.DateTime(timezone=True)),
        sa.Column('referred_to_help', sa.Boolean(), default=False),
        sa.Column('referral_reason', sa.Text()),
        sa.Column('expires_at', sa.DateTime(timezone=True)),
    )
    op.create_index('ix_form_finder_wizard_token', 'form_finder_wizard_sessions', ['session_token'])

    # Form Finder Questions
    op.create_table(
        'form_finder_questions',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('slug', sa.String(100), nullable=False, unique=True),
        sa.Column('question_text', sa.Text(), nullable=False),
        sa.Column('help_text', sa.Text()),
        sa.Column('question_type', sa.String(50), nullable=False),
        sa.Column('options', JSONB(), default=[]),
        sa.Column('branching', JSONB(), default={}),
        sa.Column('required', sa.Boolean(), default=True),
        sa.Column('validation_rules', JSONB(), default={}),
        sa.Column('display_order', sa.Integer(), default=0),
        sa.Column('category', sa.String(100)),
        sa.Column('is_active', sa.Boolean(), nullable=False, default=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True)),
    )
    op.create_index('ix_form_finder_questions_slug', 'form_finder_questions', ['slug'])

    # Form Finder Rules
    op.create_table(
        'form_finder_rules',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('description', sa.Text()),
        sa.Column('conditions', JSONB(), nullable=False, default=[]),
        sa.Column('form_ids', JSONB(), default=[]),
        sa.Column('packet_ids', JSONB(), default=[]),
        sa.Column('guide_ids', JSONB(), default=[]),
        sa.Column('priority', sa.Integer(), default=0),
        sa.Column('is_active', sa.Boolean(), nullable=False, default=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True)),
    )

    # Legal Glossary Terms
    op.create_table(
        'legal_glossary_terms',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('term', sa.String(200), nullable=False),
        sa.Column('slug', sa.String(200), nullable=False, unique=True),
        sa.Column('definition_simple', sa.Text()),
        sa.Column('definition_standard', sa.Text(), nullable=False),
        sa.Column('definition_legal', sa.Text()),
        sa.Column('pronunciation', sa.String(200)),
        sa.Column('pronunciation_audio_url', sa.String(500)),
        sa.Column('related_term_slugs', ARRAY(sa.String()), default=[]),
        sa.Column('see_also', ARRAY(sa.String()), default=[]),
        sa.Column('usage_example', sa.Text()),
        sa.Column('context_notes', sa.Text()),
        sa.Column('translations', JSONB(), default={}),
        sa.Column('translated_definitions', JSONB(), default={}),
        sa.Column('topic_ids', JSONB(), default=[]),
        sa.Column('is_active', sa.Boolean(), nullable=False, default=True),
        sa.Column('view_count', sa.Integer(), default=0),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True)),
    )
    op.create_index('ix_legal_glossary_terms_term', 'legal_glossary_terms', ['term'])
    op.create_index('ix_legal_glossary_terms_slug', 'legal_glossary_terms', ['slug'])

    # Deadline Rules
    op.create_table(
        'deadline_rules',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('slug', sa.String(100), nullable=False, unique=True),
        sa.Column('description', sa.Text()),
        sa.Column('deadline_type', sa.Enum('response', 'appeal', 'filing', 'statute_of_limitations', 'motion', 'discovery', name='deadlinetype', create_type=False), nullable=False),
        sa.Column('topic_id', sa.Integer(), sa.ForeignKey('legal_topics.id', ondelete='SET NULL')),
        sa.Column('jurisdiction', sa.String(100)),
        sa.Column('court_type', sa.String(50)),
        sa.Column('days', sa.Integer(), nullable=False),
        sa.Column('use_business_days', sa.Boolean(), default=False),
        sa.Column('exclude_holidays', sa.Boolean(), default=True),
        sa.Column('start_event', sa.String(200)),
        sa.Column('extension_rules', JSONB(), default=[]),
        sa.Column('exception_notes', sa.Text()),
        sa.Column('legal_citation', sa.Text()),
        sa.Column('warning_days', JSONB(), default=[7, 3, 1]),
        sa.Column('is_active', sa.Boolean(), nullable=False, default=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True)),
    )
    op.create_index('ix_deadline_rules_slug', 'deadline_rules', ['slug'])

    # Deadline Calculations
    op.create_table(
        'deadline_calculations',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('session_token', sa.String(64)),
        sa.Column('patron_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('rule_id', sa.Integer(), sa.ForeignKey('deadline_rules.id', ondelete='SET NULL')),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('deadline_date', sa.Date(), nullable=False),
        sa.Column('reminder_email', sa.String(255)),
        sa.Column('reminder_phone', sa.String(30)),
        sa.Column('reminders_enabled', sa.Boolean(), default=False),
        sa.Column('reminder_sent_dates', JSONB(), default=[]),
        sa.Column('calendar_event_id', sa.String(200)),
        sa.Column('user_notes', sa.Text()),
        sa.Column('expires_at', sa.DateTime(timezone=True)),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
    )
    op.create_index('ix_deadline_calculations_token', 'deadline_calculations', ['session_token'])

    # Know Your Rights Guides
    op.create_table(
        'know_your_rights_guides',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('title', sa.String(300), nullable=False),
        sa.Column('slug', sa.String(150), nullable=False, unique=True),
        sa.Column('situation', sa.String(200), nullable=False),
        sa.Column('summary', sa.Text()),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('key_rights', JSONB(), default=[]),
        sa.Column('dos', JSONB(), default=[]),
        sa.Column('donts', JSONB(), default=[]),
        sa.Column('scripts', JSONB(), default=[]),
        sa.Column('when_silent', sa.Text()),
        sa.Column('documentation_tips', JSONB(), default=[]),
        sa.Column('emergency_contacts', JSONB(), default=[]),
        sa.Column('wallet_card_content', sa.Text()),
        sa.Column('wallet_card_pdf_url', sa.String(500)),
        sa.Column('video_url', sa.String(500)),
        sa.Column('video_transcript', sa.Text()),
        sa.Column('languages_available', ARRAY(sa.String()), default=['English']),
        sa.Column('is_sensitive', sa.Boolean(), default=False),
        sa.Column('sensitivity_warning', sa.Text()),
        sa.Column('is_published', sa.Boolean(), default=False),
        sa.Column('view_count', sa.Integer(), default=0),
        sa.Column('download_count', sa.Integer(), default=0),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True)),
        sa.Column('last_reviewed_at', sa.DateTime(timezone=True)),
    )
    op.create_index('ix_know_your_rights_slug', 'know_your_rights_guides', ['slug'])
    op.create_index('ix_know_your_rights_situation', 'know_your_rights_guides', ['situation'])

    # Emergency Resources
    op.create_table(
        'emergency_resources',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('name', sa.String(300), nullable=False),
        sa.Column('resource_type', sa.Enum('hotline', 'shelter', 'crisis_center', 'emergency_filing', 'police', name='emergencyresourcetype', create_type=False), nullable=False),
        sa.Column('situation', sa.String(100)),
        sa.Column('topic_id', sa.Integer(), sa.ForeignKey('legal_topics.id', ondelete='SET NULL')),
        sa.Column('phone', sa.String(30)),
        sa.Column('phone_toll_free', sa.String(30)),
        sa.Column('text_number', sa.String(30)),
        sa.Column('website', sa.String(500)),
        sa.Column('description', sa.Text()),
        sa.Column('when_to_call', sa.Text()),
        sa.Column('is_24_7', sa.Boolean(), default=False),
        sa.Column('hours_description', sa.Text()),
        sa.Column('languages_available', ARRAY(sa.String()), default=['English']),
        sa.Column('display_order', sa.Integer(), default=0),
        sa.Column('is_featured', sa.Boolean(), default=False),
        sa.Column('is_active', sa.Boolean(), nullable=False, default=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True)),
    )
    op.create_index('ix_emergency_resources_situation', 'emergency_resources', ['situation'])

    # Fee Waiver Eligibility
    op.create_table(
        'fee_waiver_eligibility',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('jurisdiction', sa.String(100), nullable=False),
        sa.Column('court_type', sa.String(50)),
        sa.Column('income_thresholds', JSONB(), nullable=False, default=[]),
        sa.Column('fpl_percentage', sa.Integer()),
        sa.Column('automatic_eligibility', JSONB(), default=[]),
        sa.Column('required_documentation', JSONB(), default=[]),
        sa.Column('form_id', sa.Integer(), sa.ForeignKey('legal_forms.id', ondelete='SET NULL')),
        sa.Column('partial_waiver_available', sa.Boolean(), default=False),
        sa.Column('partial_waiver_notes', sa.Text()),
        sa.Column('payment_plan_available', sa.Boolean(), default=False),
        sa.Column('payment_plan_notes', sa.Text()),
        sa.Column('denial_appeal_process', sa.Text()),
        sa.Column('is_active', sa.Boolean(), nullable=False, default=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True)),
    )
    op.create_index('ix_fee_waiver_eligibility_jurisdiction', 'fee_waiver_eligibility', ['jurisdiction'])

    # Expungement Eligibility
    op.create_table(
        'expungement_eligibility',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('jurisdiction', sa.String(100), nullable=False),
        sa.Column('offense_category', sa.String(100), nullable=False),
        sa.Column('offense_type', sa.String(200)),
        sa.Column('is_eligible', sa.Boolean(), nullable=False),
        sa.Column('eligibility_notes', sa.Text()),
        sa.Column('waiting_period_years', sa.Float()),
        sa.Column('waiting_period_from', sa.String(100)),
        sa.Column('requirements', JSONB(), default=[]),
        sa.Column('exclusions', JSONB(), default=[]),
        sa.Column('form_ids', JSONB(), default=[]),
        sa.Column('process_description', sa.Text()),
        sa.Column('estimated_timeline', sa.String(200)),
        sa.Column('estimated_cost', sa.Float()),
        sa.Column('is_active', sa.Boolean(), nullable=False, default=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True)),
    )
    op.create_index('ix_expungement_eligibility_jurisdiction', 'expungement_eligibility', ['jurisdiction'])

    # Legal Content Feedback
    op.create_table(
        'legal_content_feedback',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('content_type', sa.String(50), nullable=False),
        sa.Column('content_id', sa.Integer(), nullable=False),
        sa.Column('page_url', sa.String(500)),
        sa.Column('feedback_type', sa.Enum('helpful', 'not_helpful', 'outdated', 'broken_link', 'suggestion', 'content_request', name='feedbacktype', create_type=False), nullable=False),
        sa.Column('was_helpful', sa.Boolean()),
        sa.Column('comments', sa.Text()),
        sa.Column('what_looking_for', sa.Text()),
        sa.Column('suggestion', sa.Text()),
        sa.Column('email', sa.String(255)),
        sa.Column('session_token', sa.String(64)),
        sa.Column('staff_reviewed', sa.Boolean(), default=False),
        sa.Column('staff_notes', sa.Text()),
        sa.Column('staff_reviewed_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('staff_reviewed_at', sa.DateTime(timezone=True)),
        sa.Column('action_taken', sa.Text()),
        sa.Column('resolved', sa.Boolean(), default=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
    )
    op.create_index('ix_legal_feedback_content', 'legal_content_feedback', ['content_type', 'content_id'])
    op.create_index('ix_legal_feedback_type_resolved', 'legal_content_feedback', ['feedback_type', 'resolved'])

    # Legal Content Audit Logs
    op.create_table(
        'legal_content_audit_logs',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('content_type', sa.String(50), nullable=False),
        sa.Column('content_id', sa.Integer(), nullable=False),
        sa.Column('action', sa.String(50), nullable=False),
        sa.Column('changes', JSONB()),
        sa.Column('change_summary', sa.Text()),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
    )
    op.create_index('ix_legal_audit_content', 'legal_content_audit_logs', ['content_type', 'content_id'])

    # Legal Form Link Checks
    op.create_table(
        'legal_form_link_checks',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('form_id', sa.Integer(), sa.ForeignKey('legal_forms.id', ondelete='CASCADE'), nullable=False),
        sa.Column('link_type', sa.String(50), nullable=False),
        sa.Column('url', sa.String(500), nullable=False),
        sa.Column('is_valid', sa.Boolean(), nullable=False),
        sa.Column('http_status', sa.Integer()),
        sa.Column('error_message', sa.Text()),
        sa.Column('checked_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
    )
    op.create_index('ix_legal_form_link_checks_form', 'legal_form_link_checks', ['form_id'])

    # Legal Resource Statistics
    op.create_table(
        'legal_resource_statistics',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('period_date', sa.Date(), nullable=False),
        sa.Column('period_type', sa.String(20), nullable=False),
        sa.Column('resource_type', sa.String(50), nullable=False),
        sa.Column('resource_id', sa.Integer()),
        sa.Column('view_count', sa.Integer(), default=0),
        sa.Column('download_count', sa.Integer(), default=0),
        sa.Column('search_count', sa.Integer(), default=0),
        sa.Column('helpful_count', sa.Integer(), default=0),
        sa.Column('not_helpful_count', sa.Integer(), default=0),
        sa.Column('unique_sessions', sa.Integer(), default=0),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.UniqueConstraint('period_date', 'period_type', 'resource_type', 'resource_id', name='uq_legal_stats_period_resource'),
    )
    op.create_index('ix_legal_stats_period', 'legal_resource_statistics', ['period_date', 'period_type'])

    # Legal Search Logs
    op.create_table(
        'legal_search_logs',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('query', sa.String(500), nullable=False),
        sa.Column('query_normalized', sa.String(500)),
        sa.Column('result_count', sa.Integer(), default=0),
        sa.Column('result_clicked', sa.Boolean(), default=False),
        sa.Column('search_type', sa.String(50)),
        sa.Column('filters_used', JSONB(), default={}),
        sa.Column('searched_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
    )
    op.create_index('ix_legal_search_query_date', 'legal_search_logs', ['query_normalized', 'searched_at'])

    # Legal Staff Guidelines
    op.create_table(
        'legal_staff_guidelines',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('title', sa.String(300), nullable=False),
        sa.Column('slug', sa.String(150), nullable=False, unique=True),
        sa.Column('category', sa.String(100), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('can_do_examples', JSONB(), default=[]),
        sa.Column('cannot_do_examples', JSONB(), default=[]),
        sa.Column('scripts', JSONB(), default=[]),
        sa.Column('referral_tree', JSONB()),
        sa.Column('topic_ids', JSONB(), default=[]),
        sa.Column('is_active', sa.Boolean(), nullable=False, default=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True)),
    )
    op.create_index('ix_legal_staff_guidelines_slug', 'legal_staff_guidelines', ['slug'])

    # Legal Catalog Links
    op.create_table(
        'legal_catalog_links',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('topic_id', sa.Integer(), sa.ForeignKey('legal_topics.id', ondelete='CASCADE')),
        sa.Column('guide_id', sa.Integer(), sa.ForeignKey('legal_guides.id', ondelete='CASCADE')),
        sa.Column('catalog_item_id', sa.Integer(), sa.ForeignKey('catalog_items.id', ondelete='CASCADE'), nullable=False),
        sa.Column('relevance_score', sa.Float(), default=1.0),
        sa.Column('display_order', sa.Integer(), default=0),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
    )
    op.create_index('ix_legal_catalog_topic', 'legal_catalog_links', ['topic_id'])
    op.create_index('ix_legal_catalog_guide', 'legal_catalog_links', ['guide_id'])


def downgrade() -> None:
    """Drop legal resource center tables."""

    # Drop tables in reverse order
    op.drop_table('legal_catalog_links')
    op.drop_table('legal_staff_guidelines')
    op.drop_table('legal_search_logs')
    op.drop_table('legal_resource_statistics')
    op.drop_table('legal_form_link_checks')
    op.drop_table('legal_content_audit_logs')
    op.drop_table('legal_content_feedback')
    op.drop_table('expungement_eligibility')
    op.drop_table('fee_waiver_eligibility')
    op.drop_table('emergency_resources')
    op.drop_table('know_your_rights_guides')
    op.drop_table('deadline_calculations')
    op.drop_table('deadline_rules')
    op.drop_table('legal_glossary_terms')
    op.drop_table('form_finder_rules')
    op.drop_table('form_finder_questions')
    op.drop_table('form_finder_wizard_sessions')
    op.drop_table('form_completion_sessions')
    op.drop_table('court_locations')
    op.drop_table('legal_clinic_registrations')
    op.drop_table('legal_clinics')
    op.drop_table('legal_service_providers')
    op.drop_table('legal_guides')
    op.drop_table('legal_form_packet_items')
    op.drop_table('legal_form_packets')
    op.drop_table('legal_forms')
    op.drop_table('legal_topics')

    # Drop enums
    op.execute("DROP TYPE IF EXISTS feedbacktype")
    op.execute("DROP TYPE IF EXISTS emergencyresourcetype")
    op.execute("DROP TYPE IF EXISTS deadlinetype")
    op.execute("DROP TYPE IF EXISTS wizardsessionstatus")
    op.execute("DROP TYPE IF EXISTS formcompletionstatus")
    op.execute("DROP TYPE IF EXISTS courttype")
    op.execute("DROP TYPE IF EXISTS legal_registrationstatus")
    op.execute("DROP TYPE IF EXISTS clinicstatus")
    op.execute("DROP TYPE IF EXISTS providertype")
    op.execute("DROP TYPE IF EXISTS guidereadinglevel")
    op.execute("DROP TYPE IF EXISTS formstatus")
    op.execute("DROP TYPE IF EXISTS formdifficulty")
