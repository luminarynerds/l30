"""Staff patron account module."""
import logging
import secrets
import string
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, or_, select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....core.frontend_routes import routes
from ....core.shortcuts import get_or_404
from ....core.email import send_email, COLORS
from ....core.rate_limit import limiter
from ....core.security import hash_password, hash_reset_token
from ....models.audit_log import AuditAction, AuditLog
from ....models.catalog import CatalogItem
from ....models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ....models.favorite import Favorite
from ....models.fine import Fine, FineStatus
from ....models.notification import NotificationPreferences
from ....models.patron_merge_audit import PatronMergeAudit
from ....models.reading_list import ReadingList, ListItem
from ....models.user import User, UserRole, PasswordHistory, PatronStatus
from ....schemas.user import UserResponse
from ...dependencies import require_staff, require_admin
from .patrons_account_helpers import check_staff_access_permission
from .patrons_account_schemas import (
    AccountSettingsResponse, AccountSettingsUpdate,
    CardPrintHistory, CardPrintedRequest, CardPrintedResponse,
    DeceasedPatronResponse, DuplicatePatron, DuplicateSearchResponse,
    EstateOutstandingItemsResponse, LibraryCardData,
    MarkDeceasedRequest, MergeHistoryResponse, MergePreview, MergeRequest, MergeResponse,
    PasswordResetRequest, PasswordResetResponse,
    PatronMergeAuditLogResponse, StaffAccessConsentResponse,
)

settings = get_settings()
logger = logging.getLogger(__name__)


router = APIRouter()

# =============================================================================


