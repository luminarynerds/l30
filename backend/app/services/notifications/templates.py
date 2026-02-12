"""
Notification template provider.

Provides templates for all notification types across different domains.
"""

from typing import Dict

from ...core.config import get_settings
from ...core.email import COLORS
from .base import NotificationType, NotificationTemplate

settings = get_settings()


# =============================================================================
# Template Provider
# =============================================================================


class DomainTemplateProvider:
    """Provides notification templates for each domain."""

    @staticmethod
    def get_templates() -> Dict[NotificationType, NotificationTemplate]:
        """Get all notification templates."""
        return {
            # ==================================================================
            # LIBRARY PATRON CIRCULATION
            # ==================================================================
            NotificationType.CHECKOUT_RECEIPT: NotificationTemplate(
                subject="Checkout Receipt: {item_title}",
                body="Item {item_title} checked out. Due: {due_date}",
                html_body=DomainTemplateProvider._render_checkout_receipt()
            ),

            NotificationType.DUE_DATE_REMINDER: NotificationTemplate(
                subject="Due Date Reminder: {item_title}",
                body="Item {item_title} is due in {days_until_due} day(s)",
                html_body=DomainTemplateProvider._render_due_date_reminder()
            ),

            NotificationType.OVERDUE_NOTICE: NotificationTemplate(
                subject="Overdue Notice: {item_title}",
                body="Item {item_title} is {days_overdue} day(s) overdue",
                html_body=DomainTemplateProvider._render_overdue_notice()
            ),

            NotificationType.HOLD_READY: NotificationTemplate(
                subject="Your Hold is Ready: {item_title}",
                body="Item {item_title} is ready for pickup until {expires_at}",
                html_body=DomainTemplateProvider._render_hold_ready()
            ),

            NotificationType.HOLD_EXPIRING: NotificationTemplate(
                subject="Hold Expiring Soon: {item_title}",
                body="Your hold expires in {days_until_expiry} day(s)",
                html_body=DomainTemplateProvider._render_hold_expiring()
            ),

            # ==================================================================
            # MAKERSPACE
            # ==================================================================
            NotificationType.RESERVATION_CREATED: NotificationTemplate(
                subject="Makerspace Reservation Confirmed - {resource_name}",
                body="Your reservation for {resource_name} is confirmed for {start_time}"
            ),

            NotificationType.RESERVATION_REMINDER: NotificationTemplate(
                subject="Reminder: Makerspace Reservation Tomorrow - {resource_name}",
                body="Your reservation for {resource_name} is tomorrow at {start_time}"
            ),

            NotificationType.JOB_SUBMITTED: NotificationTemplate(
                subject="Job Submitted: {job_number}",
                body="Your job {job_number} has been submitted and is awaiting review"
            ),

            NotificationType.JOB_APPROVED: NotificationTemplate(
                subject="Job Approved: {job_number}",
                body="Great news! Your job {job_number} has been approved"
            ),

            NotificationType.JOB_REJECTED: NotificationTemplate(
                subject="Job Review Update: {job_number}",
                body="Your job {job_number} could not be approved. Reason: {rejection_reason}"
            ),

            NotificationType.JOB_READY_PICKUP: NotificationTemplate(
                subject="Ready for Pickup: {job_number}",
                body="Your print job {job_number} is ready for pickup"
            ),

            NotificationType.CERTIFICATION_EXPIRING: NotificationTemplate(
                subject="Certification Expiring Soon: {cert_type}",
                body="Your {cert_type} certification expires in {days_until_expiry} days"
            ),

            NotificationType.CERTIFICATION_COMPLETED: NotificationTemplate(
                subject="Congratulations! Certification Complete: {cert_type}",
                body="You've successfully completed your {cert_type} certification"
            ),

            # ==================================================================
            # HOMEBOUND DELIVERY
            # ==================================================================
            NotificationType.DELIVERY_REMINDER: NotificationTemplate(
                subject="Reminder: Library Delivery Tomorrow",
                body="Your library delivery is scheduled for tomorrow at {time_window}",
                sms_body="Library delivery reminder: Tomorrow {time_window}. {item_count} items."
            ),

            NotificationType.DELIVERY_SCHEDULED: NotificationTemplate(
                subject="Your Library Delivery Has Been Scheduled",
                body="Delivery scheduled for {delivery_date} at {time_window}",
                sms_body="Library delivery scheduled for {delivery_date} between {time_window}."
            ),

            NotificationType.DELIVERY_RESCHEDULED: NotificationTemplate(
                subject="Your Library Delivery Has Been Rescheduled",
                body="New date: {delivery_date} at {time_window} (was {original_date})"
            ),

            NotificationType.DELIVERY_OUT_FOR_DELIVERY: NotificationTemplate(
                subject="Your Library Delivery is On Its Way!",
                body="Estimated arrival: {time_window}. {item_count} items."
            ),

            NotificationType.DELIVERY_COMPLETED: NotificationTemplate(
                subject="Your Library Delivery Has Arrived",
                body="{items_delivered} items delivered. Items due: {due_date}"
            ),

            NotificationType.ENROLLMENT_APPROVED: NotificationTemplate(
                subject="Welcome to Library Homebound Services!",
                body="Your application approved. First delivery: {first_delivery_date}"
            ),

            # ==================================================================
            # ALERTS
            # ==================================================================
            NotificationType.PRIVACY_ALERT: NotificationTemplate(
                subject="Privacy Alert: {alert_type}",
                body="Alert severity: {severity}. Changes made: {change_count}"
            ),

            NotificationType.MODERATION_ALERT: NotificationTemplate(
                subject="Moderation Alert: {alert_type}",
                body="Pending items: {pending_count}. Overdue: {overdue_count}"
            ),

            # ==================================================================
            # REVIEW RESPONSES
            # ==================================================================
            NotificationType.REVIEW_RESPONSE: NotificationTemplate(
                subject="New Response to Your Review",
                body="{responder_name} responded to your review"
            ),

            # ==================================================================
            # PAYOUTS
            # ==================================================================
            NotificationType.PAYOUT_SENT: NotificationTemplate(
                subject="Royalty Payout Received - ${amount:.2f}",
                body="Your payout of ${amount:.2f} has been processed (ID: {transfer_id})"
            ),

            NotificationType.EARNINGS_SUMMARY: NotificationTemplate(
                subject="Your {period} Royalty Earnings Summary",
                body="Total earnings: ${total_earnings:.2f} from {total_checkouts} checkouts"
            ),
        }

    @staticmethod
    def _render_checkout_receipt() -> str:
        return f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: {{COLORS['heading']}};">Item Checked Out</h2>
            <p>Hi {{user_name}},</p>
            <p>You have successfully checked out the following item:</p>
            <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="color: {{COLORS['heading']}};">{{item_title}}</h3>
                <table style="width: 100%; margin-top: 15px;">
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold;">Due Date:</td>
                        <td style="padding: 10px 0; color: #C0392B; font-weight: bold;">{{due_date}}</td>
                    </tr>
                </table>
            </div>
            <p>Please return this item by the due date so others can enjoy it too!</p>
            <hr style="border: none; border-top: 1px solid {{COLORS['divider']}}; margin: 30px 0;">
            <p style="color: {{COLORS['text_light']}}; font-size: 12px;">
                {{app_name}}<br>
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        """

    @staticmethod
    def _render_due_date_reminder() -> str:
        return f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: {{COLORS['heading']}};">Due Date Reminder</h2>
            <p>Hi {{user_name}},</p>
            <p>This is a friendly reminder that the following item is due in {{days_until_due}} day(s):</p>
            <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3>{{item_title}}</h3>
                <p><strong>Due:</strong> {{due_date}}</p>
            </div>
            <p>Please return or renew this item before the due date.</p>
        </div>
        """

    @staticmethod
    def _render_overdue_notice() -> str:
        return f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #C0392B;">Overdue Notice</h2>
            <p>Hi {{user_name}},</p>
            <p>The following item is now <strong>{{days_overdue}} day(s) overdue</strong>.</p>
            <div style="background-color: #FFE6E6; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #C0392B;">
                <h3>{{item_title}}</h3>
                <p><strong>Was Due:</strong> {{due_date}}</p>
            </div>
            <p>Please return this item when you can so others can enjoy it.</p>
        </div>
        """

    @staticmethod
    def _render_hold_ready() -> str:
        return f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: {{COLORS['heading']}};">Your Hold is Ready!</h2>
            <p>Hi {{user_name}},</p>
            <p>Great news! The item you placed on hold is now available for pickup.</p>
            <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3>{{item_title}}</h3>
                <p><strong>Pickup By:</strong> {{expires_at}}</p>
            </div>
            <p>Please pick up your item by the date shown above.</p>
        </div>
        """

    @staticmethod
    def _render_hold_expiring() -> str:
        return f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #E89B44;">Hold Expiring Soon</h2>
            <p>Hi {{user_name}},</p>
            <p>Your hold will expire in {{days_until_expiry}} day(s). Please pick up your item soon!</p>
            <div style="background-color: #FFF9F0; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3>{{item_title}}</h3>
                <p><strong>Expires:</strong> {{expires_at}}</p>
            </div>
        </div>
        """
