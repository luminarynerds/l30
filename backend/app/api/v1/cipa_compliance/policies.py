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


@router.get("/policy/accept", response_model=PolicyAcceptanceResponse, status_code=status.HTTP_201_CREATED)
@router.post("/policy/accept", response_model=PolicyAcceptanceResponse, status_code=status.HTTP_201_CREATED)
async def accept_internet_policy(
    request: Request,
    acceptance: PolicyAcceptanceRequest,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Accept the Internet Safety Policy (Acceptable Use Policy).

    This endpoint records patron acknowledgment of the library's Internet
    Safety Policy as required by CIPA. Can be used by:
    - Logged-in patrons (patron_id stored)
    - Guest users (session-based tracking)

    Returns a session ID that must be provided for computer/WiFi access.
    """
    # Generate session identifier
    session_id = secrets.token_urlsafe(32)

    # Determine if patron is a minor
    is_minor = False
    patron_type = None
    if current_user:
        is_minor = current_user.is_minor
        patron_type = current_user.patron_type

    # Validate policy type
    try:
        policy_type = PolicyType(acceptance.policy_type)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid policy type. Must be one of: {[p.value for p in PolicyType]}"
        )

    # Minors must accept the minor-specific policy
    if is_minor and policy_type == PolicyType.INTERNET_USE:
        # Auto-upgrade to minor policy
        policy_type = PolicyType.MINOR_INTERNET

    # Get client info
    client_ip = request.client.host if request.client else None
    user_agent = request.headers.get("User-Agent", "")[:500]

    # Create acceptance record
    policy_acceptance = InternetPolicyAcceptance(
        patron_id=current_user.id if current_user else None,
        session_id=session_id,
        policy_type=policy_type,
        policy_version=acceptance.policy_version,
        is_minor=is_minor,
        patron_type=patron_type,
        ip_address=client_ip,
        user_agent=user_agent,
        workstation_id=acceptance.workstation_id,
        device_mac_hash=acceptance.device_mac_hash,
    )
    db.add(policy_acceptance)
    await db.commit()
    await db.refresh(policy_acceptance)

    # Calculate validity (24 hours from acceptance)
    valid_until = policy_acceptance.accepted_at + timedelta(hours=24)

    logger.info(
        f"Policy accepted: patron_id={current_user.id if current_user else 'guest'}, "
        f"type={policy_type.value}, session={session_id[:8]}..."
    )

    return PolicyAcceptanceResponse(
        id=policy_acceptance.id,
        session_id=session_id,
        policy_type=policy_type.value,
        policy_version=acceptance.policy_version,
        is_minor=is_minor,
        accepted_at=policy_acceptance.accepted_at,
        valid_until=valid_until,
        message="Internet Safety Policy accepted successfully",
    )


@router.get("/policy/check", response_model=PolicyAcceptanceCheck)
async def check_policy_acceptance(
    session_id: Optional[str] = Query(None, description="Session ID from policy acceptance"),
    workstation_id: Optional[str] = Query(None, description="Workstation to check"),
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Check if a patron has a valid policy acceptance.

    Can check by:
    - Session ID (for guest users)
    - Current user (for logged-in patrons)
    - Workstation ID (for any active acceptance on that workstation)
    """
    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(hours=24)

    # Build query based on provided parameters
    query = select(InternetPolicyAcceptance).where(
        InternetPolicyAcceptance.accepted_at >= cutoff
    )

    if session_id:
        query = query.where(InternetPolicyAcceptance.session_id == session_id)
    elif current_user:
        query = query.where(InternetPolicyAcceptance.patron_id == current_user.id)
    elif workstation_id:
        query = query.where(InternetPolicyAcceptance.workstation_id == workstation_id)
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Must provide session_id, workstation_id, or be logged in"
        )

    query = query.order_by(InternetPolicyAcceptance.accepted_at.desc()).limit(1)
    result = await db.execute(query)
    acceptance = result.scalar_one_or_none()

    if not acceptance:
        return PolicyAcceptanceCheck(
            has_valid_acceptance=False,
            requires_minor_policy=current_user.is_minor if current_user else False,
        )

    valid_until = acceptance.accepted_at + timedelta(hours=24)
    is_valid = now < valid_until

    return PolicyAcceptanceCheck(
        has_valid_acceptance=is_valid,
        policy_type=acceptance.policy_type.value,
        accepted_at=acceptance.accepted_at,
        valid_until=valid_until,
        requires_minor_policy=acceptance.is_minor,
    )


