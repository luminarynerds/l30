"""
Add indexes to foreign key columns for query performance

Revision ID: d7e8f9a0b1c2
Revises: c1d2e3f4a5b6
Create Date: 2026-01-26
"""
from typing import Sequence, Union
from alembic import op

revision: str = 'd7e8f9a0b1c2'
down_revision: Union[str, None] = 'c1d2e3f4a5b6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # learning.py models
    op.create_index('ix_modules_course_id', 'modules', ['course_id'])
    op.create_index('ix_lessons_module_id', 'lessons', ['module_id'])
    op.create_index('ix_lesson_resources_lesson_id', 'lesson_resources', ['lesson_id'])
    op.create_index('ix_lesson_variants_lesson_id', 'lesson_variants', ['lesson_id'])
    op.create_index('ix_quiz_questions_lesson_id', 'quiz_questions', ['lesson_id'])
    op.create_index('ix_enrollments_user_id', 'enrollments', ['user_id'])
    op.create_index('ix_enrollments_course_id', 'enrollments', ['course_id'])
    op.create_index('ix_lesson_progress_user_id', 'lesson_progress', ['user_id'])
    op.create_index('ix_lesson_progress_lesson_id', 'lesson_progress', ['lesson_id'])
    op.create_index('ix_certificates_user_id', 'certificates', ['user_id'])
    op.create_index('ix_certificates_course_id', 'certificates', ['course_id'])
    op.create_index('ix_quiz_attempts_user_id', 'quiz_attempts', ['user_id'])
    op.create_index('ix_quiz_attempts_lesson_id', 'quiz_attempts', ['lesson_id'])
    op.create_index('ix_user_skills_skill_id', 'user_skills', ['skill_id'])
    op.create_index('ix_role_required_skills_skill_id', 'role_required_skills', ['skill_id'])
    op.create_index('ix_skill_assessment_questions_skill_id', 'skill_assessment_questions', ['skill_id'])

    # gamification.py models
    op.create_index('ix_user_achievements_achievement_id', 'user_achievements', ['achievement_id'])
    op.create_index('ix_lab_completions_lab_id', 'lab_completions', ['lab_id'])

    # learning_path.py models
    op.create_index('ix_path_courses_learning_path_id', 'path_courses', ['learning_path_id'])
    op.create_index('ix_path_courses_course_id', 'path_courses', ['course_id'])
    op.create_index('ix_path_enrollments_user_id', 'path_enrollments', ['user_id'])
    op.create_index('ix_path_enrollments_learning_path_id', 'path_enrollments', ['learning_path_id'])

    # reading.py models
    op.create_index('ix_reading_logs_reviewed_by_id', 'reading_logs', ['reviewed_by_id'])
    op.create_index('ix_reading_programs_created_by_id', 'reading_programs', ['created_by_id'])

    # catalog.py models
    op.create_index('ix_catalog_items_cataloged_by_id', 'catalog_items', ['cataloged_by_id'])

    # acquisition.py models
    op.create_index('ix_selection_list_items_requested_by_id', 'selection_list_items', ['requested_by_id'])
    op.create_index('ix_purchase_orders_approved_by_id', 'purchase_orders', ['approved_by_id'])
    op.create_index('ix_purchase_orders_created_by_id', 'purchase_orders', ['created_by_id'])
    op.create_index('ix_purchase_order_items_catalog_item_id', 'purchase_order_items', ['catalog_item_id'])

    # community.py models
    op.create_index('ix_staff_bios_user_id', 'staff_bios', ['user_id'])
    op.create_index('ix_ernie_sightings_reported_by_id', 'ernie_sightings', ['reported_by_id'])
    op.create_index('ix_cookie_of_week_set_by_id', 'cookie_of_week', ['set_by_id'])


def downgrade() -> None:
    # community.py models
    op.drop_index('ix_cookie_of_week_set_by_id', 'cookie_of_week')
    op.drop_index('ix_ernie_sightings_reported_by_id', 'ernie_sightings')
    op.drop_index('ix_staff_bios_user_id', 'staff_bios')

    # acquisition.py models
    op.drop_index('ix_purchase_order_items_catalog_item_id', 'purchase_order_items')
    op.drop_index('ix_purchase_orders_created_by_id', 'purchase_orders')
    op.drop_index('ix_purchase_orders_approved_by_id', 'purchase_orders')
    op.drop_index('ix_selection_list_items_requested_by_id', 'selection_list_items')

    # catalog.py models
    op.drop_index('ix_catalog_items_cataloged_by_id', 'catalog_items')

    # reading.py models
    op.drop_index('ix_reading_programs_created_by_id', 'reading_programs')
    op.drop_index('ix_reading_logs_reviewed_by_id', 'reading_logs')

    # learning_path.py models
    op.drop_index('ix_path_enrollments_learning_path_id', 'path_enrollments')
    op.drop_index('ix_path_enrollments_user_id', 'path_enrollments')
    op.drop_index('ix_path_courses_course_id', 'path_courses')
    op.drop_index('ix_path_courses_learning_path_id', 'path_courses')

    # gamification.py models
    op.drop_index('ix_lab_completions_lab_id', 'lab_completions')
    op.drop_index('ix_user_achievements_achievement_id', 'user_achievements')

    # learning.py models
    op.drop_index('ix_skill_assessment_questions_skill_id', 'skill_assessment_questions')
    op.drop_index('ix_role_required_skills_skill_id', 'role_required_skills')
    op.drop_index('ix_user_skills_skill_id', 'user_skills')
    op.drop_index('ix_quiz_attempts_lesson_id', 'quiz_attempts')
    op.drop_index('ix_quiz_attempts_user_id', 'quiz_attempts')
    op.drop_index('ix_certificates_course_id', 'certificates')
    op.drop_index('ix_certificates_user_id', 'certificates')
    op.drop_index('ix_lesson_progress_lesson_id', 'lesson_progress')
    op.drop_index('ix_lesson_progress_user_id', 'lesson_progress')
    op.drop_index('ix_enrollments_course_id', 'enrollments')
    op.drop_index('ix_enrollments_user_id', 'enrollments')
    op.drop_index('ix_quiz_questions_lesson_id', 'quiz_questions')
    op.drop_index('ix_lesson_variants_lesson_id', 'lesson_variants')
    op.drop_index('ix_lesson_resources_lesson_id', 'lesson_resources')
    op.drop_index('ix_lessons_module_id', 'lessons')
    op.drop_index('ix_modules_course_id', 'modules')
