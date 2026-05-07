# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Notification type constants for PTO system

These notification types are used throughout the application to categorize
and route different types of notifications to users.
"""

# PTO Notification Types
PTO_REQUEST_SUBMITTED = "pto_request_submitted"
PTO_REQUEST_APPROVED = "pto_request_approved"
PTO_REQUEST_DENIED = "pto_request_denied"
PTO_UPCOMING_REMINDER = "pto_upcoming_reminder"
PTO_BALANCE_WARNING = "pto_balance_warning"
PTO_BALANCE_EXPIRING = "pto_balance_expiring"
PTO_ENCOURAGEMENT = "pto_encouragement"
PTO_VACATION_CELEBRATED = "pto_vacation_celebrated"
PTO_WELCOME_BACK = "pto_welcome_back"
PTO_PENDING_APPROVAL = "pto_pending_approval"

# All PTO notification types
PTO_NOTIFICATION_TYPES = [
    PTO_REQUEST_SUBMITTED,
    PTO_REQUEST_APPROVED,
    PTO_REQUEST_DENIED,
    PTO_UPCOMING_REMINDER,
    PTO_BALANCE_WARNING,
    PTO_BALANCE_EXPIRING,
    PTO_ENCOURAGEMENT,
    PTO_VACATION_CELEBRATED,
    PTO_WELCOME_BACK,
    PTO_PENDING_APPROVAL,
]

# Notification messages
PTO_MESSAGES = {
    PTO_REQUEST_SUBMITTED: "Your PTO request has been submitted for approval",
    PTO_REQUEST_APPROVED: "Your PTO request has been approved! ✓",
    PTO_REQUEST_DENIED: "Your PTO request was not approved. Please see details.",
    PTO_UPCOMING_REMINDER: "You have {days} days of PTO coming up",
    PTO_BALANCE_WARNING: "You have {days} days of PTO to use before year-end",
    PTO_BALANCE_EXPIRING: "Only {days} PTO days remaining this year",
    PTO_ENCOURAGEMENT: "Time off isn't weakness. Take your well-deserved rest!",
    PTO_VACATION_CELEBRATED: "{name} is taking well-deserved time off!",
    PTO_WELCOME_BACK: "Welcome back! We missed you! 🎉",
    PTO_PENDING_APPROVAL: "PTO request pending your approval",
}
