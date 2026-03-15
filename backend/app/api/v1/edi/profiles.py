import json
import logging
from decimal import Decimal
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from ....core.database import get_db
from ....core.pagination_config import PaginationDefaults
from ....core.shortcuts import get_or_404
from ....models.acquisition import PurchaseOrder, Vendor
from ....models.edi import *
from ....models.user import User, UserRole
from ....schemas.edi import *
from ....services.edi import EDIProcessor, EDIReconciliation, EDITransport
from ..auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()

@router.get("/profiles", response_model=list[VendorEDIProfileResponse])
async def list_edi_profiles(
    vendor_id: int | None = Query(None),
    enabled_only: bool = Query(False),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List vendor EDI profiles"""
    require_staff(current_user)

    query = select(VendorEDIProfile).options(selectinload(VendorEDIProfile.vendor))

    if vendor_id:
        query = query.where(VendorEDIProfile.vendor_id == vendor_id)

    if enabled_only:
        query = query.where(VendorEDIProfile.is_enabled == True)

    result = await db.execute(query)
    profiles = result.scalars().all()

    return [
        _profile_to_response(profile)
        for profile in profiles
    ]


@router.get("/profiles/{profile_id}", response_model=VendorEDIProfileResponse)
async def get_edi_profile(
    profile_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific vendor EDI profile"""
    require_staff(current_user)

    result = await db.execute(
        select(VendorEDIProfile)
        .where(VendorEDIProfile.id == profile_id)
        .options(selectinload(VendorEDIProfile.vendor))
    )
    profile = result.scalar_one_or_none()

    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="EDI profile not found")

    return _profile_to_response(profile)


@router.get("/profiles/vendor/{vendor_id}", response_model=VendorEDIProfileResponse | None)
async def get_vendor_edi_profile(
    vendor_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get EDI profile for a vendor"""
    require_staff(current_user)

    result = await db.execute(
        select(VendorEDIProfile)
        .where(VendorEDIProfile.vendor_id == vendor_id)
        .options(selectinload(VendorEDIProfile.vendor))
    )
    profile = result.scalar_one_or_none()

    if not profile:
        return None

    return _profile_to_response(profile)


@router.post("/profiles", response_model=VendorEDIProfileResponse, status_code=status.HTTP_201_CREATED)
async def create_edi_profile(
    profile_in: VendorEDIProfileCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new vendor EDI profile"""
    require_admin(current_user)

    # Check vendor exists
    await get_or_404(db, Vendor, profile_in.vendor_id, "Vendor not found")

    # Check if profile already exists
    existing = await db.execute(
        select(VendorEDIProfile)
        .where(VendorEDIProfile.vendor_id == profile_in.vendor_id)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="EDI profile already exists for this vendor"
        )

    # Create profile
    profile_data = profile_in.model_dump(exclude_unset=True)

    # Handle vendor_settings
    if profile_data.get("vendor_settings"):
        profile_data["vendor_settings"] = json.dumps(profile_data["vendor_settings"])

    profile = VendorEDIProfile(**profile_data)
    db.add(profile)
    await db.commit()
    await db.refresh(profile)

    # Reload with vendor
    result = await db.execute(
        select(VendorEDIProfile)
        .where(VendorEDIProfile.id == profile.id)
        .options(selectinload(VendorEDIProfile.vendor))
    )
    profile = result.scalar_one()

    return _profile_to_response(profile)


@router.patch("/profiles/{profile_id}", response_model=VendorEDIProfileResponse)
async def update_edi_profile(
    profile_id: int,
    profile_in: VendorEDIProfileUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a vendor EDI profile"""
    require_admin(current_user)

    result = await db.execute(
        select(VendorEDIProfile)
        .where(VendorEDIProfile.id == profile_id)
        .options(selectinload(VendorEDIProfile.vendor))
    )
    profile = result.scalar_one_or_none()

    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="EDI profile not found")

    update_data = profile_in.model_dump(exclude_unset=True)

    # Handle vendor_settings
    if "vendor_settings" in update_data and update_data["vendor_settings"]:
        update_data["vendor_settings"] = json.dumps(update_data["vendor_settings"])

    for field, value in update_data.items():
        setattr(profile, field, value)

    await db.commit()
    await db.refresh(profile)

    return _profile_to_response(profile)


@router.delete("/profiles/{profile_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_edi_profile(
    profile_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a vendor EDI profile"""
    require_admin(current_user)

    profile = await get_or_404(db, VendorEDIProfile, profile_id, "EDI profile not found")

    await db.delete(profile)
    await db.commit()

    return None


def _profile_to_response(profile: VendorEDIProfile) -> VendorEDIProfileResponse:
    """Convert profile model to response schema"""
    vendor_settings = None
    if profile.vendor_settings:
        try:
            vendor_settings = json.loads(profile.vendor_settings)
        except json.JSONDecodeError:
            logger.warning(
                "Failed to parse vendor_settings JSON for EDI profile %s",
                profile.id,
            )

    return VendorEDIProfileResponse(
        id=profile.id,
        vendor_id=profile.vendor_id,
        vendor_name=profile.vendor.name if profile.vendor else None,
        is_enabled=profile.is_enabled,
        edi_standard=profile.edi_standard,
        sender_id=profile.sender_id,
        sender_qualifier=profile.sender_qualifier,
        receiver_id=profile.receiver_id,
        receiver_qualifier=profile.receiver_qualifier,
        transport_protocol=profile.transport_protocol,
        transport_host=profile.transport_host,
        transport_port=profile.transport_port,
        transport_username=profile.transport_username,
        transport_directory_outbound=profile.transport_directory_outbound,
        transport_directory_inbound=profile.transport_directory_inbound,
        supports_orders=profile.supports_orders,
        supports_ordrsp=profile.supports_ordrsp,
        supports_desadv=profile.supports_desadv,
        supports_invoic=profile.supports_invoic,
        max_retries=profile.max_retries,
        retry_interval_minutes=profile.retry_interval_minutes,
        auto_send_orders=profile.auto_send_orders,
        auto_process_responses=profile.auto_process_responses,
        auto_approve_invoices=profile.auto_approve_invoices,
        invoice_tolerance_percent=profile.invoice_tolerance_percent,
        is_test_mode=profile.is_test_mode,
        has_password=bool(profile.transport_password),
        has_ssh_key=bool(profile.ssh_private_key),
        vendor_settings=vendor_settings,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
        last_transmission_at=profile.last_transmission_at,
        last_successful_transmission_at=profile.last_successful_transmission_at,
    )


