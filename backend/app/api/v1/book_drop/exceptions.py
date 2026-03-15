import logging
from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.book_drop import *
from ....models.user import User
from ....models.catalog import CatalogItem
from ....models.inventory import ItemCopy
from ....schemas.book_drop import *
from ....services.book_drop_service import BookDropService
from ....services.batch_checkin_service import BatchCheckInService
from ....services.sip2_service import SIP2Service
from ..auth import get_current_user
from ..dependencies import require_staff, require_admin

logger = logging.getLogger(__name__)

router = APIRouter()

# =============================================================================

@router.get("/exceptions", response_model=list[CheckInExceptionResponse])
async def list_exceptions(
    branch_location: Optional[str] = Query(None),
    exception_type: Optional[ExceptionType] = Query(None),
    resolved: bool = Query(False, description="Include resolved exceptions"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List check-in exceptions requiring attention."""
    batch_service = BatchCheckInService(db)
    exceptions, total = await batch_service.get_pending_exceptions(
        branch_location=branch_location,
        exception_type=exception_type,
        limit=limit,
        offset=offset
    )
    return exceptions


@router.post("/exceptions/{exception_id}/resolve", response_model=CheckInExceptionResponse)
async def resolve_exception(
    exception_id: int,
    data: ResolveExceptionRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Resolve a check-in exception."""
    batch_service = BatchCheckInService(db)

    try:
        exception = await batch_service.resolve_exception(
            exception_id=exception_id,
            staff=staff_user,
            action_taken=data.action_taken
        )
        return exception

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"Failed to resolve exception: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to resolve exception"
        )


