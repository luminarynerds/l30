"""
Indie Admin Financials API

Revenue and payout management:
- Revenue overview and stats
- Payout queue and processing
- Stripe Connect batch payouts
- Transaction history
- CSV/PDF export
"""

import csv
import io
import logging
from typing import Optional, List
from datetime import datetime, date

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse, HTMLResponse
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text

from ...core.database import get_db
from ...models.user import User
from ...models.indie_author import (
    IndieAuthor, RoyaltyTransaction, RoyaltyTransactionStatus,
    AuthorBalance, AuthorPayoutHistory,
)
from .auth import get_current_user
from ._core.indie_auth import check_indie_admin
from .indie.error_codes import PAGE_DEFAULT, PAGE_SIZE_DEFAULT, PAGE_SIZE_MAX

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/admin/financials", tags=["indie-admin-financials"])


class FinancialStatsResponse(BaseModel):
    total_revenue: float
    total_paid_out: float
    pending_payouts: float
    platform_earnings: float
    authors_with_balance: int
    stripe_connected_authors: int


class PayoutQueueItem(BaseModel):
    author_id: int
    pen_name: str
    available_balance: float
    stripe_connected: bool
    last_payout: Optional[datetime] = None


class PayoutQueueResponse(BaseModel):
    queue: List[PayoutQueueItem]
    total: int


class TransactionItem(BaseModel):
    id: int
    author_id: int
    pen_name: str
    amount: float
    transaction_type: str
    status: str
    created_at: datetime


class TransactionListResponse(BaseModel):
    transactions: List[TransactionItem]
    total: int
    page: int
    page_size: int



@router.get("/stats", response_model=FinancialStatsResponse)
async def get_financial_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    check_indie_admin(current_user)

    total_revenue = (await db.execute(
        select(func.coalesce(func.sum(RoyaltyTransaction.amount), 0))
    )).scalar() or 0

    total_paid = (await db.execute(
        select(func.coalesce(func.sum(AuthorPayoutHistory.amount), 0))
    )).scalar() or 0

    pending = (await db.execute(
        select(func.coalesce(func.sum(AuthorBalance.available_balance), 0))
    )).scalar() or 0

    authors_with_bal = (await db.execute(
        select(func.count(AuthorBalance.id)).where(AuthorBalance.available_balance > 0)
    )).scalar() or 0

    stripe_connected = (await db.execute(
        select(func.count(IndieAuthor.id)).where(IndieAuthor.stripe_account_id.isnot(None))
    )).scalar() or 0

    return FinancialStatsResponse(
        total_revenue=float(total_revenue),
        total_paid_out=float(total_paid),
        pending_payouts=float(pending),
        platform_earnings=float(total_revenue) * 0.30,
        authors_with_balance=authors_with_bal,
        stripe_connected_authors=stripe_connected,
    )