@router.get("/{patron_id}/duplicates", response_model=DuplicateSearchResponse)
async def find_duplicate_patrons(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Find potential duplicate patron records based on:
    - Exact email match
    - Similar name (first + last)
    - Same phone number
    - Similar library card pattern
    """
    # Get the source patron
    patron = await get_or_404(db, User, patron_id, "Patron not found")

    duplicates = []
    search_criteria = {
        "email": patron.email,
        "name": f"{patron.first_name} {patron.last_name}",
        "phone": patron.phone,
    }

    # Search for duplicates (exclude the source patron)
    query = select(User).where(
        User.id != patron_id,
        User.role == UserRole.PATRON,
    )

    # Build OR conditions for matching
    conditions = []

    # Exact email match (different casing)
    conditions.append(func.lower(User.email) == func.lower(patron.email))

    # Same first and last name
    conditions.append(
        and_(
            func.lower(User.first_name) == func.lower(patron.first_name),
            func.lower(User.last_name) == func.lower(patron.last_name),
        )
    )

    # Same phone number (if exists)
    if patron.phone:
        # Normalize phone for comparison
        normalized_phone = ''.join(c for c in patron.phone if c.isdigit())
        if len(normalized_phone) >= 10:
            conditions.append(User.phone.ilike(f"%{normalized_phone[-10:]}%"))

    # Similar name variations
    conditions.append(
        and_(
            func.lower(User.first_name) == func.lower(patron.last_name),
            func.lower(User.last_name) == func.lower(patron.first_name),
        )
    )

    query = query.where(or_(*conditions))

    result = await db.execute(query)
    potential_duplicates = result.scalars().all()

    for dup in potential_duplicates:
        # Determine match type and score
        match_type = "name"
        match_score = 0.0

        if dup.email.lower() == patron.email.lower():
            match_type = "email"
            match_score = 1.0
        elif dup.first_name.lower() == patron.first_name.lower() and dup.last_name.lower() == patron.last_name.lower():
            match_type = "name"
            match_score = 0.9
        elif dup.phone and patron.phone:
            dup_phone = ''.join(c for c in dup.phone if c.isdigit())
            src_phone = ''.join(c for c in patron.phone if c.isdigit())
            if dup_phone == src_phone:
                match_type = "phone"
                match_score = 0.85
        else:
            match_score = 0.7

        # Get checkout and hold counts
        checkout_count = await db.execute(
            select(func.count(Checkout.id)).where(Checkout.user_id == dup.id)
        )
        hold_count = await db.execute(
            select(func.count(Hold.id)).where(Hold.user_id == dup.id)
        )

        # Get fines balance
        fines_result = await db.execute(
            select(func.sum(Fine.amount - Fine.amount_paid))
            .where(
                Fine.user_id == dup.id,
                Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
            )
        )
        fines_balance = fines_result.scalar() or Decimal("0.00")

        duplicates.append(DuplicatePatron(
            id=dup.id,
            email=dup.email,
            first_name=dup.first_name,
            last_name=dup.last_name,
            phone=dup.phone,
            library_card=dup.library_card,
            created_at=dup.created_at,
            is_active=dup.is_active,
            match_type=match_type,
            match_score=match_score,
            total_checkouts=checkout_count.scalar() or 0,
            total_holds=hold_count.scalar() or 0,
            fines_balance=fines_balance,
        ))

    # Sort by match score descending
    duplicates.sort(key=lambda x: x.match_score, reverse=True)

    return DuplicateSearchResponse(
        patron_id=patron_id,
        duplicates=duplicates,
        search_criteria=search_criteria,
    )


@router.get("/merge/preview", response_model=MergePreview)
@router.post("/merge/preview", response_model=MergePreview)
async def preview_patron_merge(
    merge_request: MergeRequest,
    staff_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Preview what will happen when merging two patron records.
    Requires admin privileges.
    """
    # Get both patrons
    primary_result = await db.execute(
        select(User).where(User.id == merge_request.primary_patron_id)
    )
    primary = primary_result.scalar_one_or_none()

    secondary_result = await db.execute(
        select(User).where(User.id == merge_request.secondary_patron_id)
    )
    secondary = secondary_result.scalar_one_or_none()

    if not primary or not secondary:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="One or both patrons not found")

    if primary.id == secondary.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot merge a patron with itself")

    # Count items to transfer
    checkout_count = await db.execute(
        select(func.count(Checkout.id)).where(Checkout.user_id == secondary.id)
    )
    hold_count = await db.execute(
        select(func.count(Hold.id)).where(Hold.user_id == secondary.id)
    )
    fine_count = await db.execute(
        select(func.count(Fine.id)).where(Fine.user_id == secondary.id)
    )
    reading_list_count = await db.execute(
        select(func.count(ReadingList.id)).where(ReadingList.user_id == secondary.id)
    )
    favorite_count = await db.execute(
        select(func.count(Favorite.id)).where(Favorite.user_id == secondary.id)
    )

    return MergePreview(
        primary_patron={
            "id": primary.id,
            "email": primary.email,
            "name": f"{primary.first_name} {primary.last_name}",
            "library_card": primary.library_card,
            "created_at": primary.created_at.isoformat(),
        },
        secondary_patron={
            "id": secondary.id,
            "email": secondary.email,
            "name": f"{secondary.first_name} {secondary.last_name}",
            "library_card": secondary.library_card,
            "created_at": secondary.created_at.isoformat(),
        },
        checkouts_to_transfer=checkout_count.scalar() or 0,
        holds_to_transfer=hold_count.scalar() or 0,
        fines_to_transfer=fine_count.scalar() or 0,
        history_records_to_transfer=0,  # Would add reading history count
        reading_lists_to_transfer=reading_list_count.scalar() or 0,
        favorites_to_transfer=favorite_count.scalar() or 0,
    )


