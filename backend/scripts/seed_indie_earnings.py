"""
Seed indie author earnings data for demo purposes.
Creates borrow records, royalty transactions, balances, payout history,
and payout settings for Emily Rose (erose@example.com) to demonstrate
the full payout UI.
"""

import asyncio
from datetime import datetime, timezone, timedelta
from decimal import Decimal
import random
import secrets

from sqlalchemy import select, text
from app.core.database import async_session_maker


async def seed_earnings():
    async with async_session_maker() as db:
        # Get Emily Rose's author record
        result = await db.execute(text(
            "SELECT ia.id, ia.user_id FROM indie_authors ia "
            "JOIN users u ON u.id = ia.user_id WHERE u.email = 'erose@example.com'"
        ))
        row = result.fetchone()
        if not row:
            print("Emily Rose not found!")
            return

        author_id = row[0]
        user_id = row[1]
        print(f"Seeding earnings for Emily Rose (author_id={author_id}, user_id={user_id})")

        # Get her ebooks
        ebook_result = await db.execute(text(
            "SELECT id, title FROM indie_ebooks WHERE author_id = :aid"
        ), {"aid": author_id})
        ebooks = ebook_result.fetchall()
        if not ebooks:
            print("No ebooks found for Emily Rose!")
            return

        print(f"Found {len(ebooks)} ebooks: {[e[1] for e in ebooks]}")

        # Get patron user IDs for fake borrowers (enum is uppercase)
        patron_result = await db.execute(text(
            "SELECT id FROM users WHERE role = 'PATRON' LIMIT 8"
        ))
        patron_ids = [r[0] for r in patron_result.fetchall()]
        if not patron_ids:
            # Fallback: use any non-author user
            patron_result = await db.execute(text(
                "SELECT id FROM users WHERE id != :uid LIMIT 8"
            ), {"uid": user_id})
            patron_ids = [r[0] for r in patron_result.fetchall()]
        print(f"Using {len(patron_ids)} patron IDs for borrows")

        # Clear existing data for clean re-seed (order matters for FK constraints)
        await db.execute(text("DELETE FROM royalty_transactions WHERE author_id = :aid"), {"aid": author_id})
        for ebook in ebooks:
            await db.execute(text("DELETE FROM indie_ebook_borrows WHERE ebook_id = :eid"), {"eid": ebook[0]})
        await db.execute(text("DELETE FROM author_balances WHERE author_id = :aid"), {"aid": author_id})
        await db.execute(text("DELETE FROM author_payout_history WHERE author_id = :aid"), {"aid": author_id})
        await db.execute(text("DELETE FROM author_payout_settings WHERE author_id = :aid"), {"aid": author_id})

        now = datetime.now(timezone.utc)
        transactions = []

        # Generate 3 months of transactions
        for days_ago in range(90, 0, -1):
            tx_date = now - timedelta(days=days_ago)

            # Random number of borrows per day (weighted toward popular book)
            for ebook in ebooks:
                ebook_id = ebook[0]
                # More borrows for the romance novel
                max_borrows = 3 if "Love Brews" in ebook[1] else 2
                num_borrows = random.randint(0, max_borrows)

                for _ in range(num_borrows):
                    rate = Decimal("0.15")
                    amount = rate

                    # Older transactions are PAID, recent ones EARNED or PENDING
                    if days_ago > 60:
                        status = "paid"
                        paid_date = tx_date + timedelta(days=14)
                        borrow_status = "returned"
                        returned_at = tx_date + timedelta(days=7)
                    elif days_ago > 14:
                        status = "earned"
                        paid_date = None
                        borrow_status = "returned"
                        returned_at = tx_date + timedelta(days=7)
                    else:
                        status = "pending"
                        paid_date = None
                        borrow_status = "active"
                        returned_at = None

                    borrower_id = random.choice(patron_ids)

                    transactions.append({
                        "author_id": author_id,
                        "ebook_id": ebook_id,
                        "borrower_id": borrower_id,
                        "amount": float(amount),
                        "royalty_rate": float(rate),
                        "status": status,
                        "borrow_status": borrow_status,
                        "transaction_date": tx_date,
                        "paid_date": paid_date,
                        "returned_at": returned_at,
                    })

        # Insert borrow + royalty transaction pairs
        for tx in transactions:
            access_token = secrets.token_hex(32)
            borrowed_at = tx["transaction_date"]
            due_at = borrowed_at + timedelta(days=14)

            # Create the borrow record first
            borrow_result = await db.execute(text("""
                INSERT INTO indie_ebook_borrows
                    (ebook_id, user_id, borrowed_at, due_at, returned_at,
                     status, access_token, download_count, max_downloads,
                     created_at, updated_at)
                VALUES
                    (:ebook_id, :user_id, :borrowed_at, :due_at, :returned_at,
                     :status, :access_token, :download_count, 5,
                     :created_at, :created_at)
                RETURNING id
            """), {
                "ebook_id": tx["ebook_id"],
                "user_id": tx["borrower_id"],
                "borrowed_at": borrowed_at,
                "due_at": due_at,
                "returned_at": tx["returned_at"],
                "status": tx["borrow_status"],
                "access_token": access_token,
                "download_count": random.randint(1, 3),
                "created_at": borrowed_at,
            })
            borrow_id = borrow_result.scalar()

            # Create the royalty transaction linked to this borrow
            await db.execute(text("""
                INSERT INTO royalty_transactions
                    (author_id, ebook_id, borrow_id, amount, royalty_rate,
                     status, transaction_date, paid_date, created_at, updated_at)
                VALUES
                    (:author_id, :ebook_id, :borrow_id, :amount, :royalty_rate,
                     :status, :tx_date, :paid_date, NOW(), NOW())
            """), {
                "author_id": tx["author_id"],
                "ebook_id": tx["ebook_id"],
                "borrow_id": borrow_id,
                "amount": tx["amount"],
                "royalty_rate": tx["royalty_rate"],
                "status": tx["status"],
                "tx_date": tx["transaction_date"],
                "paid_date": tx["paid_date"],
            })

        # Calculate totals
        paid_total = sum(tx["amount"] for tx in transactions if tx["status"] == "paid")
        earned_total = sum(tx["amount"] for tx in transactions if tx["status"] == "earned")
        pending_total = sum(tx["amount"] for tx in transactions if tx["status"] == "pending")
        total_count = len(transactions)
        total_checkouts = total_count

        print(f"Created {total_count} royalty transactions")
        print(f"  PAID: ${paid_total:.2f} ({sum(1 for t in transactions if t['status']=='paid')} txns)")
        print(f"  EARNED: ${earned_total:.2f} ({sum(1 for t in transactions if t['status']=='earned')} txns)")
        print(f"  PENDING: ${pending_total:.2f} ({sum(1 for t in transactions if t['status']=='pending')} txns)")

        # Create author balance (table has no created_at/updated_at)
        await db.execute(text("""
            INSERT INTO author_balances
                (author_id, available_balance, paid_balance, pending_payout_amount,
                 total_transactions, total_checkouts, last_payout_date)
            VALUES
                (:author_id, :available, :paid, :pending, :total_tx, :total_co, :last_payout)
        """), {
            "author_id": author_id,
            "available": earned_total,
            "paid": paid_total,
            "pending": pending_total,
            "total_tx": total_count,
            "total_co": total_checkouts,
            "last_payout": now - timedelta(days=30),
        })
        print("Created author balance record")

        # Create payout history (2 past payouts)
        payout_amounts = [paid_total * 0.4, paid_total * 0.6]
        for i, amount in enumerate(payout_amounts):
            days = 60 - (i * 30)
            requested = now - timedelta(days=days)
            processed = requested + timedelta(hours=2)
            await db.execute(text("""
                INSERT INTO author_payout_history
                    (author_id, amount, status, stripe_transfer_id, transaction_count,
                     requested_at, processed_at, created_at, updated_at)
                VALUES
                    (:author_id, :amount, 'success', :stripe_id, :tx_count,
                     :requested, :processed, NOW(), NOW())
            """), {
                "author_id": author_id,
                "amount": amount,
                "stripe_id": f"tr_demo_{random.randint(100000, 999999)}",
                "tx_count": int(total_count * (0.4 if i == 0 else 0.6) * 0.33),
                "requested": requested,
                "processed": processed,
            })
        print("Created 2 payout history records")

        # Create payout settings (table has no created_at/updated_at)
        await db.execute(text("""
            INSERT INTO author_payout_settings
                (author_id, payout_frequency, minimum_payout_amount,
                 notify_on_payout, notify_on_checkout, notify_earnings_summary)
            VALUES
                (:author_id, 'monthly', 25.00, true, false, true)
        """), {"author_id": author_id})
        print("Created payout settings (monthly, $25 min)")

        await db.commit()
        print(f"\nDone! Login as erose@example.com / demo123 to see the earnings UI.")


if __name__ == "__main__":
    asyncio.run(seed_earnings())
