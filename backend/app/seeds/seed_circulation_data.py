# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Seed realistic circulation data (checkouts, holds, reviews, reading statuses) for L30 library.

This script populates:
- ~500 historical checkouts (mix of returned, active, overdue)
- ~150 holds (active, ready, fulfilled, expired)
- ~300 catalog reviews (1-5 stars, with text)
- ~400 reading statuses (want to read, currently reading, finished, abandoned)
- Updates catalog_items.total_checkouts to match actual checkout history
"""

import asyncio
import random
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from sqlalchemy import text
from app.core.database import AsyncSessionLocal
from app.models.circulation import Checkout, Hold, CheckoutStatus, HoldStatus
from app.models.review import Review
from app.models.reading_status import ReadingStatus, ShelfStatus

utc = timezone.utc


def past(days_ago: int) -> datetime:
    """Generate a datetime `days_ago` in the past (with random hours)."""
    return datetime.now(utc) - timedelta(
        days=days_ago, hours=random.randint(0, 23), minutes=random.randint(0, 59)
    )


def future(days_ahead: int) -> datetime:
    """Generate a datetime `days_ahead` in the future."""
    return datetime.now(utc) + timedelta(days=days_ahead)


# Review text samples by star rating
REVIEW_TEMPLATES = {
    1: [
        "Couldn't finish this one. Not my cup of tea.",
        "Really disappointed by this book.",
        "Far too slow and predictable.",
    ],
    2: [
        "Had some good moments but overall disappointing.",
        "Not terrible, but I wouldn't recommend it.",
        "Started strong but lost me halfway through.",
    ],
    3: [
        "A solid read. Worth checking out from the library.",
        "Pretty good! Some parts dragged but overall enjoyable.",
        "Decent book. Nothing groundbreaking but worth your time.",
        "Entertaining enough. Good for a lazy weekend.",
    ],
    4: [
        "Really enjoyed this one! Highly recommend.",
        "Excellent page-turner. Couldn't put it down.",
        "Well-written and compelling. Great character development.",
        "Love the author's style. This was fantastic.",
    ],
    5: [
        "One of my favorite books ever. A true gem!",
        "Absolutely incredible. Exceeded all my expectations.",
        "Masterfully written. I'm recommending this to everyone.",
        "This book changed my perspective. Brilliant!",
        "Couldn't stop reading. Best book I've read all year!",
    ],
}


async def seed_circulation():
    """Seed comprehensive circulation data."""
    async with AsyncSessionLocal() as session:
        print("\n=== Seeding Circulation Data ===\n")

        # Fetch all users, items, and branches
        users_result = await session.execute(
            text("SELECT id FROM users WHERE role IN ('patron', 'child')")
        )
        patron_ids = [row[0] for row in users_result.fetchall()]

        items_result = await session.execute(text("SELECT id, item_type FROM catalog_items"))
        all_items = [row for row in items_result.fetchall()]
        all_item_ids = [row[0] for row in all_items]

        # Separate books from other media (for holds/reviews, mostly books)
        books_result = await session.execute(
            text("SELECT id FROM catalog_items WHERE item_type = 'book'")
        )
        book_ids = [row[0] for row in books_result.fetchall()]

        # Get branches for hold pickups
        branches_result = await session.execute(text("SELECT id FROM branches"))
        branch_ids = [row[0] for row in branches_result.fetchall()]

        if not patron_ids or not all_item_ids or not book_ids:
            print("ERROR: Missing required data (patrons, items, or books). Aborting.")
            return

        print(f"Found {len(patron_ids)} patrons, {len(all_item_ids)} items, {len(book_ids)} books")
        if branch_ids:
            print(f"Found {len(branch_ids)} branches for hold pickups\n")

        # ===== CHECKOUTS (target: ~500 total) =====
        print("Seeding CHECKOUTS...")
        existing_checkouts = await session.execute(text("SELECT count(*) FROM checkouts"))
        current_count = existing_checkouts.scalar()
        target_checkouts = 500
        to_add = max(0, target_checkouts - current_count)

        if to_add > 0:
            print(f"  Current: {current_count}, Target: {target_checkouts}, Adding: {to_add}")

            # Split: ~70% returned, ~20% active (due soon), ~10% overdue
            returned_count = int(to_add * 0.70)
            active_count = int(to_add * 0.20)
            overdue_count = to_add - returned_count - active_count

            # Returned checkouts (last 6 months)
            for i in range(returned_count):
                days_out = random.randint(7, 180)
                days_returned = random.randint(3, 28)
                checked_out = past(days_out)
                due = checked_out + timedelta(days=21)
                returned = checked_out + timedelta(days=days_returned)

                checkout = Checkout(
                    user_id=random.choice(patron_ids),
                    item_id=random.choice(all_item_ids),
                    checked_out_at=checked_out,
                    due_date=due,
                    returned_at=returned,
                    status=CheckoutStatus.returned,
                    renewal_count=random.randint(0, 2),
                )
                session.add(checkout)

            # Build set of items with active/overdue checkouts (unique constraint)
            active_items_result = await session.execute(
                text("SELECT item_id FROM checkouts WHERE status IN ('active', 'overdue')")
            )
            used_item_ids = {row[0] for row in active_items_result.fetchall()}
            available_for_checkout = [i for i in all_item_ids if i not in used_item_ids]
            random.shuffle(available_for_checkout)

            # Active checkouts (not returned, due in next 2 weeks)
            now = datetime.now(utc)
            for i in range(min(active_count, len(available_for_checkout))):
                item_id = available_for_checkout.pop()
                checked_out = past(random.randint(1, 14))
                due = checked_out + timedelta(days=21)
                if due <= now:
                    due = now + timedelta(days=random.randint(1, 14))

                checkout = Checkout(
                    user_id=random.choice(patron_ids),
                    item_id=item_id,
                    checked_out_at=checked_out,
                    due_date=due,
                    returned_at=None,
                    status=CheckoutStatus.active,
                    renewal_count=random.randint(0, 1),
                )
                session.add(checkout)

            # Overdue checkouts (past due, not returned)
            for i in range(min(overdue_count, len(available_for_checkout))):
                item_id = available_for_checkout.pop()
                checked_out = past(random.randint(22, 90))
                due = checked_out + timedelta(days=21)

                checkout = Checkout(
                    user_id=random.choice(patron_ids),
                    item_id=item_id,
                    checked_out_at=checked_out,
                    due_date=due,
                    returned_at=None,
                    status=CheckoutStatus.overdue,
                    renewal_count=random.randint(0, 2),
                )
                session.add(checkout)

            print(f"  Added {to_add} checkouts (returned: {returned_count}, active: {active_count}, overdue: {overdue_count})")
        else:
            print(f"  Target already met: {current_count} >= {target_checkouts}")

        # ===== HOLDS (target: ~150 total) =====
        print("\nSeeding HOLDS...")
        existing_holds = await session.execute(text("SELECT count(*) FROM holds"))
        current_hold_count = existing_holds.scalar()
        target_holds = 150
        to_add_holds = max(0, target_holds - current_hold_count)

        if to_add_holds > 0 and branch_ids:
            print(f"  Current: {current_hold_count}, Target: {target_holds}, Adding: {to_add_holds}")

            # Split: ~55% pending, ~30% ready, ~15% fulfilled/expired
            pending_count = int(to_add_holds * 0.55)
            ready_count = int(to_add_holds * 0.30)
            fulfilled_count = int(to_add_holds * 0.10)
            expired_count = to_add_holds - pending_count - ready_count - fulfilled_count

            # Pending holds (waiting)
            for i in range(pending_count):
                hold = Hold(
                    user_id=random.choice(patron_ids),
                    item_id=random.choice(book_ids),
                    status=HoldStatus.pending,
                    position=random.randint(1, 5),
                    pickup_location_id=random.choice(branch_ids),
                )
                hold.created_at = past(random.randint(1, 30))
                session.add(hold)

            # Ready holds (awaiting pickup)
            for i in range(ready_count):
                hold = Hold(
                    user_id=random.choice(patron_ids),
                    item_id=random.choice(book_ids),
                    status=HoldStatus.ready,
                    position=1,
                    notified_at=past(random.randint(1, 7)),
                    pickup_location_id=random.choice(branch_ids),
                )
                hold.created_at = past(random.randint(5, 35))
                session.add(hold)

            # Fulfilled holds
            for i in range(fulfilled_count):
                hold = Hold(
                    user_id=random.choice(patron_ids),
                    item_id=random.choice(book_ids),
                    status=HoldStatus.fulfilled,
                    position=1,
                    notified_at=past(random.randint(10, 40)),
                    pickup_location_id=random.choice(branch_ids),
                )
                hold.created_at = past(random.randint(20, 120))
                session.add(hold)

            # Expired holds
            for i in range(expired_count):
                created = past(random.randint(30, 120))
                hold = Hold(
                    user_id=random.choice(patron_ids),
                    item_id=random.choice(book_ids),
                    status=HoldStatus.expired,
                    position=1,
                    expires_at=created + timedelta(days=7),
                    pickup_location_id=random.choice(branch_ids),
                )
                hold.created_at = created
                session.add(hold)

            print(
                f"  Added {to_add_holds} holds "
                f"(pending: {pending_count}, ready: {ready_count}, fulfilled: {fulfilled_count}, expired: {expired_count})"
            )
        else:
            if not branch_ids:
                print("  Skipped: No branches found")
            else:
                print(f"  Target already met: {current_hold_count} >= {target_holds}")

        await session.flush()

        # ===== REVIEWS (target: ~300 total) =====
        print("\nSeeding REVIEWS...")
        existing_reviews = await session.execute(text("SELECT count(*) FROM reviews"))
        current_review_count = existing_reviews.scalar()
        target_reviews = 300
        to_add_reviews = max(0, target_reviews - current_review_count)

        if to_add_reviews > 0:
            print(f"  Current: {current_review_count}, Target: {target_reviews}, Adding: {to_add_reviews}")

            # Rating distribution: weighted toward 4-5 stars
            # 5%: 1-star, 10%: 2-star, 20%: 3-star, 35%: 4-star, 30%: 5-star
            added = 0
            for i in range(to_add_reviews):
                rating = random.choices(
                    [1, 2, 3, 4, 5], weights=[5, 10, 20, 35, 30], k=1
                )[0]

                patron_id = random.choice(patron_ids)
                book_id = random.choice(book_ids)

                # Check if review already exists for this patron-book pair
                existing = await session.execute(
                    text("SELECT id FROM reviews WHERE user_id = :user_id AND catalog_item_id = :catalog_item_id"),
                    {"user_id": patron_id, "catalog_item_id": book_id},
                )
                if existing.scalar_one_or_none() is not None:
                    continue  # Skip, already reviewed

                review_text = random.choice(REVIEW_TEMPLATES.get(rating, ["Good read."]))

                review = Review(
                    user_id=patron_id,
                    catalog_item_id=book_id,
                    rating=rating,
                    body=review_text,
                    is_staff_review=False,
                    is_published=True,
                )
                review.created_at = past(random.randint(1, 180))
                session.add(review)
                added += 1

            print(f"  Added {added} reviews")

        # ===== READING STATUSES (target: ~400 total) =====
        print("\nSeeding READING STATUSES...")
        existing_statuses = await session.execute(text("SELECT count(*) FROM reading_statuses"))
        current_status_count = existing_statuses.scalar()
        target_statuses = 400
        to_add_statuses = max(0, target_statuses - current_status_count)

        if to_add_statuses > 0:
            print(f"  Current: {current_status_count}, Target: {target_statuses}, Adding: {to_add_statuses}")

            # Distribution: ~15% currently_reading, ~40% want_to_read, ~40% finished, ~5% abandoned
            currently_reading = int(to_add_statuses * 0.15)
            want_to_read = int(to_add_statuses * 0.40)
            finished = int(to_add_statuses * 0.40)
            abandoned = to_add_statuses - currently_reading - want_to_read - finished

            added = 0

            # Currently reading
            for i in range(currently_reading):
                patron_id = random.choice(patron_ids)
                book_id = random.choice(book_ids)

                # Check if already exists
                existing = await session.execute(
                    text(
                        "SELECT id FROM reading_statuses WHERE user_id = :user_id AND catalog_item_id = :catalog_item_id"
                    ),
                    {"user_id": patron_id, "catalog_item_id": book_id},
                )
                if existing.scalar_one_or_none() is not None:
                    continue

                started = past(random.randint(1, 30))
                status = ReadingStatus(
                    user_id=patron_id,
                    catalog_item_id=book_id,
                    status=ShelfStatus.currently_reading,
                    started_at=started,
                )
                status.created_at = started
                session.add(status)
                added += 1

            # Want to read
            for i in range(want_to_read):
                patron_id = random.choice(patron_ids)
                book_id = random.choice(book_ids)

                existing = await session.execute(
                    text(
                        "SELECT id FROM reading_statuses WHERE user_id = :user_id AND catalog_item_id = :catalog_item_id"
                    ),
                    {"user_id": patron_id, "catalog_item_id": book_id},
                )
                if existing.scalar_one_or_none() is not None:
                    continue

                created = past(random.randint(1, 90))
                status = ReadingStatus(
                    user_id=patron_id,
                    catalog_item_id=book_id,
                    status=ShelfStatus.want_to_read,
                )
                status.created_at = created
                session.add(status)
                added += 1

            # Finished
            for i in range(finished):
                patron_id = random.choice(patron_ids)
                book_id = random.choice(book_ids)

                existing = await session.execute(
                    text(
                        "SELECT id FROM reading_statuses WHERE user_id = :user_id AND catalog_item_id = :catalog_item_id"
                    ),
                    {"user_id": patron_id, "catalog_item_id": book_id},
                )
                if existing.scalar_one_or_none() is not None:
                    continue

                started = past(random.randint(30, 180))
                finished_at = started + timedelta(days=random.randint(7, 90))
                status = ReadingStatus(
                    user_id=patron_id,
                    catalog_item_id=book_id,
                    status=ShelfStatus.finished,
                    started_at=started,
                    finished_at=finished_at,
                )
                status.created_at = started
                session.add(status)
                added += 1

            # Abandoned
            for i in range(abandoned):
                patron_id = random.choice(patron_ids)
                book_id = random.choice(book_ids)

                existing = await session.execute(
                    text(
                        "SELECT id FROM reading_statuses WHERE user_id = :user_id AND catalog_item_id = :catalog_item_id"
                    ),
                    {"user_id": patron_id, "catalog_item_id": book_id},
                )
                if existing.scalar_one_or_none() is not None:
                    continue

                started = past(random.randint(20, 150))
                status = ReadingStatus(
                    user_id=patron_id,
                    catalog_item_id=book_id,
                    status=ShelfStatus.did_not_finish,
                    started_at=started,
                )
                status.created_at = started
                session.add(status)
                added += 1

            print(
                f"  Added {added} reading statuses "
                f"(currently reading: {currently_reading}, want to read: {want_to_read}, "
                f"finished: {finished}, abandoned: {abandoned})"
            )

        await session.commit()

        # ===== UPDATE CATALOG_ITEMS.TOTAL_CHECKOUTS =====
        print("\nUpdating catalog_items.total_checkouts...")
        await session.execute(
            text("""
                UPDATE catalog_items
                SET total_checkouts = (
                    SELECT count(*) FROM checkouts
                    WHERE checkouts.item_id = catalog_items.id
                )
            """)
        )
        await session.commit()
        print("  Updated total_checkouts for all items")

        # ===== FINAL COUNTS =====
        print("\n=== Final Circulation Counts ===\n")
        for table_name, table_expr in [
            ("Checkouts", "checkouts"),
            ("Holds", "holds"),
            ("Reviews", "reviews"),
            ("Reading Statuses", "reading_statuses"),
        ]:
            result = await session.execute(text(f"SELECT count(*) FROM {table_expr}"))
            count = result.scalar()
            print(f"  {table_name}: {count}")

        # Detailed checkout breakdown
        breakdown = await session.execute(
            text("""
                SELECT status, count(*) as count FROM checkouts GROUP BY status ORDER BY status
            """)
        )
        print("\n  Checkout breakdown by status:")
        for status, count in breakdown.fetchall():
            print(f"    {status}: {count}")

        # Detailed hold breakdown
        hold_breakdown = await session.execute(
            text("""
                SELECT status, count(*) as count FROM holds GROUP BY status ORDER BY status
            """)
        )
        print("\n  Hold breakdown by status:")
        for status, count in hold_breakdown.fetchall():
            print(f"    {status}: {count}")

        # Rating distribution
        rating_dist = await session.execute(
            text("""
                SELECT rating, count(*) as count FROM reviews WHERE rating IS NOT NULL
                GROUP BY rating ORDER BY rating DESC
            """)
        )
        print("\n  Review rating distribution:")
        for rating, count in rating_dist.fetchall():
            stars = "★" * rating + "☆" * (5 - rating)
            print(f"    {rating} star {stars}: {count}")

        # Reading status breakdown
        status_breakdown = await session.execute(
            text("""
                SELECT status, count(*) as count FROM reading_statuses GROUP BY status ORDER BY status
            """)
        )
        print("\n  Reading status breakdown:")
        for status, count in status_breakdown.fetchall():
            print(f"    {status}: {count}")

        print("\n✓ Circulation data seeding complete!\n")


if __name__ == "__main__":
    asyncio.run(seed_circulation())
