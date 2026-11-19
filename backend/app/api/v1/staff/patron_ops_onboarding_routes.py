# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Staff patron routes: stolen card, fraud alerts, onboarding status, walk-in registration."""

import contextlib
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.user import (
    User,
    UserRole,
    PatronStatus,
    email_blind_hash,
)
from ..dependencies import require_staff
from ....services.reports.cache_invalidator import invalidate_patron_reports


router = APIRouter()


# =============================================================================
# STOLEN CARD WORKFLOW (Exploit #2 countermeasure)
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
            AuditLog.action.in_(
                [
                    AuditAction.WAIVER_FREQUENCY_ALERT,
                    AuditAction.CLAIMS_RETURNED_ESCALATION,
                    AuditAction.CARD_REPORTED_STOLEN,
                    AuditAction.CHECK_BOUNCED,
                ]
            ),
        )
        .order_by(AuditLog.created_at.desc())
    )
    alerts = result.scalars().all()

    return {
        "patron_id": patron_id,
        "alerts": [
            {
                "id": alert.id,
                "type": str(alert.action),
                "details": alert.details,
                "created_at": alert.created_at.isoformat() if alert.created_at else None,
                "staff_id": alert.admin_id,
            }
            for alert in alerts
        ],
        "total": len(alerts),
    }


# =============================================================================
# PATRON ONBOARDING STATUS (Staff view)
# =============================================================================


@router.get("/{patron_id}/onboarding-status", status_code=status.HTTP_200_OK)
async def get_patron_onboarding_status(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get onboarding status for a patron (staff only)."""
    from ....models.patron_onboarding import PatronOnboardingProgress

    patron = await get_or_404(db, User, patron_id, "Patron not found")

    result = await db.execute(
        select(PatronOnboardingProgress).where(PatronOnboardingProgress.patron_id == patron_id)
    )
    progress = result.scalar_one_or_none()

    if not progress:
        return {
            "patron_id": patron_id,
            "status": "not_started",
            "current_step": 0,
            "total_steps": 5,
            "steps": {},
            "skipped": False,
            "completed_at": None,
            "started_at": None,
            "onboarding_completed_at": patron.onboarding_completed_at.isoformat()
            if patron.onboarding_completed_at
            else None,
            "onboarding_skipped": patron.onboarding_skipped,
        }

    steps = {
        "welcome": progress.step_welcome_completed,
        "preferences": progress.step_preferences_completed,
        "branch": progress.step_branch_completed,
        "tour": progress.step_tour_completed,
        "complete": progress.step_complete_completed,
    }

    if progress.completed_at:
        status_label = "completed"
    elif progress.skipped:
        status_label = "skipped"
    else:
        status_label = "in_progress"

    return {
        "patron_id": patron_id,
        "status": status_label,
        "current_step": progress.current_step,
        "total_steps": 5,
        "steps": steps,
        "skipped": progress.skipped,
        "completed_at": progress.completed_at.isoformat() if progress.completed_at else None,
        "started_at": progress.started_at.isoformat() if progress.started_at else None,
        "onboarding_completed_at": patron.onboarding_completed_at.isoformat()
        if patron.onboarding_completed_at
        else None,
        "onboarding_skipped": patron.onboarding_skipped,
    }


@router.post("/{patron_id}/onboarding/reset", status_code=status.HTTP_200_OK)
async def reset_patron_onboarding(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Reset onboarding for a patron so they can redo the setup wizard (staff only)."""
    from ....models.patron_onboarding import PatronOnboardingProgress

    patron = await get_or_404(db, User, patron_id, "Patron not found")

    result = await db.execute(
        select(PatronOnboardingProgress).where(PatronOnboardingProgress.patron_id == patron_id)
    )
    progress = result.scalar_one_or_none()

    if progress:
        progress.step_welcome_completed = False
        progress.step_preferences_completed = False
        progress.step_branch_completed = False
        progress.step_tour_completed = False
        progress.step_complete_completed = False
        progress.current_step = 1
        progress.skipped = False
        progress.skipped_at = None
        progress.completed_at = None

    patron.onboarding_completed_at = None
    patron.onboarding_skipped = False

    await db.flush()
    return {"status": "ok", "message": "Onboarding reset for patron"}


# =============================================================================
# Staff: Register New Patron (in-person walk-in registration)
# =============================================================================


class StaffCreatePatronRequest(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=50)
    address: Optional[str] = Field(None, max_length=500)


class StaffCreatePatronResponse(BaseModel):
    id: int
    first_name: str
    last_name: str
    email: str
    library_card: str
    temporary_password: str


def _generate_temp_credential() -> str:
    import secrets

    words = (
        "Heron",
        "Maple",
        "River",
        "Cedar",
        "Willow",
        "Robin",
        "Sparrow",
        "Birch",
        "Otter",
        "Falcon",
        "Aspen",
        "Pine",
        "Lark",
        "Ember",
        "Hazel",
        "Quill",
        "Sage",
        "Coral",
        "Dune",
        "Fern",
    )
    w1 = secrets.choice(words)
    w2 = secrets.choice(words)
    digits = "".join(str(secrets.randbelow(10)) for _ in range(4))
    return f"{w1}-{digits}-{w2}"


async def _generate_unique_library_card(db: AsyncSession) -> str:
    from ....core.security import generate_library_card

    for _ in range(8):
        candidate = generate_library_card()
        existing = await db.execute(select(User.id).where(User.library_card == candidate))
        if existing.scalar_one_or_none() is None:
            return candidate
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="Could not allocate a unique library card. Try again.",
    )


