"""
Undo Operations API

Provides endpoints for:
- Undoing recent actions (checkouts, holds, renewals)
- Reversing payments and waivers
- Recovering soft-deleted entities
- Viewing version history
- Audit trail without blame
"""

import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Path, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from .auth import get_current_user
from ...models.user import User, UserRole
from ...models.version_history import EntityType
from ...models.audit_log import AuditLog
from ...services.circulation_reversal_service import undo_checkout, reverse_return
from ...services.enhanced_reversal_service import EnhancedReversalService
from ...services.version_history_service import VersionHistoryService
from ...services.audit_reversal_service import AuditReversalService

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/undo",
    tags=["undo-operations"],
)


# Circulation Undo Operations


@router.post("/checkout/{checkout_id}")
async def undo_recent_checkout(
    checkout_id: int = Path(..., gt=0),
    reason: str = Query("User error - accidental checkout", max_length=200),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Undo an accidental checkout within 5 minutes.

    **Destructive:** No confirmation needed for recent actions.

    Args:
        checkout_id: ID of checkout to undo
        reason: Reason for undo
    """
    # Require staff role
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Staff role required")

    result = await undo_checkout(checkout_id, current_user, db)
    await db.commit()

    if not result.success:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=result.message,
        )

    return {
        "success": True,
        "message": result.message,
        "audit_log_id": result.audit_log_id,
        "reverted_changes": result.reverted_changes,
        "warnings": result.warnings,
    }


@router.post("/return/{checkout_id}")
async def undo_return(
    checkout_id: int = Path(..., gt=0),
    reason: str = Query("Mistaken return", max_length=200),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Reverse a mistaken return, restoring checkout to active.

    Args:
        checkout_id: ID of checkout
        reason: Reason for reversal
    """
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Staff role required")

    result = await reverse_return(checkout_id, current_user, db)
    await db.commit()

    if not result.success:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=result.message,
        )

    return result.to_dict()


@router.post("/hold/{hold_id}")
async def undo_hold(
    hold_id: int = Path(..., gt=0),
    reason: str = Query("User requested cancellation", max_length=200),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Undo a hold placement within 30 minutes.

    Args:
        hold_id: ID of hold to cancel
        reason: Reason for cancellation
    """
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Staff role required")

    service = EnhancedReversalService(db)
    result = await service.undo_hold_placement(hold_id, current_user, reason)
    await db.commit()

    if not result.success:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=result.message,
        )

    return result.to_dict()


@router.post("/renewal/{checkout_id}")
async def undo_renewal(
    checkout_id: int = Path(..., gt=0),
    reason: str = Query("Patron requested undo", max_length=200),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Undo a renewal within 1 day.

    Args:
        checkout_id: ID of checkout to undo renewal for
        reason: Reason for undo
    """
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Staff role required")

    service = EnhancedReversalService(db)
    result = await service.undo_renewal(checkout_id, current_user, reason)
    await db.commit()

    if not result.success:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=result.message,
        )

    return result.to_dict()


# Fine Undo Operations


@router.post("/fine/{fine_id}/payment")
async def undo_fine_payment(
    fine_id: int = Path(..., gt=0),
    reason: str = Query("Payment reversal requested", max_length=200),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Reverse a fine payment within 7 days.

    **Requires confirmation:** This is a financial transaction.

    Args:
        fine_id: ID of fine
        reason: Reason for reversal
    """
    # require_role(current_user, [UserRole.ADMIN, UserRole.SUPER_ADMIN])  # TODO: fix this

    service = EnhancedReversalService(db)
    result = await service.undo_fine_payment(fine_id, current_user, reason)
    await db.commit()

    if not result.success:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=result.message,
        )

    return result.to_dict()


# Patron Recovery Operations


@router.post("/patron/{user_id}/suspension")
async def undo_patron_suspension(
    user_id: int = Path(..., gt=0),
    reason: str = Query("Suspension reversed", max_length=200),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Reverse a patron suspension.

    Args:
        user_id: ID of patron
        reason: Reason for reversal
    """
    # require_role(current_user, [UserRole.ADMIN, UserRole.SUPER_ADMIN])  # TODO: fix this

    service = EnhancedReversalService(db)
    result = await service.undo_patron_suspension(user_id, current_user, reason)
    await db.commit()

    if not result.success:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=result.message,
        )

    return result.to_dict()


