import logging
import secrets
from datetime import datetime, timedelta, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.cipa_compliance import *
from ....models.user import User, UserRole
from ....schemas.cipa_compliance import *
from ..auth import get_current_user, get_current_user_optional
from ..dependencies import require_staff

logger = logging.getLogger(__name__)
router = APIRouter()

# =============================================================================


@router.post("/bypass", response_model=FilterBypassResponse, status_code=status.HTTP_201_CREATED)
async def create_filter_bypass(
    request: Request,
    bypass_request: FilterBypassRequest,
    db: AsyncSession = Depends(get_db),
    staff_user: User = Depends(require_staff),
):
    """
    Create a content filter bypass for an adult patron.

    CIPA permits disabling content filtering for adults engaged in
    "bona fide research or other lawful purposes."

    Requirements:
    - Staff authentication required
    - Patron must be 18 or older
    - Patron must have accepted the Internet Safety Policy
    - Bypass is time-limited and audited
    """
    # Get the patron
    patron = await get_or_404(db, User, bypass_request.patron_id, "Patron not found")

    # Verify patron is an adult
    if patron.is_minor:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Filter bypass is only available for adults (18+)"
        )

    # Check for existing active bypass on this workstation
    existing = await db.execute(
        select(FilterBypassModel).where(
            and_(
                FilterBypassModel.workstation_id == bypass_request.workstation_id,
                FilterBypassModel.status == BypassStatus.ACTIVE,
                FilterBypassModel.bypass_end > datetime.now(timezone.utc),
            )
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An active bypass already exists for this workstation"
        )

    # Validate reason
    try:
        reason = BypassReason(bypass_request.reason)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid reason. Must be one of: {[r.value for r in BypassReason]}"
        )

    # Calculate bypass window
    now = datetime.now(timezone.utc)
    bypass_end = now + timedelta(minutes=bypass_request.duration_minutes)

    # Create bypass record
    bypass = FilterBypassModel(
        patron_id=patron.id,
        approved_by_id=staff_user.id,
        reason=reason,
        reason_details=bypass_request.reason_details,
        workstation_id=bypass_request.workstation_id,
        status=BypassStatus.ACTIVE,
        bypass_start=now,
        bypass_end=bypass_end,
        patron_acknowledged_aup=bypass_request.patron_acknowledged_aup,
        patron_acknowledged_monitoring=bypass_request.patron_acknowledged_monitoring,
    )
    db.add(bypass)
    await db.commit()
    await db.refresh(bypass)

    logger.info(
        f"Filter bypass created: patron_id={patron.id}, staff_id={staff_user.id}, "
        f"workstation={bypass_request.workstation_id}, reason={reason.value}, "
        f"duration={bypass_request.duration_minutes}min"
    )

    return FilterBypassResponse(
        id=bypass.id,
        patron_id=patron.id,
        patron_name=patron.full_name,
        approved_by_name=staff_user.full_name,
        reason=reason.value,
        reason_details=bypass_request.reason_details,
        workstation_id=bypass_request.workstation_id,
        status=bypass.status.value,
        bypass_start=bypass.bypass_start,
        bypass_end=bypass.bypass_end,
        duration_minutes=bypass_request.duration_minutes,
        created_at=bypass.created_at,
    )