@router.post(
    "",
    response_model=StaffCreatePatronResponse,
    status_code=status.HTTP_201_CREATED,
)
async def staff_create_patron(
    payload: StaffCreatePatronRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff endpoint: register a new patron in person.

    Generates a library card and a one-time temporary credential that is
    returned in the response only (never stored in plaintext). Staff hand
    the credential to the patron physically. No email verification or
    welcome email is sent automatically.
    """
    from ....core.security import hash_password_async
    from ....models.audit_log import AuditAction, AuditLog

    submitted_email = payload.email.strip().lower() if payload.email else None
    if submitted_email == "":
        submitted_email = None

    if submitted_email:
        existing = await db.execute(
            select(User.id).where(User.email_hash == email_blind_hash(submitted_email))
        )
        if existing.scalar_one_or_none() is not None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A patron with that email already exists.",
            )
        email_for_record = submitted_email
        email_verified = False
    else:
        import secrets as _secrets

        email_for_record = f"walkin+{_secrets.token_hex(6)}@no-email.local"
        email_verified = False

    library_card = await _generate_unique_library_card(db)
    temp_credential = _generate_temp_credential()

    patron = User(
        email=email_for_record,
        password_hash=await hash_password_async(temp_credential),
        first_name=payload.first_name.strip(),
        last_name=payload.last_name.strip(),
        role=UserRole.PATRON,
        patron_status=PatronStatus.ACTIVE,
        is_active=True,
        library_card=library_card,
        card_type="full",
        email_verified=email_verified,
    )
    if payload.address and payload.address.strip():
        patron.address = payload.address.strip()
    if payload.phone and payload.phone.strip():
        patron.set_phone(payload.phone.strip())

    db.add(patron)
    await db.flush()

    db.add(
        AuditLog(
            admin_id=staff_user.id,
            target_user_id=patron.id,
            action=AuditAction.CREATE_USER,
            details={
                "method": "staff_walkin_registration",
                "library_card": library_card,
                "email_provided": submitted_email is not None,
                "created_by": staff_user.email,
            },
        )
    )

    await db.commit()
    await db.refresh(patron)

    with contextlib.suppress(Exception):  # noqa: BLE001 - best-effort cache invalidation
        await invalidate_patron_reports()

    return StaffCreatePatronResponse(
        id=patron.id,
        first_name=patron.first_name,
        last_name=patron.last_name,
        email=patron.email,
        library_card=library_card,
        temporary_password=temp_credential,
    )
