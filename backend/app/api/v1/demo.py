import logging
import uuid
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Response
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import hash_password, create_access_token, create_refresh_token
from app.api.v1.auth import get_current_user, set_refresh_token_cookie
from app.models.demo_tenant import DemoTenant, LibrarySize
from app.models.user import User, UserRole, RefreshToken

logger = logging.getLogger("demo")

router = APIRouter(prefix="/demo", tags=["demo"])


# ── Feature flag defaults ──────────────────────────────────────────

DEFAULT_FEATURES = {
    "essentials": {
        "enabled": True,
        "locked": True,
        "label": "The foundation — catalog, circulation, patrons, branches",
        "features": {
            "catalog": True,
            "circulation": True,
            "patron_management": True,
            "branches": True,
        },
    },
    "community": {
        "enabled": False,
        "locked": False,
        "label": "Bring your community through the doors",
        "features": {
            "events": False,
            "book_clubs": False,
            "reading_programs": False,
            "youth_services": False,
            "seed_library": False,
        },
    },
    "digital": {
        "enabled": False,
        "locked": False,
        "label": "Your library, beyond the building",
        "features": {
            "ebooks": False,
            "indie_vault": False,
            "streaming": False,
            "databases": False,
            "gutenberg": False,
        },
    },
    "staff_tools": {
        "enabled": False,
        "locked": False,
        "label": "Let your staff focus on people, not paperwork",
        "features": {
            "workflows": False,
            "analytics": False,
            "scheduling": False,
            "inventory": False,
            "staff_messaging": False,
            "shift_swap": False,
        },
    },
    "advanced": {
        "enabled": False,
        "locked": False,
        "label": "The stuff no other ILS does",
        "features": {
            "ai_tools": False,
            "home_delivery": False,
            "makerspace": False,
            "genealogy": False,
            "legal_resources": False,
            "cannabis_collection": False,
        },
    },
}


def _count_features(flags: dict) -> tuple[int, int]:
    """Returns (active_count, total_count) across all tiers."""
    active = 0
    total = 0
    for tier in flags.values():
        for _fname, enabled in tier.get("features", {}).items():
            total += 1
            if enabled:
                active += 1
    return active, total


# ── Schemas ────────────────────────────────────────────────────────

class DemoSignupRequest(BaseModel):
    library_name: str
    admin_name: str
    admin_email: str  # lenient — no strict email validation for demo signups
    library_size: LibrarySize = LibrarySize.SMALL


class DemoSignupResponse(BaseModel):
    demo_url: str
    admin_email: str
    demo_token: str
    expires_at: str
    library_name: str
    access_token: Optional[str] = None
    demo_password: Optional[str] = None


class FeatureToggleRequest(BaseModel):
    enabled: Optional[bool] = None
    feature: Optional[str] = None


class DemoStatusResponse(BaseModel):
    library_name: str
    days_remaining: int
    expires_at: str
    active_features_count: int
    total_features_count: int
    feature_flags: dict
    seeded_features: list


# ── Helpers ────────────────────────────────────────────────────────

def _notify_demo_signup(library_name: str, admin_name: str, admin_email: str, library_size: str, demo_token: str):
    """Log demo signup for owner notification. Runs as background task."""
    logger.info(
        "🎉 NEW DEMO SIGNUP | Library: %s | Contact: %s <%s> | Size: %s | Token: %s",
        library_name, admin_name, admin_email, library_size, demo_token,
    )
    # Future: send email via SendGrid, Slack webhook, etc.
    try:
        from app.core.config import get_settings
        settings = get_settings()
        if settings.sendgrid_api_key:
            import sendgrid
            from sendgrid.helpers.mail import Mail
            sg = sendgrid.SendGridAPIClient(api_key=settings.sendgrid_api_key)
            message = Mail(
                from_email=settings.from_email,
                to_emails="hello@librarians.cloud",
                subject=f"🎉 New L30 Demo: {library_name}",
                html_content=f"""
                <h2>New Demo Signup</h2>
                <p><strong>Library:</strong> {library_name}</p>
                <p><strong>Contact:</strong> {admin_name} &lt;{admin_email}&gt;</p>
                <p><strong>Size:</strong> {library_size}</p>
                <p><strong>Token:</strong> {demo_token}</p>
                <p><a href="https://librarians.cloud/demo/dashboard?token={demo_token}">View their dashboard</a></p>
                """,
            )
            sg.send(message)
            logger.info("📧 Demo signup notification sent to hello@librarians.cloud")
    except Exception as e:
        logger.warning("Could not send demo notification email: %s", e)


async def _get_tenant(demo_token: str, db: AsyncSession) -> DemoTenant:
    result = await db.execute(
        select(DemoTenant).where(
            DemoTenant.demo_token == demo_token,
            DemoTenant.is_active == True,
        )
    )
    tenant = result.scalar_one_or_none()
    if not tenant:
        raise HTTPException(status_code=404, detail="Demo not found or expired")
    if tenant.expires_at and tenant.expires_at < datetime.utcnow():
        raise HTTPException(status_code=410, detail="Demo has expired")
    return tenant


# ── Endpoints ──────────────────────────────────────────────────────

