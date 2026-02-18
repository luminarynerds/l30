"""fix_schema_for_seeds

Fix three schema issues so seed scripts can run:
1. catalog_items.sensitivity_level - add server_default 'public'
2. board_meetings - add notice_status, public_comment_enabled,
   public_comment_instructions, accessibility_info columns
3. legal_clinic_registrations - create table matching model

Revision ID: d6e4f8a2b3c5
Revises: c5d9e3f7a1b4
Create Date: 2026-02-18
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect


revision: str = "d6e4f8a2b3c5"
down_revision: Union[str, None] = "c5d9e3f7a1b4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()
    inspector = inspect(conn)

    # ----------------------------------------------------------------
    # 1. catalog_items.sensitivity_level — add server_default 'public'
    # ----------------------------------------------------------------
    catalog_cols = {c["name"] for c in inspector.get_columns("catalog_items")}
    if "sensitivity_level" in catalog_cols:
        # The sensitivitylevel enum uses uppercase values: PUBLIC, SENSITIVE, CONFIDENTIAL
        op.execute(
            "ALTER TABLE catalog_items "
            "ALTER COLUMN sensitivity_level SET DEFAULT 'PUBLIC'"
        )
        # Back-fill any NULLs that may have snuck in
        op.execute(
            "UPDATE catalog_items SET sensitivity_level = 'PUBLIC' "
            "WHERE sensitivity_level IS NULL"
        )

    # Add defaults for integer NOT NULL columns missing defaults
    op.execute("ALTER TABLE catalog_items ALTER COLUMN total_checkouts SET DEFAULT 0")
    op.execute("ALTER TABLE catalog_items ALTER COLUMN share_count SET DEFAULT 0")
    op.execute("UPDATE catalog_items SET total_checkouts = 0 WHERE total_checkouts IS NULL")
    op.execute("UPDATE catalog_items SET share_count = 0 WHERE share_count IS NULL")

    # ----------------------------------------------------------------
    # 2. board_meetings — add missing columns used by seed script
    # ----------------------------------------------------------------
    bm_cols = {c["name"] for c in inspector.get_columns("board_meetings")}

    if "notice_status" not in bm_cols:
        op.execute(
            "ALTER TABLE board_meetings "
            "ADD COLUMN notice_status VARCHAR(50) DEFAULT 'draft'"
        )

    if "public_comment_enabled" not in bm_cols:
        op.execute(
            "ALTER TABLE board_meetings "
            "ADD COLUMN public_comment_enabled BOOLEAN DEFAULT FALSE"
        )

    if "public_comment_instructions" not in bm_cols:
        op.execute(
            "ALTER TABLE board_meetings "
            "ADD COLUMN public_comment_instructions TEXT"
        )

    if "accessibility_info" not in bm_cols:
        op.execute(
            "ALTER TABLE board_meetings "
            "ADD COLUMN accessibility_info TEXT"
        )

    # ----------------------------------------------------------------
    # 3. legal_clinic_registrations — create table if not exists
    # ----------------------------------------------------------------
    existing_tables = set(inspector.get_table_names())
    if "legal_clinic_registrations" not in existing_tables:
        op.execute("""
            CREATE TABLE legal_clinic_registrations (
                id SERIAL PRIMARY KEY,
                clinic_id INTEGER NOT NULL
                    REFERENCES legal_clinics(id) ON DELETE CASCADE,
                patron_id INTEGER
                    REFERENCES users(id) ON DELETE SET NULL,
                name VARCHAR(200) NOT NULL,
                email VARCHAR(255),
                phone VARCHAR(30),
                preferred_contact VARCHAR(20) DEFAULT 'email',
                status VARCHAR(20) NOT NULL DEFAULT 'pending',
                waitlist_position INTEGER,
                accessibility_needs TEXT,
                language_preference VARCHAR(50) DEFAULT 'English',
                interpreter_needed BOOLEAN DEFAULT FALSE,
                issue_description TEXT,
                confirmation_sent BOOLEAN DEFAULT FALSE,
                confirmation_sent_at TIMESTAMPTZ,
                reminder_sent BOOLEAN DEFAULT FALSE,
                reminder_sent_at TIMESTAMPTZ,
                checked_in_at TIMESTAMPTZ,
                follow_up_needed BOOLEAN DEFAULT FALSE,
                follow_up_notes TEXT,
                feedback_rating INTEGER,
                feedback_comments TEXT,
                feedback_submitted_at TIMESTAMPTZ,
                created_at TIMESTAMPTZ DEFAULT NOW(),
                updated_at TIMESTAMPTZ DEFAULT NOW()
            )
        """)
        op.execute(
            "CREATE INDEX ix_legal_clinic_registrations_id "
            "ON legal_clinic_registrations (id)"
        )
        op.execute(
            "CREATE INDEX ix_legal_clinic_reg_patron "
            "ON legal_clinic_registrations (patron_id)"
        )
        op.execute(
            "CREATE INDEX ix_legal_clinic_reg_clinic_status "
            "ON legal_clinic_registrations (clinic_id, status)"
        )


def downgrade() -> None:
    conn = op.get_bind()
    inspector = inspect(conn)

    # 3. Drop legal_clinic_registrations
    existing_tables = set(inspector.get_table_names())
    if "legal_clinic_registrations" in existing_tables:
        op.execute("DROP TABLE legal_clinic_registrations CASCADE")

    # 2. Drop added board_meetings columns
    bm_cols = {c["name"] for c in inspector.get_columns("board_meetings")}
    for col in ("notice_status", "public_comment_enabled",
                "public_comment_instructions", "accessibility_info"):
        if col in bm_cols:
            op.execute(f"ALTER TABLE board_meetings DROP COLUMN {col}")

    # 1. Remove default from sensitivity_level
    catalog_cols = {c["name"] for c in inspector.get_columns("catalog_items")}
    if "sensitivity_level" in catalog_cols:
        op.execute(
            "ALTER TABLE catalog_items "
            "ALTER COLUMN sensitivity_level DROP DEFAULT"
        )
