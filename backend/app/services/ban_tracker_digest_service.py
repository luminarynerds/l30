# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Service to generate and send weekly Book Ban Tracker digest emails to staff."""

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload, selectinload

from app.core.config import get_settings
from app.core.email import COLORS, send_email
from app.core.logging import get_logger
from app.models.ban_tracker import BanAlertNotification, BanReport, BanType
from app.models.user import User, UserRole

settings = get_settings()
logger = get_logger(__name__)

# Ban type display labels and colors for the email
_BAN_TYPE_LABELS = {
    BanType.BANNED: "Banned",
    BanType.RESTRICTED: "Restricted",
    BanType.CHALLENGED: "Challenged",
    BanType.PENDING: "Pending",
}

_BAN_TYPE_COLORS = {
    BanType.BANNED: "#C0392B",
    BanType.RESTRICTED: "#E67E22",
    BanType.CHALLENGED: "#F39C12",
    BanType.PENDING: "#7F8C8D",
}

_BAN_TRACKER_PATH = "/admin/ban-tracker"


class BanTrackerDigestService:
    """Generates and sends weekly ban tracker digest emails to staff members."""

    @staticmethod
    async def send_weekly_digest(db: AsyncSession) -> dict[str, int]:
        """Send weekly digest of unemailed ban alerts to each staff member.

        Queries BanAlertNotification rows where emailed_at IS NULL, groups
        them by user, builds an HTML digest per user, sends the email, then
        marks all processed alerts with emailed_at = now().

        Returns:
            dict with keys 'emails_sent' and 'total_alerts'
        """
        now = datetime.now(timezone.utc)

        # Load all unemailed alerts with their ban_report and user eager-loaded
        stmt = (
            select(BanAlertNotification)
            .options(
                joinedload(BanAlertNotification.user),
                joinedload(BanAlertNotification.ban_report).joinedload(
                    BanReport.catalog_match
                ),
            )
            .where(BanAlertNotification.emailed_at.is_(None))
            .order_by(BanAlertNotification.user_id, BanAlertNotification.id)
        )
        result = await db.execute(stmt)
        alerts = result.unique().scalars().all()

        if not alerts:
            logger.info("Ban tracker digest: no unemailed alerts found, skipping")
            return {"emails_sent": 0, "total_alerts": 0}

        # Group alerts by user_id
        alerts_by_user: dict[int, list[BanAlertNotification]] = {}
        users_by_id: dict[int, User] = {}
        for alert in alerts:
            if alert.user is None:
                continue
            uid = alert.user_id
            alerts_by_user.setdefault(uid, []).append(alert)
            users_by_id[uid] = alert.user

        emails_sent = 0
        total_alerts = len(alerts)

        for user_id, user_alerts in alerts_by_user.items():
            user = users_by_id[user_id]

            if not user.email:
                logger.warning(
                    "Ban tracker digest: skipping user with no email",
                    extra={"user_id": user_id},
                )
                continue

            alert_count = len(user_alerts)
            subject = f"Book Ban Tracker: {alert_count} New Alert{'s' if alert_count != 1 else ''}"

            html_content = BanTrackerDigestService._build_digest_html(
                user_alerts, user
            )

            try:
                await send_email(user.email, subject, html_content)
                emails_sent += 1
                logger.info(
                    "Ban tracker digest sent",
                    extra={"user_id": user_id, "alert_count": alert_count},
                )
            except Exception as e:
                logger.error(
                    "Failed to send ban tracker digest",
                    extra={"user_id": user_id, "error": str(e)},
                    exc_info=True,
                )
                # Continue to next user; do not mark these alerts as emailed
                continue

            # Mark all alerts for this user as emailed
            for alert in user_alerts:
                alert.emailed_at = now

        await db.commit()

        logger.info(
            "Ban tracker digest complete",
            extra={"emails_sent": emails_sent, "total_alerts": total_alerts},
        )
        return {"emails_sent": emails_sent, "total_alerts": total_alerts}

    @staticmethod
    def _build_digest_html(
        alerts: list[BanAlertNotification], user: User
    ) -> str:
        """Build the HTML body for the weekly ban tracker digest email.

        Args:
            alerts: List of unemailed BanAlertNotification records for this user.
            user: The staff member receiving the digest.

        Returns:
            HTML string suitable for use as an email body.
        """
        dashboard_url = f"{settings.frontend_url}{_BAN_TRACKER_PATH}"
        first_name = user.first_name or "Staff Member"

        rows_html = ""
        for alert in alerts:
            report = alert.ban_report
            if report is None:
                continue

            ban_type = report.ban_type
            type_label = _BAN_TYPE_LABELS.get(ban_type, str(ban_type))
            type_color = _BAN_TYPE_COLORS.get(ban_type, COLORS["body"])

            # Location: prefer district, fall back to county, then state
            location_parts = []
            if report.district:
                location_parts.append(report.district)
            elif report.county:
                location_parts.append(report.county)
            if report.state:
                location_parts.append(report.state)
            location = ", ".join(location_parts) if location_parts else "Unknown location"

            reason_html = ""
            if report.reason:
                truncated = (
                    report.reason[:200] + "..."
                    if len(report.reason) > 200
                    else report.reason
                )
                reason_html = f"""
                <tr>
                  <td colspan="2" style="padding: 4px 12px 8px 12px;
                      color: {COLORS['body']}; font-size: 13px;
                      font-style: italic;">
                    {truncated}
                  </td>
                </tr>"""

            in_catalog_badge = ""
            if report.catalog_match_id:
                in_catalog_badge = (
                    f' <span style="display: inline-block; background-color: #27AE60;'
                    f' color: white; font-size: 11px; padding: 2px 6px;'
                    f' border-radius: 3px; margin-left: 6px;">In Our Catalog</span>'
                )

            rows_html += f"""
            <tr style="border-bottom: 1px solid {COLORS['divider']};">
              <td colspan="2" style="padding: 12px 12px 4px 12px;">
                <strong style="color: {COLORS['heading']}; font-size: 15px;">
                  {report.title}
                </strong>{in_catalog_badge}
                <br>
                <span style="color: {COLORS['body']}; font-size: 13px;">
                  by {report.author}
                </span>
              </td>
            </tr>
            <tr>
              <td style="padding: 4px 12px; color: {COLORS['body']}; font-size: 13px; width: 50%;">
                <strong>Where:</strong> {location}
              </td>
              <td style="padding: 4px 12px; font-size: 13px; width: 50%;">
                <strong style="color: {COLORS['body']};">Status:</strong>
                <span style="color: {type_color}; font-weight: bold;">{type_label}</span>
              </td>
            </tr>
            {reason_html}"""

        alert_count = len(alerts)
        count_label = (
            f"{alert_count} new alert{'s' if alert_count != 1 else ''}"
        )

        return f"""
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Book Ban Tracker Digest</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F8F5F0;
    font-family: Arial, Helvetica, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0"
      style="background-color: #F8F5F0; padding: 30px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0"
            style="background-color: #FFFFFF; border-radius: 8px;
                   border: 1px solid {COLORS['border']}; overflow: hidden;">

          <!-- Header -->
          <tr>
            <td style="background-color: {COLORS['heading']}; padding: 24px 32px;">
              <h1 style="margin: 0; color: #FFFFFF; font-size: 20px;
                  font-weight: bold; letter-spacing: 0.3px;">
                Book Ban Tracker
              </h1>
              <p style="margin: 6px 0 0 0; color: #D9C9B8; font-size: 14px;">
                Weekly Digest &mdash; {count_label}
              </p>
            </td>
          </tr>

          <!-- Greeting -->
          <tr>
            <td style="padding: 24px 32px 8px 32px;">
              <p style="margin: 0; color: {COLORS['body']}; font-size: 15px; line-height: 1.6;">
                Hi {first_name},
              </p>
              <p style="margin: 12px 0 0 0; color: {COLORS['body']}; font-size: 15px; line-height: 1.6;">
                Here is your weekly summary of book ban reports that may affect
                titles in our collection.
              </p>
            </td>
          </tr>

          <!-- Alert table -->
          <tr>
            <td style="padding: 16px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0"
                  style="border: 1px solid {COLORS['border']}; border-radius: 6px;
                         border-collapse: separate; border-spacing: 0;
                         overflow: hidden;">
                {rows_html}
              </table>
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td style="padding: 8px 32px 32px 32px; text-align: center;">
              <a href="{dashboard_url}"
                 style="display: inline-block; background-color: {COLORS['button']};
                        color: #FFFFFF; text-decoration: none; font-size: 15px;
                        font-weight: bold; padding: 12px 28px; border-radius: 5px;">
                View All in the Ban Tracker Dashboard
              </a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 32px; border-top: 1px solid {COLORS['divider']};
                text-align: center;">
              <p style="margin: 0; color: {COLORS['text_light']}; font-size: 12px;
                  line-height: 1.6;">
                {settings.app_name} &mdash; {settings.library_name}<br>
                This digest is sent to library staff with ban tracker access.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""
