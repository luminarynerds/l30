import csv
import io
from datetime import date, datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func, select, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.logging import get_logger
from ....models.outreach import *
from ....models.user import User, UserRole
from ....schemas.outreach import *
from ...auth import get_current_user
from ...dependencies import require_staff

logger = get_logger(__name__)

router = APIRouter()

# =============================================================================

@router.get("/export/partners")
async def export_partners_csv(
    status: Optional[PartnerStatus] = None,
    partner_type: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Export partners to CSV format."""
    query = select(OutreachPartner)

    if status:
        query = query.where(OutreachPartner.status == status.value)
    if partner_type:
        query = query.where(OutreachPartner.partner_type == partner_type)

    query = query.order_by(OutreachPartner.name)
    result = await db.execute(query)
    partners = result.scalars().all()

    # Create CSV
    output = io.StringIO()
    writer = csv.writer(output)

    # Header
    writer.writerow([
        "ID", "Name", "Type", "Status", "Address", "City", "State", "Zip",
        "Primary Contact", "Contact Email", "Contact Phone",
        "School Level", "School District", "Student Count", "Teacher Count",
        "Partnership Start", "Partnership End",
        "Allows Bulk Checkout", "Allows Institutional Card",
        "Requires Deposit", "Default Deposit", "Checkout Limit", "Loan Period Days",
        "Created At"
    ])

    # Data rows
    for p in partners:
        writer.writerow([
            p.id, p.name, p.partner_type, p.status,
            p.address_line1, p.city, p.state, p.zip_code,
            p.primary_contact_name, p.primary_contact_email, p.primary_contact_phone,
            p.school_level, p.school_district, p.student_count, p.teacher_count,
            p.partnership_start_date, p.partnership_end_date,
            p.allows_bulk_checkout, p.allows_institutional_card,
            p.requires_deposit, p.default_deposit_amount, p.checkout_limit, p.loan_period_days,
            p.created_at.isoformat() if p.created_at else ""
        ])

    output.seek(0)

    logger.info(f"Exported {len(partners)} partners to CSV", extra={"user_id": current_user.id})

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=outreach_partners_{date.today()}.csv"}
    )


@router.get("/export/visits")
async def export_visits_csv(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    status: Optional[VisitStatus] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Export visits to CSV format."""
    query = select(OutreachVisit).options(
        selectinload(OutreachVisit.partner),
        selectinload(OutreachVisit.lead_staff)
    )

    if start_date:
        query = query.where(OutreachVisit.scheduled_date >= start_date)
    if end_date:
        query = query.where(OutreachVisit.scheduled_date <= end_date)
    if status:
        query = query.where(OutreachVisit.status == status.value)

    query = query.order_by(OutreachVisit.scheduled_date.desc())
    result = await db.execute(query)
    visits = result.scalars().all()

    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow([
        "ID", "Partner", "Visit Type", "Status", "Title",
        "Scheduled Date", "Start Time", "End Time",
        "Location", "Room",
        "Expected Attendees", "Actual Attendees", "Age Group",
        "Lead Staff",
        "Items Delivered", "Items Picked Up",
        "New Cards Issued", "Books Checked Out",
        "Partner Rating", "Follow Up Needed",
        "Created At"
    ])

    for v in visits:
        writer.writerow([
            v.id,
            v.partner.name if v.partner else "",
            v.visit_type, v.status, v.title,
            v.scheduled_date, v.scheduled_start_time, v.scheduled_end_time,
            v.location_name, v.location_room,
            v.expected_attendees, v.actual_attendees, v.age_group,
            v.lead_staff.display_name if v.lead_staff else "",
            v.items_delivered, v.items_picked_up,
            v.new_cards_issued, v.books_checked_out,
            v.partner_rating, v.follow_up_needed,
            v.created_at.isoformat() if v.created_at else ""
        ])

    output.seek(0)

    logger.info(f"Exported {len(visits)} visits to CSV", extra={"user_id": current_user.id})

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=outreach_visits_{date.today()}.csv"}
    )


