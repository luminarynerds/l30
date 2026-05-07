# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Patron Type Detection Service
Determines user type for CTA logic: resident, subscriber, or anonymous.
"""
from enum import Enum
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession


class PatronType(str, Enum):
    RESIDENT_CARDHOLDER = "resident_cardholder"
    OUT_OF_COUNTY_SUBSCRIBER = "out_of_county_subscriber"
    AUTHENTICATED_VISITOR = "authenticated_visitor"
    ANONYMOUS = "anonymous"


async def _get_org_features(db: AsyncSession):
    """Fetch the singleton OrganizationFeatures row."""
    from ..models.organization_features import OrganizationFeatures
    result = await db.execute(select(OrganizationFeatures).limit(1))
    return result.scalar_one_or_none()


async def detect_residency(
    db: AsyncSession,
    zip_code: Optional[str] = None,
    state: Optional[str] = None,
) -> Optional[bool]:
    """
    Check if a zip code + state falls within the library's service area.
    Returns True (resident), False (non-resident), or None (can't determine).
    """
    features = await _get_org_features(db)
    if not features or not features.configuration:
        return None

    service_area = features.configuration.get("service_area")
    if not service_area:
        return None

    area_zips = set(service_area.get("zip_codes", []))
    area_states = set(service_area.get("states", []))

    if not area_zips and not area_states:
        return None

    if zip_code and area_zips:
        return zip_code in area_zips

    if state and area_states:
        return state in area_states

    return None


async def get_patron_type(
    db: AsyncSession,
    user=None,
    has_ebook_access_card: bool = False,
) -> PatronType:
    """
    Determine the patron type for CTA rendering logic.
    """
    if user is None:
        return PatronType.ANONYMOUS

    is_resident = user.residency_override if user.residency_override is not None else user.is_resident

    if is_resident and user.library_card:
        return PatronType.RESIDENT_CARDHOLDER

    if has_ebook_access_card:
        return PatronType.OUT_OF_COUNTY_SUBSCRIBER

    return PatronType.AUTHENTICATED_VISITOR
