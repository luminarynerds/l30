"""Staff patron operations module."""
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from difflib import SequenceMatcher
from enum import Enum
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.catalog import CatalogItem
from ....models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ....models.fine import Fine, FineStatus
from ....models.gamification import UserStats, UserAchievement, Achievement
from ....models.patron_communication import PatronNote
from ....models.user import User, UserRole
from ....schemas.circulation import CheckoutResponse, HoldResponse
from ....schemas.fine import FineResponse
from ....schemas.user import UserResponse, UserUpdate
from ...dependencies import require_staff

from .patron_operations_common import (
    _normalized_contact_search, _build_patron_search_filter,
    PatronContextCardResponse, PatronContextCheckoutItem,
    PatronContextFineItem, PatronContextHoldItem,
    PatronContextCardSummary, StolenCardReportRequest,
    StolenCardReportResponse, FraudDetectionAlert,
    FraudAlertListResponse,
)

router = APIRouter()

# =============================================================================


class StolenCardReport(BaseModel):
    notes: str = ""
    issue_replacement: bool = True


@router.post("/{patron_id}/report-stolen-card", status_code=status.HTTP_200_OK)
@limiter.limit("10/minute")
async def report_stolen_card(
    request: Request,
    patron_id: int,
    report: StolenCardReport,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Report a patron's library card as stolen.

    Deactivates the current card, issues a replacement, and flags recent
    charges for staff review. Creates a full audit trail with timestamps
    so charges can be categorized as pre/post the stolen card report.
    """
    from ....services.fraud_detection_service import report_card_stolen

    result = await report_card_stolen(
        patron_id=patron_id,
        db=db,
        staff_id=staff_user.id,
        notes=report.notes,
        issue_replacement=report.issue_replacement,
    )
    await db.commit()

    return {
        "message": "Card reported stolen. Review flagged charges below.",
        "patron_id": result["patron_id"],
        "old_card": result["old_card"],
        "new_card": result["new_card"],
        "report_timestamp": result["report_timestamp"].isoformat(),
        "flagged_checkouts": result["flagged_checkouts"],
        "flagged_fines": result["flagged_fines"],
    }


# =============================================================================
# FRAUD DETECTION ALERTS (Exploits #6, #1 countermeasures)
# =============================================================================


@router.get("/{patron_id}/fraud-alerts", status_code=status.HTTP_200_OK)
async def get_patron_fraud_alerts(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get all fraud detection alerts for a patron.

    Returns waiver-frequency alerts, claims-returned escalations,
    stolen card reports, and bounced check records.
    """
    from ....models.audit_log import AuditAction, AuditLog

    result = await db.execute(
        select(AuditLog)
        .where(
            AuditLog.target_user_id == patron_id,
            AuditLog.action.in_([
                AuditAction.WAIVER_FREQUENCY_ALERT,
                AuditAction.CLAIMS_RETURNED_ESCALATION,
                AuditAction.CARD_REPORTED_STOLEN,
                AuditAction.CHECK_BOUNCED,
            ]),
        )
        .order_by(AuditLog.created_at.desc())
    )
    alerts = result.scalars().all()

    return {
        "patron_id": patron_id,
        "alerts": [
            {
                "id": alert.id,
                "type": alert.action.value,
                "details": alert.details,
                "created_at": alert.created_at.isoformat() if alert.created_at else None,
                "staff_id": alert.admin_id,
            }
            for alert in alerts
        ],
        "total": len(alerts),
    }
