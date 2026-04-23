"""sync schema with models - indexes, nullable, FK ondelete, types

Revision ID: 99648f88810f
Revises: b1f8ec5dae56
Create Date: 2026-03-26

This migration brings the DB (created by init_schema_async_raw_sql.py)
into full alignment with the SQLAlchemy models. It covers:
- Missing indexes
- Nullable corrections (timestamp columns)
- FK ondelete='SET NULL' additions
- Type changes (VARCHAR -> TEXT)
- Missing unique constraints
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '99648f88810f'
down_revision: Union[str, None] = 'b1f8ec5dae56'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None






def _safe_op(func, *args, **kwargs):
    """Execute an alembic op, silently skipping if the object already exists or is missing."""
    try:
        func(*args, **kwargs)
    except Exception as e:
        msg = str(e).lower()
        skip_patterns = [
            "already exists", "does not exist", "duplicate",
            "undefined", "could not find", "is not a column",
        ]
        if any(p in msg for p in skip_patterns):
            # Expected for idempotent migrations on pre-existing schema
            pass
        else:
            raise



def _safe_sql(sql):
    """Execute SQL wrapped in a DO block that catches undefined_table errors."""
    _safe_op(op.execute, f"""
        DO $$ BEGIN
            EXECUTE '{sql.replace("'", "''")}';
        EXCEPTION
            WHEN undefined_table THEN NULL;
            WHEN undefined_column THEN NULL;
            WHEN duplicate_object THEN NULL;
            WHEN duplicate_table THEN NULL;
        END $$
    """)


def _create_index_if_not_exists(name, table, columns, unique=False):
    """Create index only if it doesn't already exist."""
    unique_str = "UNIQUE " if unique else ""
    cols = ", ".join(columns)
    _safe_sql(
        f"CREATE {unique_str}INDEX IF NOT EXISTS {name} ON {table} ({cols})"
    )


def _alter_column_if_table_exists(table, column, set_not_null=None, new_type=None):
    """ALTER COLUMN only if the table exists."""
    if set_not_null is True:
        _safe_sql(f"ALTER TABLE {table} ALTER COLUMN {column} SET NOT NULL")
    elif set_not_null is False:
        _safe_sql(f"ALTER TABLE {table} ALTER COLUMN {column} DROP NOT NULL")
    if new_type:
        _safe_sql(f"ALTER TABLE {table} ALTER COLUMN {column} TYPE {new_type}")


def _add_fk_ondelete(table, constraint_name, column, ref_table, ref_column="id", ondelete="SET NULL"):
    """Drop FK and recreate with ondelete, skipping if table doesn't exist."""
    _safe_sql(f"ALTER TABLE {table} DROP CONSTRAINT IF EXISTS {constraint_name}")
    _safe_sql(
        f"ALTER TABLE {table} ADD CONSTRAINT {constraint_name}_{ondelete.lower().replace(' ', '_')} "
        f"FOREIGN KEY ({column}) REFERENCES {ref_table}({ref_column}) ON DELETE {ondelete}"
    )