@router.get("/policy/current", response_model=InternetSafetyPolicyResponse)
async def get_current_policy(
    policy_type: str = Query("internet_use", description="Type of policy to retrieve"),
):
    """
    Get the current Internet Safety Policy content.

    Returns the policy text that patrons must accept before using
    library computers or WiFi.
    """
    # In a production system, this would be stored in the database
    # For now, return hardcoded policy content
    policies = {
        "internet_use": {
            "title": "Internet Safety Policy & Acceptable Use Agreement",
            "content_html": """
<h2>Bébé Memorial Public Library Internet Safety Policy</h2>

<h3>Purpose</h3>
<p>The library provides Internet access to support its mission of providing information
and educational resources to the community. This policy ensures compliance with the
Children's Internet Protection Act (CIPA) and establishes guidelines for appropriate use.</p>

<h3>Content Filtering</h3>
<p>In compliance with CIPA, the library uses content filtering technology to block access to:</p>
<ul>
    <li>Visual content that is obscene</li>
    <li>Visual content that constitutes child pornography</li>
    <li>Content that is harmful to minors (on computers accessible to minors)</li>
</ul>

<h3>User Responsibilities</h3>
<p>By using library computers or WiFi, you agree to:</p>
<ul>
    <li>Use resources for lawful purposes only</li>
    <li>Respect the privacy of others</li>
    <li>Not attempt to bypass security measures</li>
    <li>Not access, download, or distribute illegal materials</li>
    <li>Not harass or threaten others online</li>
    <li>Supervise minors in your care</li>
</ul>

<h3>Privacy Notice</h3>
<p>The library respects your privacy. However, please be aware that:</p>
<ul>
    <li>Internet activity may be monitored for security purposes</li>
    <li>Session logs are maintained as required by law</li>
    <li>Public computers are in shared spaces with limited privacy</li>
</ul>

<h3>Filter Bypass</h3>
<p>Adults (18+) may request temporary filter bypass for bona fide research or other
lawful purposes. Staff approval is required. Minors may not request filter bypass.</p>

<h3>Violations</h3>
<p>Violation of this policy may result in loss of library privileges and/or
legal action where appropriate.</p>

<p><strong>By clicking "Accept," you acknowledge that you have read, understand,
and agree to abide by this Internet Safety Policy.</strong></p>
""",
            "minor_addendum_html": """
<h3>Additional Rules for Minors</h3>
<p>If you are under 18 years old:</p>
<ul>
    <li>Enhanced content filtering is automatically applied</li>
    <li>Children under 8 must be accompanied by an adult</li>
    <li>You may not request filter bypass</li>
    <li>Your parent/guardian has agreed to these terms on your behalf</li>
</ul>
""",
        },
        "wifi_access": {
            "title": "WiFi Acceptable Use Policy",
            "content_html": """
<h2>Library WiFi Terms of Use</h2>
<p>By connecting to LibraryWiFi, you agree to:</p>
<ul>
    <li>Use the network for lawful purposes only</li>
    <li>Not attempt to access restricted systems</li>
    <li>Accept that content filtering is in effect</li>
    <li>Understand that the library is not responsible for data security on personal devices</li>
</ul>
""",
            "minor_addendum_html": None,
        },
    }

    policy_data = policies.get(policy_type, policies["internet_use"])

    return InternetSafetyPolicyResponse(
        version="2026.1",
        effective_date=datetime(2026, 1, 1, tzinfo=timezone.utc),
        title=policy_data["title"],
        content_html=policy_data["content_html"],
        minor_addendum_html=policy_data.get("minor_addendum_html"),
        last_board_approval=datetime(2025, 12, 15, tzinfo=timezone.utc),
        next_review_date=datetime(2026, 12, 15, tzinfo=timezone.utc),
    )


