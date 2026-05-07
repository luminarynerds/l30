# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Mailchimp Integration Service

Handles:
- Syncing newsletter subscriptions to Mailchimp
- Managing Mailchimp audience members
- Syncing interest groups
- Handling webhooks from Mailchimp
- Campaign management
"""
import hashlib
from datetime import datetime, timezone
from typing import Optional

import httpx
from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..core.logging import get_logger
from ..models.marketing import (
    InterestCategory,
    MailchimpSyncStatus,
    NewsletterSubscription,
    SubscriberInterest,
    SubscriptionStatus,
)

settings = get_settings()
logger = get_logger(__name__)


class MailchimpService:
    """
    Service for integrating with Mailchimp Marketing API.

    Requires these settings:
    - MAILCHIMP_API_KEY: Your Mailchimp API key
    - MAILCHIMP_SERVER_PREFIX: The server prefix from your API key (e.g., 'us19')
    - MAILCHIMP_LIST_ID: The audience/list ID to sync to
    """

    def __init__(self):
        self.api_key = getattr(settings, 'mailchimp_api_key', None)
        self.server = getattr(settings, 'mailchimp_server_prefix', None)
        self.list_id = getattr(settings, 'mailchimp_list_id', None)
        self.base_url = f"https://{self.server}.api.mailchimp.com/3.0" if self.server else None

    @property
    def is_configured(self) -> bool:
        """Check if Mailchimp is properly configured."""
        return all([self.api_key, self.server, self.list_id])

    async def _make_request(
        self,
        method: str,
        endpoint: str,
        data: Optional[dict] = None,
    ) -> tuple[bool, Optional[dict], Optional[str]]:
        """
        Make authenticated request to Mailchimp API.

        Returns: (success, response_data, error_message)
        """
        if not self.is_configured:
            return False, None, "Mailchimp not configured"

        url = f"{self.base_url}{endpoint}"

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.request(
                    method=method,
                    url=url,
                    json=data,
                    auth=("anystring", self.api_key),
                )

                if response.status_code in [200, 201, 204]:
                    return True, response.json() if response.content else None, None
                else:
                    error_data = response.json() if response.content else {}
                    error_msg = error_data.get("detail", f"HTTP {response.status_code}")
                    return False, error_data, error_msg

        except httpx.TimeoutException:
            return False, None, "Request timeout"
        except Exception as e:
            logger.error(f"Mailchimp API error: {e}")
            return False, None, str(e)

    async def sync_subscriber(
        self,
        db: AsyncSession,
        subscription: NewsletterSubscription,
    ) -> bool:
        """
        Sync a single subscriber to Mailchimp.

        Creates or updates the member in the Mailchimp audience.
        """
        if not self.is_configured:
            subscription.mailchimp_sync_status = MailchimpSyncStatus.NOT_APPLICABLE
            return True

        # Compute MD5 hash of lowercase email for Mailchimp API
        subscriber_hash = hashlib.md5(subscription.email.lower().encode()).hexdigest()

        # Map status to Mailchimp status
        status_map = {
            SubscriptionStatus.ACTIVE: "subscribed",
            SubscriptionStatus.PAUSED: "subscribed",  # Mailchimp doesn't have paused
            SubscriptionStatus.UNSUBSCRIBED: "unsubscribed",
            SubscriptionStatus.BOUNCED: "cleaned",
            SubscriptionStatus.COMPLAINED: "unsubscribed",
        }

        mailchimp_status = status_map.get(subscription.status, "subscribed")

        # Only send confirmed subscriptions as "subscribed"
        if not subscription.is_confirmed and subscription.status == SubscriptionStatus.ACTIVE:
            mailchimp_status = "pending"

        # Build merge fields
        merge_fields = {
            "FNAME": subscription.first_name or "",
            "LNAME": subscription.last_name or "",
        }

        # Get subscriber interests
        interests = {}
        if subscription.id:
            interests_result = await db.execute(
                select(InterestCategory)
                .join(SubscriberInterest)
                .where(SubscriberInterest.subscription_id == subscription.id)
            )
            for category in interests_result.scalars().all():
                if category.mailchimp_interest_id:
                    interests[category.mailchimp_interest_id] = True

        # Build request data
        data = {
            "email_address": subscription.email,
            "status_if_new": mailchimp_status,
            "status": mailchimp_status,
            "merge_fields": merge_fields,
        }

        if interests:
            data["interests"] = interests

        # Use PUT to create or update
        success, response, error = await self._make_request(
            "PUT",
            f"/lists/{self.list_id}/members/{subscriber_hash}",
            data,
        )

        if success:
            subscription.mailchimp_sync_status = MailchimpSyncStatus.SYNCED
            subscription.mailchimp_last_synced = datetime.now(timezone.utc)
            subscription.mailchimp_member_id = response.get("id") if response else None
            subscription.mailchimp_error = None
            logger.info(f"Synced subscriber to Mailchimp: {subscription.email[:3]}***")
        else:
            subscription.mailchimp_sync_status = MailchimpSyncStatus.FAILED
            subscription.mailchimp_error = error
            logger.error(f"Failed to sync subscriber to Mailchimp: {error}")

        return success

    async def remove_subscriber(
        self,
        email: str,
    ) -> bool:
        """
        Permanently remove a subscriber from Mailchimp audience.

        Note: This is different from unsubscribing - it completely removes them.
        """
        if not self.is_configured:
            return True

        # Compute MD5 hash of lowercase email for Mailchimp API
        subscriber_hash = hashlib.md5(email.lower().encode()).hexdigest()

        success, _, error = await self._make_request(
            "DELETE",
            f"/lists/{self.list_id}/members/{subscriber_hash}",
        )

        if success:
            logger.info(f"Removed subscriber from Mailchimp: {email[:3]}***")
        else:
            logger.error(f"Failed to remove subscriber from Mailchimp: {error}")

        return success

    async def sync_all_pending(self, db: AsyncSession) -> dict:
        """
        Sync all pending subscriptions to Mailchimp.

        Returns statistics about the sync.
        """
        stats = {
            "total": 0,
            "synced": 0,
            "failed": 0,
            "skipped": 0,
        }

        if not self.is_configured:
            return {"error": "Mailchimp not configured", **stats}

        # Get all subscriptions needing sync
        result = await db.execute(
            select(NewsletterSubscription).where(
                NewsletterSubscription.mailchimp_sync_status == MailchimpSyncStatus.PENDING
            )
        )
        subscriptions = result.scalars().all()
        stats["total"] = len(subscriptions)

        for subscription in subscriptions:
            success = await self.sync_subscriber(db, subscription)
            if success:
                stats["synced"] += 1
            else:
                stats["failed"] += 1

        await db.commit()

        logger.info("Mailchimp sync batch complete", extra=stats)
        return stats

    async def get_audience_info(self) -> Optional[dict]:
        """Get information about the configured Mailchimp audience."""
        if not self.is_configured:
            return None

        success, response, error = await self._make_request(
            "GET",
            f"/lists/{self.list_id}",
        )

        if success and response:
            return {
                "id": response.get("id"),
                "name": response.get("name"),
                "member_count": response.get("stats", {}).get("member_count"),
                "unsubscribe_count": response.get("stats", {}).get("unsubscribe_count"),
                "campaign_count": response.get("stats", {}).get("campaign_count"),
            }

        return None

    async def sync_interest_categories(self, db: AsyncSession) -> dict:
        """
        Sync interest categories to Mailchimp interest groups.

        Creates interest groups in Mailchimp and stores the IDs.
        """
        if not self.is_configured:
            return {"error": "Mailchimp not configured"}

        stats = {"synced": 0, "failed": 0}

        # First, get or create an interest category (group) in Mailchimp
        success, response, error = await self._make_request(
            "GET",
            f"/lists/{self.list_id}/interest-categories",
        )

        if not success:
            return {"error": f"Failed to get interest categories: {error}"}

        # Find or create our interest category
        categories = response.get("categories", [])
        library_category = None
        for cat in categories:
            if cat.get("title") == "Library Interests":
                library_category = cat
                break

        if not library_category:
            # Create the category
            success, response, error = await self._make_request(
                "POST",
                f"/lists/{self.list_id}/interest-categories",
                {"title": "Library Interests", "type": "checkboxes"},
            )
            if success:
                library_category = response
            else:
                return {"error": f"Failed to create interest category: {error}"}

        category_id = library_category["id"]

        # Get existing interests in this category
        success, response, error = await self._make_request(
            "GET",
            f"/lists/{self.list_id}/interest-categories/{category_id}/interests",
        )

        existing_interests = {i["name"]: i["id"] for i in response.get("interests", [])} if success else {}

        # Sync our interest categories
        result = await db.execute(
            select(InterestCategory).where(InterestCategory.is_active == True)
        )
        local_categories = result.scalars().all()

        for local_cat in local_categories:
            if local_cat.name in existing_interests:
                # Update local with Mailchimp ID
                local_cat.mailchimp_interest_id = existing_interests[local_cat.name]
                stats["synced"] += 1
            else:
                # Create in Mailchimp
                success, response, error = await self._make_request(
                    "POST",
                    f"/lists/{self.list_id}/interest-categories/{category_id}/interests",
                    {"name": local_cat.name},
                )
                if success:
                    local_cat.mailchimp_interest_id = response.get("id")
                    stats["synced"] += 1
                else:
                    stats["failed"] += 1
                    logger.error(f"Failed to create Mailchimp interest {local_cat.name}: {error}")

        await db.commit()
        return stats

    async def process_webhook(
        self,
        db: AsyncSession,
        event_type: str,
        data: dict,
    ) -> bool:
        """
        Process incoming Mailchimp webhook.

        Handles:
        - subscribe: New subscriber
        - unsubscribe: Subscriber opted out
        - cleaned: Bounced email
        - profile: Profile updated
        """
        email = data.get("email", "").lower()
        if not email:
            return False

        # Find local subscription
        result = await db.execute(
            select(NewsletterSubscription).where(
                NewsletterSubscription.email == email
            )
        )
        subscription = result.scalar_one_or_none()

        if not subscription:
            logger.info(f"Webhook for unknown subscriber: {email[:3]}***")
            return False

        if event_type == "unsubscribe":
            subscription.status = SubscriptionStatus.UNSUBSCRIBED
            subscription.unsubscribed_at = datetime.now(timezone.utc)
            logger.info(f"Subscriber unsubscribed via Mailchimp: {email[:3]}***")

        elif event_type == "cleaned":
            subscription.status = SubscriptionStatus.BOUNCED
            logger.info(f"Subscriber cleaned (bounced) via Mailchimp: {email[:3]}***")

        elif event_type == "profile":
            # Update profile from Mailchimp
            merge_fields = data.get("merges", {})
            if merge_fields.get("FNAME"):
                subscription.first_name = merge_fields["FNAME"]
            if merge_fields.get("LNAME"):
                subscription.last_name = merge_fields["LNAME"]
            logger.info(f"Subscriber profile updated via Mailchimp: {email[:3]}***")

        subscription.mailchimp_last_synced = datetime.now(timezone.utc)
        await db.commit()

        return True

    async def create_campaign(
        self,
        subject: str,
        preview_text: str,
        from_name: str,
        reply_to: str,
        template_id: Optional[int] = None,
    ) -> Optional[str]:
        """
        Create a new campaign in Mailchimp.

        Returns the campaign ID if successful.
        """
        if not self.is_configured:
            return None

        data = {
            "type": "regular",
            "recipients": {"list_id": self.list_id},
            "settings": {
                "subject_line": subject,
                "preview_text": preview_text,
                "from_name": from_name,
                "reply_to": reply_to,
            },
        }

        if template_id:
            data["settings"]["template_id"] = template_id

        success, response, error = await self._make_request(
            "POST",
            "/campaigns",
            data,
        )

        if success and response:
            return response.get("id")

        logger.error(f"Failed to create Mailchimp campaign: {error}")
        return None

    async def send_campaign(self, campaign_id: str) -> bool:
        """Send a Mailchimp campaign."""
        if not self.is_configured:
            return False

        success, _, error = await self._make_request(
            "POST",
            f"/campaigns/{campaign_id}/actions/send",
        )

        if not success:
            logger.error(f"Failed to send Mailchimp campaign: {error}")

        return success


# Singleton instance
mailchimp_service = MailchimpService()