@router.post("/signup", response_model=DemoSignupResponse)
async def demo_signup(req: DemoSignupRequest, response: Response, background_tasks: BackgroundTasks, db: AsyncSession = Depends(get_db)):
    """Create a new demo sandbox for a library director."""
    # Check if email already has an active demo
    existing = await db.execute(
        select(DemoTenant).where(
            DemoTenant.admin_email == req.admin_email,
            DemoTenant.is_active == True,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=409,
            detail="A demo already exists for this email. Check your inbox for credentials.",
        )

    import copy
    demo_token = uuid.uuid4().hex[:12]
    features = copy.deepcopy(DEFAULT_FEATURES)

    tenant = DemoTenant(
        library_name=req.library_name,
        admin_name=req.admin_name,
        admin_email=req.admin_email,
        library_size=req.library_size,
        feature_flags=features,
        branding={"library_name": req.library_name, "size": req.library_size.value},
        demo_token=demo_token,
        seeded_features=["essentials"],
    )
    db.add(tenant)
    await db.flush()

    # Create a demo user account (DIRECTOR role, pre-verified)
    demo_password = f"Demo{demo_token[:6]}!"
    name_parts = req.admin_name.strip().split(None, 1)
    first_name = name_parts[0] if name_parts else "Demo"
    last_name = name_parts[1] if len(name_parts) > 1 else "Director"

    # Check if user already exists
    existing_user = await db.execute(select(User).where(User.email == req.admin_email))
    user = existing_user.scalar_one_or_none()

    if not user:
        user = User(
            email=req.admin_email,
            password_hash=hash_password(demo_password),
            first_name=first_name,
            last_name=last_name,
            role=UserRole.DIRECTOR,
            is_active=True,
            email_verified=True,
        )
        db.add(user)
        await db.flush()

    # Create auth tokens
    access_token = create_access_token(
        subject=user.id,
        email=user.email,
        role=user.role.value,
        staff_role=user.staff_role,
    )
    refresh_token_str = create_refresh_token()
    db.add(RefreshToken(
        user_id=user.id,
        token=refresh_token_str,
        device_info="Demo Signup",
        expires_at=tenant.expires_at,
    ))
    await db.flush()

    # Set refresh token cookie
    set_refresh_token_cookie(response, refresh_token_str)

    background_tasks.add_task(
        _notify_demo_signup,
        req.library_name, req.admin_name, req.admin_email,
        req.library_size.value, demo_token,
    )

    return DemoSignupResponse(
        demo_url=f"/demo/dashboard?token={demo_token}",
        admin_email=req.admin_email,
        demo_token=demo_token,
        expires_at=tenant.expires_at.isoformat(),
        library_name=req.library_name,
        access_token=access_token,
        demo_password=demo_password,
    )


@router.get("/features")
async def get_demo_features(
    demo_token: str = Query(...),
    db: AsyncSession = Depends(get_db),
):
    """Get feature flags and status for a demo tenant."""
    tenant = await _get_tenant(demo_token, db)
    active, total = _count_features(tenant.feature_flags)
    days_remaining = max(0, (tenant.expires_at - datetime.utcnow()).days)

    return {
        "library_name": tenant.library_name,
        "days_remaining": days_remaining,
        "expires_at": tenant.expires_at.isoformat(),
        "active_features_count": active,
        "total_features_count": total,
        "feature_flags": tenant.feature_flags,
        "seeded_features": tenant.seeded_features or [],
    }


@router.put("/features/{tier_name}")
async def toggle_demo_feature(
    tier_name: str,
    req: FeatureToggleRequest,
    demo_token: str = Query(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Toggle a tier or individual feature on/off."""
    tenant = await _get_tenant(demo_token, db)
    flags = dict(tenant.feature_flags)  # make mutable copy

    if tier_name not in flags:
        raise HTTPException(status_code=404, detail=f"Unknown tier: {tier_name}")

    tier = dict(flags[tier_name])
    if tier.get("locked"):
        raise HTTPException(status_code=403, detail="Essentials cannot be toggled off")

    if req.feature:
        # Toggle individual feature
        features = dict(tier.get("features", {}))
        if req.feature not in features:
            raise HTTPException(status_code=404, detail=f"Unknown feature: {req.feature}")
        features[req.feature] = req.enabled if req.enabled is not None else not features[req.feature]
        tier["features"] = features
        # Auto-enable tier if any feature is on
        tier["enabled"] = any(features.values())
    elif req.enabled is not None:
        # Toggle entire tier
        tier["enabled"] = req.enabled
        features = dict(tier.get("features", {}))
        for key in features:
            features[key] = req.enabled
        tier["features"] = features

    flags[tier_name] = tier
    tenant.feature_flags = flags

    # Track seeded features
    seeded = list(tenant.seeded_features or [])
    if tier["enabled"] and tier_name not in seeded:
        seeded.append(tier_name)
        tenant.seeded_features = seeded

    await db.flush()
    return flags


@router.get("/status", response_model=DemoStatusResponse)
async def get_demo_status(
    demo_token: str = Query(...),
    db: AsyncSession = Depends(get_db),
):
    """Get overall demo status including days remaining."""
    tenant = await _get_tenant(demo_token, db)
    active, total = _count_features(tenant.feature_flags)
    days_remaining = max(0, (tenant.expires_at - datetime.utcnow()).days)

    return DemoStatusResponse(
        library_name=tenant.library_name,
        days_remaining=days_remaining,
        expires_at=tenant.expires_at.isoformat(),
        active_features_count=active,
        total_features_count=total,
        feature_flags=tenant.feature_flags,
        seeded_features=tenant.seeded_features or [],
    )
