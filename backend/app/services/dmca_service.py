"""DMCA takedown workflow orchestration service."""
import logging
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..core.config import get_settings
from ..models.dmca import (
    DmcaNotice, DmcaNoticeStatus, DmcaCounterNotice,
    DmcaStrike, DmcaAuditLog,
)
from ..models.indie_author import IndieEbook, EbookSubmissionStatus

logger = logging.getLogger(__name__)

COUNTER_NOTICE_WAITING_DAYS = 14  # 10-14 business days per § 512(g)


class DmcaService:
    """Manages DMCA takedown and counter-notice lifecycle."""

    async def submit_notice(self, data: dict, db: AsyncSession) -> DmcaNotice:
        """Public submission of a DMCA takedown notice."""
        # Validate required sworn statements
        if not all([data.get("good_faith_statement"), data.get("accuracy_statement"), data.get("perjury_statement")]):
            raise ValueError("All sworn statements must be affirmed")

        notice = DmcaNotice(**data)
        db.add(notice)

        # Audit log
        log = DmcaAuditLog(
            notice=notice,
            action="submitted",
            actor_type="public",
            details={"complainant_email": data.get("complainant_email")},
        )
        db.add(log)
        await db.commit()
        await db.refresh(notice)

        logger.info("DMCA notice %d submitted for ebook %d", notice.id, notice.ebook_id)
        return notice

    async def review_notice(
        self, notice_id: int, decision: str, reviewer_id: int, notes: str | None, db: AsyncSession
    ) -> DmcaNotice:
        """Staff reviews and approves/rejects a DMCA notice."""
        result = await db.execute(
            select(DmcaNotice).where(DmcaNotice.id == notice_id)
        )
        notice = result.scalar_one_or_none()
        if not notice:
            raise ValueError("Notice not found")

        if decision == "approved":
            notice.status = DmcaNoticeStatus.APPROVED
            # Suspend the ebook
            ebook_result = await db.execute(
                select(IndieEbook).where(IndieEbook.id == notice.ebook_id)
            )
            ebook = ebook_result.scalar_one_or_none()
            if ebook:
                ebook.submission_status = EbookSubmissionStatus.SUSPENDED
                ebook.lending_enabled = False

            # Add strike to author
            if ebook and ebook.author_id:
                strike = DmcaStrike(
                    author_id=ebook.author_id,
                    notice_id=notice.id,
                    reason=notes,
                )
                db.add(strike)

                # Check repeat infringer threshold
                settings = get_settings()
                strike_count = await db.execute(
                    select(func.count(DmcaStrike.id)).where(DmcaStrike.author_id == ebook.author_id)
                )
                total_strikes = (strike_count.scalar() or 0) + 1
                if total_strikes >= settings.dmca_strike_threshold:
                    logger.warning(
                        "Author %d has %d DMCA strikes (threshold: %d)",
                        ebook.author_id, total_strikes, settings.dmca_strike_threshold,
                    )

        elif decision == "rejected":
            notice.status = DmcaNoticeStatus.REJECTED
        else:
            raise ValueError("Invalid decision: use 'approved' or 'rejected'")

        notice.reviewed_by_id = reviewer_id
        notice.review_notes = notes
        notice.reviewed_at = datetime.now(timezone.utc)

        log = DmcaAuditLog(
            notice=notice,
            action=f"reviewed_{decision}",
            actor_id=reviewer_id,
            actor_type="staff",
            details={"notes": notes},
        )
        db.add(log)
        await db.commit()
        await db.refresh(notice)
        return notice

    async def file_counter_notice(self, data: dict, author_id: int, db: AsyncSession) -> DmcaCounterNotice:
        """Author files a counter-notice per § 512(g)."""
        if not all([data.get("consent_to_jurisdiction"), data.get("perjury_statement")]):
            raise ValueError("Consent and perjury statement required")

        notice_id = data.pop("notice_id")
        result = await db.execute(
            select(DmcaNotice).where(DmcaNotice.id == notice_id)
        )
        notice = result.scalar_one_or_none()
        if not notice:
            raise ValueError("Notice not found")
        if notice.status != DmcaNoticeStatus.APPROVED:
            raise ValueError("Counter-notice only available for approved takedowns")

        counter = DmcaCounterNotice(
            notice_id=notice_id,
            author_id=author_id,
            waiting_period_ends_at=datetime.now(timezone.utc) + timedelta(days=COUNTER_NOTICE_WAITING_DAYS),
            **data,
        )
        db.add(counter)

        notice.status = DmcaNoticeStatus.COUNTER_FILED

        log = DmcaAuditLog(
            notice=notice,
            action="counter_filed",
            actor_id=author_id,
            actor_type="author",
        )
        db.add(log)
        await db.commit()
        await db.refresh(counter)
        return counter

    async def restore_after_waiting_period(self, notice_id: int, db: AsyncSession) -> DmcaNotice:
        """Restore content after counter-notice waiting period expires."""
        result = await db.execute(
            select(DmcaNotice)
            .options(selectinload(DmcaNotice.counter_notices))
            .where(DmcaNotice.id == notice_id)
        )
        notice = result.scalar_one_or_none()
        if not notice or notice.status != DmcaNoticeStatus.COUNTER_FILED:
            raise ValueError("Not eligible for restoration")

        counter = next((c for c in notice.counter_notices if not c.resolved), None)
        if not counter or counter.waiting_period_ends_at > datetime.now(timezone.utc):
            raise ValueError("Waiting period has not expired")

        # Restore the ebook
        ebook_result = await db.execute(
            select(IndieEbook).where(IndieEbook.id == notice.ebook_id)
        )
        ebook = ebook_result.scalar_one_or_none()
        if ebook:
            ebook.submission_status = EbookSubmissionStatus.APPROVED
            ebook.lending_enabled = True

        notice.status = DmcaNoticeStatus.RESTORED
        counter.resolved = True

        log = DmcaAuditLog(
            notice=notice,
            action="restored",
            actor_type="system",
        )
        db.add(log)
        await db.commit()
        await db.refresh(notice)
        return notice

    async def get_pending_notices(self, db: AsyncSession, page: int = 1, per_page: int = 20, status: str | None = None) -> tuple[list, int]:
        if status:
            status_filter = DmcaNotice.status == status.upper()
        else:
            status_filter = DmcaNotice.status.in_([DmcaNoticeStatus.PENDING, DmcaNoticeStatus.UNDER_REVIEW])
        count_result = await db.execute(
            select(func.count(DmcaNotice.id)).where(status_filter)
        )
        total = count_result.scalar() or 0
        result = await db.execute(
            select(DmcaNotice)
            .where(status_filter)
            .order_by(DmcaNotice.created_at.asc())
            .offset((page - 1) * per_page)
            .limit(per_page)
        )
        return list(result.scalars().all()), total

    async def get_notice(self, notice_id: int, db: AsyncSession) -> Optional[DmcaNotice]:
        result = await db.execute(
            select(DmcaNotice)
            .options(selectinload(DmcaNotice.counter_notices), selectinload(DmcaNotice.audit_logs))
            .where(DmcaNotice.id == notice_id)
        )
        return result.scalar_one_or_none()

    async def get_author_strikes(self, author_id: int, db: AsyncSession) -> list[DmcaStrike]:
        result = await db.execute(
            select(DmcaStrike).where(DmcaStrike.author_id == author_id).order_by(DmcaStrike.created_at.desc())
        )
        return list(result.scalars().all())


_service: DmcaService | None = None


def get_dmca_service() -> DmcaService:
    global _service
    if _service is None:
        _service = DmcaService()
    return _service
