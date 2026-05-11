"""Fix all public schema sequences to match their table's MAX(id).

Seeds insert rows with explicit IDs but don't update the autoincrement sequence,
causing 'duplicate key violates unique constraint' on the next INSERT.

Run after any seed: docker compose exec backend python -m app.seeds.fix_sequences
"""

import asyncio
import logging
from sqlalchemy import text
from app.core.database import AsyncSessionLocal

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")


async def fix_sequences():
    async with AsyncSessionLocal() as db:
        # Get all sequences owned by columns (serial/identity)
        result = await db.execute(text("""
            SELECT s.relname AS seq_name,
                   t.relname AS table_name,
                   a.attname AS col_name
            FROM pg_class s
            JOIN pg_depend d ON d.objid = s.oid
            JOIN pg_class t ON t.oid = d.refobjid
            JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = d.refobjsubid
            WHERE s.relkind = 'S'
              AND d.deptype = 'a'
              AND t.relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
            ORDER BY t.relname
        """))
        sequences = result.fetchall()

        fixed = 0
        skipped = 0
        for seq_name, table_name, col_name in sequences:
            try:
                r = await db.execute(text(
                    f'SELECT setval(:seq, COALESCE((SELECT MAX("{col_name}") FROM "{table_name}"), 1))'
                ), {"seq": seq_name})
                new_val = r.scalar()
                fixed += 1
            except Exception:
                skipped += 1

        await db.commit()
        logger.info(f"Fixed {fixed} sequences, skipped {skipped}")


if __name__ == "__main__":
    asyncio.run(fix_sequences())
