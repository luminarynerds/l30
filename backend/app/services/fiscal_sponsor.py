"""
Fiscal Sponsor Configuration
Resolves which Stripe Connect credentials to use based on org config.
"""
import os
from dataclasses import dataclass
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession


@dataclass
class FiscalSponsorConfig:
    mode: str  # "library" | "friends" | "shared"
    stripe_account_id: Optional[str]
    stripe_client_id: Optional[str]
    sponsor_name: Optional[str] = None
    contact_email: Optional[str] = None
    ein: Optional[str] = None


async def _get_org_features(db: AsyncSession):
    """Fetch the singleton OrganizationFeatures row."""
    from ..models.organization_features import OrganizationFeatures
    result = await db.execute(select(OrganizationFeatures).limit(1))
    return result.scalar_one_or_none()


async def get_fiscal_sponsor_config(db: AsyncSession) -> FiscalSponsorConfig:
    """
    Determine fiscal sponsor credentials based on org configuration.

    Priority:
    1. If configuration.fiscal_sponsor.mode == "friends" -> use config values
    2. If configuration.fiscal_sponsor.mode == "shared" -> use SHARED_SPONSOR_* env vars
    3. Otherwise ("library" or missing) -> use STRIPE_ACCOUNT_ID/STRIPE_CLIENT_ID env vars
    """
    features = await _get_org_features(db)
    sponsor_config = {}
    if features and features.configuration:
        sponsor_config = features.configuration.get("fiscal_sponsor", {})

    mode = sponsor_config.get("mode", "library")

    if mode == "friends":
        return FiscalSponsorConfig(
            mode="friends",
            stripe_account_id=sponsor_config.get("stripe_account_id"),
            stripe_client_id=sponsor_config.get("stripe_client_id"),
            sponsor_name=sponsor_config.get("name"),
            contact_email=sponsor_config.get("contact_email"),
            ein=sponsor_config.get("ein"),
        )
    elif mode == "shared":
        return FiscalSponsorConfig(
            mode="shared",
            stripe_account_id=os.getenv("SHARED_SPONSOR_STRIPE_ACCOUNT_ID"),
            stripe_client_id=os.getenv("SHARED_SPONSOR_STRIPE_CLIENT_ID"),
            sponsor_name=os.getenv("SHARED_SPONSOR_NAME", "Library Authors Foundation"),
            contact_email=os.getenv("SHARED_SPONSOR_CONTACT_EMAIL"),
        )
    else:
        return FiscalSponsorConfig(
            mode="library",
            stripe_account_id=os.getenv("STRIPE_ACCOUNT_ID"),
            stripe_client_id=os.getenv("STRIPE_CLIENT_ID"),
        )
