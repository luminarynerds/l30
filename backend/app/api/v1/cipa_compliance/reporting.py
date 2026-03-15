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


@router.get("/dashboard", response_model=CIPADashboardStats)
async def get_cipa_dashboard(
    db: AsyncSession = Depends(get_db),
    staff_user: User = Depends(require_staff),
):
    """
    Get CIPA compliance dashboard statistics (staff only).

    Provides real-time compliance metrics for monitoring.
    """
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)

    # Active sessions
    active_sessions_result = await db.execute(
        select(func.count(ComputerSession.id)).where(
            ComputerSession.status == ComputerSessionStatus.ACTIVE
        )
    )
    active_sessions = active_sessions_result.scalar() or 0

    # Active minor sessions
    active_minor_result = await db.execute(
        select(func.count(ComputerSession.id)).where(
            and_(
                ComputerSession.status == ComputerSessionStatus.ACTIVE,
                ComputerSession.is_minor == True,
            )
        )
    )
    active_minor_sessions = active_minor_result.scalar() or 0

    # Active bypasses
    active_bypasses_result = await db.execute(
        select(func.count(FilterBypassModel.id)).where(
            and_(
                FilterBypassModel.status == BypassStatus.ACTIVE,
                FilterBypassModel.bypass_end > now,
            )
        )
    )
    active_bypasses = active_bypasses_result.scalar() or 0

    # Sessions today
    sessions_today_result = await db.execute(
        select(func.count(ComputerSession.id)).where(
            ComputerSession.started_at >= today_start
        )
    )
    sessions_today = sessions_today_result.scalar() or 0

    # Minor sessions today
    minor_today_result = await db.execute(
        select(func.count(ComputerSession.id)).where(
            and_(
                ComputerSession.started_at >= today_start,
                ComputerSession.is_minor == True,
            )
        )
    )
    minor_sessions_today = minor_today_result.scalar() or 0

    # Policy acceptances today
    policy_today_result = await db.execute(
        select(func.count(InternetPolicyAcceptance.id)).where(
            InternetPolicyAcceptance.accepted_at >= today_start
        )
    )
    policy_acceptances_today = policy_today_result.scalar() or 0

    # Bypass requests today
    bypass_today_result = await db.execute(
        select(func.count(FilterBypassModel.id)).where(
            FilterBypassModel.created_at >= today_start
        )
    )
    bypass_requests_today = bypass_today_result.scalar() or 0

    # Overtime sessions
    overtime_result = await db.execute(
        select(ComputerSession).where(
            ComputerSession.status == ComputerSessionStatus.ACTIVE
        )
    )
    overtime_sessions = sum(
        1 for s in overtime_result.scalars().all() if s.is_overtime
    )

    # Expiring bypasses (within 15 minutes)
    expiring_threshold = now + timedelta(minutes=15)
    expiring_result = await db.execute(
        select(func.count(FilterBypassModel.id)).where(
            and_(
                FilterBypassModel.status == BypassStatus.ACTIVE,
                FilterBypassModel.bypass_end > now,
                FilterBypassModel.bypass_end <= expiring_threshold,
            )
        )
    )
    expiring_bypasses = expiring_result.scalar() or 0

    # Get unique workstations in use
    workstations_query = await db.execute(
        select(func.count(func.distinct(ComputerSession.workstation_id))).where(
            ComputerSession.status == ComputerSessionStatus.ACTIVE
        )
    )
    workstations_in_use = workstations_query.scalar() or 0

    return CIPADashboardStats(
        active_sessions=active_sessions,
        active_minor_sessions=active_minor_sessions,
        active_bypasses=active_bypasses,
        workstations_in_use=workstations_in_use,
        workstations_total=12,  # Configuration value
        sessions_today=sessions_today,
        minor_sessions_today=minor_sessions_today,
        policy_acceptances_today=policy_acceptances_today,
        bypass_requests_today=bypass_requests_today,
        filtering_enabled_rate=1.0 if active_sessions == 0 else (active_sessions - active_bypasses) / active_sessions,
        policy_acceptance_compliance=1.0 if sessions_today == 0 else min(1.0, policy_acceptances_today / sessions_today),
        overtime_sessions=overtime_sessions,
        expiring_bypasses=expiring_bypasses,
    )


