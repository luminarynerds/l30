"""
Indie Royalty Service

Handles royalty calculation, tracking, and author earnings management.
"""

import logging
from datetime import datetime, timezone
from typing import Optional, List, Dict
from decimal import Decimal

from sqlalchemy import select, func, and_, text
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.indie_author import (
    RoyaltyTransaction, RoyaltyTransactionStatus, AuthorBalance,
    IndieAuthor, IndieEbook, IndieEbookBorrow, BorrowStatus
)

logger = logging.getLogger(__name__)

# Fallback if platform config table doesn't exist or has no row
DEFAULT_ROYALTY_RATE = 0.25


async def get_platform_config(db: AsyncSession) -> dict:
    """Read all rate settings from indie_platform_config."""
    try:
        result = await db.execute(text(
            "SELECT royalty_per_checkout, audiobook_royalty_per_checkout, "
            "min_payout_threshold, royalty_holdback_rate, backup_withholding_rate "
            "FROM indie_platform_config WHERE id = 1"
        ))
        row = result.first()
        if row:
            return {
                "royalty_per_checkout": float(row[0]) if row[0] is not None else DEFAULT_ROYALTY_RATE,
                "audiobook_royalty_per_checkout": float(row[1]) if row[1] is not None else 0.20,
                "min_payout_threshold": float(row[2]) if row[2] is not None else 25.00,
                "royalty_holdback_rate": float(row[3]) if row[3] is not None else 0.10,
                "backup_withholding_rate": float(row[4]) if row[4] is not None else 0.26,
            }
    except Exception:
        logger.debug("Platform config table not available, using defaults")
    return {
        "royalty_per_checkout": DEFAULT_ROYALTY_RATE,
        "audiobook_royalty_per_checkout": 0.20,
        "min_payout_threshold": 25.00,
        "royalty_holdback_rate": 0.10,
        "backup_withholding_rate": 0.26,
    }


async def get_royalty_rate(db: AsyncSession) -> float:
    """Read royalty_per_checkout from platform config."""
    config = await get_platform_config(db)
    return config["royalty_per_checkout"]


async def get_audiobook_royalty_rate(db: AsyncSession) -> float:
    """Read audiobook_royalty_per_checkout from platform config."""
    config = await get_platform_config(db)
    return config["audiobook_royalty_per_checkout"]


