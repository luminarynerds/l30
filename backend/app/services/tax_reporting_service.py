"""
Tax Reporting Service

Generate tax forms and reports for indie authors.
Supports 1099-NEC (Non-Employee Compensation) forms for US authors.
"""

import logging
from datetime import datetime, date
from typing import Optional, Dict, List
from io import BytesIO

from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..models.indie_author import (
    IndieAuthor, AuthorPayoutHistory, RoyaltyTransaction,
    RoyaltyTransactionStatus
)

logger = logging.getLogger(__name__)
settings = get_settings()


class TaxReportingService:
    """Service for generating tax forms and reports."""

    @staticmethod
    async def get_annual_earnings(
        author_id: int,
        year: int,
        db: AsyncSession
    ) -> Dict:
        """
        Get annual earnings summary for an author (used for tax reporting).

        Args:
            author_id: Author ID
            year: Tax year
            db: Database session

        Returns:
            Dict with annual earnings details
        """
        from datetime import datetime as dt

        # Get all paid transactions for the year
        year_start = dt(year, 1, 1)
        year_end = dt(year, 12, 31, 23, 59, 59)

        txn_result = await db.execute(
            select(RoyaltyTransaction).where(
                and_(
                    RoyaltyTransaction.author_id == author_id,
                    RoyaltyTransaction.status == RoyaltyTransactionStatus.PAID,
                    RoyaltyTransaction.paid_date >= year_start,
                    RoyaltyTransaction.paid_date <= year_end
                )
            )
        )
        transactions = txn_result.scalars().all()

        # Get all successful payouts for the year
        payout_result = await db.execute(
            select(AuthorPayoutHistory).where(
                and_(
                    AuthorPayoutHistory.author_id == author_id,
                    AuthorPayoutHistory.status == "success",
                    AuthorPayoutHistory.processed_at >= year_start,
                    AuthorPayoutHistory.processed_at <= year_end
                )
            )
        )
        payouts = payout_result.scalars().all()

        # Calculate totals
        total_earned = sum(t.amount for t in transactions)
        total_paid = sum(p.amount for p in payouts)
        total_checkouts = len(transactions)

        return {
            "year": year,
            "author_id": author_id,
            "total_earned": float(total_earned),
            "total_paid": float(total_paid),
            "total_checkouts": total_checkouts,
            "transaction_count": len(transactions),
            "payout_count": len(payouts),
            "first_transaction_date": min(t.transaction_date for t in transactions).isoformat() if transactions else None,
            "last_transaction_date": max(t.transaction_date for t in transactions).isoformat() if transactions else None
        }

    @staticmethod
    async def generate_1099_nec_data(
        author_id: int,
        year: int,
        db: AsyncSession
    ) -> Dict:
        """
        Generate data for 1099-NEC form (Non-Employee Compensation).

        Per IRS, 1099-NEC is required for non-employee compensation of $600+.

        Args:
            author_id: Author ID
            year: Tax year
            db: Database session

        Returns:
            Dict with 1099-NEC form data (ready for PDF generation)
        """
        author = await db.get(IndieAuthor, author_id)
        if not author or not author.user:
            raise ValueError(f"Author {author_id} not found")

        earnings = await TaxReportingService.get_annual_earnings(author_id, year, db)

        # 1099-NEC is required if total compensation >= $600
        if earnings["total_paid"] < 600:
            return {
                "required": False,
                "reason": f"Total compensation (${earnings['total_paid']:.2f}) is below $600 threshold",
                "amount": earnings["total_paid"]
            }

        return {
            "required": True,
            "form_type": "1099-NEC",
            "tax_year": year,

            # Recipient (Author) Information
            "recipient": {
                "name": author.pen_name,
                "tax_id_status": "ON FILE" if (author.tax_id_hash and author.w9_signed_at) else "NOT COLLECTED",
                "tax_id_type": author.tax_id_type if author.tax_id_hash else None,
                "address": "NOT COLLECTED",  # Would need address from author
                "email": author.user.email
            },

            # Filer (Library) Information
            "filer": {
                "name": settings.library_full_name,
                "ein": "LIBRARY-EIN",  # Library's EIN
                "address": "LIBRARY ADDRESS"
            },

            # Payment Information
            "box_1": earnings["total_paid"],  # Box 1a: Miscellaneous Income
            "box_2": 0.0,  # Box 2: Federal income tax withheld
            "box_3": 0.0,  # Box 3: State income tax
            "box_4": 0.0,  # Box 4: State/local tax

            # Transaction Details
            "transaction_count": earnings["transaction_count"],
            "checkout_count": earnings["total_checkouts"],
            "period": f"01/01/{year} - 12/31/{year}",

            # Notes
            "notes": (
                f"Royalty payments for indie ebook checkouts. "
                f"{earnings['transaction_count']} transactions from "
                f"{earnings['total_checkouts']} patron checkouts."
            )
        }

    @staticmethod
    async def get_tax_year_summary(
        db: AsyncSession,
        year: int
    ) -> Dict:
        """
        Get overall tax reporting summary for the library for all authors.
        Used for admin reporting and IRS compliance.

        Args:
            db: Database session
            year: Tax year

        Returns:
            Dict with library-wide tax summary
        """
        from datetime import datetime as dt

        year_start = dt(year, 1, 1)
        year_end = dt(year, 12, 31, 23, 59, 59)

        # Get all paid transactions for the year
        txn_result = await db.execute(
            select(RoyaltyTransaction).where(
                and_(
                    RoyaltyTransaction.status == RoyaltyTransactionStatus.PAID,
                    RoyaltyTransaction.paid_date >= year_start,
                    RoyaltyTransaction.paid_date <= year_end
                )
            )
        )
        all_transactions = txn_result.scalars().all()

        # Get all successful payouts
        payout_result = await db.execute(
            select(AuthorPayoutHistory).where(
                and_(
                    AuthorPayoutHistory.status == "success",
                    AuthorPayoutHistory.processed_at >= year_start,
                    AuthorPayoutHistory.processed_at <= year_end
                )
            )
        )
        all_payouts = payout_result.scalars().all()

        # Get authors with earnings >= $600 (1099-NEC required)
        author_result = await db.execute(select(IndieAuthor))
        all_authors = author_result.scalars().all()

        authors_needing_1099 = []
        for author in all_authors:
            earnings = await TaxReportingService.get_annual_earnings(author.id, year, db)
            if earnings["total_paid"] >= 600:
                authors_needing_1099.append({
                    "author_id": author.id,
                    "author_name": author.pen_name,
                    "total_paid": earnings["total_paid"],
                    "transaction_count": earnings["transaction_count"]
                })

        return {
            "tax_year": year,
            "total_transactions": len(all_transactions),
            "total_payouts": len(all_payouts),
            "total_paid": float(sum(p.amount for p in all_payouts)),
            "total_earned": float(sum(t.amount for t in all_transactions)),
            "total_authors": len(all_authors),
            "authors_with_earnings": len([a for a in all_authors if hasattr(a, 'total_borrows') and a.total_borrows > 0]),
            "authors_requiring_1099": len(authors_needing_1099),
            "authors_needing_1099": authors_needing_1099,
            "notes": (
                f"Summary of indie author royalty program for tax year {year}. "
                f"{len(authors_needing_1099)} authors require 1099-NEC forms."
            )
        }

    @staticmethod
    async def export_1099_csv(
        db: AsyncSession,
        year: int
    ) -> str:
        """
        Export all 1099-NEC data as CSV for bulk filing or import.

        Args:
            db: Database session
            year: Tax year

        Returns:
            CSV string ready for download
        """
        summary = await TaxReportingService.get_tax_year_summary(db, year)

        csv_lines = [
            "Author Name,Author ID,Total Paid,Transaction Count,Checkbox,Amount,Tax ID Status,W9 Status",
            "1099-NEC FORM DATA - DO NOT FILE - FOR REFERENCE ONLY",
            ""
        ]

        for author_data in summary["authors_needing_1099"]:
            author = await db.get(IndieAuthor, author_data["author_id"])
            tax_id_status = "ON FILE" if (author and author.tax_id_hash and author.w9_signed_at) else "NOT COLLECTED"
            csv_lines.append(
                f'"{author_data["author_name"]}",{author_data["author_id"]},'
                f'${author_data["total_paid"]:.2f},'
                f'{author_data["transaction_count"]},'
                f'"Box 1a: Misc Income",{author_data["total_paid"]:.2f},'
                f'"Tax ID: {tax_id_status}","{tax_id_status}"'
            )

        csv_lines.append("")
        csv_lines.append(f"Tax Year: {year}")
        csv_lines.append(f"Total Authors Requiring 1099: {summary['authors_requiring_1099']}")
        csv_lines.append(f"Total Amount: ${summary['total_paid']:.2f}")
        csv_lines.append(f"Generated: {datetime.now().isoformat()}")

        return "\n".join(csv_lines)
