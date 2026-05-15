# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Partner organizations: basic CRUD.

Public reads (list, get) so the EventForm presenter picker can fetch them
without admin auth. Mutations are admin-gated. DELETE is soft (is_active=false)
unless ?force=true.
"""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.pagination import PaginationParams, calculate_total_pages
from ...models.partner_organization import EventPartnerOrganization
from ...models.user import User
from ...schemas.common import PaginatedResponse, PaginationInfo
from ...schemas.partner_organization import (
    PartnerOrganizationCreate,
    PartnerOrganizationResponse,
    PartnerOrganizationUpdate,
    slugify,
)
from .dependencies import require_admin

router = APIRouter(prefix="/partner-organizations", tags=["partner-organizations"])


async def _unique_slug(db: AsyncSession, base: str, exclude_id: Optional[int] = None) -> str:
    """Return `base` if free; otherwise append _2, _3, ... until unique."""
    slug = base
    suffix = 2
    while True:
        q = select(EventPartnerOrganization).where(EventPartnerOrganization.slug == slug)
        if exclude_id is not None:
            q = q.where(EventPartnerOrganization.id != exclude_id)
        existing = (await db.execute(q)).scalar_one_or_none()
        if existing is None:
            return slug
        slug = f"{base}_{suffix}"
        suffix += 1


@router.get("", response_model=PaginatedResponse[PartnerOrganizationResponse])
async def list_partner_organizations(
    pagination: PaginationParams = Depends(),
    include_inactive: bool = Query(
        False, description="Include soft-deleted (is_active=false) organizations."
    ),
    search: Optional[str] = Query(None, max_length=200, description="Substring search on name."),
    db: AsyncSession = Depends(get_db),
):
    """List partner organizations.

    Default behavior: active only. Pass include_inactive=true to surface soft-deleted rows.
    """
    base_q = select(EventPartnerOrganization)
    if not include_inactive:
        base_q = base_q.where(EventPartnerOrganization.is_active.is_(True))
    if search:
        like = f"%{search.lower()}%"
        base_q = base_q.where(func.lower(EventPartnerOrganization.name).like(like))

    count_q = select(func.count()).select_from(base_q.subquery())
    total = (await db.execute(count_q)).scalar_one()

    rows = (
        await db.execute(
            base_q.order_by(EventPartnerOrganization.name)
            .offset(pagination.offset)
            .limit(pagination.page_size)
        )
    ).scalars().all()

    return PaginatedResponse[PartnerOrganizationResponse](
        data=[PartnerOrganizationResponse.model_validate(r) for r in rows],
        pagination=PaginationInfo(
            page=pagination.page,
            per_page=pagination.page_size,
            total=total,
            total_pages=calculate_total_pages(total, pagination.page_size),
            has_next=pagination.page * pagination.page_size < total,
            has_previous=pagination.page > 1,
        ),
    )


@router.post(
    "",
    response_model=PartnerOrganizationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_partner_organization(
    payload: PartnerOrganizationCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    slug = await _unique_slug(db, slugify(payload.name))
    org = EventPartnerOrganization(
        name=payload.name,
        slug=slug,
        website=payload.website,
        contact_email=payload.contact_email,
        contact_phone=payload.contact_phone,
        notes=payload.notes,
        is_active=payload.is_active,
    )
    db.add(org)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Partner organization with that name already exists.",
        )
    await db.refresh(org)
    return PartnerOrganizationResponse.model_validate(org)


@router.get("/{org_id}", response_model=PartnerOrganizationResponse)
async def get_partner_organization(
    org_id: int,
    db: AsyncSession = Depends(get_db),
):
    org = (
        await db.execute(
            select(EventPartnerOrganization).where(EventPartnerOrganization.id == org_id)
        )
    ).scalar_one_or_none()
    if org is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Partner organization not found."
        )
    return PartnerOrganizationResponse.model_validate(org)


@router.patch("/{org_id}", response_model=PartnerOrganizationResponse)
async def update_partner_organization(
    org_id: int,
    payload: PartnerOrganizationUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    org = (
        await db.execute(
            select(EventPartnerOrganization).where(EventPartnerOrganization.id == org_id)
        )
    ).scalar_one_or_none()
    if org is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Partner organization not found."
        )

    data = payload.model_dump(exclude_unset=True)
    # Slug only changes if explicitly provided in the update payload.
    if "slug" in data and data["slug"]:
        data["slug"] = await _unique_slug(db, data["slug"], exclude_id=org_id)
    for field, value in data.items():
        setattr(org, field, value)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Partner organization with that name already exists.",
        )
    await db.refresh(org)
    return PartnerOrganizationResponse.model_validate(org)


@router.delete("/{org_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_partner_organization(
    org_id: int,
    force: bool = Query(
        False, description="If true, hard-delete the row instead of marking is_active=false."
    ),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    org = (
        await db.execute(
            select(EventPartnerOrganization).where(EventPartnerOrganization.id == org_id)
        )
    ).scalar_one_or_none()
    if org is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Partner organization not found."
        )
    if force:
        await db.delete(org)
    else:
        org.is_active = False
    await db.commit()
