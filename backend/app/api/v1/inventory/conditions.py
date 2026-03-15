import uuid
from datetime import datetime, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.catalog import CatalogItem
from ....models.inventory import *
from ....models.lifecycle import LifecycleEventType
from ....models.user import User, UserRole
from ....schemas.inventory import *
from ..auth import get_current_user
from ..dependencies import require_staff
from ..lifecycle import create_lifecycle_event

router = APIRouter()

# ============ Condition Changes ============


@router.get(
    "/copies/{copy_id}/condition-history", response_model=list[ConditionChangeResponse]
)
async def get_condition_history(
    copy_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get condition change history for an item copy"""
    await require_staff(current_user)

    result = await db.execute(
        select(ConditionChange)
        .where(ConditionChange.item_copy_id == copy_id)
        .options(selectinload(ConditionChange.reported_by))
        .order_by(ConditionChange.created_at.desc())
    )
    changes = result.scalars().all()

    items = []
    for change in changes:
        item_dict = ConditionChangeResponse.model_validate(change).model_dump()
        item_dict["reported_by_name"] = (
            change.reported_by.full_name if change.reported_by else None
        )
        items.append(item_dict)
    return items


@router.post("/copies/{copy_id}/condition", response_model=ConditionChangeResponse, status_code=status.HTTP_201_CREATED)
async def log_condition_change(
    copy_id: int,
    change_in: ConditionChangeCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Log a condition change for an item copy"""
    await require_staff(current_user)

    copy = await get_or_404(db, ItemCopy, copy_id, "Copy not found")

    # Capture previous condition before modifying
    previous_condition = copy.condition

    # Validate the condition transition
    validate_condition_transition(
        previous_condition, change_in.new_condition, allow_repair=False
    )

    change = ConditionChange(
        item_copy_id=copy_id,
        previous_condition=previous_condition,
        **change_in.model_dump(),
        reported_by_id=current_user.id,
    )
    db.add(change)

    # Update copy condition
    copy.condition = change_in.new_condition

    # Create lifecycle event
    event_type = (
        LifecycleEventType.DAMAGED
        if change_in.new_condition == ItemCondition.DAMAGED
        else LifecycleEventType.CONDITION_CHANGED
    )
    await create_lifecycle_event(
        db=db,
        item_copy_id=copy_id,
        event_type=event_type,
        description=f"Condition changed from {previous_condition.value} to {change_in.new_condition.value}",
        metadata={
            "from": previous_condition.value,
            "to": change_in.new_condition.value,
            "damage_type": (
                change_in.damage_type.value if change_in.damage_type else None
            ),
            "description": change_in.damage_description,
        },
        performed_by_id=current_user.id,
    )

    await db.commit()
    await db.refresh(change)
    return change


