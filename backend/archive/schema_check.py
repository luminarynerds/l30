#!/usr/bin/env python3
"""Check schema of key tables."""

import asyncio
import asyncpg

DATABASE_URL = "postgresql://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library"

async def get_table_columns(conn, table_name):
    """Get columns for a table."""
    query = """
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = $1
        ORDER BY ordinal_position
    """
    return await conn.fetch(query, table_name)

async def main():
    conn = await asyncpg.connect(DATABASE_URL)

    try:
        tables = ['catalog_items', 'item_copies', 'checkouts', 'holds', 'fines', 'rooms']

        for table in tables:
            print(f"\n{table.upper()} SCHEMA:")
            print("-" * 60)
            columns = await get_table_columns(conn, table)
            if columns:
                for col in columns:
                    nullable = "NULL" if col['is_nullable'] == 'YES' else "NOT NULL"
                    print(f"  {col['column_name']:30} {col['data_type']:20} {nullable}")
            else:
                print(f"  Table not found")

    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(main())
