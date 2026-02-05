"""Add comprehensive storytime program management system

This migration adds a complete storytime management system with:
1. Storytime series configuration with age group targeting
2. Session scheduling with status tracking
3. Attendance tracking without registration
4. Theme and book library management
5. Song and rhyme library with metadata
6. Craft activity planning and supply inventory
7. Caregiver communication and preferences
8. Sub storytime leader scheduling
9. Annual and monthly planning calendars
10. Weather alert and cancellation handling
11. Repeat attendee recognition

Revision ID: st001
Revises: vm001_add_comprehensive_volunteer_management
Create Date: 2026-02-05 19:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'st001'
down_revision: Union[str, None] = 'vm001_add_comprehensive_volunteer_management'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enums
    op.execute("""
        CREATE TYPE agegroup AS ENUM (
            'babies', 'toddlers', 'twos', 'threes', 'fours', 'fives_and_up',
            'preschool', 'school_age', 'families'
        )
    """)

    op.execute("""
        CREATE TYPE storytimeseriestype AS ENUM (
            'weekly', 'biweekly', 'monthly', 'drop_in', 'special_event', 'workshop'
        )
    """)

    op.execute("""
        CREATE TYPE storytimesessionstatus AS ENUM (
            'scheduled', 'cancelled_weather', 'cancelled_other', 'completed', 'in_progress'
        )
    """)

    op.execute("""
        CREATE TYPE attendeetype AS ENUM ('child', 'caregiver')
    """)

    op.execute("""
        CREATE TYPE communicationtype AS ENUM (
            'email', 'sms', 'phone', 'in_app', 'social_media'
        )
    """)

    op.execute("""
        CREATE TYPE communicationtemplate AS ENUM (
            'session_reminder', 'weather_cancellation', 'theme_preview',
            'activity_follow_up', 'feedback_request', 'special_announcement'
        )
    """)

    op.execute("""
        CREATE TYPE repeatattendeestatus AS ENUM (
            'regular', 'frequent', 'devoted', 'super_fan'
        )
    """)

    op.execute("""
        CREATE TYPE subleaderstatus AS ENUM (
            'available', 'on_assignment', 'unavailable', 'inactive'
        )
    """)

    op.execute("""
        CREATE TYPE craftcomplexity AS ENUM ('simple', 'moderate', 'complex')
    """)

    # Create storytime_series table
    op.create_table(
        'storytime_series',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('series_type', postgresql.ENUM('weekly', 'biweekly', 'monthly', 'drop_in', 'special_event', 'workshop', name='storytimeseriestype', create_type=False), nullable=False),
        sa.Column('primary_age_group', postgresql.ENUM('babies', 'toddlers', 'twos', 'threes', 'fours', 'fives_and_up', 'preschool', 'school_age', 'families', name='agegroup', create_type=False), nullable=False),
        sa.Column('secondary_age_groups', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('location', sa.String(255), nullable=False),
        sa.Column('day_of_week', sa.String(20), nullable=True),
        sa.Column('start_time', sa.String(5), nullable=True),
        sa.Column('duration_minutes', sa.Integer(), nullable=False, server_default='30'),
        sa.Column('max_capacity', sa.Integer(), nullable=True),
        sa.Column('primary_leader_id', sa.Integer(), nullable=True),
        sa.Column('secondary_leader_ids', postgresql.ARRAY(sa.Integer()), nullable=False, server_default='{}'),
        sa.Column('start_date', sa.Date(), nullable=True),
        sa.Column('end_date', sa.Date(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('is_registration_required', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_virtual', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('virtual_link', sa.String(500), nullable=True),
        sa.Column('image_url', sa.String(500), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['primary_leader_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_storytime_series_active', 'is_active'),
        sa.Index('ix_storytime_series_age_group', 'primary_age_group'),
    )

    # Create storytime_themes table
    op.create_table(
        'storytime_themes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('series_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('theme_color', sa.String(7), nullable=True),
        sa.Column('learning_objectives', sa.Text(), nullable=True),
        sa.Column('discussion_points', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('song_ids', postgresql.ARRAY(sa.Integer()), nullable=False, server_default='{}'),
        sa.Column('rhyme_ids', postgresql.ARRAY(sa.Integer()), nullable=False, server_default='{}'),
        sa.Column('craft_ids', postgresql.ARRAY(sa.Integer()), nullable=False, server_default='{}'),
        sa.Column('image_url', sa.String(500), nullable=True),
        sa.Column('times_used', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('last_used_date', sa.Date(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['series_id'], ['storytime_series.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_storytime_themes_series', 'series_id'),
    )

    # Create storytime_sessions table
    op.create_table(
        'storytime_sessions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('series_id', sa.Integer(), nullable=False),
        sa.Column('session_date', sa.Date(), nullable=False),
        sa.Column('start_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('end_time', sa.DateTime(timezone=True), nullable=True),
        sa.Column('status', postgresql.ENUM('scheduled', 'cancelled_weather', 'cancelled_other', 'completed', 'in_progress', name='storytimesessionstatus', create_type=False), nullable=False),
        sa.Column('theme_id', sa.Integer(), nullable=True),
        sa.Column('book_ids', postgresql.ARRAY(sa.Integer()), nullable=False, server_default='{}'),
        sa.Column('assigned_leader_id', sa.Integer(), nullable=True),
        sa.Column('sub_leader_id', sa.Integer(), nullable=True),
        sa.Column('weather_alert', sa.String(500), nullable=True),
        sa.Column('is_cancelled', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('cancellation_reason', sa.String(255), nullable=True),
        sa.Column('expected_attendance', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('actual_attendance', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('reminder_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cancellation_notification_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['series_id'], ['storytime_series.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['theme_id'], ['storytime_themes.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['assigned_leader_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['sub_leader_id'], ['storytime_sub_leaders.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_storytime_sessions_date', 'session_date'),
        sa.Index('ix_storytime_sessions_status', 'status'),
    )

    # Create storytime_books table
    op.create_table(
        'storytime_books',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('author', sa.String(255), nullable=False),
        sa.Column('illustrator', sa.String(255), nullable=True),
        sa.Column('isbn', sa.String(20), nullable=True, unique=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('age_groups', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('word_count', sa.Integer(), nullable=True),
        sa.Column('page_count', sa.Integer(), nullable=True),
        sa.Column('library_call_number', sa.String(50), nullable=True),
        sa.Column('is_in_collection', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('times_read', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('last_read_date', sa.Date(), nullable=True),
        sa.Column('average_rating', sa.Float(), nullable=True),
        sa.Column('librarian_notes', sa.Text(), nullable=True),
        sa.Column('image_url', sa.String(500), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_storytime_books_title', 'title'),
        sa.Index('ix_storytime_books_author', 'author'),
    )

    # Create storytime_attendance table
    op.create_table(
        'storytime_attendance',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('child_name', sa.String(255), nullable=True),
        sa.Column('caregiver_name', sa.String(255), nullable=True),
        sa.Column('age_group', postgresql.ENUM('babies', 'toddlers', 'twos', 'threes', 'fours', 'fives_and_up', 'preschool', 'school_age', 'families', name='agegroup', create_type=False), nullable=True),
        sa.Column('attendee_type', postgresql.ENUM('child', 'caregiver', name='attendeetype', create_type=False), nullable=False),
        sa.Column('is_first_time', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('caregiver_email', sa.String(255), nullable=True),
        sa.Column('caregiver_phone', sa.String(20), nullable=True),
        sa.Column('feedback', sa.Text(), nullable=True),
        sa.Column('rating', sa.Integer(), nullable=True),
        sa.Column('checked_in_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['session_id'], ['storytime_sessions.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_storytime_attendance_session', 'session_id'),
        sa.Index('ix_storytime_attendance_user', 'user_id'),
    )

    # Create repeat_attendees table
    op.create_table(
        'repeat_attendees',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.Integer(), nullable=False),
        sa.Column('caregiver_identifier', sa.String(255), nullable=False, unique=True),
        sa.Column('caregiver_name', sa.String(255), nullable=True),
        sa.Column('caregiver_email', sa.String(255), nullable=True),
        sa.Column('total_sessions_attended', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('last_attended_date', sa.Date(), nullable=False),
        sa.Column('first_attended_date', sa.Date(), nullable=False),
        sa.Column('recognition_status', postgresql.ENUM('regular', 'frequent', 'devoted', 'super_fan', name='repeatattendeestatus', create_type=False), nullable=False),
        sa.Column('recognition_badges', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('recognition_announcement_sent', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('prefers_contact', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('theme_preferences', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['session_id'], ['storytime_sessions.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_repeat_attendees_status', 'recognition_status'),
    )

    # Create storytime_songs table
    op.create_table(
        'storytime_songs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('composer', sa.String(255), nullable=True),
        sa.Column('lyricist', sa.String(255), nullable=True),
        sa.Column('lyrics', sa.Text(), nullable=True),
        sa.Column('melody_description', sa.Text(), nullable=True),
        sa.Column('age_groups', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('themes', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('audio_url', sa.String(500), nullable=True),
        sa.Column('video_url', sa.String(500), nullable=True),
        sa.Column('image_url', sa.String(500), nullable=True),
        sa.Column('times_used', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('last_used_date', sa.Date(), nullable=True),
        sa.Column('librarian_notes', sa.Text(), nullable=True),
        sa.Column('movement_suggestions', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_storytime_songs_title', 'title'),
    )

    # Create storytime_rhymes table
    op.create_table(
        'storytime_rhymes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('author', sa.String(255), nullable=True),
        sa.Column('text', sa.Text(), nullable=False),
        sa.Column('hand_motions_description', sa.Text(), nullable=True),
        sa.Column('age_groups', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('themes', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('motor_skill_level', sa.String(50), nullable=True),
        sa.Column('video_url', sa.String(500), nullable=True),
        sa.Column('image_url', sa.String(500), nullable=True),
        sa.Column('times_used', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('last_used_date', sa.Date(), nullable=True),
        sa.Column('librarian_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_storytime_rhymes_title', 'title'),
    )

    # Create storytime_crafts table
    op.create_table(
        'storytime_crafts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('age_groups', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('themes', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('complexity', postgresql.ENUM('simple', 'moderate', 'complex', name='craftcomplexity', create_type=False), nullable=False),
        sa.Column('step_by_step_instructions', sa.Text(), nullable=True),
        sa.Column('estimated_time_minutes', sa.Integer(), nullable=True),
        sa.Column('required_supplies', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('optional_supplies', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('supplies_cost_estimate', sa.Float(), nullable=True),
        sa.Column('image_url', sa.String(500), nullable=True),
        sa.Column('tutorial_video_url', sa.String(500), nullable=True),
        sa.Column('times_used', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('last_used_date', sa.Date(), nullable=True),
        sa.Column('librarian_notes', sa.Text(), nullable=True),
        sa.Column('success_tips', sa.Text(), nullable=True),
        sa.Column('cleanup_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_storytime_crafts_title', 'title'),
    )

    # Create craft_supply_inventory table
    op.create_table(
        'craft_supply_inventory',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('supply_name', sa.String(255), nullable=False),
        sa.Column('category', sa.String(100), nullable=True),
        sa.Column('quantity_on_hand', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('reorder_level', sa.Integer(), nullable=False, server_default='10'),
        sa.Column('last_restocked_date', sa.Date(), nullable=True),
        sa.Column('supplier_name', sa.String(255), nullable=True),
        sa.Column('cost_per_unit', sa.Float(), nullable=True),
        sa.Column('storage_location', sa.String(255), nullable=True),
        sa.Column('times_used', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('average_usage_per_session', sa.Float(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_craft_supplies_reorder', 'quantity_on_hand', 'reorder_level'),
    )

    # Create caregiver_contacts table
    op.create_table(
        'caregiver_contacts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('email', sa.String(255), nullable=False, unique=True),
        sa.Column('phone', sa.String(20), nullable=True),
        sa.Column('child_name', sa.String(255), nullable=True),
        sa.Column('child_age_group', postgresql.ENUM('babies', 'toddlers', 'twos', 'threes', 'fours', 'fives_and_up', 'preschool', 'school_age', 'families', name='agegroup', create_type=False), nullable=True),
        sa.Column('preferred_contact_method', postgresql.ENUM('email', 'sms', 'phone', 'in_app', 'social_media', name='communicationtype', create_type=False), nullable=False),
        sa.Column('opt_in_reminders', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('opt_in_theme_previews', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('opt_in_feedback', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('opt_in_announcements', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('interested_themes', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('interested_age_groups', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('sessions_attended', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('last_contact_date', sa.Date(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_caregiver_contacts_email', 'email'),
    )

    # Create caregiver_communications table
    op.create_table(
        'caregiver_communications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('caregiver_contact_id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.Integer(), nullable=True),
        sa.Column('communication_type', postgresql.ENUM('session_reminder', 'weather_cancellation', 'theme_preview', 'activity_follow_up', 'feedback_request', 'special_announcement', name='communicationtemplate', create_type=False), nullable=False),
        sa.Column('contact_method', postgresql.ENUM('email', 'sms', 'phone', 'in_app', 'social_media', name='communicationtype', create_type=False), nullable=False),
        sa.Column('subject', sa.String(255), nullable=True),
        sa.Column('message', sa.Text(), nullable=False),
        sa.Column('is_sent', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('opened_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('clicked_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('responded', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('response_received_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('response_text', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['caregiver_contact_id'], ['caregiver_contacts.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['session_id'], ['storytime_sessions.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_caregiver_communications_type', 'communication_type'),
        sa.Index('ix_caregiver_communications_sent', 'is_sent'),
    )

    # Create storytime_sub_leaders table
    op.create_table(
        'storytime_sub_leaders',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('email', sa.String(255), nullable=False, unique=True),
        sa.Column('phone', sa.String(20), nullable=True),
        sa.Column('experience_level', sa.String(50), nullable=True),
        sa.Column('certifications', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('background_check_date', sa.Date(), nullable=True),
        sa.Column('status', postgresql.ENUM('available', 'on_assignment', 'unavailable', 'inactive', name='subleaderstatus', create_type=False), nullable=False),
        sa.Column('available_days', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('available_times', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('max_assignments_per_month', sa.Integer(), nullable=True),
        sa.Column('specializes_in', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('total_sessions_led', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('last_assigned_date', sa.Date(), nullable=True),
        sa.Column('assignments_this_month', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('average_rating', sa.Float(), nullable=True),
        sa.Column('feedback_notes', sa.Text(), nullable=True),
        sa.Column('prefers_contact_method', postgresql.ENUM('email', 'sms', 'phone', 'in_app', 'social_media', name='communicationtype', create_type=False), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_sub_leaders_status', 'status'),
    )

    # Create sub_leader_assignments table
    op.create_table(
        'sub_leader_assignments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.Integer(), nullable=False),
        sa.Column('sub_leader_id', sa.Integer(), nullable=False),
        sa.Column('confirmed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('confirmed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('rating', sa.Integer(), nullable=True),
        sa.Column('feedback', sa.Text(), nullable=True),
        sa.Column('special_instructions', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['session_id'], ['storytime_sessions.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['sub_leader_id'], ['storytime_sub_leaders.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_sub_assignments_confirmed', 'confirmed'),
    )

    # Create storytime_annual_plans table
    op.create_table(
        'storytime_annual_plans',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('year', sa.Integer(), nullable=False, unique=True),
        sa.Column('annual_theme', sa.String(255), nullable=True),
        sa.Column('goals', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('special_events', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('total_sessions_planned', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('expected_total_attendance', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('estimated_budget', sa.Float(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )

    # Create storytime_monthly_plans table
    op.create_table(
        'storytime_monthly_plans',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('year', sa.Integer(), nullable=False),
        sa.Column('month', sa.Integer(), nullable=False),
        sa.Column('monthly_theme', sa.String(255), nullable=True),
        sa.Column('learning_focus', sa.Text(), nullable=True),
        sa.Column('sessions_planned', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('expected_attendance', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('special_dates', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('craft_supply_needs', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_monthly_plans_year_month', 'year', 'month'),
    )

    # Create weather_alerts table
    op.create_table(
        'weather_alerts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('alert_type', sa.String(100), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('severity', sa.String(20), nullable=True),
        sa.Column('affected_locations', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('effective_from', sa.DateTime(timezone=True), nullable=False),
        sa.Column('effective_until', sa.DateTime(timezone=True), nullable=True),
        sa.Column('should_cancel_programs', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('recommended_action', sa.Text(), nullable=True),
        sa.Column('sessions_cancelled', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_weather_alerts_effective', 'effective_from', 'effective_until'),
    )


def downgrade() -> None:
    # Drop tables in reverse order of creation
    op.drop_table('weather_alerts')
    op.drop_table('storytime_monthly_plans')
    op.drop_table('storytime_annual_plans')
    op.drop_table('sub_leader_assignments')
    op.drop_table('storytime_sub_leaders')
    op.drop_table('caregiver_communications')
    op.drop_table('caregiver_contacts')
    op.drop_table('craft_supply_inventory')
    op.drop_table('storytime_crafts')
    op.drop_table('storytime_rhymes')
    op.drop_table('storytime_songs')
    op.drop_table('repeat_attendees')
    op.drop_table('storytime_attendance')
    op.drop_table('storytime_books')
    op.drop_table('storytime_sessions')
    op.drop_table('storytime_themes')
    op.drop_table('storytime_series')

    # Drop enums
    op.execute('DROP TYPE IF EXISTS craftcomplexity')
    op.execute('DROP TYPE IF EXISTS subleaderstatus')
    op.execute('DROP TYPE IF EXISTS repeatattendeestatus')
    op.execute('DROP TYPE IF EXISTS communicationtemplate')
    op.execute('DROP TYPE IF EXISTS communicationtype')
    op.execute('DROP TYPE IF EXISTS attendeetype')
    op.execute('DROP TYPE IF EXISTS storytimesessionstatus')
    op.execute('DROP TYPE IF EXISTS storytimeseriestype')
    op.execute('DROP TYPE IF EXISTS agegroup')
