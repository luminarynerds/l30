"""
Cannabis Age Verification Service.

This service handles age verification for cannabis content access,
ensuring compliance with age restrictions.
"""

import logging
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...models.cannabis_strain import PatronAgeVerification

logger = logging.getLogger(__name__)


class AgeVerificationService:
    """Service for cannabis age verification."""

    @staticmethod
    async def verify_age(
        db: AsyncSession,
        user_id: int,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        terms_version: str = "1.0",
    ) -> PatronAgeVerification:
        """Record age verification for a user."""
        # Check for existing verification
        result = await db.execute(
            select(PatronAgeVerification).where(
                PatronAgeVerification.user_id == user_id
            )
        )
        existing = result.scalar_one_or_none()

        if existing:
            # Reactivate if previously revoked
            if not existing.is_active:
                existing.is_active = True
                existing.verified_at = datetime.now(timezone.utc)
                existing.revoked_at = None
                existing.terms_version = terms_version
                await db.commit()
                await db.refresh(existing)
            return existing

        verification = PatronAgeVerification(
            user_id=user_id,
            ip_address=ip_address,
            user_agent=user_agent,
            terms_version=terms_version,
        )
        db.add(verification)
        await db.commit()
        await db.refresh(verification)

        logger.info(f"Age verification recorded for user {user_id}")
        return verification

    @staticmethod
    async def check_age_verification(
        db: AsyncSession, user_id: int
    ) -> Optional[PatronAgeVerification]:
        """Check if a user has verified their age."""
        result = await db.execute(
            select(PatronAgeVerification).where(
                and_(
                    PatronAgeVerification.user_id == user_id,
                    PatronAgeVerification.is_active == True,
                )
            )
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def revoke_age_verification(
        db: AsyncSession, user_id: int
    ) -> bool:
        """Revoke age verification for a user."""
        result = await db.execute(
            select(PatronAgeVerification).where(
                PatronAgeVerification.user_id == user_id
            )
        )
        verification = result.scalar_one_or_none()

        if not verification:
            return False

        verification.is_active = False
        verification.revoked_at = datetime.now(timezone.utc)
        await db.commit()

        logger.info(f"Age verification revoked for user {user_id}")
        return True
