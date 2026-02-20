"""create_immigrant_services_tables

Revision ID: 010_immigrant_services_tables
Revises: 009_law_enforcement_audit_protections
Create Date: 2026-02-20 00:00:00.000000

This migration creates tables for the Immigrant Services module:
- citizenship_resources: Citizenship and immigration resource collection
- esl_classes: English as Second Language class scheduling
- esl_enrollments: Student enrollment tracking
- conversation_circles: Conversation circle management
- conversation_circle_sessions: Individual sessions
- conversation_circle_participants: Participant tracking
- cultural_programs: Cultural program tracking
- cultural_program_registrations: Registration tracking
- translation_services: Translation service coordination
- translation_requests: Translation request tracking
- community_liaison_contacts: Community liaison contacts
- multilingual_resources: Multilingual collection development
- welcome_packets: Welcome packet assembly
- welcome_packet_assemblies: Assembly tracking
- welcome_packet_distributions: Distribution tracking
- partner_organizations: Partner organization directory
- impact_stories: Impact storytelling
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = '010_immigrant_services_tables'
down_revision: Union[str, None] = '009_law_enforcement_audit_protections'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create all immigrant services tables."""

    # ===== CITIZENSHIP RESOURCES TABLE =====
    op.create_table(
        'citizenship_resources',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('category', sa.Enum(
            'citizenship', 'permanent_residence', 'family_immigration', 'work_authorization',
            'refugee_asylum', 'naturalization', 'visa_processes', 'legal_rights',
            'government_benefits', 'employment_authorization',
            name='resource_category_enum', native_enum=False
        ), nullable=False),
        sa.Column('url', sa.String(500), nullable=True),
        sa.Column('file_url', sa.String(500), nullable=True),
        sa.Column('provider_name', sa.String(300), nullable=True),
        sa.Column('languages_available', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('reading_level', sa.String(50), nullable=True),
        sa.Column('is_free', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('phone_number', sa.String(20), nullable=True),
        sa.Column('email', sa.String(255), nullable=True),
        sa.Column('service_area', sa.String(500), nullable=True),
        sa.Column('citizenship_type', sa.String(100), nullable=True),
        sa.Column('availability_notes', sa.Text(), nullable=True),
        sa.Column('tags', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('metadata', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_citizenship_category_active', 'citizenship_resources', ['category', 'is_active'])
    op.create_index('idx_citizenship_languages', 'citizenship_resources', ['languages_available'])
    op.create_index('idx_citizenship_resources_title', 'citizenship_resources', ['title'])
    op.create_index('idx_citizenship_resources_category', 'citizenship_resources', ['category'])
    op.create_index('idx_citizenship_resources_active', 'citizenship_resources', ['is_active'])

    # ===== ESL CLASSES TABLE =====
    op.create_table(
        'esl_classes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(300), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('level', sa.Enum(
            'beginner', 'elementary', 'intermediate', 'upper_intermediate', 'advanced', 'proficiency',
            name='esl_level_enum', native_enum=False
        ), nullable=False),
        sa.Column('status', sa.Enum(
            'planned', 'active', 'on_hold', 'completed', 'cancelled',
            name='class_schedule_status_enum', native_enum=False
        ), nullable=False, server_default='planned'),
        sa.Column('instructor_name', sa.String(300), nullable=True),
        sa.Column('instructor_email', sa.String(255), nullable=True),
        sa.Column('instructor_phone', sa.String(20), nullable=True),
        sa.Column('location', sa.String(300), nullable=True),
        sa.Column('virtual_link', sa.String(500), nullable=True),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('end_date', sa.Date(), nullable=True),
        sa.Column('start_time', sa.String(20), nullable=True),
        sa.Column('end_time', sa.String(20), nullable=True),
        sa.Column('day_of_week', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('max_capacity', sa.Integer(), nullable=True),
        sa.Column('current_enrollment', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('tuition_cost', sa.Float(), nullable=True),
        sa.Column('tuition_notes', sa.Text(), nullable=True),
        sa.Column('prerequisites', sa.Text(), nullable=True),
        sa.Column('skills_covered', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('certifications_offered', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('registration_deadline', sa.Date(), nullable=True),
        sa.Column('contact_email', sa.String(255), nullable=True),
        sa.Column('contact_phone', sa.String(20), nullable=True),
        sa.Column('is_virtual', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_in_person', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('metadata', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_esl_level_status', 'esl_classes', ['level', 'status'])
    op.create_index('idx_esl_start_date', 'esl_classes', ['start_date'])
    op.create_index('idx_esl_classes_title', 'esl_classes', ['title'])
    op.create_index('idx_esl_classes_level', 'esl_classes', ['level'])

    # ===== ESL ENROLLMENTS TABLE =====
    op.create_table(
        'esl_enrollments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('esl_class_id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=False),
        sa.Column('enrollment_date', sa.Date(), nullable=False),
        sa.Column('completion_date', sa.Date(), nullable=True),
        sa.Column('status', sa.String(50), nullable=False, server_default='enrolled'),
        sa.Column('attendance_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('certificate_earned', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('assessment_score', sa.Float(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['esl_class_id'], ['esl_classes.id']),
        sa.ForeignKeyConstraint(['patron_id'], ['patrons.id']),
        sa.UniqueConstraint('esl_class_id', 'patron_id', name='uq_esl_class_patron'),
    )
    op.create_index('idx_esl_enrollment_status', 'esl_enrollments', ['status'])
    op.create_index('idx_esl_enrollment_class', 'esl_enrollments', ['esl_class_id'])

    # ===== CONVERSATION CIRCLES TABLE =====
    op.create_table(
        'conversation_circles',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(300), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('circle_type', sa.Enum(
            'language_practice', 'cultural_exchange', 'parenting_support', 'women_empowerment',
            'job_skills', 'health_wellness', 'social_integration', 'intergenerational',
            name='circle_type_enum', native_enum=False
        ), nullable=False),
        sa.Column('facilitator_name', sa.String(300), nullable=True),
        sa.Column('facilitator_email', sa.String(255), nullable=True),
        sa.Column('facilitator_phone', sa.String(20), nullable=True),
        sa.Column('location', sa.String(300), nullable=True),
        sa.Column('virtual_link', sa.String(500), nullable=True),
        sa.Column('schedule_description', sa.String(500), nullable=True),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('end_date', sa.Date(), nullable=True),
        sa.Column('start_time', sa.String(20), nullable=True),
        sa.Column('end_time', sa.String(20), nullable=True),
        sa.Column('day_of_week', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('max_capacity', sa.Integer(), nullable=True),
        sa.Column('languages_discussed', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('target_age_group', sa.String(100), nullable=True),
        sa.Column('is_free', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('esl_class_id', sa.Integer(), nullable=True),
        sa.Column('metadata', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['esl_class_id'], ['esl_classes.id']),
    )
    op.create_index('idx_circle_type_active', 'conversation_circles', ['circle_type', 'is_active'])
    op.create_index('idx_circle_start_date', 'conversation_circles', ['start_date'])
    op.create_index('idx_conversation_circles_title', 'conversation_circles', ['title'])

    # ===== CONVERSATION CIRCLE SESSIONS TABLE =====
    op.create_table(
        'conversation_circle_sessions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('circle_id', sa.Integer(), nullable=False),
        sa.Column('session_date', sa.Date(), nullable=False),
        sa.Column('session_time', sa.String(20), nullable=True),
        sa.Column('topic', sa.String(300), nullable=True),
        sa.Column('attendance_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('was_held', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['circle_id'], ['conversation_circles.id']),
    )
    op.create_index('idx_circle_session_date', 'conversation_circle_sessions', ['session_date'])

    # ===== CONVERSATION CIRCLE PARTICIPANTS TABLE =====
    op.create_table(
        'conversation_circle_participants',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('circle_id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('name', sa.String(300), nullable=True),
        sa.Column('email', sa.String(255), nullable=True),
        sa.Column('phone', sa.String(20), nullable=True),
        sa.Column('join_date', sa.Date(), nullable=False),
        sa.Column('status', sa.String(50), nullable=False, server_default='active'),
        sa.Column('attendance_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['circle_id'], ['conversation_circles.id']),
        sa.ForeignKeyConstraint(['patron_id'], ['patrons.id']),
    )
    op.create_index('idx_circle_participant_status', 'conversation_circle_participants', ['status'])

    # ===== CULTURAL PROGRAMS TABLE =====
    op.create_table(
        'cultural_programs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(300), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('program_type', sa.Enum(
            'festival', 'workshop', 'performance', 'celebration', 'seminar', 'showcase', 'social_gathering',
            name='program_type_enum', native_enum=False
        ), nullable=False),
        sa.Column('culture_featured', sa.String(200), nullable=True),
        sa.Column('organizer_name', sa.String(300), nullable=True),
        sa.Column('organizer_email', sa.String(255), nullable=True),
        sa.Column('organizer_phone', sa.String(20), nullable=True),
        sa.Column('event_date', sa.Date(), nullable=False),
        sa.Column('event_time', sa.String(20), nullable=True),
        sa.Column('location', sa.String(300), nullable=True),
        sa.Column('virtual_link', sa.String(500), nullable=True),
        sa.Column('is_virtual', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_in_person', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('expected_attendance', sa.Integer(), nullable=True),
        sa.Column('actual_attendance', sa.Integer(), nullable=True),
        sa.Column('budget', sa.Float(), nullable=True),
        sa.Column('partners_involved', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('languages_featured', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('accessibility_notes', sa.Text(), nullable=True),
        sa.Column('is_family_friendly', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('cost_notes', sa.Text(), nullable=True),
        sa.Column('registration_required', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('registration_url', sa.String(500), nullable=True),
        sa.Column('status', sa.String(50), nullable=False, server_default='planned'),
        sa.Column('contact_email', sa.String(255), nullable=True),
        sa.Column('contact_phone', sa.String(20), nullable=True),
        sa.Column('metadata', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_cultural_event_date', 'cultural_programs', ['event_date'])
    op.create_index('idx_cultural_type_status', 'cultural_programs', ['program_type', 'status'])

    # ===== CULTURAL PROGRAM REGISTRATIONS TABLE =====
    op.create_table(
        'cultural_program_registrations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('program_id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('name', sa.String(300), nullable=True),
        sa.Column('email', sa.String(255), nullable=True),
        sa.Column('phone', sa.String(20), nullable=True),
        sa.Column('registration_date', sa.Date(), nullable=False),
        sa.Column('party_size', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('dietary_restrictions', sa.Text(), nullable=True),
        sa.Column('accessibility_needs', sa.Text(), nullable=True),
        sa.Column('status', sa.String(50), nullable=False, server_default='registered'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['program_id'], ['cultural_programs.id']),
        sa.ForeignKeyConstraint(['patron_id'], ['patrons.id']),
    )
    op.create_index('idx_cultural_registration_status', 'cultural_program_registrations', ['status'])

    # ===== TRANSLATION SERVICES TABLE =====
    op.create_table(
        'translation_services',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(300), nullable=False),
        sa.Column('service_type', sa.Enum(
            'interpretation', 'document_translation', 'phone_interpretation',
            'video_remote_interpretation', 'written_translation', 'localization',
            name='translation_service_type_enum', native_enum=False
        ), nullable=False),
        sa.Column('source_language', sa.String(100), nullable=False),
        sa.Column('target_language', sa.String(100), nullable=False),
        sa.Column('provider_name', sa.String(300), nullable=True),
        sa.Column('provider_email', sa.String(255), nullable=True),
        sa.Column('provider_phone', sa.String(20), nullable=True),
        sa.Column('certified', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('specializations', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('availability', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.Column('hourly_rate', sa.Float(), nullable=True),
        sa.Column('contact_method', sa.String(100), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('service_area', sa.String(500), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('metadata', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_translation_languages', 'translation_services', ['source_language', 'target_language'])
    op.create_index('idx_translation_service_type', 'translation_services', ['service_type'])

    # ===== TRANSLATION REQUESTS TABLE =====
    op.create_table(
        'translation_requests',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('service_id', sa.Integer(), nullable=True),
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('request_date', sa.Date(), nullable=False),
        sa.Column('required_date', sa.Date(), nullable=True),
        sa.Column('service_type', sa.Enum(
            'interpretation', 'document_translation', 'phone_interpretation',
            'video_remote_interpretation', 'written_translation', 'localization',
            name='translation_request_service_type_enum', native_enum=False
        ), nullable=False),
        sa.Column('source_language', sa.String(100), nullable=False),
        sa.Column('target_language', sa.String(100), nullable=False),
        sa.Column('document_description', sa.Text(), nullable=False),
        sa.Column('document_url', sa.String(500), nullable=True),
        sa.Column('status', sa.Enum(
            'pending', 'assigned', 'in_progress', 'completed', 'cancelled',
            name='translation_status_enum', native_enum=False
        ), nullable=False, server_default='pending'),
        sa.Column('contact_email', sa.String(255), nullable=True),
        sa.Column('contact_phone', sa.String(20), nullable=True),
        sa.Column('estimated_cost', sa.Float(), nullable=True),
        sa.Column('actual_cost', sa.Float(), nullable=True),
        sa.Column('completion_date', sa.Date(), nullable=True),
        sa.Column('result_url', sa.String(500), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['service_id'], ['translation_services.id']),
        sa.ForeignKeyConstraint(['patron_id'], ['patrons.id']),
    )
    op.create_index('idx_translation_request_status', 'translation_requests', ['status'])
    op.create_index('idx_translation_request_date', 'translation_requests', ['request_date'])

    # ===== COMMUNITY LIAISON CONTACTS TABLE =====
    op.create_table(
        'community_liaison_contacts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('first_name', sa.String(150), nullable=False),
        sa.Column('last_name', sa.String(150), nullable=False),
        sa.Column('title', sa.String(200), nullable=True),
        sa.Column('role', sa.Enum(
            'director', 'coordinator', 'community_outreach', 'interpreter', 'caseworker',
            'volunteer_coordinator', 'other',
            name='contact_role_enum', native_enum=False
        ), nullable=False),
        sa.Column('organization', sa.String(300), nullable=False),
        sa.Column('email', sa.String(255), nullable=False),
        sa.Column('phone', sa.String(20), nullable=True),
        sa.Column('languages_spoken', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('expertise_areas', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('service_specialties', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('availability_notes', sa.Text(), nullable=True),
        sa.Column('background', sa.Text(), nullable=True),
        sa.Column('community_served', sa.String(300), nullable=True),
        sa.Column('years_of_experience', sa.Integer(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('last_contact_date', sa.Date(), nullable=True),
        sa.Column('metadata', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('email', 'organization', name='uq_liaison_email_org'),
    )
    op.create_index('idx_liaison_role_active', 'community_liaison_contacts', ['role', 'is_active'])
    op.create_index('idx_liaison_languages', 'community_liaison_contacts', ['languages_spoken'])
    op.create_index('idx_liaison_contacts_first_name', 'community_liaison_contacts', ['first_name'])

    # ===== MULTILINGUAL RESOURCES TABLE =====
    op.create_table(
        'multilingual_resources',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('language', sa.String(100), nullable=False),
        sa.Column('resource_type', sa.String(100), nullable=False),
        sa.Column('author_translator', sa.String(300), nullable=True),
        sa.Column('publication_year', sa.Integer(), nullable=True),
        sa.Column('original_language', sa.String(100), nullable=True),
        sa.Column('proficiency_level', sa.String(50), nullable=True),
        sa.Column('subject_areas', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('isbn', sa.String(20), nullable=True),
        sa.Column('url', sa.String(500), nullable=True),
        sa.Column('format', sa.String(100), nullable=True),
        sa.Column('availability', sa.String(100), nullable=True),
        sa.Column('cultural_relevance', sa.String(200), nullable=True),
        sa.Column('community_request', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('acquisition_date', sa.Date(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('metadata', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_multilingual_language', 'multilingual_resources', ['language'])
    op.create_index('idx_multilingual_type', 'multilingual_resources', ['resource_type'])
    op.create_index('idx_multilingual_language_type', 'multilingual_resources', ['language', 'resource_type'])

    # ===== WELCOME PACKETS TABLE =====
    op.create_table(
        'welcome_packets',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(300), nullable=False),
        sa.Column('packet_type', sa.Enum(
            'new_resident', 'family', 'senior', 'youth', 'job_seeker', 'student',
            name='packet_type_enum', native_enum=False
        ), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('languages_included', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('components', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('digital_url', sa.String(500), nullable=True),
        sa.Column('print_available', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('digital_available', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('target_audience', sa.String(200), nullable=True),
        sa.Column('creation_date', sa.Date(), nullable=False),
        sa.Column('last_updated_date', sa.Date(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('metadata', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_welcome_packet_type', 'welcome_packets', ['packet_type'])
    op.create_index('idx_welcome_packet_active', 'welcome_packets', ['is_active'])

    # ===== WELCOME PACKET ASSEMBLIES TABLE =====
    op.create_table(
        'welcome_packet_assemblies',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('packet_id', sa.Integer(), nullable=False),
        sa.Column('assembly_date', sa.Date(), nullable=False),
        sa.Column('quantity_assembled', sa.Integer(), nullable=False),
        sa.Column('assembled_by', sa.String(300), nullable=True),
        sa.Column('volunteer_hours', sa.Float(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['packet_id'], ['welcome_packets.id']),
    )
    op.create_index('idx_assembly_date', 'welcome_packet_assemblies', ['assembly_date'])

    # ===== WELCOME PACKET DISTRIBUTIONS TABLE =====
    op.create_table(
        'welcome_packet_distributions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('packet_id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('distribution_date', sa.Date(), nullable=False),
        sa.Column('quantity_distributed', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('distribution_method', sa.String(100), nullable=True),
        sa.Column('recipient_name', sa.String(300), nullable=True),
        sa.Column('recipient_email', sa.String(255), nullable=True),
        sa.Column('recipient_phone', sa.String(20), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['packet_id'], ['welcome_packets.id']),
        sa.ForeignKeyConstraint(['patron_id'], ['patrons.id']),
    )
    op.create_index('idx_distribution_date', 'welcome_packet_distributions', ['distribution_date'])

    # ===== PARTNER ORGANIZATIONS TABLE =====
    op.create_table(
        'partner_organizations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(300), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('organization_type', sa.String(200), nullable=True),
        sa.Column('mission', sa.Text(), nullable=True),
        sa.Column('website', sa.String(500), nullable=True),
        sa.Column('primary_email', sa.String(255), nullable=False),
        sa.Column('phone', sa.String(20), nullable=True),
        sa.Column('address', sa.String(500), nullable=True),
        sa.Column('city', sa.String(100), nullable=True),
        sa.Column('state', sa.String(50), nullable=True),
        sa.Column('zip_code', sa.String(20), nullable=True),
        sa.Column('languages_served', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('services_offered', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('target_populations', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('service_area', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('partnership_since', sa.Date(), nullable=True),
        sa.Column('contact_person_name', sa.String(300), nullable=True),
        sa.Column('contact_person_title', sa.String(200), nullable=True),
        sa.Column('contact_person_email', sa.String(255), nullable=True),
        sa.Column('contact_person_phone', sa.String(20), nullable=True),
        sa.Column('status', sa.Enum(
            'active', 'inactive', 'under_review', 'suspended',
            name='partner_status_enum', native_enum=False
        ), nullable=False, server_default='active'),
        sa.Column('annual_collaborations', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('volunteer_hours_contributed', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('shared_programs', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('resources_shared', sa.Text(), nullable=True),
        sa.Column('referral_process', sa.Text(), nullable=True),
        sa.Column('eligibility_requirements', sa.Text(), nullable=True),
        sa.Column('accessibility_notes', sa.Text(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('metadata', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_partner_status', 'partner_organizations', ['status'])
    op.create_index('idx_partner_languages', 'partner_organizations', ['languages_served'])
    op.create_index('idx_partner_services', 'partner_organizations', ['services_offered'])
    op.create_index('idx_partner_organizations_name', 'partner_organizations', ['name'])

    # ===== IMPACT STORIES TABLE =====
    op.create_table(
        'impact_stories',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('summary', sa.Text(), nullable=True),
        sa.Column('full_story', sa.Text(), nullable=False),
        sa.Column('author_name', sa.String(300), nullable=True),
        sa.Column('author_email', sa.String(255), nullable=True),
        sa.Column('author_role', sa.String(200), nullable=True),
        sa.Column('submitted_date', sa.Date(), nullable=False),
        sa.Column('status', sa.Enum(
            'draft', 'submitted', 'reviewed', 'published', 'archived',
            name='impact_story_status_enum', native_enum=False
        ), nullable=False, server_default='submitted'),
        sa.Column('publication_date', sa.Date(), nullable=True),
        sa.Column('featured_on_website', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('featured_on_social_media', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('language', sa.String(100), nullable=False, server_default='english'),
        sa.Column('themes', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('related_program', sa.String(300), nullable=True),
        sa.Column('partner_organization_id', sa.Integer(), nullable=True),
        sa.Column('immigrant_experience_years', sa.Integer(), nullable=True),
        sa.Column('photo_url', sa.String(500), nullable=True),
        sa.Column('video_url', sa.String(500), nullable=True),
        sa.Column('consent_to_publish', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('consent_to_attribute', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('reach_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('reviewer_name', sa.String(300), nullable=True),
        sa.Column('review_date', sa.Date(), nullable=True),
        sa.Column('review_notes', sa.Text(), nullable=True),
        sa.Column('metadata', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['partner_organization_id'], ['partner_organizations.id']),
    )
    op.create_index('idx_impact_status', 'impact_stories', ['status'])
    op.create_index('idx_impact_submitted_date', 'impact_stories', ['submitted_date'])
    op.create_index('idx_impact_featured', 'impact_stories', ['featured_on_website'])


def downgrade() -> None:
    """Drop all immigrant services tables."""
    op.drop_table('impact_stories')
    op.drop_table('partner_organizations')
    op.drop_table('welcome_packet_distributions')
    op.drop_table('welcome_packet_assemblies')
    op.drop_table('welcome_packets')
    op.drop_table('multilingual_resources')
    op.drop_table('community_liaison_contacts')
    op.drop_table('translation_requests')
    op.drop_table('translation_services')
    op.drop_table('cultural_program_registrations')
    op.drop_table('cultural_programs')
    op.drop_table('conversation_circle_participants')
    op.drop_table('conversation_circle_sessions')
    op.drop_table('conversation_circles')
    op.drop_table('esl_enrollments')
    op.drop_table('esl_classes')
    op.drop_table('citizenship_resources')
