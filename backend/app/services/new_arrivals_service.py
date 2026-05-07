# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
New Arrival Alerts Service

Handles:
- Detecting new catalog items
- Matching items to subscriber alerts
- Sending new arrival notification emails
- Batch processing of alerts
"""
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import select, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..core.email import send_new_arrival_alert_email
from ..core.frontend_routes import routes
from ..core.logging import get_logger
from ..models.marketing import (
    InterestCategory,
    NewArrivalAlert,
    NewsletterFrequency,
    NewsletterSubscription,
    SubscriptionStatus,
)
from ..models.notification import NotificationPreferences
from ..services.unsubscribe_service import unsubscribe_service

settings = get_settings()
logger = get_logger(__name__)


class NewArrivalsService:
    """Service for managing and sending new arrival alerts."""

    # Frequency to days mapping
    FREQUENCY_DAYS = {
        NewsletterFrequency.WEEKLY: 7,
        NewsletterFrequency.BIWEEKLY: 14,
        NewsletterFrequency.MONTHLY: 30,
    }

    async def get_new_items_for_alert(
        self,
        db: AsyncSession,
        alert: NewArrivalAlert,
        since_date: datetime,
    ) -> list[dict]:
        """
        Get new catalog items matching an alert's criteria.

        This would typically query the catalog based on:
        - Category/Dewey classification
        - Search query
        - Author name
        - Series name

        Returns list of items with: id, title, author, cover_url, catalog_url
        """
        # Import catalog model (adjust based on actual model structure)
        try:
            from ..models.catalog import CatalogRecord
        except ImportError:
            logger.warning("CatalogRecord model not available")
            return []

        items = []
        query = select(CatalogRecord).where(
            CatalogRecord.created_at >= since_date
        )

        # Filter by category if specified
        if alert.category_id:
            category = await db.execute(
                select(InterestCategory).where(InterestCategory.id == alert.category_id)
            )
            cat = category.scalar_one_or_none()
            if cat and cat.dewey_range_start and cat.dewey_range_end:
                # Filter by Dewey range if available
                query = query.where(
                    and_(
                        CatalogRecord.dewey_decimal >= cat.dewey_range_start,
                        CatalogRecord.dewey_decimal <= cat.dewey_range_end,
                    )
                )

        # Filter by author if specified
        if alert.author_name:
            safe_author = alert.author_name.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
            query = query.where(
                CatalogRecord.author.ilike(f"%{safe_author}%")
            )

        # Filter by series if specified
        if alert.series_name:
            safe_series = alert.series_name.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
            query = query.where(
                CatalogRecord.series.ilike(f"%{safe_series}%")
            )

        # Filter by search query if specified
        if alert.search_query:
            safe_sq = alert.search_query.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
            search_term = f"%{safe_sq}%"
            query = query.where(
                or_(
                    CatalogRecord.title.ilike(search_term),
                    CatalogRecord.author.ilike(search_term),
                    CatalogRecord.subjects.ilike(search_term),
                )
            )

        # Exclude already-alerted items
        if alert.items_alerted_ids:
            query = query.where(~CatalogRecord.id.in_(alert.items_alerted_ids))

        # Limit results
        query = query.limit(20).order_by(CatalogRecord.created_at.desc())

        try:
            result = await db.execute(query)
            records = result.scalars().all()

            for record in records:
                items.append({
                    "id": record.id,
                    "title": record.title,
                    "author": record.author,
                    "cover_url": record.cover_image_url if hasattr(record, 'cover_image_url') else None,
                    "catalog_url": routes.url(settings.frontend_url, routes.catalog_item, id=record.id),
                })
        except Exception as e:
            logger.error(f"Error querying catalog for alerts: {e}")

        return items

    async def process_alert(
        self,
        db: AsyncSession,
        alert: NewArrivalAlert,
    ) -> bool:
        """
        Process a single new arrival alert.

        Returns True if alert was sent successfully.
        """
        # Check if it's time to send based on frequency
        if alert.last_alert_sent:
            days_since = (datetime.now(timezone.utc) - alert.last_alert_sent).days
            required_days = self.FREQUENCY_DAYS.get(alert.frequency, 7)
            if days_since < required_days:
                return False

        # Determine since_date for new items
        if alert.last_alert_sent:
            since_date = alert.last_alert_sent
        else:
            # First alert - look back based on frequency
            days_back = self.FREQUENCY_DAYS.get(alert.frequency, 7)
            since_date = datetime.now(timezone.utc) - timedelta(days=days_back)

        # Get new items matching criteria
        items = await self.get_new_items_for_alert(db, alert, since_date)

        if not items:
            return False  # No new items to alert about

        # Get user info
        from ..models.user import User
        user_result = await db.execute(
            select(User).where(User.id == alert.user_id)
        )
        user = user_result.scalar_one_or_none()

        if not user or not user.email:
            logger.warning(f"Alert {alert.id} has no valid user")
            return False

        # Get category name if applicable
        category_name = "New Arrivals"
        if alert.category_id:
            cat_result = await db.execute(
                select(InterestCategory).where(InterestCategory.id == alert.category_id)
            )
            category = cat_result.scalar_one_or_none()
            if category:
                category_name = category.name
        elif alert.author_name:
            category_name = f"New from {alert.author_name}"
        elif alert.series_name:
            category_name = f"{alert.series_name} Series"
        elif alert.search_query:
            category_name = f"Matching: {alert.search_query}"

        # Generate unsubscribe token
        unsubscribe_token = await unsubscribe_service.generate_unsubscribe_token(
            db=db,
            email=user.email,
            email_type="alert",
            user_id=user.id,
            email_category=f"alert_{alert.id}",
        )
        unsubscribe_url = unsubscribe_service.generate_unsubscribe_url(unsubscribe_token)
        preferences_url = routes.url(settings.frontend_url, routes.account_alerts)

        # Send email alert
        if alert.delivery_method in ["email", "both"]:
            success = await send_new_arrival_alert_email(
                to_email=user.email,
                first_name=user.first_name,
                category_name=category_name,
                items=items,
                unsubscribe_url=unsubscribe_url,
                preferences_url=preferences_url,
            )

            if not success:
                logger.error(f"Failed to send new arrival alert {alert.id}")
                return False

        # Send SMS alert if configured
        if alert.delivery_method in ["sms", "both"]:
            await self._send_sms_alert(db, user, category_name, len(items))

        # Update alert tracking
        alerted_ids = alert.items_alerted_ids or []
        alerted_ids.extend([item["id"] for item in items])
        alert.items_alerted_ids = alerted_ids[-100:]  # Keep last 100 IDs
        alert.last_alert_sent = datetime.now(timezone.utc)

        await db.commit()

        logger.info(
            "New arrival alert sent",
            extra={
                "alert_id": alert.id,
                "user_id": user.id,
                "items_count": len(items),
                "category": category_name,
            }
        )

        return True

    async def _send_sms_alert(
        self,
        db: AsyncSession,
        user,
        category_name: str,
        items_count: int,
    ) -> bool:
        """Send SMS notification for new arrivals."""
        # Check if user has SMS enabled
        prefs_result = await db.execute(
            select(NotificationPreferences).where(
                NotificationPreferences.user_id == user.id
            )
        )
        prefs = prefs_result.scalar_one_or_none()

        if not prefs or not prefs.sms_notifications_enabled or not prefs.sms_phone_verified:
            return False

        try:
            from ..services.sms_service import sms_service
            from ..models.sms import SMSNotificationType

            message = f"New arrivals at the library! {items_count} new item(s) in {category_name}. View at {routes.url(settings.frontend_url, routes.catalog)}"

            await sms_service.queue_sms(
                user_id=user.id,
                phone_number=prefs.sms_phone_number,
                notification_type=SMSNotificationType.HOLD_READY,  # Reuse similar type
                message=message,
                db=db,
            )
            return True
        except Exception as e:
            logger.error(f"Failed to send SMS alert: {e}")
            return False

    async def process_all_alerts(self, db: AsyncSession) -> dict:
        """
        Process all active new arrival alerts.

        This should be called by a scheduled job (e.g., daily cron).
        Returns statistics about processing.
        """
        stats = {
            "total_alerts": 0,
            "alerts_sent": 0,
            "alerts_skipped": 0,
            "alerts_failed": 0,
        }

        # Get all active alerts
        result = await db.execute(
            select(NewArrivalAlert).where(NewArrivalAlert.is_active == True)
        )
        alerts = result.scalars().all()
        stats["total_alerts"] = len(alerts)

        for alert in alerts:
            try:
                sent = await self.process_alert(db, alert)
                if sent:
                    stats["alerts_sent"] += 1
                else:
                    stats["alerts_skipped"] += 1
            except Exception as e:
                logger.error(f"Error processing alert {alert.id}: {e}")
                stats["alerts_failed"] += 1

        logger.info(
            "New arrival alerts batch processing complete",
            extra=stats,
        )

        return stats

    async def get_items_by_category(
        self,
        db: AsyncSession,
        category_id: int,
        limit: int = 10,
        days_back: int = 30,
    ) -> list[dict]:
        """
        Get recent items for a specific category.

        Useful for displaying "new in this category" on the website.
        """
        alert = NewArrivalAlert(
            category_id=category_id,
            user_id=0,  # Placeholder for query
        )

        since_date = datetime.now(timezone.utc) - timedelta(days=days_back)
        items = await self.get_new_items_for_alert(db, alert, since_date)

        return items[:limit]


# Singleton instance
new_arrivals_service = NewArrivalsService()
