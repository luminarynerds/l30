"""
Seed script for catalog full-text search infrastructure.

Creates the search_tsv tsvector column, trigger, and GIN indexes
that the PostgresSearchService requires. Idempotent -- safe to run
on every startup.
"""

import logging

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)


async def seed_search_indexes(session: AsyncSession) -> None:
    """Add search_tsv column, trigger, and GIN indexes to catalog_items."""

    # 1. Add tsvector column if missing
    await session.execute(text(
        "ALTER TABLE catalog_items ADD COLUMN IF NOT EXISTS search_tsv tsvector"
    ))

    # 2. Create or replace the trigger function
    await session.execute(text("""
        CREATE OR REPLACE FUNCTION catalog_items_search_tsv_update() RETURNS trigger AS $$
        BEGIN
          NEW.search_tsv :=
            setweight(to_tsvector('english', COALESCE(NEW.title, '')), 'A') ||
            setweight(to_tsvector('english', COALESCE(NEW.author, '')), 'B') ||
            setweight(to_tsvector('english', COALESCE(NEW.subjects, '')), 'C') ||
            setweight(to_tsvector('english', COALESCE(NEW.description, '')), 'D');
          RETURN NEW;
        END;
        $$ LANGUAGE plpgsql
    """))

    # 3. Attach trigger (drop first to ensure correct definition)
    await session.execute(text(
        "DROP TRIGGER IF EXISTS catalog_items_search_tsv_trigger ON catalog_items"
    ))
    await session.execute(text("""
        CREATE TRIGGER catalog_items_search_tsv_trigger
          BEFORE INSERT OR UPDATE OF title, author, subjects, description
          ON catalog_items
          FOR EACH ROW
          EXECUTE FUNCTION catalog_items_search_tsv_update()
    """))

    # 4. Populate search_tsv for any rows that don't have it yet
    result = await session.execute(text(
        "UPDATE catalog_items SET title = title WHERE search_tsv IS NULL"
    ))
    populated = result.rowcount
    if populated:
        logger.info(f"Populated search_tsv for {populated} catalog items")

    # 5. Create GIN indexes (IF NOT EXISTS is idempotent)
    await session.execute(text(
        "CREATE INDEX IF NOT EXISTS ix_catalog_items_search_tsv "
        "ON catalog_items USING gin (search_tsv)"
    ))
    await session.execute(text(
        "CREATE INDEX IF NOT EXISTS ix_catalog_items_title_trgm "
        "ON catalog_items USING gin (title gin_trgm_ops)"
    ))
    await session.execute(text(
        "CREATE INDEX IF NOT EXISTS ix_catalog_items_author_trgm "
        "ON catalog_items USING gin (author gin_trgm_ops)"
    ))

    # 6. Fix enum case for catalog_items enum columns (PG enums created uppercase by SQLAlchemy)
    for enum_type, values in [
        ("catalogingstatus", ["UNCATALOGED", "IN_PROGRESS", "CATALOGED"]),
        ("sensitivitylevel", ["PUBLIC", "SENSITIVE", "CONFIDENTIAL"]),
    ]:
        for val in values:
            lower_val = val.lower()
            # Check if the uppercase value exists before trying to rename
            check = await session.execute(text(
                "SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid "
                "WHERE t.typname = :typname AND e.enumlabel = :label"
            ), {"typname": enum_type, "label": val})
            if check.scalar():
                await session.execute(text(
                    f"ALTER TYPE {enum_type} RENAME VALUE :old_val TO :new_val"
                ), {"old_val": val, "new_val": lower_val})

    await session.commit()
    logger.info("Search indexes and triggers configured")
