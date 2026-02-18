"""add_missing_tables_round2

Creates user_follows, comic_content_advisories, and comic_issue_creators tables
that were missing from the database and causing 500 errors.

Revision ID: b4c8d2e6f3a7
Revises: a3b7c9d1e5f2
Create Date: 2026-02-18
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "b4c8d2e6f3a7"
down_revision: Union[str, None] = "a3b7c9d1e5f2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _create_enum_safe(name: str, values: list[str]) -> str:
    val_str = ", ".join(f"'{v}'" for v in values)
    return (
        f"DO $$ BEGIN "
        f"CREATE TYPE {name} AS ENUM ({val_str}); "
        f"EXCEPTION WHEN duplicate_object THEN NULL; "
        f"END $$;"
    )


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing = set(inspector.get_table_names())

    # 1. user_follows
    if "user_follows" not in existing:
        op.execute("""
            CREATE TABLE user_follows (
                id SERIAL PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                author_id UUID NOT NULL REFERENCES tracker_authors(id) ON DELETE CASCADE,
                profile_type VARCHAR(20) DEFAULT 'parent',
                notify_on_release BOOLEAN DEFAULT true,
                notify_days_before INTEGER DEFAULT 7,
                created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT uq_user_follows_user_author UNIQUE (user_id, author_id)
            );
        """)
    op.execute("CREATE INDEX IF NOT EXISTS ix_user_follows_user_id ON user_follows (user_id);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_user_follows_author_id ON user_follows (author_id);")

    # 2. comic_content_advisories
    if "comic_content_advisories" not in existing:
        op.execute("""
            CREATE TABLE comic_content_advisories (
                id SERIAL PRIMARY KEY,
                issue_id INTEGER NOT NULL REFERENCES comic_issues(id),
                warning_type VARCHAR(100) NOT NULL,
                severity VARCHAR(20),
                description TEXT NOT NULL,
                appears_in_pages VARCHAR(100),
                recurring BOOLEAN DEFAULT false,
                added_by_id INTEGER REFERENCES users(id)
            );
        """)
    op.execute("CREATE INDEX IF NOT EXISTS ix_comic_content_advisories_issue_id ON comic_content_advisories (issue_id);")

    # 3. comic_issue_creators
    if "comic_issue_creators" not in existing:
        op.execute("""
            CREATE TABLE comic_issue_creators (
                id SERIAL PRIMARY KEY,
                issue_id INTEGER NOT NULL REFERENCES comic_issues(id),
                creator_name VARCHAR(255) NOT NULL,
                creator_role VARCHAR(100) NOT NULL,
                display_order INTEGER,
                creator_authority_id VARCHAR(255),
                creator_authority_source VARCHAR(50),
                CONSTRAINT unique_issue_creator_role UNIQUE (issue_id, creator_name, creator_role)
            );
        """)
    op.execute("CREATE INDEX IF NOT EXISTS ix_comic_issue_creators_issue_id ON comic_issue_creators (issue_id);")
    op.execute("CREATE INDEX IF NOT EXISTS ix_comic_issue_creators_creator_name ON comic_issue_creators (creator_name);")


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS comic_issue_creators;")
    op.execute("DROP TABLE IF EXISTS comic_content_advisories;")
    op.execute("DROP TABLE IF EXISTS user_follows;")
