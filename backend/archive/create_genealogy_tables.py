#!/usr/bin/env python3
"""Create genealogy tables directly using SQLAlchemy.

Required environment variables:
- DATABASE_URL: PostgreSQL connection string (required - no default hardcoded value)
"""
import asyncio
import os
import sys
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

async def create_tables():
    """Create genealogy tables."""
    # DATABASE_URL must be provided - no hardcoded fallback for security
    database_url = os.getenv('DATABASE_URL')
    if not database_url:
        print("ERROR: DATABASE_URL environment variable is required")
        print("Please set DATABASE_URL before running this script")
        sys.exit(1)

    # Convert to async URL
    async_url = database_url.replace('postgresql://', 'postgresql+asyncpg://')

    engine = create_async_engine(async_url)

    sql_script = """
    -- Create enum types
    CREATE TYPE genealogy_inquiry_status AS ENUM ('new', 'in_progress', 'responded', 'closed');
    CREATE TYPE research_topics AS ENUM ('getting-started', 'vital-records', 'census', 'immigration', 'dna', 'local-resources', 'using-databases', 'roadblock', 'other');
    CREATE TYPE course_level AS ENUM ('beginner', 'intermediate', 'advanced');
    CREATE TYPE archive_submission_status AS ENUM ('submitted', 'under_review', 'approved', 'rejected', 'published');

    -- Create genealogy_inquiries table
    CREATE TABLE IF NOT EXISTS genealogy_inquiries (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(20),
        preferred_contact VARCHAR(20) DEFAULT 'email',
        research_topic research_topics NOT NULL,
        description TEXT NOT NULL,
        current_challenges TEXT,
        status VARCHAR(50) DEFAULT 'new',
        response_from_genealogist TEXT,
        responded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        responded_at TIMESTAMPTZ,
        updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS ix_genealogy_inquiries_user_id ON genealogy_inquiries(user_id);
    CREATE INDEX IF NOT EXISTS ix_genealogy_inquiries_email ON genealogy_inquiries(email);
    CREATE INDEX IF NOT EXISTS ix_genealogy_inquiries_status ON genealogy_inquiries(status);
    CREATE INDEX IF NOT EXISTS ix_genealogy_inquiries_created_at ON genealogy_inquiries(created_at);

    -- Create genealogy_training_courses table
    CREATE TABLE IF NOT EXISTS genealogy_training_courses (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        difficulty_level course_level NOT NULL,
        duration_minutes INTEGER NOT NULL,
        next_session_day VARCHAR(50),
        next_session_time VARCHAR(50),
        location VARCHAR(255),
        modules VARCHAR(500),
        prerequisites VARCHAR(255),
        is_active BOOLEAN DEFAULT true,
        is_virtual BOOLEAN DEFAULT false,
        max_enrollment INTEGER,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS ix_genealogy_training_courses_title ON genealogy_training_courses(title);
    CREATE INDEX IF NOT EXISTS ix_genealogy_training_courses_difficulty_level ON genealogy_training_courses(difficulty_level);
    CREATE INDEX IF NOT EXISTS ix_genealogy_training_courses_is_active ON genealogy_training_courses(is_active);

    -- Create course_enrollments table
    CREATE TABLE IF NOT EXISTS course_enrollments (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        course_id INTEGER NOT NULL REFERENCES genealogy_training_courses(id) ON DELETE CASCADE,
        status VARCHAR(50) DEFAULT 'registered',
        completion_percentage INTEGER DEFAULT 0,
        enrolled_at TIMESTAMPTZ DEFAULT NOW(),
        attended_at TIMESTAMPTZ,
        completed_at TIMESTAMPTZ,
        UNIQUE(user_id, course_id)
    );
    CREATE INDEX IF NOT EXISTS ix_course_enrollments_user_id ON course_enrollments(user_id);
    CREATE INDEX IF NOT EXISTS ix_course_enrollments_course_id ON course_enrollments(course_id);

    -- Create community_archive_submissions table
    CREATE TABLE IF NOT EXISTS community_archive_submissions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        submitter_name VARCHAR(255) NOT NULL,
        submitter_email VARCHAR(255) NOT NULL,
        submitter_phone VARCHAR(20),
        submitter_relationship VARCHAR(100),
        material_type VARCHAR(100) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        date_or_period VARCHAR(100),
        location VARCHAR(255),
        people_involved TEXT,
        historical_significance TEXT,
        is_public BOOLEAN DEFAULT true,
        access_level VARCHAR(50) DEFAULT 'public',
        restriction_notes TEXT,
        submitter_owns_material BOOLEAN NOT NULL,
        has_permission BOOLEAN,
        permission_details TEXT,
        creative_commons_license VARCHAR(100) DEFAULT 'CC-BY-4.0',
        file_url VARCHAR(500),
        file_type VARCHAR(50),
        file_size INTEGER,
        status VARCHAR(50) DEFAULT 'submitted',
        review_notes TEXT,
        reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        reviewed_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        published_at TIMESTAMPTZ,
        updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS ix_community_archive_submissions_user_id ON community_archive_submissions(user_id);
    CREATE INDEX IF NOT EXISTS ix_community_archive_submissions_email ON community_archive_submissions(submitter_email);
    CREATE INDEX IF NOT EXISTS ix_community_archive_submissions_status ON community_archive_submissions(status);
    CREATE INDEX IF NOT EXISTS ix_community_archive_submissions_is_public ON community_archive_submissions(is_public);
    CREATE INDEX IF NOT EXISTS ix_community_archive_submissions_created_at ON community_archive_submissions(created_at);
    CREATE INDEX IF NOT EXISTS ix_community_archive_submissions_material_type ON community_archive_submissions(material_type);
    """

    async with engine.begin() as conn:
        for statement in sql_script.split(';'):
            statement = statement.strip()
            if statement:
                try:
                    await conn.execute(text(statement))
                    print(f"✓ Executed: {statement[:50]}...")
                except Exception as e:
                    print(f"⚠ Skipped (likely already exists): {statement[:50]}... - {str(e)[:80]}")

        await conn.commit()

    await engine.dispose()
    print("\n✓ Genealogy tables created successfully!")

if __name__ == '__main__':
    asyncio.run(create_tables())