@router.get("/export/bulk-checkouts")
async def export_bulk_checkouts_csv(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    status: Optional[BulkCheckoutStatus] = None,
    include_items: bool = False,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Export bulk checkouts to CSV format."""
    query = select(BulkCheckout).options(
        selectinload(BulkCheckout.partner),
        selectinload(BulkCheckout.items) if include_items else selectinload(BulkCheckout.partner)
    )

    if start_date:
        query = query.where(BulkCheckout.checkout_date >= start_date)
    if end_date:
        query = query.where(BulkCheckout.checkout_date <= end_date)
    if status:
        query = query.where(BulkCheckout.status == status.value)

    query = query.order_by(BulkCheckout.checkout_date.desc())
    result = await db.execute(query)
    checkouts = result.scalars().all()

    output = io.StringIO()
    writer = csv.writer(output)

    if include_items:
        writer.writerow([
            "Checkout ID", "Partner", "Checkout Name", "Status",
            "Requestor", "Classroom", "Grade Level",
            "Checkout Date", "Due Date", "Returned Date",
            "Item Barcode", "Item Title", "Item Status", "Item Returned At"
        ])

        for c in checkouts:
            for item in c.items:
                writer.writerow([
                    c.id, c.partner.name if c.partner else "", c.checkout_name, c.status,
                    c.requestor_name, c.classroom_name, c.grade_level,
                    c.checkout_date, c.due_date, c.returned_date,
                    item.barcode, item.title, item.status,
                    item.returned_at.isoformat() if item.returned_at else ""
                ])
    else:
        writer.writerow([
            "ID", "Partner", "Checkout Name", "Status",
            "Requestor", "Email", "Phone", "Classroom", "Grade Level",
            "Checkout Date", "Due Date", "Returned Date",
            "Total Items", "Returned", "Lost", "Damaged",
            "Deposit Required", "Deposit Amount", "Deposit Collected",
            "Created At"
        ])

        for c in checkouts:
            writer.writerow([
                c.id, c.partner.name if c.partner else "", c.checkout_name, c.status,
                c.requestor_name, c.requestor_email, c.requestor_phone,
                c.classroom_name, c.grade_level,
                c.checkout_date, c.due_date, c.returned_date,
                c.total_items, c.items_returned, c.items_lost, c.items_damaged,
                c.deposit_required, c.deposit_amount, c.deposit_collected,
                c.created_at.isoformat() if c.created_at else ""
            ])

    output.seek(0)

    logger.info(f"Exported {len(checkouts)} bulk checkouts to CSV", extra={"user_id": current_user.id})

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=bulk_checkouts_{date.today()}.csv"}
    )


@router.get("/export/deposits")
async def export_deposits_csv(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    status: Optional[DepositStatus] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Export deposits to CSV format."""
    query = select(OutreachDeposit).options(
        selectinload(OutreachDeposit.partner),
        selectinload(OutreachDeposit.collected_by),
        selectinload(OutreachDeposit.refunded_by)
    )

    if start_date:
        query = query.where(OutreachDeposit.collected_date >= start_date)
    if end_date:
        query = query.where(OutreachDeposit.collected_date <= end_date)
    if status:
        query = query.where(OutreachDeposit.status == status.value)

    query = query.order_by(OutreachDeposit.collected_date.desc())
    result = await db.execute(query)
    deposits = result.scalars().all()

    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow([
        "ID", "Partner", "Deposit Type", "Status",
        "Amount", "Amount Applied", "Amount Refunded", "Balance",
        "Payment Method", "Payment Reference", "Receipt Number",
        "Collected Date", "Refund Date", "Expiry Date",
        "Collected By", "Refunded By",
        "Notes", "Refund Reason"
    ])

    for d in deposits:
        balance = d.amount - d.amount_applied - d.amount_refunded
        writer.writerow([
            d.id, d.partner.name if d.partner else "", d.deposit_type, d.status,
            d.amount, d.amount_applied, d.amount_refunded, balance,
            d.payment_method, d.payment_reference, d.receipt_number,
            d.collected_date, d.refund_date, d.expiry_date,
            d.collected_by.display_name if d.collected_by else "",
            d.refunded_by.display_name if d.refunded_by else "",
            d.notes, d.refund_reason
        ])

    output.seek(0)

    logger.info(f"Exported {len(deposits)} deposits to CSV", extra={"user_id": current_user.id})

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=outreach_deposits_{date.today()}.csv"}
    )


@router.get("/export/institutional-cards")
async def export_institutional_cards_csv(
    status: Optional[InstitutionalCardStatus] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Export institutional cards to CSV format."""
    query = select(InstitutionalCard).options(
        selectinload(InstitutionalCard.partner),
        selectinload(InstitutionalCard.issued_by)
    )

    if status:
        query = query.where(InstitutionalCard.status == status.value)

    query = query.order_by(InstitutionalCard.card_name)
    result = await db.execute(query)
    cards = result.scalars().all()

    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow([
        "ID", "Card Number", "Card Name", "Status", "Partner",
        "Checkout Limit", "Hold Limit", "Loan Period Days", "Renewal Limit",
        "Exempt From Fines", "Fine Cap",
        "Deposit Required", "Deposit Amount",
        "Issued Date", "Expiry Date",
        "Total Checkouts", "Current Checkouts", "Current Holds", "Current Fines",
        "Issued By"
    ])

    for c in cards:
        writer.writerow([
            c.id, c.card_number, c.card_name, c.status,
            c.partner.name if c.partner else "",
            c.checkout_limit, c.hold_limit, c.loan_period_days, c.renewal_limit,
            c.exempt_from_fines, c.fine_cap,
            c.deposit_required, c.deposit_amount,
            c.issued_date, c.expiry_date,
            c.total_checkouts, c.current_checkouts, c.current_holds, c.current_fines,
            c.issued_by.display_name if c.issued_by else ""
        ])

    output.seek(0)

    logger.info(f"Exported {len(cards)} institutional cards to CSV", extra={"user_id": current_user.id})

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=institutional_cards_{date.today()}.csv"}
    )