class RoyaltyCalculationService:
    """Service for calculating and tracking indie author royalties."""

    @staticmethod
    async def create_royalty_transaction(
        borrow: IndieEbookBorrow,
        ebook: IndieEbook,
        author: IndieAuthor,
        db: AsyncSession,
        rate: Optional[float] = None,
        notes: Optional[str] = None
    ) -> RoyaltyTransaction:
        """
        Create a royalty transaction when an ebook is borrowed.

        Args:
            borrow: The IndieEbookBorrow instance
            ebook: The IndieEbook instance
            author: The IndieAuthor instance
            db: Database session
            rate: Royalty rate (reads from platform config if not provided)
            notes: Optional notes for audit trail

        Returns:
            Created RoyaltyTransaction
        """
        # Get rate from platform config if not explicitly provided
        if rate is None:
            rate = await get_royalty_rate(db)
        amount = round(rate, 2)

        # Create transaction
        transaction = RoyaltyTransaction(
            author_id=author.id,
            ebook_id=ebook.id,
            borrow_id=borrow.id,
            amount=amount,
            royalty_rate=rate,
            status=RoyaltyTransactionStatus.PENDING,
            notes=notes or f"Checkout royalty for borrow #{borrow.id}"
        )

        db.add(transaction)

        # Update or create author balance
        balance = await db.execute(
            select(AuthorBalance).where(AuthorBalance.author_id == author.id)
        )
        author_balance = balance.scalar_one_or_none()

        if not author_balance:
            author_balance = AuthorBalance(author_id=author.id)
            db.add(author_balance)

        # Update balance
        author_balance.available_balance += amount
        author_balance.total_transactions += 1
        author_balance.total_checkouts += 1
        author_balance.updated_at = datetime.now(timezone.utc)

        await db.commit()
        await db.refresh(transaction)

        logger.info(
            "Created royalty transaction: author_id=%s, ebook_id=%s, amount=$%s",
            author.id, ebook.id, amount
        )

        return transaction

    @staticmethod
    async def create_royalty_transaction_by_ids(
        borrow_id: int,
        ebook_id: int,
        author_id: int,
        db: "AsyncSession",
        rate: float | None = None,
        notes: str | None = None,
    ) -> "RoyaltyTransaction":
        """Create a royalty transaction using IDs only (safe for separate sessions)."""
        if rate is None:
            rate = await get_royalty_rate(db)
        amount = round(rate, 2)

        transaction = RoyaltyTransaction(
            author_id=author_id,
            ebook_id=ebook_id,
            borrow_id=borrow_id,
            amount=amount,
            royalty_rate=rate,
            status=RoyaltyTransactionStatus.PENDING,
            notes=notes or f"Checkout royalty for borrow #{borrow_id}",
        )
        db.add(transaction)

        balance = await db.execute(
            select(AuthorBalance).where(AuthorBalance.author_id == author_id)
        )
        author_balance = balance.scalar_one_or_none()
        if not author_balance:
            author_balance = AuthorBalance(author_id=author_id)
            db.add(author_balance)

        author_balance.available_balance += amount
        author_balance.total_transactions += 1
        author_balance.total_checkouts += 1
        author_balance.updated_at = datetime.now(timezone.utc)

        await db.flush()
        await db.refresh(transaction)

        logger.info(
            "Created royalty transaction: author_id=%s, ebook_id=%s, amount=$%s",
            author_id, ebook_id, amount,
        )
        return transaction

    @staticmethod
    async def create_royalty_transaction_audiobook(
        borrow,
        audiobook,
        author,
        db: AsyncSession,
        rate: Optional[float] = None,
        notes: Optional[str] = None
    ) -> 'RoyaltyTransaction':
        """
        Create a royalty transaction when an audiobook is borrowed.

        Args:
            borrow: The IndieAudiobookBorrow instance
            audiobook: The IndieAudiobook instance
            author: The IndieAuthor instance
            db: Database session
            rate: Royalty rate (reads from platform config if not provided)
            notes: Optional notes for audit trail

        Returns:
            Created RoyaltyTransaction
        """
        # Get rate from platform config if not explicitly provided
        if rate is None:
            rate = await get_audiobook_royalty_rate(db)
        amount = round(rate, 2)

        # Create transaction
        transaction = RoyaltyTransaction(
            author_id=author.id,
            ebook_id=None,  # audiobook_id field doesn't exist on RoyaltyTransaction
            borrow_id=borrow.id,
            amount=amount,
            royalty_rate=rate,
            status=RoyaltyTransactionStatus.PENDING,
            notes=notes or f"Audiobook checkout royalty for borrow #{borrow.id}"
        )

        db.add(transaction)

        # Update or create author balance
        balance = await db.execute(
            select(AuthorBalance).where(AuthorBalance.author_id == author.id)
        )
        author_balance = balance.scalar_one_or_none()

        if not author_balance:
            author_balance = AuthorBalance(author_id=author.id)
            db.add(author_balance)

        # Update balance
        author_balance.available_balance += amount
        author_balance.total_transactions += 1
        # Use total_checkouts for audiobooks too (no separate field)
        author_balance.total_checkouts += 1
        author_balance.updated_at = datetime.now(timezone.utc)

        await db.commit()
        await db.refresh(transaction)

        logger.info(
            "Created audiobook royalty transaction: author_id=%s, audiobook_id=%s, amount=$%s",
            author.id, audiobook.id, amount
        )

        return transaction

    @staticmethod
    async def get_author_balance(
        author_id: int,
        db: AsyncSession
    ) -> Optional[AuthorBalance]:
        """Get the current balance for an author."""
        result = await db.execute(
            select(AuthorBalance).where(AuthorBalance.author_id == author_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def get_author_earnings_summary(
        author_id: int,
        db: AsyncSession
    ) -> Dict:
        """
        Get a comprehensive earnings summary for an author.

        Returns:
            Dictionary with earnings breakdown and statistics
        """
        # Get author balance
        balance = await RoyaltyCalculationService.get_author_balance(author_id, db)

        if not balance:
            return {
                "available_balance": 0.0,
                "paid_balance": 0.0,
                "pending_payout_amount": 0.0,
                "total_transactions": 0,
                "total_checkouts": 0,
                "last_payout_date": None,
                "lifetime_earnings": 0.0
            }

        lifetime_earnings = balance.available_balance + balance.paid_balance

        # Get recent transactions
        recent_txns = await db.execute(
            select(RoyaltyTransaction).where(
                RoyaltyTransaction.author_id == author_id
            ).order_by(RoyaltyTransaction.transaction_date.desc()).limit(10)
        )
        recent_transactions = recent_txns.scalars().all()

        return {
            "available_balance": float(balance.available_balance),
            "paid_balance": float(balance.paid_balance),
            "pending_payout_amount": float(balance.pending_payout_amount),
            "total_transactions": balance.total_transactions,
            "total_checkouts": balance.total_checkouts,
            "last_payout_date": balance.last_payout_date,
            "lifetime_earnings": float(lifetime_earnings),
            "recent_transactions": [
                {
                    "id": t.id,
                    "ebook_id": t.ebook_id,
                    "amount": float(t.amount),
                    "status": str(t.status),
                    "transaction_date": t.transaction_date.isoformat() if t.transaction_date else None
                }
                for t in recent_transactions
            ]
        }

    @staticmethod
    async def get_pending_royalties(
        db: AsyncSession,
        limit: int = 100
    ) -> List[RoyaltyTransaction]:
        """Get all pending royalty transactions (admin endpoint)."""
        result = await db.execute(
            select(RoyaltyTransaction).where(
                RoyaltyTransaction.status == RoyaltyTransactionStatus.PENDING
            ).order_by(RoyaltyTransaction.transaction_date.desc()).limit(limit)
        )
        return result.scalars().all()

    @staticmethod
    async def get_pending_royalties_count(db: AsyncSession) -> int:
        """Get count of pending royalty transactions."""
        result = await db.execute(
            select(func.count(RoyaltyTransaction.id)).where(
                RoyaltyTransaction.status == RoyaltyTransactionStatus.PENDING
            )
        )
        return result.scalar() or 0

    @staticmethod
    async def get_author_transactions(
        author_id: int,
        db: AsyncSession,
        status: Optional[RoyaltyTransactionStatus] = None,
        limit: int = 50,
        offset: int = 0
    ) -> List[RoyaltyTransaction]:
        """Get transactions for a specific author."""
        query = select(RoyaltyTransaction).where(
            RoyaltyTransaction.author_id == author_id
        )

        if status:
            query = query.where(RoyaltyTransaction.status == status)

        query = query.order_by(RoyaltyTransaction.transaction_date.desc()).limit(limit).offset(offset)

        result = await db.execute(query)
        return result.scalars().all()

    @staticmethod
    async def confirm_pending_royalties(
        db: AsyncSession,
        transaction_ids: List[int]
    ) -> int:
        """
        Confirm pending royalties (change status from PENDING to EARNED).
        Called before batch payout processing.
        """
        result = await db.execute(
            select(RoyaltyTransaction).where(
                and_(
                    RoyaltyTransaction.id.in_(transaction_ids),
                    RoyaltyTransaction.status == RoyaltyTransactionStatus.PENDING
                )
            )
        )
        transactions = result.scalars().all()

        for txn in transactions:
            txn.status = RoyaltyTransactionStatus.EARNED
            txn.updated_at = datetime.now(timezone.utc)

        await db.commit()
        logger.info("Confirmed %s royalty transactions for payout", len(transactions))

        return len(transactions)

    @staticmethod
    async def mark_as_paid(
        transaction_id: int,
        db: AsyncSession
    ) -> RoyaltyTransaction:
        """Mark a royalty transaction as paid."""
        result = await db.execute(
            select(RoyaltyTransaction).where(RoyaltyTransaction.id == transaction_id)
        )
        transaction = result.scalar_one_or_none()

        if not transaction:
            raise ValueError(f"Transaction {transaction_id} not found")

        transaction.status = RoyaltyTransactionStatus.PAID
        transaction.paid_date = datetime.now(timezone.utc)
        transaction.updated_at = datetime.now(timezone.utc)

        # Update author balance
        balance_result = await db.execute(
            select(AuthorBalance).where(
                AuthorBalance.author_id == transaction.author_id
            )
        )
        balance = balance_result.scalar_one_or_none()

        if balance:
            balance.available_balance = max(0, balance.available_balance - transaction.amount)
            balance.paid_balance += transaction.amount
            balance.last_payout_date = datetime.now(timezone.utc)
            balance.updated_at = datetime.now(timezone.utc)

        await db.commit()
        await db.refresh(transaction)

        logger.info("Marked transaction %s as paid", transaction_id)

        return transaction

    @staticmethod
    async def get_earnings_by_ebook(
        author_id: int,
        db: AsyncSession
    ) -> List[Dict]:
        """Get earnings breakdown by ebook for an author."""
        result = await db.execute(
            select(
                IndieEbook.id,
                IndieEbook.title,
                func.count(RoyaltyTransaction.id).label('checkout_count'),
                func.sum(RoyaltyTransaction.amount).label('total_earnings')
            ).join(
                RoyaltyTransaction,
                RoyaltyTransaction.ebook_id == IndieEbook.id
            ).where(
                RoyaltyTransaction.author_id == author_id
            ).group_by(IndieEbook.id, IndieEbook.title)
            .order_by(func.sum(RoyaltyTransaction.amount).desc())
        )

        rows = result.all()

        return [
            {
                "ebook_id": row[0],
                "title": row[1],
                "checkout_count": row[2] or 0,
                "total_earnings": float(row[3]) if row[3] else 0.0
            }
            for row in rows
        ]
