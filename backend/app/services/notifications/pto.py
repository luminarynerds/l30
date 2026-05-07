# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
PTO and Time Off Promotion Notification Service

Provides positive messaging to encourage healthy work-life balance.
Implements notifications for:
- "You have X days to use" reminders
- Encouragement for advance planning
- Coverage is manageable messaging
- No guilt for using time off
- Return refreshed not buried
- Vacation celebration messages
- Welcome back messages
"""

from typing import Dict, Optional, List
from dataclasses import dataclass
from datetime import datetime

from .types import (
    NotificationType, PTONotificationType, NotificationTemplate,
    NotificationContent, NotificationRecipient
)


# =============================================================================
# Notification Templates
# =============================================================================


def get_pto_templates() -> Dict[str, NotificationTemplate]:
    """Get all PTO notification templates."""
    return {
        PTONotificationType.PTO_BALANCE_REMINDER: NotificationTemplate(
            subject="You have {available_days:.0f} days to use - time for rest!",
            body=(
                "Hi {user_name},\n\n"
                "You have {available_days:.1f} {pto_type} days available to use. "
                "Time off helps you come back stronger and more productive.\n\n"
                "Start planning your well-deserved break!\n\n"
                "Best regards,\nLibrary Services Team"
            ),
            html_body=(
                "<p>Hi {user_name},</p>"
                "<p>You have <strong>{available_days:.1f} {pto_type} days</strong> available to use. "
                "Time off helps you come back stronger and more productive.</p>"
                "<p>Start planning your well-deserved break!</p>"
                "<p>Best regards,<br>Library Services Team</p>"
            ),
        ),
        PTONotificationType.PTO_PLANNING_ENCOURAGEMENT: NotificationTemplate(
            subject="Plan ahead: Your team has got coverage!",
            body=(
                "Hi {user_name},\n\n"
                "Planning your time off in advance ensures smooth coverage and lets you truly disconnect. "
                "Our collaborative approach means coverage is manageable—go rest!\n\n"
                "Share your vacation plans and enjoy peace of mind.\n\n"
                "Best regards,\nLibrary Services Team"
            ),
            html_body=(
                "<p>Hi {user_name},</p>"
                "<p>Planning your time off in advance ensures smooth coverage and lets you truly disconnect. "
                "Our collaborative approach means coverage is manageable—go rest!</p>"
                "<p>Share your vacation plans and enjoy peace of mind.</p>"
                "<p>Best regards,<br>Library Services Team</p>"
            ),
        ),
        PTONotificationType.PTO_COVERAGE_MANAGEABLE: NotificationTemplate(
            subject="Your team has you covered!",
            body=(
                "Hi {user_name},\n\n"
                "Your team has you covered. Our collaborative approach means coverage is manageable when you take time off. "
                "Go rest without guilt—we've got this!\n\n"
                "Best regards,\nLibrary Services Team"
            ),
            html_body=(
                "<p>Hi {user_name},</p>"
                "<p>Your team has you covered. Our collaborative approach means coverage is manageable when you take time off. "
                "<strong>Go rest without guilt</strong>—we've got this!</p>"
                "<p>Best regards,<br>Library Services Team</p>"
            ),
        ),
        PTONotificationType.PTO_NO_GUILT: NotificationTemplate(
            subject="Taking time off is essential, not a luxury",
            body=(
                "Hi {user_name},\n\n"
                "Taking time off is not a luxury—it's essential. You've earned your PTO, and we want you to use it. "
                "Rest is not weakness; it's taking care of yourself so you can do your best work.\n\n"
                "Don't feel guilty. You deserve this break.\n\n"
                "Best regards,\nLibrary Services Team"
            ),
            html_body=(
                "<p>Hi {user_name},</p>"
                "<p>Taking time off is not a luxury—it's essential. You've earned your PTO, and we want you to use it. "
                "Rest is not weakness; it's taking care of yourself so you can do your best work.</p>"
                "<p><strong>Don't feel guilty. You deserve this break.</strong></p>"
                "<p>Best regards,<br>Library Services Team</p>"
            ),
        ),
        PTONotificationType.PTO_TIME_OFF_STRENGTH: NotificationTemplate(
            subject="Time off isn't weakness—it's strength",
            body=(
                "Hi {user_name},\n\n"
                "Time off isn't weakness. It's a sign of strength: taking care of yourself so you can do your best work. "
                "A well-rested team member brings fresh perspectives and renewed energy.\n\n"
                "Plan some vacation time and come back refreshed!\n\n"
                "Best regards,\nLibrary Services Team"
            ),
            html_body=(
                "<p>Hi {user_name},</p>"
                "<p><strong>Time off isn't weakness</strong>. It's a sign of strength: taking care of yourself so you can do your best work. "
                "A well-rested team member brings fresh perspectives and renewed energy.</p>"
                "<p>Plan some vacation time and come back refreshed!</p>"
                "<p>Best regards,<br>Library Services Team</p>"
            ),
        ),
        PTONotificationType.PTO_APPROVED_CELEBRATION: NotificationTemplate(
            subject="🎉 Celebrate! {user_name} is taking well-deserved time off!",
            body=(
                "Team,\n\n"
                "Celebrate {user_name}! They're taking well-deserved time off from {start_date} to {end_date} "
                "to return refreshed and recharged. Coverage is managed, and they'll be back stronger!\n\n"
                "Let's ensure they have a truly restful break.\n\n"
                "Best regards,\nLibrary Services Team"
            ),
            html_body=(
                "<p><strong>Team,</strong></p>"
                "<p>🎉 <strong>Celebrate {user_name}!</strong> They're taking well-deserved time off "
                "from <strong>{start_date}</strong> to <strong>{end_date}</strong> "
                "to return refreshed and recharged. Coverage is managed, and they'll be back stronger!</p>"
                "<p>Let's ensure they have a truly restful break.</p>"
                "<p>Best regards,<br>Library Services Team</p>"
            ),
        ),
        PTONotificationType.PTO_WELCOME_BACK: NotificationTemplate(
            subject="Welcome back, {user_name}! Take it at your own pace",
            body=(
                "Hi {user_name},\n\n"
                "Welcome back! We hope you had a wonderful and restful break. "
                "Remember: return at your own pace. We have your back with the gradual inbox return system. "
                "You return refreshed, not buried!\n\n"
                "Take it easy the first few days, and ease back into normal flow.\n\n"
                "Best regards,\nLibrary Services Team"
            ),
            html_body=(
                "<p>Hi {user_name},</p>"
                "<p><strong>Welcome back!</strong> We hope you had a wonderful and restful break. "
                "Remember: <strong>return at your own pace</strong>. We have your back with the gradual inbox return system. "
                "You return refreshed, not buried!</p>"
                "<p>Take it easy the first few days, and ease back into normal flow.</p>"
                "<p>Best regards,<br>Library Services Team</p>"
            ),
        ),
        PTONotificationType.PTO_VACATION_EXPIRY_WARNING: NotificationTemplate(
            subject="Only {remaining_days:.0f} days left! Don't let your PTO expire",
            body=(
                "Hi {user_name},\n\n"
                "You have only {remaining_days:.1f} {pto_type} days remaining this year. "
                "Taking time off refreshes you—don't let it expire! "
                "Plan a break before year-end and return refreshed.\n\n"
                "Start planning now!\n\n"
                "Best regards,\nLibrary Services Team"
            ),
            html_body=(
                "<p>Hi {user_name},</p>"
                "<p>You have only <strong>{remaining_days:.1f} {pto_type} days</strong> remaining this year. "
                "Taking time off refreshes you—<strong>don't let it expire!</strong> "
                "Plan a break before year-end and return refreshed.</p>"
                "<p>Start planning now!</p>"
                "<p>Best regards,<br>Library Services Team</p>"
            ),
        ),
    }


# =============================================================================
# Notification Content Builders
# =============================================================================


def build_balance_reminder_content(
    recipient: NotificationRecipient,
    available_days: float,
    pto_type: str = "vacation",
) -> NotificationContent:
    """Build balance reminder notification content."""
    templates = get_pto_templates()
    template = templates[PTONotificationType.PTO_BALANCE_REMINDER]

    context = {
        "user_name": recipient.name,
        "available_days": available_days,
        "pto_type": pto_type,
    }

    subject, body, html_body, _ = template.render(context)

    return NotificationContent(
        user_id=recipient.user_id,
        recipient_email=recipient.email,
        subject=subject,
        body=body,
        html_body=html_body,
        context_data=context,
        channels=["email"],
    )


def build_planning_encouragement_content(
    recipient: NotificationRecipient,
) -> NotificationContent:
    """Build planning encouragement notification content."""
    templates = get_pto_templates()
    template = templates[PTONotificationType.PTO_PLANNING_ENCOURAGEMENT]

    context = {
        "user_name": recipient.name,
    }

    subject, body, html_body, _ = template.render(context)

    return NotificationContent(
        user_id=recipient.user_id,
        recipient_email=recipient.email,
        subject=subject,
        body=body,
        html_body=html_body,
        context_data=context,
        channels=["email"],
    )


def build_coverage_manageable_content(
    recipient: NotificationRecipient,
) -> NotificationContent:
    """Build coverage is manageable notification content."""
    templates = get_pto_templates()
    template = templates[PTONotificationType.PTO_COVERAGE_MANAGEABLE]

    context = {
        "user_name": recipient.name,
    }

    subject, body, html_body, _ = template.render(context)

    return NotificationContent(
        user_id=recipient.user_id,
        recipient_email=recipient.email,
        subject=subject,
        body=body,
        html_body=html_body,
        context_data=context,
        channels=["email"],
    )


def build_no_guilt_content(
    recipient: NotificationRecipient,
) -> NotificationContent:
    """Build no guilt notification content."""
    templates = get_pto_templates()
    template = templates[PTONotificationType.PTO_NO_GUILT]

    context = {
        "user_name": recipient.name,
    }

    subject, body, html_body, _ = template.render(context)

    return NotificationContent(
        user_id=recipient.user_id,
        recipient_email=recipient.email,
        subject=subject,
        body=body,
        html_body=html_body,
        context_data=context,
        channels=["email"],
    )


def build_time_off_strength_content(
    recipient: NotificationRecipient,
) -> NotificationContent:
    """Build time off is strength notification content."""
    templates = get_pto_templates()
    template = templates[PTONotificationType.PTO_TIME_OFF_STRENGTH]

    context = {
        "user_name": recipient.name,
    }

    subject, body, html_body, _ = template.render(context)

    return NotificationContent(
        user_id=recipient.user_id,
        recipient_email=recipient.email,
        subject=subject,
        body=body,
        html_body=html_body,
        context_data=context,
        channels=["email"],
    )


def build_approved_celebration_content(
    recipient: NotificationRecipient,
    user_name: str,
    start_date: str,
    end_date: str,
) -> NotificationContent:
    """Build vacation celebration notification content."""
    templates = get_pto_templates()
    template = templates[PTONotificationType.PTO_APPROVED_CELEBRATION]

    context = {
        "user_name": user_name,
        "start_date": start_date,
        "end_date": end_date,
    }

    subject, body, html_body, _ = template.render(context)

    return NotificationContent(
        user_id=recipient.user_id,
        recipient_email=recipient.email,
        subject=subject,
        body=body,
        html_body=html_body,
        context_data=context,
        channels=["email"],
    )


def build_welcome_back_content(
    recipient: NotificationRecipient,
) -> NotificationContent:
    """Build welcome back notification content."""
    templates = get_pto_templates()
    template = templates[PTONotificationType.PTO_WELCOME_BACK]

    context = {
        "user_name": recipient.name,
    }

    subject, body, html_body, _ = template.render(context)

    return NotificationContent(
        user_id=recipient.user_id,
        recipient_email=recipient.email,
        subject=subject,
        body=body,
        html_body=html_body,
        context_data=context,
        channels=["email"],
    )


def build_expiry_warning_content(
    recipient: NotificationRecipient,
    remaining_days: float,
    pto_type: str = "vacation",
) -> NotificationContent:
    """Build expiry warning notification content."""
    templates = get_pto_templates()
    template = templates[PTONotificationType.PTO_VACATION_EXPIRY_WARNING]

    context = {
        "user_name": recipient.name,
        "remaining_days": remaining_days,
        "pto_type": pto_type,
    }

    subject, body, html_body, _ = template.render(context)

    return NotificationContent(
        user_id=recipient.user_id,
        recipient_email=recipient.email,
        subject=subject,
        body=body,
        html_body=html_body,
        context_data=context,
        channels=["email"],
    )
