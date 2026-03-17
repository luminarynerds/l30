"""
Enhanced Indie Royalty Service

Handles royalty calculation with:
- Decimal precision (fixes floating point errors)
- Tax compliance integration
- Audit logging
- Volume-based tier support
- Holdback mechanism
"""

import logging
import json
from datetime import datetime, timezone
from typing import Optional, List, Dict, Tuple
from decimal import Decimal

from sqlalchemy import select, func, and_, text
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)

# Fallback defaults (used when platform config unavailable)
DEFAULT_ROYALTY_RATE = Decimal('0.25')
MINIMUM_PAYOUT_THRESHOLD = Decimal('25.00')
ROYALTY_HOLDBACK_RATE = Decimal('0.10')
BACKUP_WITHHOLDING_RATE = Decimal('0.26')

# Volume-based royalty tiers (base rates scale from platform config)
ROYALTY_TIERS = [
    {'min_checkouts': 0, 'max_checkouts': 1000, 'rate': Decimal('0.25')},
    {'min_checkouts': 1001, 'max_checkouts': 5000, 'rate': Decimal('0.28')},
    {'min_checkouts': 5001, 'max_checkouts': float('inf'), 'rate': Decimal('0.30')},
]


async def _load_enhanced_config(db: AsyncSession) -> dict:
    """Load rate config from indie_platform_config for the enhanced service."""
    try:
        result = await db.execute(text(
            "SELECT royalty_per_checkout, min_payout_threshold, "
            "royalty_holdback_rate, backup_withholding_rate "
            "FROM indie_platform_config WHERE id = 1"
        ))
        row = result.first()
        if row:
            return {
                "royalty_rate": Decimal(str(row[0])) if row[0] else DEFAULT_ROYALTY_RATE,
                "min_payout": Decimal(str(row[1])) if row[1] else MINIMUM_PAYOUT_THRESHOLD,
                "holdback_rate": Decimal(str(row[2])) if row[2] else ROYALTY_HOLDBACK_RATE,
                "withholding_rate": Decimal(str(row[3])) if row[3] else BACKUP_WITHHOLDING_RATE,
            }
    except Exception:
        logger.debug("Platform config table not available, using defaults")
    return {
        "royalty_rate": DEFAULT_ROYALTY_RATE,
        "min_payout": MINIMUM_PAYOUT_THRESHOLD,
        "holdback_rate": ROYALTY_HOLDBACK_RATE,
        "withholding_rate": BACKUP_WITHHOLDING_RATE,
    }


