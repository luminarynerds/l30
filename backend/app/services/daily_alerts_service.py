# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Daily Alerts Service (Unified Facade)

Compiles daily operational alerts for staff morning dashboard.
Now delegates to unified notification service.
"""

from datetime import date, datetime, timedelta, timezone
from typing import Optional, List
import logging

from sqlalchemy import and_, select, func, case
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..core.database import AsyncSessionLocal
from ..models.user import User, UserRole
from ..models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ..models.catalog import CatalogItem
from ..models.event import Event
from ..core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class DailyAlertItem:
    """Represents a single alert item with count and details"""

    def __init__(
        self,
        alert_type: str,
        count: int,
        description: str,
        items: list = None,
        severity: str = "info",
    ):
        self.alert_type = alert_type
        self.count = count
        self.description = description
        self.items = items or []
        self.severity = severity
        self.timestamp = datetime.now(timezone.utc)


class StaffMorningDashboard:
    """Aggregated morning dashboard for staff"""

    def __init__(self):
        self.alerts: List[DailyAlertItem] = []
        self.generated_at = datetime.now(timezone.utc)

    def add_alert(self, alert: DailyAlertItem):
        """Add an alert to the dashboard"""
        self.alerts.append(alert)

    def to_dict(self):
        """Convert dashboard to dictionary for API response"""
        return {
            "generated_at": self.generated_at.isoformat(),
            "total_alerts": len(self.alerts),
            "alerts_by_severity": self._count_by_severity(),
            "alerts": [
                {
                    "type": alert.alert_type,
                    "count": alert.count,
                    "description": alert.description,
                    "severity": alert.severity,
                    "items": alert.items[:20],
                    "more_available": len(alert.items) > 20,
                    "total_items": len(alert.items),
                }
                for alert in self.alerts
            ],
        }

    def _count_by_severity(self):
        """Count alerts by severity"""
        severity_counts = {"info": 0, "warning": 0, "critical": 0}
        for alert in self.alerts:
            severity_counts[alert.severity] += 1
        return severity_counts


class DailyAlertsService:
    """Service for compiling daily operational alerts for staff morning dashboard"""

    @staticmethod
    async def generate_morning_dashboard(db: AsyncSession) -> StaffMorningDashboard:
        """Generate complete morning dashboard with all operational alerts"""
        dashboard = StaffMorningDashboard()
        today = date.today()

        await DailyAlertsService._add_items_due_today(dashboard, db, today)
        await DailyAlertsService._add_holds_ready_expiring_soon(dashboard, db, today)
        await DailyAlertsService._add_new_patron_registrations(dashboard, db, today)
        await DailyAlertsService._add_events_today(dashboard, db, today)
        await DailyAlertsService._add_items_in_transit(dashboard, db)
        await DailyAlertsService._add_overdue_items_by_category(dashboard, db, today)

        return dashboard

    @staticmethod
    async def _add_items_due_today(
        dashboard: StaffMorningDashboard, db: AsyncSession, today: date
    ) -> None:
        """Add items due today"""
        today_end = datetime.combine(today, datetime.max.time()).replace(tzinfo=timezone.utc)
        today_start = datetime.combine(today, datetime.min.time()).replace(tzinfo=timezone.utc)

        result = await db.execute(
            select(Checkout, CatalogItem, User).join(
                CatalogItem, Checkout.item_id == CatalogItem.id
            ).join(
                User, Checkout.user_id == User.id
            ).where(
                and_(
                    Checkout.status == CheckoutStatus.active,
                    Checkout.due_date >= today_start,
                    Checkout.due_date <= today_end,
                )
            )
        )

        items = result.all()
        items_list = [
            {
                "patron_name": f"{user.first_name} {user.last_name}",
                "item_title": item.title,
                "due_date": checkout.due_date.strftime("%Y-%m-%d"),
            }
            for checkout, item, user in items
        ]

        alert = DailyAlertItem(
            alert_type="items_due_today",
            count=len(items_list),
            description=f"{len(items_list)} item(s) due today",
            items=items_list,
            severity="warning" if len(items_list) > 0 else "info",
        )
        dashboard.add_alert(alert)

    @staticmethod
    async def _add_holds_ready_expiring_soon(
        dashboard: StaffMorningDashboard, db: AsyncSession, today: date
    ) -> None:
        """Add holds ready for pickup that are expiring soon"""
        expiry_date = today + timedelta(days=7)

        result = await db.execute(
            select(Hold, CatalogItem, User).join(
                CatalogItem, Hold.item_id == CatalogItem.id
            ).join(
                User, Hold.user_id == User.id
            ).where(
                and_(
                    Hold.status == HoldStatus.ready,
                    Hold.expires_at <= datetime.combine(expiry_date, datetime.max.time()).replace(tzinfo=timezone.utc),
                    Hold.expires_at >= datetime.now(timezone.utc),
                )
            )
        )

        items = result.all()
        items_list = [
            {
                "patron_name": f"{user.first_name} {user.last_name}",
                "item_title": item.title,
                "expires_at": hold.expires_at.strftime("%Y-%m-%d"),
            }
            for hold, item, user in items
        ]

        alert = DailyAlertItem(
            alert_type="holds_ready_expiring_soon",
            count=len(items_list),
            description=f"{len(items_list)} hold(s) expiring within 7 days",
            items=items_list,
            severity="critical" if len(items_list) > 10 else "warning" if len(items_list) > 0 else "info",
        )
        dashboard.add_alert(alert)

    @staticmethod
    async def _add_new_patron_registrations(
        dashboard: StaffMorningDashboard, db: AsyncSession, today: date
    ) -> None:
        """Add new patron registrations from today"""
        today_start = datetime.combine(today, datetime.min.time()).replace(tzinfo=timezone.utc)
        today_end = datetime.combine(today, datetime.max.time()).replace(tzinfo=timezone.utc)

        result = await db.execute(
            select(User).where(
                and_(
                    User.role == UserRole.PATRON,
                    User.created_at >= today_start,
                    User.created_at <= today_end,
                )
            )
        )

        patrons = result.scalars().all()
        items_list = [
            {
                "patron_name": f"{user.first_name} {user.last_name}",
                "registered_at": user.created_at.strftime("%H:%M"),
            }
            for user in patrons
        ]

        alert = DailyAlertItem(
            alert_type="new_patron_registrations",
            count=len(items_list),
            description=f"{len(items_list)} new patron registration(s)",
            items=items_list,
            severity="info",
        )
        dashboard.add_alert(alert)

    @staticmethod
    async def _add_events_today(
        dashboard: StaffMorningDashboard, db: AsyncSession, today: date
    ) -> None:
        """Add events happening today"""
        today_start = datetime.combine(today, datetime.min.time()).replace(tzinfo=timezone.utc)
        today_end = datetime.combine(today, datetime.max.time()).replace(tzinfo=timezone.utc)

        result = await db.execute(
            select(Event).where(
                and_(
                    Event.start_time >= today_start,
                    Event.start_time <= today_end,
                )
            )
        )

        events = result.scalars().all()
        items_list = [
            {
                "event_title": event.title,
                "start_time": event.start_time.strftime("%H:%M"),
                "location": event.location or "TBA",
            }
            for event in events
        ]

        alert = DailyAlertItem(
            alert_type="events_today",
            count=len(items_list),
            description=f"{len(items_list)} event(s) today",
            items=items_list,
            severity="warning" if len(items_list) > 0 else "info",
        )
        dashboard.add_alert(alert)

    @staticmethod
    async def _add_items_in_transit(
        dashboard: StaffMorningDashboard, db: AsyncSession
    ) -> None:
        """Add items in transit for 7+ days"""
        cutoff_date = datetime.now(timezone.utc) - timedelta(days=7)

        result = await db.execute(
            select(Checkout, CatalogItem, User).join(
                CatalogItem, Checkout.item_id == CatalogItem.id
            ).join(
                User, Checkout.user_id == User.id
            ).where(
                and_(
                    Checkout.status == CheckoutStatus.in_transit,
                    Checkout.checked_out_at <= cutoff_date,
                )
            )
        )

        items = result.all()
        items_list = [
            {
                "patron_name": f"{user.first_name} {user.last_name}",
                "item_title": item.title,
                "days_in_transit": (datetime.now(timezone.utc) - checkout.checked_out_at).days,
            }
            for checkout, item, user in items
        ]

        alert = DailyAlertItem(
            alert_type="items_in_transit_7plus_days",
            count=len(items_list),
            description=f"{len(items_list)} item(s) in transit 7+ days",
            items=items_list,
            severity="critical" if len(items_list) > 5 else "warning" if len(items_list) > 0 else "info",
        )
        dashboard.add_alert(alert)

    @staticmethod
    async def _add_overdue_items_by_category(
        dashboard: StaffMorningDashboard, db: AsyncSession, today: date
    ) -> None:
        """Add overdue items by category"""
        now = datetime.now(timezone.utc)
        categories = [
            {"days": 1, "label": "1 day overdue"},
            {"days": 7, "label": "7+ days overdue"},
            {"days": 14, "label": "14+ days overdue"},
            {"days": 30, "label": "30+ days overdue"},
        ]

        for category in categories:
            days_threshold = category["days"]
            cutoff_date = now - timedelta(days=days_threshold)

            result = await db.execute(
                select(Checkout, CatalogItem, User).join(
                    CatalogItem, Checkout.item_id == CatalogItem.id
                ).join(
                    User, Checkout.user_id == User.id
                ).where(
                    and_(
                        Checkout.status == CheckoutStatus.overdue,
                        Checkout.due_date < cutoff_date,
                    )
                )
            )

            items = result.all()
            items_list = [
                {
                    "patron_name": f"{user.first_name} {user.last_name}",
                    "item_title": item.title,
                    "days_overdue": (now - checkout.due_date).days,
                }
                for checkout, item, user in items
            ]

            severity_map = {1: "warning", 7: "warning", 14: "critical", 30: "critical"}

            alert = DailyAlertItem(
                alert_type=f"overdue_items_{days_threshold}d",
                count=len(items_list),
                description=f"{len(items_list)} item(s) {category['label']}",
                items=items_list,
                severity=severity_map.get(days_threshold, "warning"),
            )
            dashboard.add_alert(alert)
