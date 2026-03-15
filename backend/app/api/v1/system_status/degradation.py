from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import and_, or_, select, desc
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ..dependencies import require_staff, require_admin, get_current_user, get_optional_user
from ....models.system_status import *
from ....models.user import User
from app.core.datetime_utils import utc_now

router = APIRouter()

from .common import *

@router.get("/system-status/degradation-info", tags=["system-status"])
async def get_degradation_info(
    db: AsyncSession = Depends(get_db),
):
    """
    Get current graceful degradation status (public).

    Tells users exactly what works and what doesn't right now.
    No false promises, no vague 'experiencing issues' messages.
    """
    result = await db.execute(
        select(SystemStatusLog).where(
            SystemStatusLog.resolved_at.is_(None)
        ).order_by(SystemStatusLog.started_at.desc())
    )
    active_issues = result.scalars().all()

    if not active_issues:
        return {
            "degraded": False,
            "all_features_available": True,
            "message": "Everything is working normally.",
            "features": {},
        }

    # Build feature availability map
    all_degraded = set()
    all_available = set()
    all_alternatives = {}

    for issue in active_issues:
        if issue.degraded_features:
            all_degraded.update(issue.degraded_features)
        if issue.available_features:
            all_available.update(issue.available_features)
        if issue.offline_alternatives:
            for alt in issue.offline_alternatives:
                if isinstance(alt, dict):
                    all_alternatives[alt.get("feature", "")] = alt.get("alternative", "")

    return {
        "degraded": True,
        "all_features_available": False,
        "message": "Some features are affected. Here's what's working and what's not.",
        "degraded_features": list(all_degraded),
        "available_features": list(all_available),
        "alternatives": all_alternatives,
    }


# ---------------------------------------------------------------------------
# Helper functions
# ---------------------------------------------------------------------------

def _generate_patron_message(status: SystemStatus, component: Optional[IssueComponent], title: str) -> str:
    """Generate a patron-friendly message with no jargon or blame."""
    if status == SystemStatus.MAJOR_OUTAGE:
        return (
            "We're having a technical issue that's affecting our services. "
            "Our staff can help you with paper forms in the meantime. "
            "We're working to fix this as quickly as possible."
        )
    elif status == SystemStatus.PARTIAL_OUTAGE:
        component_name = _friendly_component_name(component)
        return (
            f"Our {component_name} is temporarily unavailable. "
            "Most other services are working normally. "
            "Please ask a staff member if you need help."
        )
    elif status == SystemStatus.SLOW:
        return (
            "Things are running slower than usual today. "
            "We're aware of it and working to speed things up. "
            "Thank you for your patience."
        )
    elif status == SystemStatus.DEGRADED:
        return (
            "Some features may be slower than normal right now. "
            "We're working on it. Please ask staff if you need assistance."
        )
    elif status == SystemStatus.MAINTENANCE:
        return (
            "We're doing some planned maintenance to improve our systems. "
            "Service will be back to normal shortly."
        )
    return f"We're experiencing a technical issue: {title}. Our team is working on it."


def _friendly_component_name(component: Optional[IssueComponent]) -> str:
    """Convert technical component names to patron-friendly terms."""
    if not component:
        return "system"
    friendly_names = {
        IssueComponent.DATABASE: "catalog system",
        IssueComponent.CACHE: "system",
        IssueComponent.SEARCH: "search feature",
        IssueComponent.CIRCULATION: "checkout and returns system",
        IssueComponent.CATALOG: "book catalog",
        IssueComponent.AUTHENTICATION: "login system",
        IssueComponent.API: "system",
        IssueComponent.FRONTEND: "website",
        IssueComponent.PAYMENT_GATEWAY: "payment system",
        IssueComponent.EMAIL: "email notifications",
        IssueComponent.SMS: "text message notifications",
        IssueComponent.PRINTING: "printing service",
        IssueComponent.RFID: "self-checkout system",
        IssueComponent.NETWORK: "internet connection",
        IssueComponent.SELF_CHECKOUT: "self-checkout kiosk",
    }
    return friendly_names.get(component, "system")


def _get_notification_type(status: SystemStatus) -> StaffNotificationType:
    """Map issue status to appropriate staff notification type."""
    if status in [SystemStatus.MAJOR_OUTAGE, SystemStatus.PARTIAL_OUTAGE]:
        return StaffNotificationType.OUTAGE_ALERT
    elif status == SystemStatus.SLOW:
        return StaffNotificationType.DEGRADATION_WARNING
    elif status == SystemStatus.DEGRADED:
        return StaffNotificationType.DEGRADATION_WARNING
    elif status == SystemStatus.MAINTENANCE:
        return StaffNotificationType.MAINTENANCE_STARTING
    return StaffNotificationType.ISSUE_DETECTED


def _generate_talking_points(status: SystemStatus, component: Optional[IssueComponent], title: str) -> str:
    """Generate what staff should tell patrons - clear, honest, no blame on anyone."""
    component_name = _friendly_component_name(component)

    if status == SystemStatus.MAJOR_OUTAGE:
        return (
            f"If patrons ask: 'Our {component_name} is temporarily down. "
            "This is a technical issue, not anything anyone did wrong. "
            "We can help you with paper forms right now, and everything "
            "will be entered into the system once it's back up.'"
        )
    elif status == SystemStatus.SLOW:
        return (
            "If patrons notice slowness: 'Yes, things are running a bit slow today. "
            "Our tech team knows about it and is working on it. "
            "Thank you for being patient with us.'"
        )
    elif status == SystemStatus.MAINTENANCE:
        return (
            "If patrons ask: 'We're doing some planned improvements to our system. "
            "It should be back shortly. I can help you with anything you need in the meantime.'"
        )
    return (
        f"If patrons notice issues: 'We're aware of a technical issue with our {component_name}. "
        "Our team is working on it. How can I help you right now?'"
    )


def _generate_workaround(status: SystemStatus, component: Optional[IssueComponent]) -> str:
    """Generate workaround instructions for staff during issues."""
    workarounds = {
        IssueComponent.CIRCULATION: "Use paper checkout forms. Record patron card number, item barcodes, and date. Enter into system when restored.",
        IssueComponent.CATALOG: "Use printed catalog reference sheets. Check shelf directly for availability.",
        IssueComponent.AUTHENTICATION: "Use manual patron verification (library card + photo ID). Note transactions for later entry.",
        IssueComponent.SEARCH: "Help patrons search by browsing shelves. Use printed catalog reference sheets.",
        IssueComponent.PRINTING: "Note print requests for processing when printing is restored.",
        IssueComponent.RFID: "Process all checkouts at the desk. Self-checkout is temporarily unavailable.",
        IssueComponent.PAYMENT_GATEWAY: "Accept cash payments only. Note card payments for later processing.",
        IssueComponent.SELF_CHECKOUT: "Direct patrons to the circulation desk for checkout.",
    }

    if component and component in workarounds:
        return workarounds[component]

    if status == SystemStatus.MAJOR_OUTAGE:
        return "Switch to paper backup procedures for all transactions. Retrieve forms from the backup supplies."

    return "Continue with available features. Use paper forms if needed."
