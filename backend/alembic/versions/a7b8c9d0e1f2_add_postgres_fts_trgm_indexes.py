"""Add PostgreSQL full-text search tsvector columns, GIN indexes, and trigram indexes.

Implements native PostgreSQL 16 search as the default search engine:
- tsvector generated columns on catalog_items for title, author, subjects, description
- A combined weighted tsvector column for ranked full-text search
- GIN indexes on all tsvector columns
- pg_trgm extension with trigram GIN indexes for fuzzy/typo-tolerant search
- Trigram indexes on subjects and description (title/author already have them)

Revision ID: a7b8c9d0e1f2
Revises: f8a3b2c1d4e5
Create Date: 2026-02-08 12:00:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = 'a7b8c9d0e1f2'
down_revision = 'f8a3b2c1d4e5'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Ensure required extensions exist
    op.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm")
    op.execute("CREATE EXTENSION IF NOT EXISTS unaccent")

    # =========================================================================
    # 1. Add tsvector generated columns on catalog_items
    # =========================================================================

    # Individual tsvector columns for field-specific search
    op.execute("""
        ALTER TABLE catalog_items
        ADD COLUMN IF NOT EXISTS title_tsv tsvector
        GENERATED ALWAYS AS (to_tsvector('english', coalesce(title, ''))) STORED
    """)

    op.execute("""
        ALTER TABLE catalog_items
        ADD COLUMN IF NOT EXISTS author_tsv tsvector
        GENERATED ALWAYS AS (to_tsvector('simple', coalesce(author, ''))) STORED
    """)

    op.execute("""
        ALTER TABLE catalog_items
        ADD COLUMN IF NOT EXISTS subjects_tsv tsvector
        GENERATED ALWAYS AS (to_tsvector('english', coalesce(subjects, ''))) STORED
    """)

    op.execute("""
        ALTER TABLE catalog_items
        ADD COLUMN IF NOT EXISTS description_tsv tsvector
        GENERATED ALWAYS AS (to_tsvector('english', coalesce(description, ''))) STORED
    """)

    # Combined weighted tsvector for ranked search
    # Weights: A=title (highest), B=author, C=subjects, D=description (lowest)
    op.execute("""
        ALTER TABLE catalog_items
        ADD COLUMN IF NOT EXISTS search_tsv tsvector
        GENERATED ALWAYS AS (
            setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
            setweight(to_tsvector('simple', coalesce(author, '')), 'B') ||
            setweight(to_tsvector('english', coalesce(subjects, '')), 'C') ||
            setweight(to_tsvector('english', coalesce(description, '')), 'D')
        ) STORED
    """)

    # =========================================================================
    # 2. GIN indexes on tsvector columns for fast full-text search
    # =========================================================================

    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_catalog_items_title_tsv
        ON catalog_items USING gin (title_tsv)
    """)

    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_catalog_items_author_tsv
        ON catalog_items USING gin (author_tsv)
    """)

    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_catalog_items_subjects_tsv
        ON catalog_items USING gin (subjects_tsv)
    """)

    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_catalog_items_description_tsv
        ON catalog_items USING gin (description_tsv)
    """)

    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_catalog_items_search_tsv
        ON catalog_items USING gin (search_tsv)
    """)

    # =========================================================================
    # 3. Trigram GIN indexes for fuzzy/typo-tolerant search
    #    (title_trgm and author_trgm already exist from pgvector migration)
    # =========================================================================

    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_catalog_items_subjects_trgm
        ON catalog_items USING gin (subjects gin_trgm_ops)
    """)

    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_catalog_items_description_trgm
        ON catalog_items USING gin (description gin_trgm_ops)
    """)

    # =========================================================================
    # 4. Composite indexes for faceted filtering performance
    # =========================================================================

    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_catalog_items_type_status
        ON catalog_items (item_type, status)
    """)

    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_catalog_items_pub_year
        ON catalog_items (publication_year)
        WHERE publication_year IS NOT NULL
    """)

    # =========================================================================
    # 5. Set pg_trgm similarity threshold
    # =========================================================================

    op.execute("SELECT set_limit(0.3)")


def downgrade() -> None:
    # Drop composite indexes
    op.execute("DROP INDEX IF EXISTS ix_catalog_items_pub_year")
    op.execute("DROP INDEX IF EXISTS ix_catalog_items_type_status")

    # Drop trigram indexes
    op.execute("DROP INDEX IF EXISTS ix_catalog_items_description_trgm")
    op.execute("DROP INDEX IF EXISTS ix_catalog_items_subjects_trgm")

    # Drop GIN indexes
    op.execute("DROP INDEX IF EXISTS ix_catalog_items_search_tsv")
    op.execute("DROP INDEX IF EXISTS ix_catalog_items_description_tsv")
    op.execute("DROP INDEX IF EXISTS ix_catalog_items_subjects_tsv")
    op.execute("DROP INDEX IF EXISTS ix_catalog_items_author_tsv")
    op.execute("DROP INDEX IF EXISTS ix_catalog_items_title_tsv")

    # Drop tsvector columns
    op.execute("ALTER TABLE catalog_items DROP COLUMN IF EXISTS search_tsv")
    op.execute("ALTER TABLE catalog_items DROP COLUMN IF EXISTS description_tsv")
    op.execute("ALTER TABLE catalog_items DROP COLUMN IF EXISTS subjects_tsv")
    op.execute("ALTER TABLE catalog_items DROP COLUMN IF EXISTS author_tsv")
    op.execute("ALTER TABLE catalog_items DROP COLUMN IF EXISTS title_tsv")