@router.get("/bypass", response_model=FilterBypassListResponse)
async def list_filter_bypasses(
    status_filter: Optional[str] = Query(None, description="Filter by status"),
    workstation_id: Optional[str] = Query(None, description="Filter by workstation"),
    active_only: bool = Query(False, description="Show only currently active bypasses"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    staff_user: User = Depends(require_staff),
):
    """
    List filter bypass requests (staff only).

    Provides audit trail of all bypass requests for CIPA compliance reporting.
    """
    query = select(FilterBypassModel)

    if status_filter:
        try:
            status_enum = BypassStatus(status_filter)
            query = query.where(FilterBypassModel.status == status_enum)
        except ValueError:
            logger.warning("Invalid bypass status filter value: %s", status_filter)
            pass

    if workstation_id:
        query = query.where(FilterBypassModel.workstation_id == workstation_id)

    if active_only:
        now = datetime.now(timezone.utc)
        query = query.where(
            and_(
                FilterBypassModel.status == BypassStatus.ACTIVE,
                FilterBypassModel.bypass_start <= now,
                FilterBypassModel.bypass_end > now,
            )
        )

    # Get total count
    count_result = await db.execute(
        select(func.count(FilterBypassModel.id)).select_from(query.subquery())
    )
    total = count_result.scalar() or 0

    # Get active count
    active_query = select(func.count(FilterBypassModel.id)).where(
        and_(
            FilterBypassModel.status == BypassStatus.ACTIVE,
            FilterBypassModel.bypass_end > datetime.now(timezone.utc),
        )
    )
    active_result = await db.execute(active_query)
    active_count = active_result.scalar() or 0

    # Get paginated results
    query = query.order_by(FilterBypassModel.created_at.desc()).offset(offset).limit(limit)
    result = await db.execute(query)
    bypasses = result.scalars().all()

    # Build response with patron/staff names
    bypass_responses = []
    for bypass in bypasses:
        # Get patron and approver names
        patron_result = await db.execute(select(User).where(User.id == bypass.patron_id))
        patron = patron_result.scalar_one_or_none()
        approver_result = await db.execute(select(User).where(User.id == bypass.approved_by_id))
        approver = approver_result.scalar_one_or_none()

        bypass_responses.append(FilterBypassResponse(
            id=bypass.id,
            patron_id=bypass.patron_id,
            patron_name=patron.full_name if patron else "Unknown",
            approved_by_name=approver.full_name if approver else "Unknown",
            reason=bypass.reason.value,
            reason_details=bypass.reason_details,
            workstation_id=bypass.workstation_id,
            status=bypass.status.value,
            bypass_start=bypass.bypass_start,
            bypass_end=bypass.bypass_end,
            duration_minutes=bypass.duration_minutes,
            created_at=bypass.created_at,
        ))

    return FilterBypassListResponse(
        bypasses=bypass_responses,
        total=total,
        active_count=active_count,
    )


@router.post("/bypass/{bypass_id}/revoke", response_model=FilterBypassResponse)
async def revoke_filter_bypass(
    bypass_id: int,
    revoke_request: FilterBypassRevoke,
    db: AsyncSession = Depends(get_db),
    staff_user: User = Depends(require_staff),
):
    """
    Revoke an active filter bypass (staff only).

    Immediately terminates the bypass and re-enables content filtering.
    """
    bypass = await get_or_404(db, FilterBypassModel, bypass_id, "Bypass not found")

    if bypass.status != BypassStatus.ACTIVE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Bypass is not active (status: {bypass.status.value})"
        )

    # Revoke the bypass
    bypass.status = BypassStatus.REVOKED
    bypass.revoked_at = datetime.now(timezone.utc)
    bypass.revoked_by_id = staff_user.id
    bypass.revocation_reason = revoke_request.reason

    await db.commit()
    await db.refresh(bypass)

    # Get patron and approver for response
    patron_result = await db.execute(select(User).where(User.id == bypass.patron_id))
    patron = patron_result.scalar_one_or_none()
    approver_result = await db.execute(select(User).where(User.id == bypass.approved_by_id))
    approver = approver_result.scalar_one_or_none()

    logger.info(
        f"Filter bypass revoked: bypass_id={bypass_id}, staff_id={staff_user.id}, "
        f"reason={revoke_request.reason}"
    )

    return FilterBypassResponse(
        id=bypass.id,
        patron_id=bypass.patron_id,
        patron_name=patron.full_name if patron else "Unknown",
        approved_by_name=approver.full_name if approver else "Unknown",
        reason=bypass.reason.value,
        reason_details=bypass.reason_details,
        workstation_id=bypass.workstation_id,
        status=bypass.status.value,
        bypass_start=bypass.bypass_start,
        bypass_end=bypass.bypass_end,
        duration_minutes=bypass.duration_minutes,
        created_at=bypass.created_at,
    )