def upgrade() -> None:
    # -- Nullable corrections (models say NOT NULL, DB has NULL) --
    _alter_column_if_table_exists('book_challenge_notes', 'created_at', set_not_null=True)
    _alter_column_if_table_exists('book_challenge_notes', 'updated_at', set_not_null=True)
    _alter_column_if_table_exists('book_challenges', 'created_at', set_not_null=True)
    _alter_column_if_table_exists('book_challenges', 'updated_at', set_not_null=True)
    _alter_column_if_table_exists('intellectual_freedom_resources', 'created_at', set_not_null=True)
    _alter_column_if_table_exists('intellectual_freedom_resources', 'updated_at', set_not_null=True)
    _alter_column_if_table_exists('courses', 'is_published', set_not_null=False)
    _alter_column_if_table_exists('indie_ebook_borrows', 'is_review_deleted', set_not_null=False)

    # -- Type change --
    _alter_column_if_table_exists('indie_ebooks', 'cover_url', new_type='TEXT')

    # -- Missing indexes (IF NOT EXISTS for safety) --
    _create_index_if_not_exists('ix_catalog_items_item_type', 'catalog_items', ['item_type'])
    _create_index_if_not_exists('ix_catalog_items_publication_year', 'catalog_items', ['publication_year'])
    _create_index_if_not_exists('ix_catalog_items_status', 'catalog_items', ['status'])
    _create_index_if_not_exists('ix_reservations_patron_status', 'computer_reservations', ['patron_id', 'status'])
    _create_index_if_not_exists('ix_reservations_start_status', 'computer_reservations', ['reserved_start_time', 'status'])
    _create_index_if_not_exists('ix_course_feedback_user_id', 'course_feedback', ['user_id'])
    _create_index_if_not_exists('ix_fines_user_status', 'fines', ['user_id', 'status'])
    _create_index_if_not_exists('ix_guest_pass_code', 'guest_passes', ['pass_code'])
    _create_index_if_not_exists('ix_policy_category', 'policy_reviews', ['policy_category'])
    _create_index_if_not_exists('ix_role_required_skills_skill_id', 'role_required_skills', ['skill_id'])
    _create_index_if_not_exists('ix_waitlist_expires', 'room_waitlist', ['expires_at', 'status'])
    _create_index_if_not_exists('ix_waitlist_patron_status', 'room_waitlist', ['patron_id', 'status'])
    _create_index_if_not_exists('ix_users_is_active', 'users', ['is_active'])
    _create_index_if_not_exists('ix_users_patron_status', 'users', ['patron_status'])
    _create_index_if_not_exists('ix_users_role', 'users', ['role'])
    _create_index_if_not_exists('ix_volunteer_hour_logs_volunteer_date', 'volunteer_hour_logs', ['volunteer_id', 'date'])

    # Rename index (ext_id -> external_resource_id)
    _safe_sql("DROP INDEX IF EXISTS ix_external_resource_enrollments_ext_id")
    _create_index_if_not_exists(
        'ix_external_resource_enrollments_external_resource_id',
        'external_resource_enrollments', ['external_resource_id']
    )
    # Drop orphan index
    _safe_sql("DROP INDEX IF EXISTS ix_events_indie_author_id")

    # -- Unique constraint / index reshuffles --
    _safe_sql("ALTER TABLE author_balances DROP CONSTRAINT IF EXISTS author_balances_author_id_key")
    _safe_op(op.execute, "DROP INDEX IF EXISTS ix_author_balances_author_id")
    _create_index_if_not_exists('ix_author_balances_author_id', 'author_balances', ['author_id'], unique=True)

    _safe_op(op.execute, """
        DO $$ BEGIN
            ALTER TABLE ebook_collection_items
                ADD CONSTRAINT uq_collection_ebook UNIQUE (collection_id, metislib_ebook_id);
        EXCEPTION WHEN duplicate_table THEN NULL;
                  WHEN undefined_table THEN NULL;
            WHEN undefined_column THEN NULL;
        END $$
    """)

    # -- FK ondelete='SET NULL' additions --
    _add_fk_ondelete('checkouts', 'checkouts_item_copy_id_fkey', 'item_copy_id', 'item_copies')
    _add_fk_ondelete('decision_trees', 'decision_trees_updated_by_id_fkey', 'updated_by_id', 'users')
    _add_fk_ondelete('decision_trees', 'decision_trees_created_by_id_fkey', 'created_by_id', 'users')
    _add_fk_ondelete('homebound_enrollments', 'homebound_enrollments_assigned_volunteer_id_fkey', 'assigned_volunteer_id', 'delivery_volunteers')
    _add_fk_ondelete('indie_authors', 'indie_authors_application_decided_by_id_fkey', 'application_decided_by_id', 'users')
    _add_fk_ondelete('indie_ebooks', 'indie_ebooks_staff_reviewer_id_fkey', 'staff_reviewer_id', 'users')
    _add_fk_ondelete('staff_knowledge_articles', 'staff_knowledge_articles_created_by_id_fkey', 'created_by_id', 'users')
    _add_fk_ondelete('staff_knowledge_articles', 'staff_knowledge_articles_updated_by_id_fkey', 'updated_by_id', 'users')
    _add_fk_ondelete('staff_qa', 'staff_qa_answered_by_id_fkey', 'answered_by_id', 'users')
    _add_fk_ondelete('staff_qa', 'staff_qa_asked_by_id_fkey', 'asked_by_id', 'users')
    _add_fk_ondelete('staff_qa', 'staff_qa_related_article_id_fkey', 'related_article_id', 'staff_knowledge_articles')

    # Deferred FKs (use_alter=True in models)
    _safe_sql("ALTER TABLE institutional_cards DROP CONSTRAINT IF EXISTS institutional_cards_current_deposit_id_fkey")
    _safe_sql(
        "ALTER TABLE institutional_cards ADD CONSTRAINT institutional_cards_current_deposit_id_fkey_set_null "
        "FOREIGN KEY (current_deposit_id) REFERENCES outreach_deposits(id) ON DELETE SET NULL"
    )
    _safe_sql("ALTER TABLE legal_documents DROP CONSTRAINT IF EXISTS legal_documents_current_version_id_fkey")
    _safe_sql(
        "ALTER TABLE legal_documents ADD CONSTRAINT legal_documents_current_version_id_fkey_set_null "
        "FOREIGN KEY (current_version_id) REFERENCES document_versions(id) ON DELETE SET NULL"
    )

    # -- Column drops (columns exist in DB but not in models) --
    _safe_sql("ALTER TABLE ebook_submission_reviews DROP COLUMN IF EXISTS created_at")
    _safe_sql("ALTER TABLE indie_ebook_waitlist DROP COLUMN IF EXISTS created_at")


def downgrade() -> None:
    raise RuntimeError(
        "Cannot downgrade the schema sync migration. "
        "This brought the DB in line with models from init_schema_async_raw_sql.py."
    )
