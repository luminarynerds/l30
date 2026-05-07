#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed notification preferences and sample notifications for the LSC Library System.

This script:
1. Creates default notification preferences for all users
2. Creates sample patron notifications for testing the live notification system
3. Demonstrates various notification types and states
"""

import asyncio
import sys
from pathlib import Path
from datetime import datetime, timedelta, timezone

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import text, select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from app.core.config import get_settings
from app.models.user import User
from app.models.notification import NotificationPreferences

settings = get_settings()


async def seed_notification_preferences():
    """Create default notification preferences for all users who don't have them."""
    engine = create_async_engine(settings.database_url)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        print("Creating notification preferences...")

        try:
            # Get all users
            result = await session.execute(select(User))
            users = result.scalars().all()

            if not users:
                print("   No users found. Run seed_test_accounts.py first.")
                return

            created_count = 0
            existing_count = 0

            for user in users:
                # Check if preferences already exist
                result = await session.execute(
                    select(NotificationPreferences).where(
                        NotificationPreferences.user_id == user.id
                    )
                )
                existing_prefs = result.scalar_one_or_none()

                if existing_prefs:
                    existing_count += 1
                    continue

                # Create default preferences
                prefs = NotificationPreferences(
                    user_id=user.id,
                    # Email preferences (all enabled by default)
                    email_checkout_receipt=True,
                    email_due_date_reminder=True,
                    email_overdue_notice=True,
                    email_hold_ready=True,
                    email_hold_expiring=True,
                    email_hold_cancelled=False,
                    email_fine_notice=True,
                    # Timing preferences
                    due_date_reminder_days=2,
                    hold_expiring_reminder_days=2,
                    overdue_notice_intervals=[1, 7, 14],
                    # Training preferences
                    email_training_new_course=True,
                    email_training_course_completed=True,
                    email_training_milestone=True,
                    email_training_certificate=True,
                    email_training_streak_reminder=False,
                    email_training_new_content=True,
                    email_training_skill_assessment=True,
                    email_training_weekly_digest=False,
                    # SMS preferences (disabled by default)
                    sms_notifications_enabled=False,
                    sms_phone_number=None,
                    sms_phone_verified=False,
                    # Board governance preferences (for staff/admin)
                    email_board_meeting_scheduled=True,
                    email_board_agenda_published=True,
                    email_board_vote_reminder=True,
                    email_board_motion_updates=True,
                    email_board_resolution_adopted=True,
                    email_board_action_item_due=True,
                    email_board_action_item_assigned=True,
                    email_board_document_published=True,
                    email_board_public_comment_received=False,
                    email_board_comment_period_alerts=True,
                    email_board_committee_appointment=True,
                    email_board_committee_meeting=True,
                    # Staff preferences
                    email_staff_daily_alert=True,
                    staff_daily_alert_time="07:00",
                    staff_daily_alert_days=["monday", "tuesday", "wednesday", "thursday", "friday"],
                )
                session.add(prefs)
                created_count += 1

            await session.commit()

            print(f"   Created {created_count} notification preferences")
            if existing_count > 0:
                print(f"   Skipped {existing_count} users who already have preferences")

        except Exception as e:
            print(f"   Error: {e}")
            await session.rollback()
            raise


