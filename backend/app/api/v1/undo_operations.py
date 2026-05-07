# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Undo Operations API

Provides endpoints for:
- Undoing recent actions (checkouts, holds, renewals)
- Reversing payments and waivers
- Recovering soft-deleted entities
- Viewing version history
- Audit trail without blame
- Regret recovery timelines for destructive actions
"""

import logging
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Path, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.authorization import require_role
from .auth import get_current_user
from .dependencies import is_admin
from ...models.user import User, UserRole
from ...models.version_history import EntityType
from ...models.audit_log import AuditLog
from ...services.circulation_reversal_service import undo_checkout, reverse_return
from ...services.enhanced_reversal_service import EnhancedReversalService
from ...services.version_history_service import VersionHistoryService
from ...services.audit_reversal_service import AuditReversalService
from ...services.regret_recovery_service import (
    get_recovery_timeline,
    get_all_registered_actions,
    get_actions_by_severity,
    detect_action_key,
    ActionSeverity,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/undo",
    tags=["undo-operations"],
)

UNDO_WINDOW_MINUTES = 5
DESTRUCTIVE_ACTIONS = {"delete", "fine_payment", "suspension", "bulk_delete", "gdpr"}


def _requires_confirmation(action_type: str) -> bool:
    """Only prompt confirmation for destructive actions."""
    normalized = action_type.lower()
    return any(keyword in normalized for keyword in DESTRUCTIVE_ACTIONS)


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
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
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
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Staff role required")

    result = await reverse_return(checkout_id, current_user, db)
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
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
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
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    """
    Reverse a fine payment within 7 days.

    **Requires confirmation:** This is a financial transaction.

    Args:
        fine_id: ID of fine
        reason: Reason for reversal
    """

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
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    """
    Reverse a patron suspension.

    Args:
        user_id: ID of patron
        reason: Reason for reversal
    """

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
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.SUPER_ADMIN)),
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
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    """
    Get all soft-deleted entities (recovery candidates).

    Args:
        entity_type: Filter by entity type (optional)
        limit: Maximum records to return
        offset: Pagination offset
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
    if current_user.id != user_id and not is_admin(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to view this user's audit trail",
        )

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
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Staff access required")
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


@router.post("/action/{audit_log_id}")
async def undo_any_recent_action(
    audit_log_id: int = Path(..., gt=0),
    reason: str = Query("Undo requested within safety window", max_length=200),
    confirmed: bool = Query(False),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    """Undo any reversible action that happened within the 5-minute safety window."""
    service = AuditReversalService(db)
    audit_log = await service.get_audit_log(audit_log_id)
    if not audit_log:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Audit log not found")

    action_age = datetime.now(timezone.utc) - audit_log.created_at
    if action_age > timedelta(minutes=UNDO_WINDOW_MINUTES):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Undo window expired (>{UNDO_WINDOW_MINUTES} minutes)",
        )

    if _requires_confirmation(str(audit_log.action)) and not confirmed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This is a destructive action. Re-submit with confirmed=true.",
        )

    can_revert = await service.check_can_revert(audit_log_id)
    if not can_revert.can_revert:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=can_revert.reason)

    result = await service.revert(audit_log_id, current_user.id)
    await db.commit()

    if not result.success:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=result.message)

    payload = result.to_dict()
    payload["safety_window_minutes"] = UNDO_WINDOW_MINUTES
    payload["learning_note"] = "Mistakes are recoverable. Use version history to learn safely."
    return payload


@router.post("/patron/{user_id}/restore/{version_number}")
async def restore_patron_version(
    user_id: int = Path(..., gt=0),
    version_number: int = Path(..., gt=0),
    reason: str = Query("Restore previous patron data", max_length=200),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    """Restore a patron record to a previous version snapshot."""
    service = VersionHistoryService(db)
    result = await service.restore_user_to_version(user_id, version_number, current_user, reason)
    await db.commit()

    if not result["success"]:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=result["message"])

    return result


