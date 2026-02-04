"""
Daily Operational Alerts Service for Staff Morning Dashboard

Compiles daily operational alerts including:
- Items due today (for phone call reminders)
- Holds ready for pickup (expiring soon)
- New patron registrations today
- Events happening today
- Staff birthdays/anniversaries
- Items in transit for X+ days
- Overdue items categorized by days overdue (1, 7, 14, 30)
"""

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional
import logging

from sqlalchemy import and_, select, func, case
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..core.database import AsyncSessionLocal
from ..models.user import User, UserRole
from ..models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ..models.catalog import CatalogItem
from ..models.event import Event
from ..models.fine import Fine, FineStatus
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
        severity: str = "info",  # info, warning, critical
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
        self.alerts: list[DailyAlertItem] = []
        self.generated_at = datetime.now(timezone.utc)
        self.summary = {}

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
                    "items": alert.items[:20],  # Limit to 20 items per alert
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
        now = datetime.now(timezone.utc)

        # Get all alert sections
        await DailyAlertsService._add_items_due_today(dashboard, db, today)
        await DailyAlertsService._add_holds_ready_expiring_soon(dashboard, db, today)
        await DailyAlertsService._add_new_patron_registrations(dashboard, db, today)
        await DailyAlertsService._add_events_today(dashboard, db, today)
        await DailyAlertsService._add_staff_birthdays_anniversaries(dashboard, db, today)
        await DailyAlertsService._add_items_in_transit(dashboard, db)
        await DailyAlertsService._add_overdue_items_by_category(dashboard, db, today)

        return dashboard

    @staticmethod
    async def _add_items_due_today(
        dashboard: StaffMorningDashboard, db: AsyncSession, today: date
    ) -> None:
        """Add items due today (for phone call reminders)"""
        today_end = datetime.combine(today, datetime.max.time()).replace(tzinfo=timezone.utc)
        today_start = datetime.combine(today, datetime.min.time()).replace(tzinfo=timezone.utc)

        # Query checkouts due today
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
            ).order_by(
                User.last_name, User.first_name
            )
        )

        items = result.all()
        items_list = [
            {
                "patron_name": f"{user.first_name} {user.last_name}",
                "patron_email": user.email,
                "patron_phone": user.phone,
                "item_title": item.title,
                "item_barcode": item.isbn or item.id,
                "due_date": checkout.due_date.strftime("%Y-%m-%d"),
                "checkout_id": checkout.id,
            }
            for checkout, item, user in items
        ]

        alert = DailyAlertItem(
            alert_type="items_due_today",
            count=len(items_list),
            description=f"{len(items_list)} item(s) due today - good for phone call reminders",
            items=items_list,
            severity="warning" if len(items_list) > 0 else "info",
        )
        dashboard.add_alert(alert)

    @staticmethod
    async def _add_holds_ready_expiring_soon(
        dashboard: StaffMorningDashboard, db: AsyncSession, today: date
    ) -> None:
        """Add holds ready for pickup that are expiring soon"""
        # Holds expire in 7 days by default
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
            ).order_by(
                Hold.expires_at
            )
        )

        items = result.all()
        items_list = [
            {
                "patron_name": f"{user.first_name} {user.last_name}",
                "patron_email": user.email,
                "patron_phone": user.phone,
                "item_title": item.title,
                "item_barcode": item.isbn or item.id,
                "expires_at": hold.expires_at.strftime("%Y-%m-%d"),
                "days_until_expiry": max(1, (hold.expires_at.date() - today).days),
                "hold_id": hold.id,
            }
            for hold, item, user in items
        ]

        alert = DailyAlertItem(
            alert_type="holds_ready_expiring_soon",
            count=len(items_list),
            description=f"{len(items_list)} hold(s) ready for pickup expiring within 7 days",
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
            ).order_by(
                User.created_at.desc()
            )
        )

        patrons = result.scalars().all()
        items_list = [
            {
                "patron_name": f"{user.first_name} {user.last_name}",
                "patron_email": user.email,
                "patron_phone": user.phone,
                "registered_at": user.created_at.strftime("%H:%M"),
                "patron_id": user.id,
            }
            for user in patrons
        ]

        alert = DailyAlertItem(
            alert_type="new_patron_registrations",
            count=len(items_list),
            description=f"{len(items_list)} new patron registration(s) today",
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
            ).order_by(
                Event.start_time
            )
        )

        events = result.scalars().all()
        items_list = [
            {
                "event_title": event.title,
                "start_time": event.start_time.strftime("%H:%M"),
                "location": event.location or "TBA",
                "registration_required": event.registration_required,
                "event_id": event.id,
                "capacity": event.capacity,
                "registered": event.registered_count if hasattr(event, 'registered_count') else 0,
            }
            for event in events
        ]

        alert = DailyAlertItem(
            alert_type="events_today",
            count=len(items_list),
            description=f"{len(items_list)} event(s) happening today",
            items=items_list,
            severity="warning" if len(items_list) > 0 else "info",
        )
        dashboard.add_alert(alert)

    @staticmethod
    async def _add_staff_birthdays_anniversaries(
        dashboard: StaffMorningDashboard, db: AsyncSession, today: date
    ) -> None:
        """Add staff birthdays and work anniversaries today"""
        today_month_day = today.timetuple()[1:3]  # (month, day)

        # Query staff members with birthdays today (comparing month and day)
        # Note: This requires that User model has birth_date field
        # If not available, this section can be enhanced when field is added
        staff_result = await db.execute(
            select(User).where(
                User.role.in_([UserRole.STAFF, UserRole.ADMIN])
            )
        )

        staff_members = staff_result.scalars().all()

        birthdays = []
        anniversaries = []

        for staff in staff_members:
            # Check birthdays if field exists
            if hasattr(staff, 'birth_date') and staff.birth_date:
                if staff.birth_date.timetuple()[1:3] == today_month_day:
                    birthdays.append({
                        "staff_name": f"{staff.first_name} {staff.last_name}",
                        "type": "birthday",
                        "staff_id": staff.id,
                    })

            # Check work anniversaries if field exists
            if hasattr(staff, 'hire_date') and staff.hire_date:
                if staff.hire_date.timetuple()[1:3] == today_month_day:
                    years = today.year - staff.hire_date.year
                    anniversaries.append({
                        "staff_name": f"{staff.first_name} {staff.last_name}",
                        "type": "work_anniversary",
                        "years": years,
                        "staff_id": staff.id,
                    })

        items_list = birthdays + anniversaries

        alert = DailyAlertItem(
            alert_type="staff_birthdays_anniversaries",
            count=len(items_list),
            description=f"{len(birthdays)} birthday(s) and {len(anniversaries)} anniversary(ies) today",
            items=items_list,
            severity="info",
        )
        dashboard.add_alert(alert)

    @staticmethod
    async def _add_items_in_transit(
        dashboard: StaffMorningDashboard, db: AsyncSession
    ) -> None:
        """Add items in transit for X+ days"""
        # Items marked as "in_transit" for more than 7 days
        cutoff_date = (datetime.now(timezone.utc) - timedelta(days=7))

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
            ).order_by(
                Checkout.checked_out_at
            )
        )

        items = result.all()
        items_list = [
            {
                "patron_name": f"{user.first_name} {user.last_name}",
                "item_title": item.title,
                "item_barcode": item.isbn or item.id,
                "in_transit_since": checkout.checked_out_at.strftime("%Y-%m-%d"),
                "days_in_transit": (datetime.now(timezone.utc) - checkout.checked_out_at).days,
                "checkout_id": checkout.id,
            }
            for checkout, item, user in items
        ]

        alert = DailyAlertItem(
            alert_type="items_in_transit_7plus_days",
            count=len(items_list),
            description=f"{len(items_list)} item(s) in transit for 7+ days",
            items=items_list,
            severity="critical" if len(items_list) > 5 else "warning" if len(items_list) > 0 else "info",
        )
        dashboard.add_alert(alert)

    @staticmethod
    async def _add_overdue_items_by_category(
        dashboard: StaffMorningDashboard, db: AsyncSession, today: date
    ) -> None:
        """Add overdue items categorized by days overdue (1, 7, 14, 30)"""
        now = datetime.now(timezone.utc)

        # Define overdue categories
        categories = [
            {"days": 1, "label": "1 day overdue"},
            {"days": 7, "label": "7+ days overdue"},
            {"days": 14, "label": "14+ days overdue"},
            {"days": 30, "label": "30+ days overdue"},
        ]

        for category in categories:
            days_threshold = category["days"]
            cutoff_date = now - timedelta(days=days_threshold)
            next_cutoff = now - timedelta(days=days_threshold - 1) if days_threshold > 1 else now

            result = await db.execute(
                select(Checkout, CatalogItem, User).join(
                    CatalogItem, Checkout.item_id == CatalogItem.id
                ).join(
                    User, Checkout.user_id == User.id
                ).where(
                    and_(
                        Checkout.status == CheckoutStatus.overdue,
                        Checkout.due_date < cutoff_date,
                        Checkout.due_date >= next_cutoff if days_threshold > 1 else True,
                    )
                ).order_by(
                    Checkout.due_date
                )
            )

            items = result.all()
            items_list = [
                {
                    "patron_name": f"{user.first_name} {user.last_name}",
                    "patron_email": user.email,
                    "item_title": item.title,
                    "item_barcode": item.isbn or item.id,
                    "due_date": checkout.due_date.strftime("%Y-%m-%d"),
                    "days_overdue": (now - checkout.due_date).days,
                    "checkout_id": checkout.id,
                }
                for checkout, item, user in items
            ]

            # Determine severity based on category
            severity_map = {
                1: "warning",
                7: "warning",
                14: "critical",
                30: "critical",
            }

            alert = DailyAlertItem(
                alert_type=f"overdue_items_{days_threshold}d",
                count=len(items_list),
                description=f"{len(items_list)} item(s) {category['label']}",
                items=items_list,
                severity=severity_map.get(days_threshold, "warning"),
            )
            dashboard.add_alert(alert)

    @staticmethod
    async def compile_alerts_summary(dashboard: StaffMorningDashboard) -> dict:
        """Compile a text summary of all alerts for email or notification"""
        summary = []
        summary.append(f"📋 Staff Morning Alert Summary - {dashboard.generated_at.strftime('%B %d, %Y')}\n")
        summary.append("=" * 60)

        critical_count = sum(1 for a in dashboard.alerts if a.severity == "critical")
        warning_count = sum(1 for a in dashboard.alerts if a.severity == "warning")

        if critical_count > 0:
            summary.append(f"\n🚨 CRITICAL ALERTS: {critical_count}")
        if warning_count > 0:
            summary.append(f"⚠️  WARNING ALERTS: {warning_count}")

        summary.append("\n" + "=" * 60)

        for alert in dashboard.alerts:
            severity_icon = {"critical": "🚨", "warning": "⚠️ ", "info": "ℹ️"}.get(alert.severity, "•")
            summary.append(f"\n{severity_icon} {alert.description}")
            if alert.count > 0:
                summary.append(f"   Count: {alert.count}")

        return {"summary": "\n".join(summary), "alert_count": len(dashboard.alerts)}
