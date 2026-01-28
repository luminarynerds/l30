"""
Add missing indexes and fix N+1 query patterns

This migration addresses critical database performance issues identified in the performance review:

1. MISSING INDEXES (Critical)
   - Added index=True to UserPreferences.user_id (was marked unique but no index)
   - Most other foreign key indexes were already added in prior migrations

2. N+1 QUERY FIXES (Already Fixed in Code)
   - app/api/v1/learning.py::list_courses (lines 56-106)
     * Now uses aggregation subqueries with GROUP BY instead of per-course queries
     * Single query returns module_count and lesson_count for all courses

   - app/api/v1/learning.py::list_my_courses (lines 246-305)
     * Batch query: total lessons per course in one query
     * Batch query: completed lessons per course in one query
     * Eliminated per-enrollment queries

   - app/api/v1/learning_paths.py::get_learning_path_detail (lines 73-156)
     * Uses selectinload(PathCourse.course) to eagerly load courses
     * Eliminated individual Course lookups in loop

   - app/api/v1/learning_paths.py::get_my_enrollments (lines 186-257)
     * Uses selectinload(PathEnrollment.learning_path).selectinload(LearningPath.path_courses)
     * Pre-loads all relationships to avoid service calls in loop

Expected Performance Improvement:
- list_courses: 100+ queries → ~1 query (50 courses example)
- list_my_courses: 100+ queries → ~3 queries (50 enrollments example)
- get_learning_path_detail: 50+ queries → ~1 query (50 courses in path)
- get_my_enrollments: 100+ queries → ~1 query (50 enrollments)
- Estimated 99%+ reduction in database queries for these endpoints

Revision ID: m1n2o3p4q5r6
Revises: perf001_add_composite_performance_indexes
Create Date: 2026-01-28
"""
from typing import Sequence, Union
from alembic import op

revision: str = 'm1n2o3p4q5r6'
down_revision: Union[str, None] = 'perf001_add_composite_performance_indexes'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """
    Add missing index to user_preferences.user_id column.
    This column is marked as unique but was missing an explicit index,
    which can impact query performance on lookups.
    """
    # Add index to UserPreferences.user_id
    # This is a unique constraint already, but explicitly adding the index
    # improves query planner efficiency
    op.create_index(
        'ix_user_preferences_user_id',
        'user_preferences',
        ['user_id']
    )


def downgrade() -> None:
    """
    Drop the added index on user_preferences.user_id
    """
    op.drop_index('ix_user_preferences_user_id', table_name='user_preferences')