@router.get("/merge", response_model=MergeResponse)
@limiter.limit("5/minute")
@router.post("/merge", response_model=MergeResponse)
@limiter.limit("5/minute")
async def merge_patron_records(
    request: Request,
    merge_request: MergeRequest,
    staff_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Merge two patron records. The secondary patron's data is transferred
    to the primary patron, then the secondary patron is deleted.

    Creates a complete audit trail including:
    - Snapshot of secondary patron's data before deletion
    - Details of all data transferred
    - Counts of items transferred

    Requires admin privileges. Data can be recovered from audit log if needed.
    """
    # Get both patrons
    primary_result = await db.execute(
        select(User).where(User.id == merge_request.primary_patron_id)
    )
    primary = primary_result.scalar_one_or_none()

    secondary_result = await db.execute(
        select(User).where(User.id == merge_request.secondary_patron_id)
    )
    secondary = secondary_result.scalar_one_or_none()

    if not primary or not secondary:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="One or both patrons not found")

    if primary.id == secondary.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot merge a patron with itself")

    if primary.role != UserRole.PATRON or secondary.role != UserRole.PATRON:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Can only merge patron accounts")

    # =========================================================================
    # Step 1: Archive secondary patron's data BEFORE any modifications
    # =========================================================================

    # Get notification preferences for archiving
    prefs_result = await db.execute(
        select(NotificationPreferences).where(NotificationPreferences.user_id == secondary.id)
    )
    notification_prefs = prefs_result.scalar_one_or_none()

    # Archive secondary patron's user data
    archived_user_data = {
        "id": secondary.id,
        "email": secondary.email,
        "first_name": secondary.first_name,
        "last_name": secondary.last_name,
        "phone": secondary.phone,
        "address": secondary.address,
        "library_card": secondary.library_card,
        "is_active": secondary.is_active,
        "role": secondary.role.value if secondary.role else None,
        "created_at": secondary.created_at.isoformat() if secondary.created_at else None,
        "notification_preferences": {
            "email_enabled": notification_prefs.email_enabled if notification_prefs else True,
            "sms_enabled": notification_prefs.sms_enabled if notification_prefs else False,
        } if notification_prefs else None,
    }

    # Collect data to transfer and archive
    data_transferred = {
        "checkouts": [],
        "holds": [],
        "fines": [],
        "reading_lists": [],
        "favorites": [],
    }

    data_archived = {
        "user": archived_user_data,
        "checkouts": [],
        "holds": [],
        "fines": [],
        "reading_lists": [],
        "favorites": [],
    }

    # =========================================================================
    # Step 2: Transfer checkouts (with archiving)
    # =========================================================================
    checkouts_transferred = 0
    result = await db.execute(
        select(Checkout).where(Checkout.user_id == secondary.id)
    )
    checkouts = result.scalars().all()
    for checkout in checkouts:
        checkout_data = {
            "id": checkout.id,
            "item_id": checkout.item_id,
            "status": checkout.status.value if checkout.status else None,
            "checked_out_at": checkout.checked_out_at.isoformat() if checkout.checked_out_at else None,
            "due_date": checkout.due_date.isoformat() if checkout.due_date else None,
        }
        data_archived["checkouts"].append(checkout_data)

        if merge_request.merge_checkouts:
            checkout.user_id = primary.id
            data_transferred["checkouts"].append(checkout_data)
            checkouts_transferred += 1

    # =========================================================================
    # Step 3: Transfer holds (with archiving)
    # =========================================================================
    holds_transferred = 0
    result = await db.execute(
        select(Hold).where(Hold.user_id == secondary.id)
    )
    holds = result.scalars().all()
    for hold in holds:
        hold_data = {
            "id": hold.id,
            "item_id": hold.item_id,
            "status": hold.status.value if hold.status else None,
            "position": hold.position,
            "created_at": hold.created_at.isoformat() if hold.created_at else None,
        }
        data_archived["holds"].append(hold_data)

        if merge_request.merge_holds:
            hold.user_id = primary.id
            data_transferred["holds"].append(hold_data)
            holds_transferred += 1

    # =========================================================================
    # Step 4: Transfer fines (with archiving)
    # =========================================================================
    fines_transferred = 0
    result = await db.execute(
        select(Fine).where(Fine.user_id == secondary.id)
    )
    fines = result.scalars().all()
    for fine in fines:
        fine_data = {
            "id": fine.id,
            "fine_type": fine.fine_type.value if fine.fine_type else None,
            "amount": str(fine.amount) if fine.amount else "0.00",
            "amount_paid": str(fine.amount_paid) if fine.amount_paid else "0.00",
            "status": fine.status.value if fine.status else None,
            "description": fine.description,
            "created_at": fine.created_at.isoformat() if fine.created_at else None,
        }
        data_archived["fines"].append(fine_data)

        if merge_request.merge_fines:
            fine.user_id = primary.id
            data_transferred["fines"].append(fine_data)
            fines_transferred += 1

    # =========================================================================
    # Step 5: Transfer reading lists (with archiving) - TRANSFER instead of delete
    # =========================================================================
    reading_lists_transferred = 0
    result = await db.execute(
        select(ReadingList).where(ReadingList.user_id == secondary.id)
    )
    reading_lists = result.scalars().all()
    for reading_list in reading_lists:
        # Get items in the reading list for archiving
        items_result = await db.execute(
            select(ListItem).where(ListItem.list_id == reading_list.id)
        )
        list_items = items_result.scalars().all()

        list_data = {
            "id": reading_list.id,
            "name": reading_list.name,
            "description": reading_list.description,
            "created_at": reading_list.created_at.isoformat() if reading_list.created_at else None,
            "items": [
                {
                    "id": item.id,
                    "catalog_item_id": item.catalog_item_id,
                    "added_at": item.added_at.isoformat() if item.added_at else None,
                }
                for item in list_items
            ],
        }
        data_archived["reading_lists"].append(list_data)

        if merge_request.merge_reading_lists:
            # Transfer the reading list to primary patron
            reading_list.user_id = primary.id
            # Append "(merged)" to name to indicate it came from a merge
            reading_list.name = f"{reading_list.name} (merged)"
            data_transferred["reading_lists"].append(list_data)
            reading_lists_transferred += 1

    # =========================================================================
    # Step 6: Transfer favorites (with archiving) - TRANSFER instead of delete
    # =========================================================================
    favorites_transferred = 0
    result = await db.execute(
        select(Favorite).where(Favorite.user_id == secondary.id)
    )
    favorites = result.scalars().all()

    # Get existing favorites for primary patron to avoid duplicates
    primary_favorites_result = await db.execute(
        select(Favorite.catalog_item_id).where(Favorite.user_id == primary.id)
    )
    primary_favorite_item_ids = set(primary_favorites_result.scalars().all())

    for favorite in favorites:
        favorite_data = {
            "id": favorite.id,
            "catalog_item_id": favorite.catalog_item_id,
            "created_at": favorite.created_at.isoformat() if favorite.created_at else None,
        }
        data_archived["favorites"].append(favorite_data)

        if merge_request.merge_favorites:
            # Only transfer if primary doesn't already have this favorite
            if favorite.catalog_item_id not in primary_favorite_item_ids:
                favorite.user_id = primary.id
                data_transferred["favorites"].append(favorite_data)
                favorites_transferred += 1
                primary_favorite_item_ids.add(favorite.catalog_item_id)
            else:
                # Delete duplicate favorite (will be deleted with patron anyway)
                await db.delete(favorite)

    # =========================================================================
    # Step 7: Create audit record BEFORE deleting secondary patron
    # =========================================================================

    # Get IP address and user agent for security tracking
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")

    # Create the merge audit record
    merge_audit = PatronMergeAudit(
        primary_patron_id=primary.id,
        secondary_patron_id=secondary.id,
        merged_by_id=staff_user.id,
        merged_at=datetime.now(timezone.utc),
        data_transferred=data_transferred,
        data_archived=data_archived,
        checkouts_transferred=checkouts_transferred,
        holds_transferred=holds_transferred,
        fines_transferred=fines_transferred,
        reading_lists_transferred=reading_lists_transferred,
        favorites_transferred=favorites_transferred,
        ip_address=ip_address,
        user_agent=user_agent[:500] if user_agent and len(user_agent) > 500 else user_agent,
    )
    db.add(merge_audit)

    # Also create a general audit log entry for the PATRON_MERGE action
    audit_log = AuditLog(
        admin_id=staff_user.id,
        target_user_id=primary.id,
        action=AuditAction.PATRON_MERGE,
        details={
            "primary_patron_id": primary.id,
            "secondary_patron_id": secondary.id,
            "secondary_patron_email": secondary.email,
            "secondary_patron_name": f"{secondary.first_name} {secondary.last_name}",
            "checkouts_transferred": checkouts_transferred,
            "holds_transferred": holds_transferred,
            "fines_transferred": fines_transferred,
            "reading_lists_transferred": reading_lists_transferred,
            "favorites_transferred": favorites_transferred,
        },
        ip_address=ip_address,
        user_agent=user_agent[:500] if user_agent and len(user_agent) > 500 else user_agent,
    )
    db.add(audit_log)

    # Flush to get the audit record ID before deleting the patron
    await db.flush()
    audit_log_id = merge_audit.id

    # =========================================================================
    # Step 8: Delete the secondary patron
    # =========================================================================
    await db.delete(secondary)

    await db.commit()

    logger.info(
        f"Merged patron {secondary.id} into {primary.id} by admin {staff_user.id}",
        extra={
            "primary_id": primary.id,
            "secondary_id": secondary.id,
            "admin_id": staff_user.id,
            "audit_log_id": audit_log_id,
            "checkouts": checkouts_transferred,
            "holds": holds_transferred,
            "fines": fines_transferred,
            "reading_lists": reading_lists_transferred,
            "favorites": favorites_transferred,
        }
    )

    return MergeResponse(
        message="Patron records merged successfully",
        merged_patron_id=primary.id,
        deleted_patron_id=secondary.id,
        checkouts_transferred=checkouts_transferred,
        holds_transferred=holds_transferred,
        fines_transferred=fines_transferred,
        history_transferred=0,
        reading_lists_transferred=reading_lists_transferred,
        favorites_transferred=favorites_transferred,
        audit_log_id=audit_log_id,
    )


@router.get("/{patron_id}/merge-history", response_model=MergeHistoryResponse)
async def get_patron_merge_history(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get the merge history for a patron.

    Returns all merges where this patron was either:
    - The primary patron (received data from another patron)
    - The secondary patron (was merged into another patron and deleted)

    Note: If a patron was merged as secondary, their ID will no longer exist
    in the users table, but the merge history is preserved.
    """
    # Check if patron exists (for primary patron queries)
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    # Get merges where this patron was the primary (kept) patron
    as_primary_result = await db.execute(
        select(PatronMergeAudit)
        .where(PatronMergeAudit.primary_patron_id == patron_id)
        .order_by(PatronMergeAudit.merged_at.desc())
    )
    merges_as_primary = as_primary_result.scalars().all()

    # Get merges where this patron was the secondary (deleted) patron
    as_secondary_result = await db.execute(
        select(PatronMergeAudit)
        .where(PatronMergeAudit.secondary_patron_id == patron_id)
        .order_by(PatronMergeAudit.merged_at.desc())
    )
    merges_as_secondary = as_secondary_result.scalars().all()

    # If no patron exists and no merge history, return 404
    if not patron and not merges_as_primary and not merges_as_secondary:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patron not found and no merge history exists"
        )

    # Convert to response format
    async def audit_to_response(audit: PatronMergeAudit) -> PatronMergeAuditLogResponse:
        # Get merged_by user name if available
        merged_by_name = None
        if audit.merged_by_id:
            staff_result = await db.execute(
                select(User).where(User.id == audit.merged_by_id)
            )
            merged_by = staff_result.scalar_one_or_none()
            if merged_by:
                merged_by_name = f"{merged_by.first_name} {merged_by.last_name}"

        # Extract deleted patron info from archived data
        deleted_patron_email = None
        deleted_patron_name = None
        if audit.data_archived and "user" in audit.data_archived:
            user_data = audit.data_archived["user"]
            deleted_patron_email = user_data.get("email")
            first_name = user_data.get("first_name", "")
            last_name = user_data.get("last_name", "")
            deleted_patron_name = f"{first_name} {last_name}".strip() or None

        return PatronMergeAuditLogResponse(
            id=audit.id,
            merged_at=audit.merged_at,
            merged_by_id=audit.merged_by_id,
            merged_by_name=merged_by_name,
            primary_patron_id=audit.primary_patron_id,
            secondary_patron_id=audit.secondary_patron_id,
            deleted_patron_email=deleted_patron_email,
            deleted_patron_name=deleted_patron_name,
            checkouts_transferred=audit.checkouts_transferred,
            holds_transferred=audit.holds_transferred,
            fines_transferred=audit.fines_transferred,
            reading_lists_transferred=audit.reading_lists_transferred,
            favorites_transferred=audit.favorites_transferred,
            total_items_transferred=audit.total_items_transferred,
            has_archived_data=audit.data_archived is not None,
        )

    as_primary_responses = [await audit_to_response(m) for m in merges_as_primary]
    as_secondary_responses = [await audit_to_response(m) for m in merges_as_secondary]

    return MergeHistoryResponse(
        patron_id=patron_id,
        as_primary=as_primary_responses,
        as_secondary=as_secondary_responses,
        total_merges=len(merges_as_primary) + len(merges_as_secondary),
    )