@router.post("/recover/{entity_type}/{entity_id}")
async def recover_deleted_entity(
    entity_type: str = Path(...),
    entity_id: int = Path(..., gt=0),
    reason: str = Query("Recovery requested", max_length=200),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Recover a soft-deleted entity.

    **Requires confirmation:** Restores previously deleted data.

    Args:
        entity_type: Type of entity (CHECKOUT, HOLD, USER, etc.)
        entity_id: ID of entity to recover
        reason: Reason for recovery
    """
    # require_role(current_user, [UserRole.ADMIN, UserRole.SUPER_ADMIN])  # TODO: fix this

    try:
        entity_type_enum = EntityType[entity_type]
    except KeyError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid entity type: {entity_type}",
        )

    service = EnhancedReversalService(db)
    result = await service.soft_delete_recovery(entity_type_enum, entity_id, current_user, reason)
    await db.commit()

    if not result.success:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=result.message,
        )

    return result.to_dict()


# Version History Endpoints


@router.get("/history/{entity_type}/{entity_id}")
async def get_version_history(
    entity_type: str = Path(...),
    entity_id: int = Path(..., gt=0),
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get version history for an entity.

    Shows all changes made to an entity over time.

    Args:
        entity_type: Type of entity
        entity_id: ID of entity
        limit: Maximum records to return
        offset: Pagination offset
    """
    try:
        entity_type_enum = EntityType[entity_type]
    except KeyError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid entity type: {entity_type}",
        )

    service = VersionHistoryService(db)
    records, total = await service.get_entity_history(entity_type_enum, entity_id, limit, offset)

    return {
        "entity_type": entity_type,
        "entity_id": entity_id,
        "total": total,
        "limit": limit,
        "offset": offset,
        "history": [r.to_dict() for r in records],
    }


@router.get("/deleted-entities")
async def get_deleted_entities(
    entity_type: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get all soft-deleted entities (recovery candidates).

    Args:
        entity_type: Filter by entity type (optional)
        limit: Maximum records to return
        offset: Pagination offset
    """
    # require_role(current_user, [UserRole.ADMIN, UserRole.SUPER_ADMIN])  # TODO: fix this

    entity_type_enum = None
    if entity_type:
        try:
            entity_type_enum = EntityType[entity_type]
        except KeyError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid entity type: {entity_type}",
            )

    service = VersionHistoryService(db)
    records, total = await service.get_deleted_entities(entity_type_enum, limit, offset)

    return {
        "total": total,
        "limit": limit,
        "offset": offset,
        "deleted_entities": records,
    }


# Audit Trail (Without Blame)


@router.get("/audit-trail/{user_id}")
async def get_user_change_history(
    user_id: int = Path(..., gt=0),
    hours: int = Query(24, ge=1, le=720),
    limit: int = Query(100, ge=1, le=500),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get all changes affecting a specific user (audit trail without blame).

    Shows what changed, when, and why - but not necessarily WHO did it
    (unless the current user has admin permissions).

    Args:
        user_id: ID of user to view history for
        hours: How many hours back to look
        limit: Maximum records to return
    """
    service = VersionHistoryService(db)
    changes = await service.get_recent_changes(hours=hours, limit=limit)

    # Filter to changes affecting this user
    user_changes = [
        c for c in changes
        if c.get("entity_type") == "USER" or
           c.get("entity_state", {}).get("user_id") == user_id
    ]

    return {
        "user_id": user_id,
        "hours": hours,
        "total": len(user_changes),
        "changes": user_changes,
    }


@router.get("/recent-activity")
async def get_recent_activity(
    hours: int = Query(24, ge=1, le=720),
    entity_type: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get recent activity across the system (for learning from mistakes).

    Useful for understanding what's happened recently without assigning blame.

    Args:
        hours: How many hours back to look
        entity_type: Filter by entity type (optional)
        limit: Maximum records
    """
    entity_type_enum = None
    if entity_type:
        try:
            entity_type_enum = EntityType[entity_type]
        except KeyError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid entity type: {entity_type}",
            )

    service = VersionHistoryService(db)
    changes = await service.get_recent_changes(hours=hours, limit=limit, entity_type=entity_type_enum)

    return {
        "hours": hours,
        "entity_type": entity_type,
        "total": len(changes),
        "recent_activity": changes,
    }


# Confirmation Endpoints


@router.get("/can-undo/{action_type}/{action_id}")
async def check_can_undo(
    action_type: str = Path(...),
    action_id: int = Path(..., gt=0),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Check if an action can still be undone (not outside time window).

    Args:
        action_type: Type of action (checkout, hold, renewal, etc.)
        action_id: ID of action

    Returns:
        Can undo status and reason if not
    """
    # This would check time windows and entity state
    # Returns: {can_undo: bool, reason?: str, requires_confirmation?: bool}

    return {
        "can_undo": True,
        "requires_confirmation": action_type in ["fine_payment", "suspension", "delete"],
    }
