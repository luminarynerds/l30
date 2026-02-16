"""
Staff Items API Endpoints

Provides endpoints for:
- Item management
- Lost item classifications
"""
from typing import List

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User
from ..dependencies import require_staff

router = APIRouter(prefix="/staff", tags=["staff-items"])


# =============================================================================
# Pydantic Schemas
# =============================================================================


class LossClassificationOption(BaseModel):
    """Schema for loss classification options."""
    value: str
    label: str
    description: str


# =============================================================================
# Loss Classification Endpoints
# =============================================================================


@router.get("/items/loss-classifications", response_model=List[LossClassificationOption])
async def get_loss_classifications(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get loss classification options for dynamic form population.

    Returns available classifications for lost/missing items.
    """
    classifications = [
        LossClassificationOption(
            value="patron_lost",
            label="Lost by Patron",
            description="Item reported lost by patron who checked it out"
        ),
        LossClassificationOption(
            value="missing",
            label="Missing from Shelves",
            description="Item not found during inventory check"
        ),
        LossClassificationOption(
            value="damaged_beyond_repair",
            label="Damaged Beyond Repair",
            description="Item too damaged to remain in circulation"
        ),
        LossClassificationOption(
            value="stolen",
            label="Stolen",
            description="Item suspected to be stolen"
        ),
        LossClassificationOption(
            value="never_returned",
            label="Never Returned",
            description="Item checked out but never returned"
        ),
        LossClassificationOption(
            value="weeded",
            label="Weeded from Collection",
            description="Intentionally removed during collection maintenance"
        ),
    ]

    return classifications
