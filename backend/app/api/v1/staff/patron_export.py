"""Patron data export endpoint."""

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.catalog import CatalogItem
from ....models.multi_branch import Branch
from ....models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ....models.fine import Fine, FineStatus
from ....models.user import User, UserRole
from ....schemas.circulation import CheckoutResponse, HoldResponse
from ....schemas.fine import FineResponse
from ....schemas.user import UserResponse, UserUpdate
from ....services.bulk_operations_service import (
    bulk_block_patrons as svc_bulk_block,
    bulk_send_notification as svc_bulk_notify,
    bulk_waive_fines as svc_bulk_waive,
    validate_bulk_request,
)
from ....services.unified_circulation_service import checkout_item
from ....services.patron_query_builder import PatronQueryBuilder
from ...dependencies import require_staff
from .patrons_schemas import (
    AtRiskCounts, AtRiskPatron,
    BulkBlockRequest, BulkBlockResponse,
    BulkNotificationRequest, BulkNotificationResponse,
    BulkWaiveFinesRequest, BulkWaiveFinesResponse,
    LinkedAccountInfo, OverdueFilter,
    PatronActivityListResponse, PatronActivityResponse,
    PatronBlock, PatronDetailResponse,
    PatronExportData, PatronExportResponse,
    PatronFamilyResponse, PatronListResponse,
    PatronPhotoResponse, PatronPhotoUpload,
    PatronSortField, PatronStatisticsResponse,
    PatronStatusUpdate,
    PlaceHoldForPatronRequest, PlaceHoldForPatronResponse,
    QuickCheckoutRequest, QuickCheckoutResponse,
    RenewAllResponse, ReturnAllResponse,
    SortDirection, StaffListResponse,
)


router = APIRouter()

@router.get("/patrons/export", response_model=PatronExportResponse)
async def export_patrons(
    patron_ids: Optional[str] = Query(
        None, description="Comma-separated patron IDs to export (exports all if not provided)"
    ),
    status_filter: Optional[str] = Query(
        None, description="Filter by status: active, blocked, or all"
    ),
    format: str = Query("json", description="Export format: json, csv"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Export patron data for reporting purposes.

    Returns patron data that can be used for CSV or PDF generation on the frontend.
    """
    from fastapi.responses import Response
    import csv
    import io

    query = select(User).where(User.role == UserRole.PATRON)

    # Filter by specific IDs if provided
    if patron_ids:
        try:
            ids = [int(id.strip()) for id in patron_ids.split(",") if id.strip()]
            if ids:
                query = query.where(User.id.in_(ids))
        except ValueError:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid patron IDs format")

    # Filter by status
    if status_filter == "active":
        query = query.where(User.is_active == True)
    elif status_filter == "blocked":
        query = query.where(User.is_active == False)

    result = await db.execute(query.order_by(User.last_name, User.first_name))
    patrons = result.scalars().all()

    # Get checkout and hold counts for each patron
    patron_data = []
    for patron in patrons:
        # Get current checkouts count
        checkouts_result = await db.execute(
            select(func.count(Checkout.id)).where(
                Checkout.user_id == patron.id,
                Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue])
            )
        )
        current_checkouts = checkouts_result.scalar() or 0

        # Get total checkouts count
        total_checkouts_result = await db.execute(
            select(func.count(Checkout.id)).where(Checkout.user_id == patron.id)
        )
        total_checkouts = total_checkouts_result.scalar() or 0

        # Get current holds count
        holds_result = await db.execute(
            select(func.count(Hold.id)).where(
                Hold.user_id == patron.id,
                Hold.status.in_([HoldStatus.pending, HoldStatus.ready])
            )
        )
        current_holds = holds_result.scalar() or 0

        # Get fines balance
        fines_result = await db.execute(
            select(func.sum(Fine.amount - Fine.amount_paid)).where(
                Fine.user_id == patron.id,
                Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
            )
        )
        fines_balance = fines_result.scalar() or Decimal("0.00")

        patron_data.append(PatronExportData(
            id=patron.id,
            first_name=patron.first_name,
            last_name=patron.last_name,
            email=patron.email,
            library_card=patron.library_card,
            phone=patron.phone,
            address=patron.address,
            is_active=patron.is_active,
            created_at=patron.created_at.isoformat(),
            fines_balance=fines_balance,
            current_checkouts=current_checkouts,
            current_holds=current_holds,
            total_checkouts=total_checkouts
        ))

    # If CSV format requested, return CSV directly
    if format == "csv":
        output = io.StringIO()
        writer = csv.writer(output)

        # Write header
        writer.writerow([
            "ID", "First Name", "Last Name", "Email", "Library Card",
            "Phone", "Address", "Status", "Member Since", "Fines Balance",
            "Current Checkouts", "Current Holds", "Total Checkouts"
        ])

        # Write data rows
        for p in patron_data:
            writer.writerow([
                p.id, p.first_name, p.last_name, p.email, p.library_card or "",
                p.phone or "", p.address or "", "Active" if p.is_active else "Blocked",
                p.created_at, f"${p.fines_balance:.2f}", p.current_checkouts,
                p.current_holds, p.total_checkouts
            ])

        csv_content = output.getvalue()
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=patrons_export.csv"}
        )

    return PatronExportResponse(
        patrons=patron_data,
        total_count=len(patron_data),
        exported_at=datetime.now(timezone.utc).isoformat()
    )


