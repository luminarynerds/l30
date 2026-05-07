#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
L30 Library Test Data Seeder

Simple script to populate test data for L30 Library:
- Test patron accounts
- Sample checkouts (to test circulation)
- Sample holds (to test hold queue)

Usage:
    python scripts/seed_lsc_data.py --patrons --checkouts --holds
    python scripts/seed_lsc_data.py --all
    SEED_CLEAR_CONFIRMED=true python scripts/seed_lsc_data.py --clear  # Clear test data
    python scripts/seed_lsc_data.py --clear --force-clear  # Clear test data (explicit flag)
"""

import argparse
import os
import sys
from datetime import datetime, timedelta
from pathlib import Path
from decimal import Decimal
from app.core.datetime_utils import utc_now

sys.path.insert(0, str(Path(__file__).parent.parent))

from faker import Faker
from sqlalchemy.orm import Session
from app.core.database import SessionLocal
from app.models.models import User
from app.models.patrons import Patron

fake = Faker()
Faker.seed(42)  # Reproducible data


class L30DataSeeder:
    def __init__(self, db: Session):
        self.db = db

    def create_test_patrons(self, count: int = 10):
        """Create test patron accounts"""
        print(f"Creating {count} test patrons...")

        patrons_created = 0
        for i in range(count):
            # Create user account
            email = f"patron{i+1}@l30.org"

            # Check if exists
            existing = self.db.query(User).filter(User.email == email).first()
            if existing:
                print(f"  ⏭️  Patron {email} already exists, skipping")
                continue

            user = User(
                email=email,
                username=fake.user_name() + str(i),
                full_name=fake.name(),
                hashed_password="$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2",  # "password"
                role="patron",
                is_active=True
            )
            self.db.add(user)
            self.db.flush()

            # Create patron profile
            patron = Patron(
                user_id=user.id,
                library_card_number=f"LSC{100000 + i}",
                phone=fake.phone_number()[:20],
                address=fake.street_address()[:200],
                city="L30",
                province="NOS",
                postal_code=fake.postcode()[:10],
                date_of_birth=fake.date_of_birth(minimum_age=18, maximum_age=80),
                patron_type="adult",
                status="active"
            )
            self.db.add(patron)
            patrons_created += 1

        self.db.commit()
        print(f"✅ Created {patrons_created} test patrons")
        return patrons_created

    def create_test_checkouts(self, count: int = 5):
        """Create some active checkouts"""
        print(f"Creating {count} test checkouts...")

        from app.models.circulation import Checkout
        from app.models.catalog import CatalogItem

        # Get some available items
        items = self.db.query(CatalogItem).filter(
            CatalogItem.status == "available"
        ).limit(count).all()

        # Get some patrons
        patrons = self.db.query(Patron).limit(count).all()

        if not items:
            print("  ⚠️  No available catalog items to check out")
            return 0

        if not patrons:
            print("  ⚠️  No patrons available")
            return 0

        checkouts_created = 0
        for item, patron in zip(items, patrons):
            # Check if already checked out
            existing = self.db.query(Checkout).filter(
                Checkout.item_id == item.id,
                Checkout.returned_date == None
            ).first()

            if existing:
                continue

            checkout = Checkout(
                item_id=item.id,
                patron_id=patron.id,
                checkout_date=utc_now() - timedelta(days=fake.random_int(1, 10)),
                due_date=utc_now() + timedelta(days=14),
                renewal_count=0
            )
            self.db.add(checkout)

            # Update item status
            item.status = "checked_out"
            checkouts_created += 1

        self.db.commit()
        print(f"✅ Created {checkouts_created} test checkouts")
        return checkouts_created

    def create_test_holds(self, count: int = 3):
        """Create some hold requests"""
        print(f"Creating {count} test holds...")

        from app.models.circulation import Hold
        from app.models.catalog import CatalogItem

        # Get some checked-out items
        items = self.db.query(CatalogItem).filter(
            CatalogItem.status == "checked_out"
        ).limit(count).all()

        # Get some patrons
        patrons = self.db.query(Patron).limit(count * 2).all()

        if not items:
            print("  ⚠️  No checked-out items to place holds on")
            return 0

        if not patrons:
            print("  ⚠️  No patrons available")
            return 0

        holds_created = 0
        for i, item in enumerate(items):
            patron = patrons[i] if i < len(patrons) else patrons[0]

            # Check if hold already exists
            existing = self.db.query(Hold).filter(
                Hold.item_id == item.id,
                Hold.patron_id == patron.id,
                Hold.status == "active"
            ).first()

            if existing:
                continue

            hold = Hold(
                item_id=item.id,
                patron_id=patron.id,
                placed_date=utc_now(),
                expiration_date=utc_now() + timedelta(days=7),
                status="active",
                queue_position=i + 1
            )
            self.db.add(hold)
            holds_created += 1

        self.db.commit()
        print(f"✅ Created {holds_created} test holds")
        return holds_created

    def clear_test_data(self):
        """Clear all test data (patrons, checkouts, holds)"""
        print("Clearing test data...")

        from app.models.circulation import Checkout, Hold

        # Clear holds
        self.db.query(Hold).delete()

        # Clear checkouts and reset item status
        checkouts = self.db.query(Checkout).all()
        for checkout in checkouts:
            if checkout.item:
                checkout.item.status = "available"
        self.db.query(Checkout).delete()

        # Clear test patrons (those with @l30.org email)
        test_users = self.db.query(User).filter(
            User.email.like('%@l30.org')
        ).all()

        for user in test_users:
            # Delete associated patron record
            self.db.query(Patron).filter(Patron.user_id == user.id).delete()
            self.db.delete(user)

        self.db.commit()
        print("✅ Test data cleared")

    def print_summary(self):
        """Print data summary"""
        print("\n" + "="*50)
        print("L30 LIBRARY DATA SUMMARY")
        print("="*50)

        from app.models.catalog import CatalogItem
        from app.models.circulation import Checkout, Hold

        total_items = self.db.query(CatalogItem).count()
        available_items = self.db.query(CatalogItem).filter(
            CatalogItem.status == "available"
        ).count()
        checked_out = self.db.query(CatalogItem).filter(
            CatalogItem.status == "checked_out"
        ).count()

        total_patrons = self.db.query(Patron).count()
        active_checkouts = self.db.query(Checkout).filter(
            Checkout.returned_date == None
        ).count()
        active_holds = self.db.query(Hold).filter(
            Hold.status == "active"
        ).count()

        print(f"Catalog Items:    {total_items} total ({available_items} available, {checked_out} checked out)")
        print(f"Patrons:          {total_patrons}")
        print(f"Active Checkouts: {active_checkouts}")
        print(f"Active Holds:     {active_holds}")
        print("="*50 + "\n")


def main():
    parser = argparse.ArgumentParser(description="Seed L30 Library test data")
    parser.add_argument("--all", action="store_true", help="Create all test data")
    parser.add_argument("--patrons", action="store_true", help="Create test patrons")
    parser.add_argument("--checkouts", action="store_true", help="Create test checkouts")
    parser.add_argument("--holds", action="store_true", help="Create test holds")
    parser.add_argument("--clear", action="store_true", help="Clear all test data")
    parser.add_argument(
        "--force-clear",
        action="store_true",
        help="Allow destructive clear without SEED_CLEAR_CONFIRMED=true",
    )
    parser.add_argument("--patron-count", type=int, default=10, help="Number of patrons to create")
    parser.add_argument("--checkout-count", type=int, default=5, help="Number of checkouts to create")
    parser.add_argument("--hold-count", type=int, default=3, help="Number of holds to create")

    args = parser.parse_args()

    # Get database session
    db = SessionLocal()
    seeder = L30DataSeeder(db)

    try:
        if args.clear:
            if not args.force_clear and os.getenv("SEED_CLEAR_CONFIRMED", "").lower() != "true":
                print("❌ Refusing to clear test data without confirmation.")
                print("   Set SEED_CLEAR_CONFIRMED=true or pass --force-clear to proceed.")
                return
            seeder.clear_test_data()
            return

        if args.all:
            args.patrons = True
            args.checkouts = True
            args.holds = True

        if not any([args.patrons, args.checkouts, args.holds]):
            parser.print_help()
            return

        # Create data in order
        if args.patrons:
            seeder.create_test_patrons(args.patron_count)

        if args.checkouts:
            seeder.create_test_checkouts(args.checkout_count)

        if args.holds:
            seeder.create_test_holds(args.hold_count)

        # Print summary
        seeder.print_summary()

    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    main()
