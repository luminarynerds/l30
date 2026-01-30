"""
Add prerequisite_course_ids to courses table

This migration adds support for course prerequisites in the learning center.
The prerequisite_course_ids column stores an array of course IDs that must
be completed before a user can enroll in a course.

Revision ID: learn001
Revises: legal001
Create Date: 2026-01-30
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision: str = 'learn001'
down_revision: Union[str, None] = 'legal001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add prerequisite_course_ids column to courses table."""
    op.add_column(
        'courses',
        sa.Column('prerequisite_course_ids', JSONB(), nullable=True, server_default='[]')
    )
    # Create an index for better query performance when checking prerequisites
    op.create_index(
        'ix_courses_prerequisite_course_ids',
        'courses',
        ['prerequisite_course_ids'],
        postgresql_using='gin'
    )


def downgrade() -> None:
    """Remove prerequisite_course_ids column from courses table."""
    op.drop_index('ix_courses_prerequisite_course_ids', table_name='courses')
    op.drop_column('courses', 'prerequisite_course_ids')