@router.post("/settings/revert")
async def revert_system_setting(
    setting_key: str = Query(..., min_length=3, max_length=255),
    reason: str = Query("Recover from accidental settings change", max_length=200),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    """Revert a system setting to its previous value."""
    service = VersionHistoryService(db)
    result = await service.revert_setting_to_previous(setting_key, current_user, reason)
    await db.commit()

    if not result.success:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=result.message)

    return result.to_dict()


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
    normalized_type = action_type.lower()

    if normalized_type == "audit":
        service = AuditReversalService(db)
        audit_log = await service.get_audit_log(action_id)
        if not audit_log:
            return {
                "can_undo": False,
                "reason": "Audit log entry not found",
                "requires_confirmation": False,
            }

        age = datetime.now(timezone.utc) - audit_log.created_at
        if age > timedelta(minutes=UNDO_WINDOW_MINUTES):
            return {
                "can_undo": False,
                "reason": f"Outside {UNDO_WINDOW_MINUTES}-minute safety window",
                "requires_confirmation": _requires_confirmation(str(audit_log.action)),
            }

        can_revert = await service.check_can_revert(action_id)
        return {
            "can_undo": can_revert.can_revert,
            "reason": can_revert.reason,
            "requires_confirmation": _requires_confirmation(str(audit_log.action)),
            "warnings": can_revert.warnings,
        }

    return {
        "can_undo": True,
        "reason": "Action type uses dedicated undo endpoint",
        "requires_confirmation": _requires_confirmation(normalized_type),
    }


# =============================================================================
# Regret Recovery Timeline Endpoints
#
# "What if they immediately regret it?"
# Maps every destructive action to its recovery options at each time horizon.
# =============================================================================


@router.get("/regret-timeline/{action_key}")
async def get_regret_timeline(
    action_key: str = Path(
        ...,
        description="Action identifier (e.g. 'delete_catalog_item', 'deactivate_user')",
    ),
    current_user: User = Depends(get_current_user),
):
    """
    Get the regret recovery timeline for a specific destructive action.

    Returns recovery options at each time horizon:
    - Can they undo within 5 minutes?
    - Can they undo within 1 hour?
    - Can they undo with help within 1 day?
    - Can they undo with IT help within 1 week?
    - Is it truly gone forever after that?

    This endpoint is called by the frontend BEFORE showing a confirmation
    dialog, so the user sees exactly what their recovery options are.
    """
    timeline = get_recovery_timeline(action_key)
    return timeline.to_dict()


@router.get("/regret-timeline")
async def get_all_regret_timelines(
    severity: Optional[str] = Query(
        None,
        description="Filter by severity: low, medium, high, critical",
    ),
    current_user: User = Depends(get_current_user),
):
    """
    Get all registered destructive actions and their recovery timelines.

    Optionally filter by severity level. Useful for admin dashboards
    that want to show all recoverable vs. non-recoverable actions.
    """
    if severity:
        try:
            severity_enum = ActionSeverity(severity.lower())
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid severity: {severity}. Must be one of: low, medium, high, critical",
            )
        actions = get_actions_by_severity(severity_enum)
        return {
            "severity": severity,
            "total": len(actions),
            "actions": [a.to_dict() for a in actions],
        }

    all_actions = get_all_registered_actions()
    return {
        "total": len(all_actions),
        "actions": {key: t.to_dict() for key, t in all_actions.items()},
    }


@router.get("/confirm-before")
async def get_confirmation_requirements(
    method: str = Query(..., description="HTTP method (DELETE, POST, etc.)"),
    path: str = Query(..., description="API path (e.g. /api/v1/catalog/123)"),
    current_user: User = Depends(get_current_user),
):
    """
    Pre-flight check: should this action show a confirmation dialog?

    The frontend calls this before executing any destructive action to get:
    - Whether confirmation is needed
    - Whether typed confirmation ("DELETE") is needed
    - The full regret recovery timeline
    - Reassurance messaging

    This allows the frontend to show the right confirmation UI without
    hardcoding action severity in the client.
    """
    action_key = detect_action_key(method, path)
    timeline = get_recovery_timeline(action_key)

    return {
        "action_key": action_key,
        "requires_confirmation": timeline.requires_confirmation,
        "requires_typed_confirmation": timeline.requires_typed_confirmation,
        "severity": str(timeline.severity),
        "timeline": timeline.to_dict(),
    }
