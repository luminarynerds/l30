"""Author identity verification service with Fernet encryption and level computation."""
import logging
from datetime import datetime, timezone
from typing import Optional

from cryptography.fernet import Fernet
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..models.identity_evidence import AuthorIdentityEvidence, EvidenceStatus, EvidenceType
from ..models.indie_author import IndieAuthor, IndieEbook, EbookSubmissionStatus

logger = logging.getLogger(__name__)

LEVEL_NAMES = {0: "Unverified", 1: "Identity Verified", 2: "Payment-ready", 3: "Trusted Author"}


class IdentityVerificationService:
    """Manages evidence lifecycle, encryption, and verification level computation."""

    def _get_fernet(self) -> Fernet:
        settings = get_settings()
        return Fernet(settings.evidence_encryption_key.encode())

    def encrypt_file(self, data: bytes) -> bytes:
        return self._get_fernet().encrypt(data)

    def decrypt_file(self, encrypted: bytes) -> bytes:
        return self._get_fernet().decrypt(encrypted)

    async def submit_evidence(
        self, author_id: int, evidence_type: str, db: AsyncSession,
        url: str | None = None, file_data: bytes | None = None,
        file_name: str | None = None, content_type: str | None = None,
    ) -> AuthorIdentityEvidence:
        """Author submits a piece of identity evidence."""
        # Rate limit: max 5 submissions per day
        today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0)
        count_result = await db.execute(
            select(func.count(AuthorIdentityEvidence.id)).where(
                AuthorIdentityEvidence.author_id == author_id,
                AuthorIdentityEvidence.created_at >= today_start,
            )
        )
        if (count_result.scalar() or 0) >= 5:
            raise ValueError("Too many evidence submissions. Try again tomorrow")

        ev_type = EvidenceType(evidence_type)

        encrypted = None
        if ev_type == EvidenceType.GOVERNMENT_ID:
            if not file_data:
                raise ValueError("File upload required for government ID evidence")
            encrypted = self.encrypt_file(file_data)
        elif ev_type in (EvidenceType.SOCIAL_PROFILE, EvidenceType.PUBLICATION_LINK):
            if not url:
                raise ValueError("URL required for social profile or publication link evidence")

        evidence = AuthorIdentityEvidence(
            author_id=author_id,
            evidence_type=ev_type,
            url=url,
            encrypted_file=encrypted,
            file_content_type=content_type,
            file_name=file_name,
        )
        db.add(evidence)
        await db.commit()
        await db.refresh(evidence)
        return evidence

    async def review_evidence(
        self, evidence_id: int, decision: str, reviewer_id: int,
        notes: str | None, db: AsyncSession,
    ) -> AuthorIdentityEvidence:
        """Staff reviews submitted evidence."""
        result = await db.execute(
            select(AuthorIdentityEvidence).where(AuthorIdentityEvidence.id == evidence_id)
        )
        evidence = result.scalar_one_or_none()
        if not evidence:
            raise ValueError("Evidence not found")
        if evidence.status != EvidenceStatus.PENDING:
            raise ValueError("Evidence is not in pending status")

        status_map = {
            "approved": EvidenceStatus.APPROVED,
            "rejected": EvidenceStatus.REJECTED,
            "additional_needed": EvidenceStatus.ADDITIONAL_NEEDED,
        }
        if decision not in status_map:
            raise ValueError("Invalid review decision")

        evidence.status = status_map[decision]
        evidence.reviewer_id = reviewer_id
        evidence.review_notes = notes
        evidence.reviewed_at = datetime.now(timezone.utc)

        await db.commit()
        await db.refresh(evidence)

        # Recompute verification level
        await self.recompute_level(evidence.author_id, db)

        return evidence

    async def recompute_level(self, author_id: int, db: AsyncSession) -> int:
        """Deterministically compute and update author's verification level."""
        result = await db.execute(
            select(IndieAuthor).where(IndieAuthor.id == author_id)
        )
        author = result.scalar_one_or_none()
        if not author:
            return 0

        level = 0

        # Level 1: Has approved identity evidence
        ev_result = await db.execute(
            select(func.count(AuthorIdentityEvidence.id)).where(
                AuthorIdentityEvidence.author_id == author_id,
                AuthorIdentityEvidence.status == EvidenceStatus.APPROVED,
            )
        )
        has_approved_evidence = (ev_result.scalar() or 0) > 0

        if has_approved_evidence:
            level = 1

            # Level 2: W-9 + Stripe connected
            has_tax = author.tax_id_verified_at is not None or author.w9_signed_at is not None
            has_stripe = author.stripe_verified is True and author.stripe_charges_enabled is True
            if has_tax and has_stripe:
                level = 2

                # Level 3: 3+ approved books, 0 DMCA strikes
                book_count_result = await db.execute(
                    select(func.count(IndieEbook.id)).where(
                        IndieEbook.author_id == author_id,
                        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                    )
                )
                book_count = book_count_result.scalar() or 0

                from ..models.dmca import DmcaStrike
                strike_count_result = await db.execute(
                    select(func.count(DmcaStrike.id)).where(DmcaStrike.author_id == author_id)
                )
                strike_count = strike_count_result.scalar() or 0

                if book_count >= 3 and strike_count == 0:
                    level = 3

        author.verification_level = level
        await db.commit()
        return level

    async def get_level_info(self, author_id: int, db: AsyncSession) -> dict:
        """Get current level and requirements status."""
        result = await db.execute(select(IndieAuthor).where(IndieAuthor.id == author_id))
        author = result.scalar_one_or_none()
        if not author:
            raise ValueError("Author not found")

        level = getattr(author, 'verification_level', 0) or 0
        return {
            "author_id": author_id,
            "verification_level": level,
            "level_name": LEVEL_NAMES.get(level, "Unknown"),
            "requirements_met": {
                "email_verified": True,
                "identity_evidence": level >= 1,
                "tax_compliance": level >= 2,
                "stripe_connected": level >= 2,
                "trusted_author": level >= 3,
            },
            "next_level_requirements": self._next_level_reqs(level),
        }

    def _next_level_reqs(self, current: int) -> dict | None:
        reqs = {
            0: {"needed": "Submit identity evidence (gov ID, social profile, or publication link)"},
            1: {"needed": "Complete W-9/W-8BEN and connect Stripe account"},
            2: {"needed": "3+ approved books and 0 DMCA strikes"},
        }
        return reqs.get(current)

    async def get_pending_evidence(self, db: AsyncSession) -> list[AuthorIdentityEvidence]:
        result = await db.execute(
            select(AuthorIdentityEvidence).options(selectinload(AuthorIdentityEvidence.author))
            .where(AuthorIdentityEvidence.status == EvidenceStatus.PENDING)
            .order_by(AuthorIdentityEvidence.created_at.asc())
        )
        return list(result.scalars().all())


_service: IdentityVerificationService | None = None


def get_identity_verification_service() -> IdentityVerificationService:
    global _service
    if _service is None:
        _service = IdentityVerificationService()
    return _service
