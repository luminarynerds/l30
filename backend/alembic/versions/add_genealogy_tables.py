"""Add genealogy tables for research inquiries, training courses, and community archives.

Revision ID: genealogy_001
Revises:
Create Date: 2026-02-04 01:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'genealogy_001'
down_revision = 'f8a07c2b89e9'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create enum types
    genealogy_inquiry_status = postgresql.ENUM('new', 'in_progress', 'responded', 'closed', name='genealogy_inquiry_status')
    genealogy_inquiry_status.create(op.get_bind(), checkfirst=True)

    research_topics = postgresql.ENUM(
        'getting-started', 'vital-records', 'census', 'immigration', 'dna', 'local-resources',
        'using-databases', 'roadblock', 'other',
        name='research_topics'
    )
    research_topics.create(op.get_bind(), checkfirst=True)

    course_level = postgresql.ENUM('beginner', 'intermediate', 'advanced', name='course_level')
    course_level.create(op.get_bind(), checkfirst=True)

    archive_submission_status = postgresql.ENUM(
        'submitted', 'under_review', 'approved', 'rejected', 'published',
        name='archive_submission_status'
    )
    archive_submission_status.create(op.get_bind(), checkfirst=True)

    # Create genealogy_inquiries table
    op.create_table(
        'genealogy_inquiries',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('first_name', sa.String(100), nullable=False),
        sa.Column('last_name', sa.String(100), nullable=False),
        sa.Column('email', sa.String(255), nullable=False),
        sa.Column('phone', sa.String(20), nullable=True),
        sa.Column('preferred_contact', sa.String(20), nullable=False, server_default='email'),
        sa.Column('research_topic', research_topics, nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('current_challenges', sa.Text(), nullable=True),
        sa.Column('status', sa.String(50), nullable=False, server_default='new'),
        sa.Column('response_from_genealogist', sa.Text(), nullable=True),
        sa.Column('responded_by', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('responded_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['responded_by'], ['users.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_genealogy_inquiries_user_id', 'genealogy_inquiries', ['user_id'])
    op.create_index('ix_genealogy_inquiries_email', 'genealogy_inquiries', ['email'])
    op.create_index('ix_genealogy_inquiries_research_topic', 'genealogy_inquiries', ['research_topic'])
    op.create_index('ix_genealogy_inquiries_status', 'genealogy_inquiries', ['status'])
    op.create_index('ix_genealogy_inquiries_created_at', 'genealogy_inquiries', ['created_at'])

    # Create genealogy_training_courses table
    op.create_table(
        'genealogy_training_courses',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('difficulty_level', course_level, nullable=False),
        sa.Column('duration_minutes', sa.Integer(), nullable=False),
        sa.Column('next_session_day', sa.String(50), nullable=True),
        sa.Column('next_session_time', sa.String(50), nullable=True),
        sa.Column('location', sa.String(255), nullable=True),
        sa.Column('modules', sa.String(500), nullable=True),  # JSON-encoded
        sa.Column('prerequisites', sa.String(255), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('is_virtual', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('max_enrollment', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_genealogy_training_courses_title', 'genealogy_training_courses', ['title'])
    op.create_index('ix_genealogy_training_courses_difficulty_level', 'genealogy_training_courses', ['difficulty_level'])
    op.create_index('ix_genealogy_training_courses_is_active', 'genealogy_training_courses', ['is_active'])

    # Create course_enrollments table
    op.create_table(
        'course_enrollments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('course_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.String(50), nullable=False, server_default='registered'),
        sa.Column('completion_percentage', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('enrolled_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('attended_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['course_id'], ['genealogy_training_courses.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('user_id', 'course_id', name='unique_enrollment'),
    )
    op.create_index('ix_course_enrollments_user_id', 'course_enrollments', ['user_id'])
    op.create_index('ix_course_enrollments_course_id', 'course_enrollments', ['course_id'])

    # Create community_archive_submissions table
    op.create_table(
        'community_archive_submissions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('submitter_name', sa.String(255), nullable=False),
        sa.Column('submitter_email', sa.String(255), nullable=False),
        sa.Column('submitter_phone', sa.String(20), nullable=True),
        sa.Column('submitter_relationship', sa.String(100), nullable=True),
        sa.Column('material_type', sa.String(100), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('date_or_period', sa.String(100), nullable=True),
        sa.Column('location', sa.String(255), nullable=True),
        sa.Column('people_involved', sa.Text(), nullable=True),
        sa.Column('historical_significance', sa.Text(), nullable=True),
        sa.Column('is_public', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('access_level', sa.String(50), nullable=False, server_default='public'),
        sa.Column('restriction_notes', sa.Text(), nullable=True),
        sa.Column('submitter_owns_material', sa.Boolean(), nullable=False),
        sa.Column('has_permission', sa.Boolean(), nullable=True),
        sa.Column('permission_details', sa.Text(), nullable=True),
        sa.Column('creative_commons_license', sa.String(100), nullable=True, server_default='CC-BY-4.0'),
        sa.Column('file_url', sa.String(500), nullable=True),
        sa.Column('file_type', sa.String(50), nullable=True),
        sa.Column('file_size', sa.Integer(), nullable=True),
        sa.Column('status', sa.String(50), nullable=False, server_default='submitted'),
        sa.Column('review_notes', sa.Text(), nullable=True),
        sa.Column('reviewed_by', sa.Integer(), nullable=True),
        sa.Column('reviewed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('published_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['reviewed_by'], ['users.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_community_archive_submissions_user_id', 'community_archive_submissions', ['user_id'])
    op.create_index('ix_community_archive_submissions_email', 'community_archive_submissions', ['submitter_email'])
    op.create_index('ix_community_archive_submissions_status', 'community_archive_submissions', ['status'])
    op.create_index('ix_community_archive_submissions_is_public', 'community_archive_submissions', ['is_public'])
    op.create_index('ix_community_archive_submissions_created_at', 'community_archive_submissions', ['created_at'])
    op.create_index('ix_community_archive_submissions_material_type', 'community_archive_submissions', ['material_type'])


def downgrade() -> None:
    # Drop tables
    op.drop_table('community_archive_submissions')
    op.drop_table('course_enrollments')
    op.drop_table('genealogy_training_courses')
    op.drop_table('genealogy_inquiries')

    # Drop enum types
    op.execute('DROP TYPE IF EXISTS archive_submission_status;')
    op.execute('DROP TYPE IF EXISTS course_level;')
    op.execute('DROP TYPE IF EXISTS research_topics;')
    op.execute('DROP TYPE IF EXISTS genealogy_inquiry_status;')