class EnhancedRoyaltyCalculationService:
    """Enhanced royalty service with tax compliance and decimal precision."""

    @staticmethod
    def get_royalty_rate_for_volume(
        total_checkouts: int,
    ) -> Decimal:
        """
        Get applicable royalty rate based on volume tier.

        Args:
            total_checkouts: Total checkouts for the author

        Returns:
            Decimal royalty rate
        """
        for tier in ROYALTY_TIERS:
            if tier['min_checkouts'] <= total_checkouts <= tier['max_checkouts']:
                return tier['rate']
        return DEFAULT_ROYALTY_RATE

    @staticmethod
    def calculate_royalty_with_precision(
        rate: Decimal,
        quantity: int = 1
    ) -> Decimal:
        """
        Calculate royalty with proper Decimal precision.

        Args:
            rate: Royalty rate per unit
            quantity: Number of units

        Returns:
            Calculated amount, rounded to cents
        """
        amount = (rate * Decimal(quantity)).quantize(Decimal('0.01'))
        return amount

    @staticmethod
    def calculate_holdback_amount(
        gross_amount: Decimal,
        holdback_rate: Decimal = ROYALTY_HOLDBACK_RATE
    ) -> Tuple[Decimal, Decimal]:
        """
        Calculate holdback amount and available balance.

        Args:
            gross_amount: Total earned amount
            holdback_rate: Percentage to hold (default 10%)

        Returns:
            Tuple of (holdback_amount, available_amount)
        """
        holdback = (gross_amount * holdback_rate).quantize(Decimal('0.01'))
        available = (gross_amount - holdback).quantize(Decimal('0.01'))
        return holdback, available

    @staticmethod
    async def create_royalty_transaction_with_tax_compliance(
        borrow_id: int,
        author_id: int,
        ebook_id: int,
        db: AsyncSession,
        rate: Optional[Decimal] = None,
        apply_withholding: bool = True,
        notes: Optional[str] = None
    ) -> Dict:
        """
        Create royalty transaction with tax compliance checks.

        Args:
            borrow_id: Borrow ID
            author_id: Author ID
            ebook_id: Ebook ID
            db: Database session
            rate: Royalty rate (uses tier if not specified)
            apply_withholding: Whether to apply tax withholding
            notes: Optional notes

        Returns:
            Dictionary with transaction details including withholding
        """
        from ..models.indie_author import (
            IndieAuthor, RoyaltyTransaction, RoyaltyTransactionStatus,
            AuthorBalance, RoyaltyAuditLog
        )
        from .tax_compliance_service import TaxComplianceService

        try:
            # Get author and current balance
            author = await db.get(IndieAuthor, author_id)
            if not author:
                return {'success': False, 'error': f'Author {author_id} not found'}

            # Load rates from platform config
            config = await _load_enhanced_config(db)

            # Determine royalty rate
            if rate is None:
                rate = EnhancedRoyaltyCalculationService.get_royalty_rate_for_volume(
                    author.total_borrows or 0
                )
            else:
                rate = Decimal(str(rate))

            # Calculate gross amount with precision
            gross_amount = EnhancedRoyaltyCalculationService.calculate_royalty_with_precision(
                rate
            )

            # Check for backup withholding
            withholding_required, withholding_reason = await TaxComplianceService.check_backup_withholding_required(
                author_id, db
            )

            withholding_amount = Decimal('0.00')
            net_amount = gross_amount

            if apply_withholding and withholding_required:
                withholding_amount, net_amount = await TaxComplianceService.apply_withholding(
                    author_id=author_id,
                    gross_amount=gross_amount,
                    withholding_type='backup',
                    withholding_rate=config["withholding_rate"],
                    reason=withholding_reason,
                    db=db
                )

            # Calculate holdback (dispute reserve)
            holdback_amount, available_balance = EnhancedRoyaltyCalculationService.calculate_holdback_amount(
                net_amount, holdback_rate=config["holdback_rate"]
            )

            # Create transaction record
            transaction = RoyaltyTransaction(
                author_id=author_id,
                ebook_id=ebook_id,
                borrow_id=borrow_id,
                amount=gross_amount,
                royalty_rate=float(rate),
                status=RoyaltyTransactionStatus.PENDING,
                notes=notes or f"Checkout royalty - Rate: ${rate}/checkout"
            )

            db.add(transaction)

            # Update or create author balance
            balance_result = await db.execute(
                select(AuthorBalance).where(AuthorBalance.author_id == author_id)
            )
            author_balance = balance_result.scalar_one_or_none()

            if not author_balance:
                author_balance = AuthorBalance(author_id=author_id)
                db.add(author_balance)

            # Update balance with Decimal precision
            author_balance.available_balance = (
                (author_balance.available_balance or Decimal('0.00')) + available_balance
            ).quantize(Decimal('0.01'))

            author_balance.paid_balance = (
                (author_balance.paid_balance or Decimal('0.00')) +
                (holdback_amount if holdback_amount > Decimal('0.00') else Decimal('0.00'))
            ).quantize(Decimal('0.01'))

            author_balance.total_transactions = (author_balance.total_transactions or 0) + 1
            author_balance.total_checkouts = (author_balance.total_checkouts or 0) + 1
            author_balance.updated_at = datetime.now(timezone.utc)

            # Log audit trail
            audit_log = RoyaltyAuditLog(
                transaction_id=None,  # Will be set after transaction saves
                author_id=author_id,
                change_type='created',
                old_value=Decimal('0.00'),
                new_value=gross_amount,
                withholding_type='backup' if withholding_required else None,
                withholding_amount=withholding_amount if withholding_required else None,
                reason=f'Royalty created: Gross ${gross_amount}, '
                       f'Withheld ${withholding_amount}, Available ${available_balance}',
                changed_by=None
            )
            db.add(audit_log)

            await db.commit()
            await db.refresh(transaction)

            logger.info(
                f"Created royalty transaction: author_id={author_id}, "
                f"borrow_id={borrow_id}, gross=${gross_amount}, "
                f"withholding=${withholding_amount}, available=${available_balance}"
            )

            return {
                'success': True,
                'transaction_id': transaction.id,
                'gross_amount': float(gross_amount),
                'withholding_amount': float(withholding_amount),
                'available_amount': float(available_balance),
                'holdback_amount': float(holdback_amount),
                'rate': float(rate),
                'withholding_applied': withholding_required,
                'withholding_reason': withholding_reason if withholding_required else None
            }

        except Exception as e:
            logger.error("Error creating royalty transaction: %s", e)
            return {'success': False, 'error': str(e)}

    @staticmethod
    async def get_author_earnings_with_tax_summary(
        author_id: int,
        db: AsyncSession,
        tax_year: Optional[int] = None
    ) -> Dict:
        """
        Get comprehensive earnings summary with tax information.

        Args:
            author_id: Author ID
            db: Database session
            tax_year: Optional tax year (defaults to current)

        Returns:
            Dictionary with earnings and tax data
        """
        from ..models.indie_author import (
            IndieAuthor, AuthorBalance, RoyaltyTransaction,
            RoyaltyTransactionStatus
        )
        from .tax_compliance_service import TaxComplianceService
        from sqlalchemy import extract

        if tax_year is None:
            tax_year = datetime.now().year

        try:
            # Get author and balance
            author = await db.get(IndieAuthor, author_id)
            if not author:
                return {'error': f'Author {author_id} not found'}

            balance = await db.execute(
                select(AuthorBalance).where(AuthorBalance.author_id == author_id)
            )
            author_balance = balance.scalar_one_or_none()

            # Get YTD earnings for 1099 threshold check
            ytd_result = await db.execute(
                select(func.sum(RoyaltyTransaction.amount)).where(
                    and_(
                        RoyaltyTransaction.author_id == author_id,
                        RoyaltyTransaction.status == RoyaltyTransactionStatus.PAID,
                        extract('year', RoyaltyTransaction.paid_date) == tax_year
                    )
                )
            )
            ytd_paid = Decimal(str(ytd_result.scalar() or 0)).quantize(Decimal('0.01'))

            # Check 1099 status
            should_file_1099, total_earned_1099 = await TaxComplianceService.check_1099_threshold(
                author_id, tax_year, db
            )

            # Check backup withholding status
            withholding_required, withholding_reason = await TaxComplianceService.check_backup_withholding_required(
                author_id, db
            )

            # Get recent transactions
            recent_result = await db.execute(
                select(RoyaltyTransaction).where(
                    RoyaltyTransaction.author_id == author_id
                ).order_by(RoyaltyTransaction.transaction_date.desc()).limit(10)
            )
            recent_transactions = recent_result.scalars().all()

            return {
                'author_id': author_id,
                'earnings': {
                    'available_balance': float(author_balance.available_balance or Decimal('0.00')) if author_balance else 0.0,
                    'paid_balance': float(author_balance.paid_balance or Decimal('0.00')) if author_balance else 0.0,
                    'pending_payout_amount': float(author_balance.pending_payout_amount or Decimal('0.00')) if author_balance else 0.0,
                    'total_transactions': author_balance.total_transactions if author_balance else 0,
                    'total_checkouts': author_balance.total_checkouts if author_balance else 0,
                    'last_payout_date': author_balance.last_payout_date.isoformat() if author_balance and author_balance.last_payout_date else None,
                },
                'tax_information': {
                    'tax_id_verified': author.tax_id_verified_at is not None,
                    'tax_id_type': author.tax_id_type,
                    'w9_signed': author.w9_signed_at is not None,
                    'w9_valid_until': author.w9_valid_until.isoformat() if author.w9_valid_until else None,
                    'ytd_paid': float(ytd_paid),
                    'should_file_1099': should_file_1099,
                    'backup_withholding_required': withholding_required,
                    'backup_withholding_reason': withholding_reason if withholding_required else None,
                    'tax_year': tax_year,
                },
                'recent_transactions': [
                    {
                        'id': t.id,
                        'ebook_id': t.ebook_id,
                        'amount': float(Decimal(str(t.amount))),
                        'status': t.status.value,
                        'transaction_date': t.transaction_date.isoformat() if t.transaction_date else None
                    }
                    for t in recent_transactions
                ]
            }

        except Exception as e:
            logger.error("Error getting earnings summary for author %s: %s", author_id, e)
            return {'error': str(e)}

    @staticmethod
    async def reconcile_precision_errors(
        db: AsyncSession
    ) -> Dict:
        """
        Reconcile any floating point precision errors in the database.
        Should be run periodically to ensure accuracy.

        Args:
            db: Database session

        Returns:
            Dictionary with reconciliation results
        """
        from ..models.indie_author import AuthorBalance, RoyaltyTransaction

        try:
            # Get all author balances
            balances_result = await db.execute(select(AuthorBalance))
            balances = balances_result.scalars().all()

            reconciled_count = 0
            total_correction = Decimal('0.00')

            for balance in balances:
                # Recalculate balance from transactions
                txn_result = await db.execute(
                    select(func.sum(RoyaltyTransaction.amount)).where(
                        RoyaltyTransaction.author_id == balance.author_id
                    )
                )
                calculated_amount = Decimal(str(txn_result.scalar() or 0)).quantize(Decimal('0.01'))
                stored_amount = (
                    (balance.available_balance or Decimal('0.00')) +
                    (balance.paid_balance or Decimal('0.00'))
                ).quantize(Decimal('0.01'))

                if calculated_amount != stored_amount:
                    correction = (calculated_amount - stored_amount).quantize(Decimal('0.01'))
                    balance.available_balance = calculated_amount
                    total_correction += abs(correction)
                    reconciled_count += 1

                    logger.warning(
                        f"Precision correction for author {balance.author_id}: "
                        f"${correction} (stored: ${stored_amount}, calculated: ${calculated_amount})"
                    )

            await db.commit()

            return {
                'success': True,
                'reconciled_count': reconciled_count,
                'total_correction': float(total_correction),
                'message': f'Reconciled {reconciled_count} accounts with ${float(total_correction):.2f} total correction'
            }

        except Exception as e:
            logger.error("Error reconciling precision errors: %s", e)
            return {'success': False, 'error': str(e)}
