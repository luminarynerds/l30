#!/usr/bin/env python3
"""
Apply the featured books migration directly via SQL
"""
import asyncio
import asyncpg

async def apply_migration():
    conn = await asyncpg.connect(
        host='localhost',
        port=5432,
        user='lsc',
        password='wJqDEkgqPDYKOvr07Hwc-wodhwc',
        database='lsc_library'
    )

    try:
        # Check if columns already exist
        result = await conn.fetchval("""
            SELECT COUNT(*)
            FROM information_schema.columns
            WHERE table_name = 'indie_ebooks'
            AND column_name = 'is_featured'
        """)

        if result > 0:
            print("Migration already applied - columns exist")
            return

        print("Applying migration: adding featured and staff picks fields...")

        # Add featured fields
        await conn.execute("""
            ALTER TABLE indie_ebooks
            ADD COLUMN is_featured BOOLEAN NOT NULL DEFAULT FALSE
        """)
        print("  - Added is_featured column")

        await conn.execute("""
            ALTER TABLE indie_ebooks
            ADD COLUMN featured_at TIMESTAMP WITH TIME ZONE
        """)
        print("  - Added featured_at column")

        await conn.execute("""
            ALTER TABLE indie_ebooks
            ADD COLUMN featured_until TIMESTAMP WITH TIME ZONE
        """)
        print("  - Added featured_until column")

        await conn.execute("""
            ALTER TABLE indie_ebooks
            ADD COLUMN featured_order INTEGER
        """)
        print("  - Added featured_order column")

        # Add staff picks fields
        await conn.execute("""
            ALTER TABLE indie_ebooks
            ADD COLUMN is_staff_pick BOOLEAN NOT NULL DEFAULT FALSE
        """)
        print("  - Added is_staff_pick column")

        await conn.execute("""
            ALTER TABLE indie_ebooks
            ADD COLUMN staff_pick_at TIMESTAMP WITH TIME ZONE
        """)
        print("  - Added staff_pick_at column")

        # Create indexes
        await conn.execute("""
            CREATE INDEX ix_indie_ebooks_is_featured ON indie_ebooks (is_featured)
        """)
        print("  - Created index on is_featured")

        await conn.execute("""
            CREATE INDEX ix_indie_ebooks_is_staff_pick ON indie_ebooks (is_staff_pick)
        """)
        print("  - Created index on is_staff_pick")

        print("\nMigration completed successfully!")

    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(apply_migration())