async def seed_sample_notifications():
    """Create sample patron notifications for testing."""
    engine = create_async_engine(settings.database_url)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        print("\nCreating sample patron notifications...")

        try:
            # Get first patron user
            result = await session.execute(
                select(User).where(User.role == "PATRON").limit(1)
            )
            user = result.scalar_one_or_none()

            if not user:
                # Try any user if no patron found
                result = await session.execute(select(User).limit(1))
                user = result.scalar_one_or_none()

            if not user:
                print("   No users found. Run seed_test_accounts.py first.")
                return

            patron_id = user.id
            print(f"   Using patron ID: {patron_id} ({user.email})")

            # Check if notifications already exist
            result = await session.execute(
                text("SELECT COUNT(*) FROM patron_notifications WHERE patron_id = :patron_id"),
                {"patron_id": patron_id}
            )
            count = result.scalar()

            if count > 0:
                print(f"   Patron notifications already exist ({count} notifications)")
                return

            now = datetime.now(timezone.utc)

            # Define notification data - mix of types, ages, and read states
            notifications = [
                # UNREAD NOTIFICATIONS (recent and actionable)
                {
                    "category": "hold_available",
                    "title": "Your hold is ready for pickup",
                    "message": "The item 'The Midnight Library' by Matt Haig is now available. Please pick it up within 7 days at the Main Branch.",
                    "source_event_type": "HoldReady",
                    "source_event_id": "hold_ready_001",
                    "related_item_title": "The Midnight Library",
                    "action_url": "/catalog/items/1234",
                    "action_label": "View Item",
                    "is_read": False,
                    "created_at": now - timedelta(hours=2),
                },
                {
                    "category": "fine_assessed",
                    "title": "Fine assessed on your account",
                    "message": "A fine of $2.50 has been added for overdue item 'Project Hail Mary'. Please pay at your earliest convenience.",
                    "source_event_type": "FineAssessed",
                    "source_event_id": "fine_assessed_001",
                    "related_item_title": "Project Hail Mary",
                    "action_url": "/account/fines",
                    "action_label": "Pay Fine",
                    "is_read": False,
                    "created_at": now - timedelta(hours=5),
                },
                {
                    "category": "due_date_reminder",
                    "title": "Items due soon",
                    "message": "You have 2 items due in 2 days: 'Atomic Habits' and 'The Thursday Murder Club'. Please return or renew them.",
                    "source_event_type": "DueDateReminder",
                    "source_event_id": "due_reminder_001",
                    "related_item_title": "Atomic Habits (and 1 other)",
                    "action_url": "/account/checkouts",
                    "action_label": "View Checkouts",
                    "is_read": False,
                    "created_at": now - timedelta(hours=8),
                },
                {
                    "category": "checkout_receipt",
                    "title": "Items checked out",
                    "message": "You successfully checked out 3 items today: 'Tomorrow, and Tomorrow, and Tomorrow', 'Lessons in Chemistry', and 'Book Lovers'. Due date: {}.".format(
                        (now + timedelta(days=14)).strftime("%B %d, %Y")
                    ),
                    "source_event_type": "CheckoutCompleted",
                    "source_event_id": "checkout_001",
                    "related_item_title": "Tomorrow, and Tomorrow, and Tomorrow (and 2 others)",
                    "action_url": "/account/checkouts",
                    "action_label": "View Checkouts",
                    "is_read": False,
                    "created_at": now - timedelta(days=1, hours=3),
                },
                {
                    "category": "overdue_notice",
                    "title": "Overdue items on your account",
                    "message": "You have 1 overdue item: 'The Thursday Murder Club' by Richard Osman. Please return it to avoid additional fines.",
                    "source_event_type": "LoanBecameOverdue",
                    "source_event_id": "overdue_001",
                    "related_item_title": "The Thursday Murder Club",
                    "action_url": "/account/checkouts",
                    "action_label": "View Checkouts",
                    "is_read": False,
                    "created_at": now - timedelta(days=1, hours=10),
                },
                {
                    "category": "hold_expiring",
                    "title": "Your hold expires soon",
                    "message": "The hold for 'Lessons in Chemistry' by Bonnie Garmus will expire in 2 days if not picked up.",
                    "source_event_type": "HoldExpiring",
                    "source_event_id": "hold_expiring_001",
                    "related_item_title": "Lessons in Chemistry",
                    "action_url": "/account/holds",
                    "action_label": "View Holds",
                    "is_read": False,
                    "created_at": now - timedelta(days=5, hours=2),
                },
                {
                    "category": "hold_available",
                    "title": "Your hold is ready for pickup",
                    "message": "The item 'Atomic Habits' by James Clear is available at Northern Branch.",
                    "source_event_type": "HoldReady",
                    "source_event_id": "hold_ready_002",
                    "related_item_title": "Atomic Habits",
                    "action_url": "/catalog/items/5678",
                    "action_label": "View Item",
                    "is_read": False,
                    "created_at": now - timedelta(days=7, hours=8),
                },
                {
                    "category": "account_blocked",
                    "title": "Account requires attention",
                    "message": "Your account has been temporarily blocked due to outstanding fines exceeding $10. Please visit the circulation desk to resolve.",
                    "source_event_type": "AccountBlocked",
                    "source_event_id": "account_blocked_001",
                    "action_url": "/account/fines",
                    "action_label": "Pay Fines",
                    "is_read": False,
                    "created_at": now - timedelta(days=10, hours=4),
                },

                # READ NOTIFICATIONS (older, already acknowledged)
                {
                    "category": "fine_paid",
                    "title": "Fine payment received",
                    "message": "Thank you for your payment of $5.00. Your account balance is now $0.00.",
                    "source_event_type": "FinePaymentReceived",
                    "source_event_id": "fine_paid_001",
                    "action_url": "/account/fines",
                    "action_label": "View Account",
                    "is_read": True,
                    "read_at": now - timedelta(hours=1),
                    "created_at": now - timedelta(hours=3),
                },
                {
                    "category": "checkout_receipt",
                    "title": "Items checked out",
                    "message": "You checked out 1 item today: 'The Invisible Life of Addie LaRue'.",
                    "source_event_type": "CheckoutCompleted",
                    "source_event_id": "checkout_003",
                    "related_item_title": "The Invisible Life of Addie LaRue",
                    "action_url": "/account/checkouts",
                    "action_label": "View Checkouts",
                    "is_read": True,
                    "read_at": now - timedelta(hours=4),
                    "created_at": now - timedelta(hours=6),
                },
                {
                    "category": "hold_cancelled",
                    "title": "Hold cancelled",
                    "message": "Your hold on 'The Invisible Life of Addie LaRue' by V.E. Schwab has been cancelled as requested.",
                    "source_event_type": "HoldCancelled",
                    "source_event_id": "hold_cancelled_001",
                    "related_item_title": "The Invisible Life of Addie LaRue",
                    "is_read": True,
                    "read_at": now - timedelta(days=1, hours=2),
                    "created_at": now - timedelta(days=1, hours=5),
                },
                {
                    "category": "fine_paid",
                    "title": "Fine payment received",
                    "message": "Thank you for your payment of $3.50.",
                    "source_event_type": "FinePaymentReceived",
                    "source_event_id": "fine_paid_002",
                    "action_url": "/account/fines",
                    "action_label": "View Account",
                    "is_read": True,
                    "read_at": now - timedelta(days=7, hours=1),
                    "created_at": now - timedelta(days=7, hours=4),
                },
                {
                    "category": "checkout_receipt",
                    "title": "Items checked out",
                    "message": "You checked out 4 items today: 'Fairy Tale', 'Happy Place', 'Holly', and 'The Heaven & Earth Grocery Store'.",
                    "source_event_type": "CheckoutCompleted",
                    "source_event_id": "checkout_004",
                    "related_item_title": "Fairy Tale (and 3 others)",
                    "action_url": "/account/checkouts",
                    "action_label": "View Checkouts",
                    "is_read": True,
                    "read_at": now - timedelta(days=7, hours=3),
                    "created_at": now - timedelta(days=7, hours=10),
                },
                {
                    "category": "hold_available",
                    "title": "Your hold is ready",
                    "message": "The item 'Fairy Tale' by Stephen King is available at Main Branch.",
                    "source_event_type": "HoldReady",
                    "source_event_id": "hold_ready_004",
                    "related_item_title": "Fairy Tale",
                    "action_url": "/catalog/items/9999",
                    "action_label": "View Item",
                    "is_read": True,
                    "read_at": now - timedelta(days=14, hours=2),
                    "created_at": now - timedelta(days=14, hours=6),
                },
                {
                    "category": "account_unblocked",
                    "title": "Account restored",
                    "message": "Your account has been unblocked. You can now check out items again. Thank you for resolving your outstanding balance.",
                    "source_event_type": "AccountUnblocked",
                    "source_event_id": "account_unblocked_001",
                    "action_url": "/catalog",
                    "action_label": "Browse Catalog",
                    "is_read": True,
                    "read_at": now - timedelta(days=14, hours=8),
                    "created_at": now - timedelta(days=14, hours=12),
                },
            ]

            # Insert notifications
            for notif in notifications:
                await session.execute(
                    text("""
                        INSERT INTO patron_notifications (
                            patron_id, category, title, message,
                            source_event_type, source_event_id,
                            related_item_title, action_url, action_label,
                            is_read, read_at, created_at, updated_at
                        ) VALUES (
                            :patron_id, :category, :title, :message,
                            :source_event_type, :source_event_id,
                            :related_item_title, :action_url, :action_label,
                            :is_read, :read_at, :created_at, :updated_at
                        )
                    """),
                    {
                        "patron_id": patron_id,
                        "category": notif["category"],
                        "title": notif["title"],
                        "message": notif["message"],
                        "source_event_type": notif["source_event_type"],
                        "source_event_id": notif["source_event_id"],
                        "related_item_title": notif.get("related_item_title"),
                        "action_url": notif.get("action_url"),
                        "action_label": notif.get("action_label"),
                        "is_read": notif["is_read"],
                        "read_at": notif.get("read_at"),
                        "created_at": notif["created_at"],
                        "updated_at": notif["created_at"],
                    },
                )

            await session.commit()
            unread = sum(1 for n in notifications if not n["is_read"])
            read = sum(1 for n in notifications if n["is_read"])
            print(f"   Created {len(notifications)} patron notifications")
            print(f"   - {unread} unread")
            print(f"   - {read} read")

        except Exception as e:
            print(f"   Error: {e}")
            await session.rollback()
            raise


async def main():
    """Run all notification seeding tasks."""
    print("=" * 70)
    print("LSC Library System - Notification Seeding")
    print("=" * 70)
    print()

    await seed_notification_preferences()
    await seed_sample_notifications()

    print()
    print("=" * 70)
    print("Notification seeding complete!")
    print("=" * 70)
    print()
    print("Next steps:")
    print("  1. Test the notification preferences API: GET /api/v1/notifications/preferences")
    print("  2. Test the live notifications feed: GET /api/v1/notifications/live")
    print("  3. Test marking notifications as read: POST /api/v1/notifications/live/{id}/read")
    print()


if __name__ == "__main__":
    asyncio.run(main())
