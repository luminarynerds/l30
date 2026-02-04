#!/usr/bin/env python3
"""
Seed Active Checkouts - Enables check-in workflow testing

Creates example active checkouts so staff can test the check-in workflow.
Also creates some overdue checkouts for testing fine calculation.
"""
import sys, os
from pathlib import Path
from datetime import datetime, timezone, timedelta
import asyncio
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library")
engine = create_async_engine(DATABASE_URL)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

async def seed_active_checkouts():
    """Create active checkouts for testing check-in workflow"""
    async with async_session() as session:
        try:
            print("=" * 70)
            print("🔄 Seeding Active Checkouts")
            print("=" * 70)

            # Get users (skip admin)
            result = await session.execute(text(
                "SELECT id FROM users WHERE role IN ('PATRON', 'STAFF') LIMIT 5"
            ))
            user_ids = [row[0] for row in result.fetchall()]

            if not user_ids:
                print("❌ No patron/staff accounts found")
                return

            # Get item copies
            result = await session.execute(text(
                "SELECT id, catalog_item_id FROM item_copies LIMIT 10"
            ))
            item_copies = [row for row in result.fetchall()]

            if not item_copies:
                print("❌ No item copies found. Run seed_item_copies.py first.")
                return

            checkouts_created = 0
            now = datetime.now(timezone.utc)
            default_loan_days = 21

            for idx, (item_copy_id, catalog_item_id) in enumerate(item_copies[:8]):
                user_id = user_ids[idx % len(user_ids)]

                # Mix of current and overdue
                if idx % 3 == 0:
                    # Overdue (due 5 days ago)
                    checkout_date = now - timedelta(days=26)
                    due_date = now - timedelta(days=5)
                else:
                    # Current (due in future)
                    checkout_date = now - timedelta(days=5)
                    due_date = now + timedelta(days=default_loan_days - 5)

                await session.execute(text("""
                    INSERT INTO checkouts
                    (user_id, item_copy_id, catalog_item_id, checkout_date, due_date, status, created_at, updated_at)
                    VALUES (:user_id, :item_copy_id, :catalog_item_id, :checkout_date, :due_date, :status, :now, :now)
                """), {
                    "user_id": user_id,
                    "item_copy_id": item_copy_id,
                    "catalog_item_id": catalog_item_id,
                    "checkout_date": checkout_date,
                    "due_date": due_date,
                    "status": "active",
                    "now": now
                })

                # Mark item copies as checked out
                await session.execute(text("""
                    UPDATE item_copies
                    SET status = 'checked_out'
                    WHERE id = :id
                """), {"id": item_copy_id})

                checkouts_created += 1

            await session.commit()

            # Verify
            result = await session.execute(text("SELECT COUNT(*) FROM checkouts"))
            total_checkouts = result.scalar()

            result = await session.execute(text("SELECT COUNT(*) FROM item_copies WHERE status = 'checked_out'"))
            checked_out = result.scalar()

            print()
            print("=" * 70)
            print(f"✅ SEEDING COMPLETE!")
            print("=" * 70)
            print(f"✓ Created {checkouts_created} active checkouts")
            print(f"✓ Total checkouts in system: {total_checkouts}")
            print(f"✓ Item copies checked out: {checked_out}")
            print()
            print("Checkout Status:")
            result = await session.execute(text(
                "SELECT status, COUNT(*) FROM checkouts GROUP BY status"
            ))
            for status, count in result.fetchall():
                print(f"  • {status}: {count}")

            print()
            print("Overdue Status:")
            result = await session.execute(text(f"""
                SELECT COUNT(*) FROM checkouts
                WHERE due_date < '{now}'
            """))
            overdue_count = result.scalar()
            print(f"  • Overdue checkouts: {overdue_count}")
            print(f"  • Current checkouts: {total_checkouts - overdue_count}")

            print()
            print("✅ Checkouts ready for check-in workflow testing!")
            print("   Staff can now test returning items to the library.")

        except Exception as e:
            print(f"❌ Error seeding checkouts: {e}")
            await session.rollback()
            raise

async def main():
    try:
        await seed_active_checkouts()
    finally:
        await engine.dispose()

if __name__ == "__main__":
    asyncio.run(main())