@router.get("/payout-queue", response_model=PayoutQueueResponse)
async def get_payout_queue(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    check_indie_admin(current_user)

    # Single query joining balances with authors, sorted in DB
    result = await db.execute(
        select(AuthorBalance, IndieAuthor)
        .join(IndieAuthor, IndieAuthor.id == AuthorBalance.author_id)
        .where(AuthorBalance.available_balance > 0)
        .order_by(AuthorBalance.available_balance.desc())
    )
    rows = result.all()

    if not rows:
        return PayoutQueueResponse(queue=[], total=0)

    # Batch fetch last payout dates using a lateral-style subquery
    author_ids = [row.IndieAuthor.id for row in rows]
    latest_payout_subq = (
        select(
            AuthorPayoutHistory.author_id,
            func.max(AuthorPayoutHistory.created_at).label("last_payout_at"),
        )
        .where(AuthorPayoutHistory.author_id.in_(author_ids))
        .group_by(AuthorPayoutHistory.author_id)
    )
    payout_result = await db.execute(latest_payout_subq)
    last_payouts = {row.author_id: row.last_payout_at for row in payout_result.all()}

    queue = [
        PayoutQueueItem(
            author_id=balance.author_id,
            pen_name=author.pen_name,
            available_balance=float(balance.available_balance),
            stripe_connected=author.stripe_account_id is not None,
            last_payout=last_payouts.get(author.id),
        )
        for balance, author in rows
    ]
    return PayoutQueueResponse(queue=queue, total=len(queue))


@router.get("/transactions", response_model=TransactionListResponse)
async def list_transactions(
    page: int = Query(PAGE_DEFAULT, ge=1),
    page_size: int = Query(PAGE_SIZE_DEFAULT, ge=1, le=PAGE_SIZE_MAX),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    check_indie_admin(current_user)

    total = (await db.execute(select(func.count(RoyaltyTransaction.id)))).scalar() or 0
    offset = (page - 1) * page_size

    # Join with IndieAuthor to avoid N+1 queries
    result = await db.execute(
        select(RoyaltyTransaction, IndieAuthor.pen_name)
        .outerjoin(IndieAuthor, IndieAuthor.id == RoyaltyTransaction.author_id)
        .order_by(RoyaltyTransaction.created_at.desc())
        .offset(offset).limit(page_size)
    )
    rows = result.all()

    items = [
        TransactionItem(
            id=t.id, author_id=t.author_id,
            pen_name=pen_name or "Unknown",
            amount=float(t.amount),
            transaction_type=t.transaction_type if hasattr(t, 'transaction_type') else "royalty",
            status=t.status.value if hasattr(t.status, 'value') else str(t.status),
            created_at=t.created_at,
        )
        for t, pen_name in rows
    ]

    return TransactionListResponse(transactions=items, total=total, page=page, page_size=page_size)


# ============================================================================
# Export Endpoints
# ============================================================================

@router.get("/export/csv")
async def export_transactions_csv(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export royalty transactions as CSV."""
    check_indie_admin(current_user)

    query = """
        SELECT rt.created_at, ia.pen_name, ie.title, rt.amount,
               round(rt.amount * 0.30, 2) as platform_fee, round(rt.amount * 0.70, 2) as net_amount, rt.status
        FROM royalty_transactions rt
        LEFT JOIN indie_authors ia ON rt.author_id = ia.id
        LEFT JOIN indie_ebooks ie ON rt.ebook_id = ie.id
        WHERE 1=1
    """
    params = {}
    if start_date:
        query += " AND rt.created_at >= :start_date"
        params["start_date"] = start_date
    if end_date:
        query += " AND rt.created_at < :end_date + interval '1 day'"
        params["end_date"] = end_date
    query += " ORDER BY rt.created_at DESC"

    result = await db.execute(text(query), params)
    rows = result.fetchall()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Date", "Author", "Book Title", "Amount", "Platform Fee", "Net Amount", "Status"])
    for r in rows:
        writer.writerow([
            r[0].strftime("%Y-%m-%d %H:%M") if r[0] else "",
            r[1] or "Unknown",
            r[2] or "Unknown",
            f"{float(r[3] or 0):.2f}",
            f"{float(r[4] or 0):.2f}",
            f"{float(r[5] or 0):.2f}",
            r[6] or "",
        ])

    output.seek(0)
    filename = f"indie-transactions-{datetime.now().strftime('%Y%m%d')}.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/export/summary-csv")
async def export_author_summary_csv(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export author financial summary as CSV."""
    check_indie_admin(current_user)

    result = await db.execute(text("""
        SELECT ia.pen_name,
               COALESCE(ab.available_balance + ab.paid_balance + ab.pending_payout_amount, 0) as total_earned,
               COALESCE(ab.available_balance, 0) as available,
               COALESCE(ab.paid_balance, 0) as paid,
               COALESCE(ab.pending_payout_amount, 0) as pending,
               CASE WHEN ia.stripe_account_id IS NOT NULL THEN 'Yes' ELSE 'No' END as stripe,
               (SELECT COUNT(*) FROM indie_ebooks ie WHERE ie.author_id = ia.id) as books
        FROM indie_authors ia
        LEFT JOIN author_balances ab ON ab.author_id = ia.id
        ORDER BY COALESCE(ab.available_balance + ab.paid_balance + ab.pending_payout_amount, 0) DESC
    """))
    rows = result.fetchall()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Author", "Total Earned", "Available Balance", "Paid Out", "Pending Payout", "Stripe Connected", "Books Published"])
    for r in rows:
        writer.writerow([r[0], f"{float(r[1]):.2f}", f"{float(r[2]):.2f}", f"{float(r[3]):.2f}", f"{float(r[4]):.2f}", r[5], r[6]])

    output.seek(0)
    filename = f"indie-author-summary-{datetime.now().strftime('%Y%m%d')}.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/export/pdf", response_class=HTMLResponse)
async def export_financial_report(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Generate printable HTML financial report."""
    check_indie_admin(current_user)

    total_revenue = float((await db.execute(
        select(func.coalesce(func.sum(RoyaltyTransaction.amount), 0))
    )).scalar() or 0)
    total_paid = float((await db.execute(
        select(func.coalesce(func.sum(AuthorPayoutHistory.amount), 0))
    )).scalar() or 0)
    pending = float((await db.execute(
        select(func.coalesce(func.sum(AuthorBalance.available_balance), 0))
    )).scalar() or 0)
    author_count = (await db.execute(select(func.count(IndieAuthor.id)))).scalar() or 0

    query = """
        SELECT rt.created_at, ia.pen_name, ie.title, rt.amount, round(rt.amount * 0.30, 2) as platform_fee, round(rt.amount * 0.70, 2) as net_amount, rt.status
        FROM royalty_transactions rt
        LEFT JOIN indie_authors ia ON rt.author_id = ia.id
        LEFT JOIN indie_ebooks ie ON rt.ebook_id = ie.id
        WHERE 1=1
    """
    params = {}
    if start_date:
        query += " AND rt.created_at >= :start_date"
        params["start_date"] = start_date
    if end_date:
        query += " AND rt.created_at < :end_date + interval '1 day'"
        params["end_date"] = end_date
    query += " ORDER BY rt.created_at DESC LIMIT 200"
    result = await db.execute(text(query), params)
    rows = result.fetchall()

    date_range = ""
    if start_date and end_date:
        date_range = f"{start_date} to {end_date}"
    elif start_date:
        date_range = f"From {start_date}"
    elif end_date:
        date_range = f"Through {end_date}"
    else:
        date_range = f"All time (as of {datetime.now().strftime('%B %d, %Y')})"

    tx_rows_html = ""
    for r in rows:
        tx_rows_html += f"""<tr>
            <td>{r[0].strftime('%Y-%m-%d') if r[0] else ''}</td>
            <td>{r[1] or 'Unknown'}</td>
            <td>{r[2] or 'Unknown'}</td>
            <td style="text-align:right">${float(r[3] or 0):.2f}</td>
            <td style="text-align:right">${float(r[4] or 0):.2f}</td>
            <td style="text-align:right">${float(r[5] or 0):.2f}</td>
            <td>{r[6] or ''}</td>
        </tr>"""

    return f"""<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Indie Platform Financial Report</title>
<style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 900px; margin: 0 auto; padding: 20px; color: #333; }}
    h1 {{ color: #2d5016; border-bottom: 2px solid #2d5016; padding-bottom: 8px; }}
    h2 {{ color: #4a6741; margin-top: 30px; }}
    .meta {{ color: #666; font-size: 14px; margin-bottom: 20px; }}
    .stats {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin: 20px 0; }}
    .stat {{ background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 8px; padding: 16px; text-align: center; }}
    .stat-value {{ font-size: 24px; font-weight: bold; color: #2d5016; }}
    .stat-label {{ font-size: 13px; color: #666; margin-top: 4px; }}
    table {{ width: 100%; border-collapse: collapse; font-size: 13px; }}
    th {{ background: #f1f3f0; text-align: left; padding: 8px; border-bottom: 2px solid #ccc; }}
    td {{ padding: 6px 8px; border-bottom: 1px solid #eee; }}
    tr:hover {{ background: #f9faf8; }}
    @media print {{
        body {{ padding: 0; }}
        .no-print {{ display: none; }}
        .stat {{ border: 1px solid #999; }}
    }}
</style></head><body>
<div class="no-print" style="margin-bottom:16px">
    <button onclick="window.print()" style="padding:8px 20px;background:#2d5016;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:14px">Print / Save as PDF</button>
</div>
<h1>Indie Platform Financial Report</h1>
<div class="meta">Period: {date_range} | Generated: {datetime.now().strftime('%B %d, %Y at %I:%M %p')} | Authors: {author_count}</div>
<div class="stats">
    <div class="stat"><div class="stat-value">${total_revenue:.2f}</div><div class="stat-label">Total Revenue</div></div>
    <div class="stat"><div class="stat-value">${total_paid:.2f}</div><div class="stat-label">Paid Out</div></div>
    <div class="stat"><div class="stat-value">${pending:.2f}</div><div class="stat-label">Pending Payouts</div></div>
    <div class="stat"><div class="stat-value">${total_revenue * 0.30:.2f}</div><div class="stat-label">Platform Earnings</div></div>
</div>
<h2>Transactions ({len(rows)} shown)</h2>
<table>
    <thead><tr><th>Date</th><th>Author</th><th>Book</th><th style="text-align:right">Amount</th><th style="text-align:right">Platform Fee</th><th style="text-align:right">Net</th><th>Status</th></tr></thead>
    <tbody>{tx_rows_html if tx_rows_html else '<tr><td colspan="7" style="text-align:center;padding:20px;color:#999">No transactions found</td></tr>'}</tbody>
</table>
</body></html>"""
