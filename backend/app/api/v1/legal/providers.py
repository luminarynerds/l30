# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
API endpoints for legal service provider directory.

This module handles legal service providers (legal aid, pro bono, etc.)
including listing, searching, viewing, and CRUD operations.
"""

from typing import Optional
from datetime import date as date_type

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import and_, select

from ....core.database import get_db
from ....models.legal.eligibility import LegalEligibilityThreshold
from ....models.user import User
from ....schemas.legal import (
    LegalServiceProviderCreate, LegalServiceProviderUpdate,
    LegalServiceProviderResponse, LegalServiceProviderSummaryResponse,
    LegalServiceProviderListResponse, LegalServiceProviderSearchRequest,
)
from ....services import legal_service
from .dependencies import get_current_user, get_current_user_optional
from .helpers import paginated_response, require_resource

router = APIRouter(prefix="/legal", tags=["legal-resources"])


# ============================================================================
# Service Providers (Legal Aid Directory)
# ============================================================================

@router.get("/providers", response_model=LegalServiceProviderListResponse)
async def list_providers(
    provider_type: Optional[str] = Query(None, description="Filter by provider type"),
    topic_id: Optional[int] = Query(None, description="Filter by legal topic"),
    city: Optional[str] = Query(None, description="Filter by city"),
    state: Optional[str] = Query(None, description="Filter by state"),
    language: Optional[str] = Query(None, description="Filter by language spoken"),
    accepts_walkins: Optional[bool] = Query(None),
    virtual_services: Optional[bool] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db)
):
    """
    List legal service providers (legal aid, pro bono, etc.).

    Includes eligibility information, services offered, and languages.
    """
    providers, total = await legal_service.list_providers(
        db, provider_type=provider_type, topic_id=topic_id,
        city=city, state=state, language=language,
        accepts_walkins=accepts_walkins, virtual_services=virtual_services,
        skip=offset, limit=limit
    )
    return paginated_response(
        key="providers",
        items=providers,
        total=total,
        limit=limit,
        offset=offset,
        mapper=_provider_to_summary,
    )


@router.post("/providers/search", response_model=LegalServiceProviderListResponse)
async def search_providers(
    search_request: LegalServiceProviderSearchRequest,
    offset: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
):
    """Search for legal service providers."""
    providers, total = await legal_service.list_providers(
        db, **search_request.model_dump(exclude_none=True),
        skip=offset, limit=limit
    )
    return paginated_response(
        key="providers",
        items=providers,
        total=total,
        limit=limit,
        offset=offset,
        mapper=_provider_to_summary,
    )


@router.get("/providers/{provider_id}", response_model=LegalServiceProviderResponse)
async def get_provider(
    provider_id: int,
    db: AsyncSession = Depends(get_db)
):
    """Get detailed provider information."""
    provider = require_resource(
        await legal_service.get_provider_by_id(db, provider_id),
        message="Service provider not found",
    )
    return _provider_to_response(provider)


@router.post("/providers", response_model=LegalServiceProviderResponse, status_code=status.HTTP_201_CREATED)
async def create_provider(
    provider_data: LegalServiceProviderCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new service provider. Requires staff access."""
    provider = await legal_service.create_provider(
        db, provider_data.model_dump(), created_by_id=current_user.id
    )
    return _provider_to_response(provider)


# ============================================================================
# Helper Functions
# ============================================================================

def _provider_to_summary(provider) -> dict:
    """Convert provider model to summary response dict."""
    return {
        "id": provider.id,
        "name": provider.name,
        "slug": provider.slug,
        "provider_type": provider.provider_type,
        "city": provider.city,
        "state": provider.state,
        "phone": provider.phone,
        "languages_spoken": provider.languages_spoken or ["English"],
        "accepts_walkins": provider.accepts_walkins,
        "virtual_services": provider.virtual_services,
        "is_active": provider.is_active
    }


def _provider_to_response(provider) -> dict:
    """Convert provider model to full response dict."""
    return {
        "id": provider.id,
        "name": provider.name,
        "slug": provider.slug,
        "provider_type": provider.provider_type,
        "description": provider.description,
        "services": provider.services or [],
        "topic_ids": provider.topic_ids or [],
        "eligibility_criteria": provider.eligibility_criteria,
        "income_limits": provider.income_limits,
        "income_limit_percentage": provider.income_limit_percentage,
        "geographic_restrictions": provider.geographic_restrictions,
        "other_requirements": provider.other_requirements,
        "phone": provider.phone,
        "phone_toll_free": provider.phone_toll_free,
        "email": provider.email,
        "website": provider.website,
        "address_line1": provider.address_line1,
        "address_line2": provider.address_line2,
        "city": provider.city,
        "state": provider.state,
        "zip_code": provider.zip_code,
        "hours": provider.hours or {},
        "hours_notes": provider.hours_notes,
        "languages_spoken": provider.languages_spoken or ["English"],
        "accepts_walkins": provider.accepts_walkins,
        "appointment_required": provider.appointment_required,
        "wheelchair_accessible": provider.wheelchair_accessible,
        "virtual_services": provider.virtual_services,
        "specializations": provider.specializations or [],
        "special_populations": provider.special_populations or [],
        "is_active": provider.is_active,
        "is_verified": provider.is_verified,
        "verified_at": provider.verified_at,
        "view_count": provider.view_count,
        "referral_count": provider.referral_count,
        "created_at": getattr(provider, "created_at", None),
        "updated_at": getattr(provider, "updated_at", None),
        "created_by_id": provider.created_by_id
    }


# ============================================================================
# Eligibility Check
# ============================================================================

@router.get("/eligibility/check")
async def check_eligibility(
    household_size: int = Query(..., ge=1, le=8),
    income: int = Query(..., ge=0),
    db: AsyncSession = Depends(get_db),
):
    """
    Check income eligibility against legal service providers.

    Returns providers with eligibility status:
    - likely_eligible: income at or below limit
    - may_be_eligible: income within 10% above limit
    - over_limit: income more than 10% above limit
    """
    today = date_type.today()
    stmt = (
        select(LegalEligibilityThreshold)
        .where(
            and_(
                LegalEligibilityThreshold.household_size == min(household_size, 8),
                LegalEligibilityThreshold.effective_date <= today,
                (LegalEligibilityThreshold.expires_date.is_(None))
                | (LegalEligibilityThreshold.expires_date >= today),
            )
        )
    )
    result = await db.execute(stmt)
    thresholds = result.scalars().all()

    results = []
    for t in thresholds:
        limit = t.income_limit
        buffer = int(limit * 0.10)
        if income <= limit:
            status = "likely_eligible"
        elif income <= limit + buffer:
            status = "may_be_eligible"
        else:
            status = "over_limit"

        await db.refresh(t, ["provider"])
        provider = t.provider
        results.append({
            "provider_id": provider.id,
            "provider_name": provider.name,
            "phone": provider.phone,
            "virtual_services": provider.virtual_services,
            "status": status,
            "income_limit": limit,
            "percentage_of_fpl": t.percentage_of_fpl,
        })

    return {"results": results, "household_size": household_size, "income": income}