@router.get("/merge-audit/{audit_id}")
async def get_merge_audit_details(
    audit_id: int,
    staff_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Get the full details of a specific merge audit record.

    Requires admin privileges. Returns the complete archived data
    for potential data recovery purposes.
    """
    audit = await get_or_404(db, PatronMergeAudit, audit_id, "Merge audit record not found")

    # Get merged_by user info
    merged_by_info = None
    if audit.merged_by_id:
        staff_result = await db.execute(
            select(User).where(User.id == audit.merged_by_id)
        )
        merged_by = staff_result.scalar_one_or_none()
        if merged_by:
            merged_by_info = {
                "id": merged_by.id,
                "name": f"{merged_by.first_name} {merged_by.last_name}",
                "email": merged_by.email,
            }

    # Get primary patron info if they still exist
    primary_patron_info = None
    if audit.primary_patron_id:
        primary_result = await db.execute(
            select(User).where(User.id == audit.primary_patron_id)
        )
        primary = primary_result.scalar_one_or_none()
        if primary:
            primary_patron_info = {
                "id": primary.id,
                "name": f"{primary.first_name} {primary.last_name}",
                "email": primary.email,
                "library_card": primary.library_card,
            }

    return {
        "id": audit.id,
        "merged_at": audit.merged_at,
        "merged_by": merged_by_info,
        "primary_patron": primary_patron_info,
        "primary_patron_id": audit.primary_patron_id,
        "secondary_patron_id": audit.secondary_patron_id,
        "data_transferred": audit.data_transferred,
        "data_archived": audit.data_archived,
        "checkouts_transferred": audit.checkouts_transferred,
        "holds_transferred": audit.holds_transferred,
        "fines_transferred": audit.fines_transferred,
        "reading_lists_transferred": audit.reading_lists_transferred,
        "favorites_transferred": audit.favorites_transferred,
        "total_items_transferred": audit.total_items_transferred,
        "notes": audit.notes,
        "ip_address": audit.ip_address,
        "created_at": audit.created_at,
    }