@router.get("/report/generate", response_model=CIPAReportResponse)
@router.post("/report/generate", response_model=CIPAReportResponse)
async def generate_cipa_report(
    report_request: CIPAReportRequest,
    db: AsyncSession = Depends(get_db),
    staff_user: User = Depends(require_staff),
):
    """
    Generate a CIPA compliance report for E-rate documentation.

    Produces statistics required for CIPA compliance certification.
    """
    start = report_request.start_date
    end = report_request.end_date

    # Session statistics
    session_query = select(ComputerSession).where(
        and_(
            ComputerSession.started_at >= start,
            ComputerSession.started_at < end,
        )
    )
    if report_request.branch_location:
        session_query = session_query.where(
            ComputerSession.branch_location == report_request.branch_location
        )

    sessions_result = await db.execute(session_query)
    sessions = sessions_result.scalars().all()

    total_sessions = len(sessions)
    minor_sessions = sum(1 for s in sessions if s.is_minor)
    adult_sessions = sum(1 for s in sessions if not s.is_minor and s.patron_id)
    guest_sessions = sum(1 for s in sessions if not s.patron_id)
    total_hours = sum(s.duration_minutes for s in sessions) / 60

    # Policy acceptance statistics
    policy_query = select(InternetPolicyAcceptance).where(
        and_(
            InternetPolicyAcceptance.accepted_at >= start,
            InternetPolicyAcceptance.accepted_at < end,
        )
    )
    policy_result = await db.execute(policy_query)
    policies = policy_result.scalars().all()

    policy_acceptances = len(policies)
    minor_policy_acceptances = sum(1 for p in policies if p.is_minor)
    unique_patrons = len(set(p.patron_id for p in policies if p.patron_id))

    # Bypass statistics
    bypass_query = select(FilterBypassModel).where(
        and_(
            FilterBypassModel.created_at >= start,
            FilterBypassModel.created_at < end,
        )
    )
    bypass_result = await db.execute(bypass_query)
    bypasses = bypass_result.scalars().all()

    bypass_total = len(bypasses)
    bypass_by_reason = {}
    total_bypass_duration = 0
    revocations = 0

    for b in bypasses:
        reason = b.reason.value
        bypass_by_reason[reason] = bypass_by_reason.get(reason, 0) + 1
        total_bypass_duration += b.duration_minutes
        if b.status == BypassStatus.REVOKED:
            revocations += 1

    avg_bypass_duration = total_bypass_duration / bypass_total if bypass_total > 0 else 0

    # Calculate compliance rates
    minor_filtering_compliance = 1.0  # All minor sessions should have filtering
    if minor_sessions > 0:
        filtered_minor = sum(1 for s in sessions if s.is_minor and s.minor_filtering_enabled)
        minor_filtering_compliance = filtered_minor / minor_sessions

    policy_compliance = policy_acceptances / total_sessions if total_sessions > 0 else 1.0

    summary = CIPAReportSummary(
        report_period_start=start,
        report_period_end=end,
        branch_location=report_request.branch_location,
        total_sessions=total_sessions,
        minor_sessions=minor_sessions,
        adult_sessions=adult_sessions,
        guest_sessions=guest_sessions,
        total_session_hours=round(total_hours, 2),
        policy_acceptances=policy_acceptances,
        minor_policy_acceptances=minor_policy_acceptances,
        unique_patrons_accepted=unique_patrons,
        bypass_requests_total=bypass_total,
        bypass_requests_by_reason=bypass_by_reason,
        bypass_average_duration_minutes=round(avg_bypass_duration, 1),
        bypass_revocations=revocations,
        minor_filtering_compliance_rate=round(minor_filtering_compliance, 4),
        policy_acceptance_rate=round(min(1.0, policy_compliance), 4),
        generated_at=datetime.now(timezone.utc),
    )

    # Store report
    report = CIPAComplianceReport(
        report_period_start=start,
        report_period_end=end,
        branch_location=report_request.branch_location,
        total_sessions=total_sessions,
        minor_sessions=minor_sessions,
        adult_sessions=adult_sessions,
        guest_sessions=guest_sessions,
        policy_acceptances=policy_acceptances,
        minor_policy_acceptances=minor_policy_acceptances,
        bypass_requests_total=bypass_total,
        bypass_requests_approved=bypass_total - revocations,
        bypass_requests_revoked=revocations,
        generated_by_id=staff_user.id,
    )
    db.add(report)
    await db.commit()

    logger.info(
        f"CIPA report generated: period={start.date()} to {end.date()}, "
        f"sessions={total_sessions}, staff_id={staff_user.id}"
    )

    return CIPAReportResponse(
        summary=summary,
        report_file_url=None,  # PDF generation would go here
        message=f"CIPA compliance report generated for {start.date()} to {end.date()}",
    )


@router.get("/bypass/{bypass_id}/revoke")
async def get_bypass__bypass_id__revoke_status(
    bypass_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check status for /bypass/{bypass_id}/revoke action."""
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="Not implemented")

