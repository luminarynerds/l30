"""
Tax Compliance Service

Handles tax-related operations for indie author royalties:
- 1099-NEC threshold tracking
- Backup withholding calculations
- Tax ID verification
- W-9 form management
- International tax compliance (FATCA, W-8BEN)
"""

import logging
import hashlib
from datetime import datetime, timezone, timedelta
from typing import Optional, Tuple, List, Dict
from decimal import Decimal

from sqlalchemy import select, func, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)

# IRS thresholds and rates
FORM_1099_THRESHOLD = Decimal('600.00')  # $600 minimum for 1099-NEC
BACKUP_WITHHOLDING_RATE = Decimal('0.26')  # 26% backup withholding
W9_VALIDITY_YEARS = 3  # W-9 valid for 3 years


class TaxComplianceService:
    """Service for managing tax compliance for indie authors."""

    @staticmethod
    def hash_tax_id(tax_id: str) -> str:
        """
        Hash tax ID for secure storage (never store plain text).

        Args:
            tax_id: The unencrypted tax ID (SSN, EIN, etc.)

        Returns:
            SHA256 hash of the tax ID
        """
        return hashlib.sha256(tax_id.encode()).hexdigest()

    @staticmethod
    async def record_tax_id_verification(
        author_id: int,
        tax_id_type: str,  # 'ssn', 'ein', 'itin', 'foreign'
        tax_id: str,  # Plain text only for hashing - never stored
        verification_method: str,  # 'manual', 'stripe', 'third_party'
        db: AsyncSession
    ) -> Tuple[bool, str]:
        """
        Record tax ID verification for an author.

        Args:
            author_id: Author ID
            tax_id_type: Type of tax ID
            tax_id: The unencrypted tax ID (hashed for storage)
            verification_method: How it was verified
            db: Database session

        Returns:
            Tuple of (success, message)
        """
        from ..models.indie_author import IndieAuthor

        try:
            author = await db.get(IndieAuthor, author_id)
            if not author:
                return False, f"Author {author_id} not found"

            # Hash the tax ID
            tax_id_hash = TaxComplianceService.hash_tax_id(tax_id)

            # Record in database
            author.tax_id_type = tax_id_type
            author.tax_id_hash = tax_id_hash
            author.tax_id_verified_at = datetime.now(timezone.utc)

            await db.commit()

            logger.info(
                f"Tax ID verified for author {author_id}: type={tax_id_type}, "
                f"method={verification_method}"
            )

            return True, f"Tax ID verified: {tax_id_type}"

        except Exception as e:
            logger.error(f"Error verifying tax ID for author {author_id}: {e}")
            return False, f"Tax ID verification failed: {str(e)}"

    @staticmethod
    async def record_w9_signing(
        author_id: int,
        signature_data: Dict,  # JSON with signature details
        db: AsyncSession
    ) -> Tuple[bool, str]:
        """
        Record W-9 form signing.

        Args:
            author_id: Author ID
            signature_data: Dictionary with signature details
            db: Database session

        Returns:
            Tuple of (success, message)
        """
        from ..models.indie_author import IndieAuthor
        import json

        try:
            author = await db.get(IndieAuthor, author_id)
            if not author:
                return False, f"Author {author_id} not found"

            now = datetime.now(timezone.utc)
            expires_at = now + timedelta(days=365 * W9_VALIDITY_YEARS)

            author.w9_signed_at = now
            author.w9_valid_until = expires_at

            await db.commit()

            logger.info(
                f"W-9 form signed for author {author_id}. "
                f"Valid until {expires_at.date()}"
            )

            return True, f"W-9 form recorded. Valid until {expires_at.date()}"

        except Exception as e:
            logger.error(f"Error recording W-9 for author {author_id}: {e}")
            return False, f"W-9 recording failed: {str(e)}"

    @staticmethod
    async def check_backup_withholding_required(
        author_id: int,
        db: AsyncSession
    ) -> Tuple[bool, str]:
        """
        Check if backup withholding (26%) should apply to an author.

        Backup withholding applies when:
        1. Tax ID not provided
        2. Invalid tax ID
        3. Author has unresolved tax compliance issues

        Args:
            author_id: Author ID
            db: Database session

        Returns:
            Tuple of (withholding_required, reason)
        """
        from ..models.indie_author import IndieAuthor

        try:
            author = await db.get(IndieAuthor, author_id)
            if not author:
                return True, "Author not found - backup withholding applies"

            # Check if tax ID verified
            if not author.tax_id_verified_at:
                return True, "Tax ID not verified - 26% backup withholding applies"

            # Check if tax ID verification is expired (annually)
            verification_age = (datetime.now(timezone.utc) - author.tax_id_verified_at).days
            if verification_age > 365:
                return True, "Tax ID verification expired - 26% backup withholding applies"

            # Check if W-9 is required and not signed
            if author.tax_id_type in ['ssn', 'itin'] and not author.w9_signed_at:
                return True, "W-9 form not signed - 26% backup withholding applies"

            # Check if W-9 expired
            if author.w9_valid_until and author.w9_valid_until < datetime.now(timezone.utc):
                return True, "W-9 form expired - 26% backup withholding applies"

            return False, "All tax compliance requirements met"

        except Exception as e:
            logger.error(f"Error checking backup withholding for author {author_id}: {e}")
            # Default to requiring withholding on error
            return True, f"Error in compliance check: {str(e)}"

    @staticmethod
    async def apply_withholding(
        author_id: int,
        gross_amount: Decimal,
        withholding_type: str,  # 'backup', 'fatca', 'state', 'other'
        withholding_rate: Decimal = BACKUP_WITHHOLDING_RATE,
        reason: str = "",
        changed_by: Optional[int] = None,
        db: AsyncSession = None
    ) -> Tuple[Decimal, Decimal]:
        """
        Calculate withholding amount and net payment.

        Args:
            author_id: Author ID
            gross_amount: Gross amount before withholding
            withholding_type: Type of withholding
            withholding_rate: Rate to apply (default 26%)
            reason: Reason for withholding
            changed_by: User who initiated withholding
            db: Database session

        Returns:
            Tuple of (withholding_amount, net_amount)
        """
        from ..models.indie_author import RoyaltyAuditLog

        # Calculate withholding
        withholding_amount = (gross_amount * withholding_rate).quantize(
            Decimal('0.01')
        )
        net_amount = (gross_amount - withholding_amount).quantize(
            Decimal('0.01')
        )

        # Log the withholding
        if db:
            try:
                audit_log = RoyaltyAuditLog(
                    author_id=author_id,
                    change_type='withheld',
                    old_value=gross_amount,
                    new_value=net_amount,
                    withholding_type=withholding_type,
                    withholding_amount=withholding_amount,
                    reason=reason or f"{withholding_type} withholding applied",
                    changed_by=changed_by
                )
                db.add(audit_log)
                await db.commit()

                logger.info(
                    f"Withholding applied: author_id={author_id}, "
                    f"type={withholding_type}, amount=${withholding_amount}"
                )
            except Exception as e:
                logger.error(f"Error logging withholding: {e}")

        return withholding_amount, net_amount

    @staticmethod
    async def check_1099_threshold(
        author_id: int,
        tax_year: int,
        db: AsyncSession
    ) -> Tuple[bool, Decimal]:
        """
        Check if author exceeded $600 threshold for 1099-NEC reporting.

        Args:
            author_id: Author ID
            tax_year: Tax year to check
            db: Database session

        Returns:
            Tuple of (should_file_1099, total_amount)
        """
        from ..models.indie_author import RoyaltyTransaction, RoyaltyTransactionStatus
        from sqlalchemy import extract

        try:
            # Sum all paid royalties for the tax year
            result = await db.execute(
                select(func.sum(RoyaltyTransaction.amount)).where(
                    and_(
                        RoyaltyTransaction.author_id == author_id,
                        RoyaltyTransaction.status == RoyaltyTransactionStatus.PAID,
                        extract('year', RoyaltyTransaction.paid_date) == tax_year
                    )
                )
            )

            total = result.scalar() or Decimal('0.00')
            should_file = total >= FORM_1099_THRESHOLD

            return should_file, Decimal(str(total))

        except Exception as e:
            logger.error(f"Error checking 1099 threshold for author {author_id}: {e}")
            return False, Decimal('0.00')

    @staticmethod
    async def generate_1099_report(
        tax_year: int,
        db: AsyncSession
    ) -> Dict:
        """
        Generate list of authors requiring 1099-NEC filing.

        Args:
            tax_year: Tax year to report
            db: Database session

        Returns:
            Dictionary with 1099 data and filing requirements
        """
        from ..models.indie_author import (
            IndieAuthor, RoyaltyTransaction, RoyaltyTransactionStatus
        )
        from sqlalchemy import extract

        try:
            # Get all authors and their annual earnings
            result = await db.execute(
                select(
                    IndieAuthor.id,
                    IndieAuthor.pen_name,
                    IndieAuthor.user_id,
                    func.sum(RoyaltyTransaction.amount).label('total_earned')
                ).join(
                    RoyaltyTransaction,
                    IndieAuthor.id == RoyaltyTransaction.author_id
                ).where(
                    and_(
                        RoyaltyTransaction.status == RoyaltyTransactionStatus.PAID,
                        extract('year', RoyaltyTransaction.paid_date) == tax_year
                    )
                ).group_by(IndieAuthor.id, IndieAuthor.pen_name, IndieAuthor.user_id)
            )

            rows = result.all()
            authors_needing_1099 = []
            total_reportable = Decimal('0.00')

            for row in rows:
                total_earned = Decimal(str(row[3])) if row[3] else Decimal('0.00')

                if total_earned >= FORM_1099_THRESHOLD:
                    authors_needing_1099.append({
                        'author_id': row[0],
                        'pen_name': row[1],
                        'user_id': row[2],
                        'total_earned': float(total_earned),
                        'threshold_met': True
                    })
                    total_reportable += total_earned

            return {
                'tax_year': tax_year,
                'total_authors_needing_1099': len(authors_needing_1099),
                'total_reportable_income': float(total_reportable),
                'authors': authors_needing_1099
            }

        except Exception as e:
            logger.error(f"Error generating 1099 report for {tax_year}: {e}")
            return {
                'tax_year': tax_year,
                'error': str(e),
                'authors': []
            }

    @staticmethod
    async def check_is_fatca_exempt(
        country: Optional[str],
        tax_id_type: Optional[str]
    ) -> bool:
        """
        Check if author is exempt from FATCA withholding.

        Simplified - in production would check tax treaties and status.

        Args:
            country: Author's country of residence
            tax_id_type: Type of tax ID (ssn, ein, itin, foreign)

        Returns:
            True if FATCA exempt, False otherwise
        """
        # FATCA applies to foreign persons
        if tax_id_type == 'foreign':
            # Check for treaty exemptions (simplified)
            # Full implementation would check IRS Publication 901
            exempt_countries = ['Canada', 'UK', 'Australia', 'New Zealand']
            return country in exempt_countries if country else False

        # US persons (SSN, EIN, ITIN) are not FATCA exempt
        return False

    @staticmethod
    async def record_dispute(
        transaction_id: int,
        author_id: int,
        reason: str,
        amount: Decimal,
        db: AsyncSession
    ) -> Tuple[bool, str]:
        """
        Record a disputed royalty transaction.

        Args:
            transaction_id: Transaction ID being disputed
            author_id: Author ID
            reason: Reason for dispute
            amount: Amount disputed
            db: Database session

        Returns:
            Tuple of (success, message)
        """
        from ..models.indie_author import RoyaltyDispute

        try:
            dispute = RoyaltyDispute(
                transaction_id=transaction_id,
                author_id=author_id,
                dispute_reason=reason,
                amount_disputed=amount,
                status='open',
                holdback_amount=amount  # Hold the full disputed amount
            )
            db.add(dispute)
            await db.commit()

            logger.info(
                f"Dispute recorded: transaction_id={transaction_id}, "
                f"author_id={author_id}, amount=${amount}, reason={reason}"
            )

            return True, f"Dispute recorded. Amount ${amount} held pending resolution"

        except Exception as e:
            logger.error(f"Error recording dispute: {e}")
            return False, f"Failed to record dispute: {str(e)}"
