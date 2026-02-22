"""Create all missing tables from models

Revision ID: a1b2c3d4e5f7
Revises: 9a8b7c6d5e4f
Create Date: 2026-02-22 03:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f7'
down_revision: Union[str, None] = '9a8b7c6d5e4f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create all missing model tables."""
    # Create genealogy_training_courses if it doesn't exist
    op.execute("""
        CREATE TABLE IF NOT EXISTS genealogy_training_courses (
            id SERIAL PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            difficulty_level VARCHAR(50) NOT NULL,
            duration_minutes INTEGER NOT NULL,
            next_session_day VARCHAR(50),
            next_session_time VARCHAR(50),
            location VARCHAR(255),
            modules VARCHAR(500),
            prerequisites VARCHAR(255),
            is_active BOOLEAN DEFAULT true,
            is_virtual BOOLEAN DEFAULT false,
            max_enrollment INTEGER,
            created_at TIMESTAMP,
            updated_at TIMESTAMP
        )
    """)
    
    # Create indexes for genealogy_training_courses
    op.execute("""CREATE INDEX IF NOT EXISTS ix_genealogy_training_courses_title ON genealogy_training_courses (title)""")
    op.execute("""CREATE INDEX IF NOT EXISTS ix_genealogy_training_courses_difficulty ON genealogy_training_courses (difficulty_level)""")
    op.execute("""CREATE INDEX IF NOT EXISTS ix_genealogy_training_courses_active ON genealogy_training_courses (is_active)""")
    
    # Create course_enrollments if it doesn't exist
    op.execute("""
        CREATE TABLE IF NOT EXISTS course_enrollments (
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL,
            course_id INTEGER NOT NULL,
            enrolled_at TIMESTAMP,
            completed_at TIMESTAMP,
            created_at TIMESTAMP,
            updated_at TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (course_id) REFERENCES genealogy_training_courses(id),
            UNIQUE(user_id, course_id)
        )
    """)
    
    op.execute("""CREATE INDEX IF NOT EXISTS ix_course_enrollments_user ON course_enrollments (user_id)""")
    op.execute("""CREATE INDEX IF NOT EXISTS ix_course_enrollments_course ON course_enrollments (course_id)""")


def downgrade() -> None:
    """Drop missing tables."""
    op.execute("DROP TABLE IF EXISTS course_enrollments CASCADE")
    op.execute("DROP TABLE IF EXISTS genealogy_training_courses CASCADE")
