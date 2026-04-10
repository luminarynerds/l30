"""DMCA takedown workflow API endpoints."""
import logging

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User, UserRole
from ....models.indie_author import IndieAuthor
from ....schemas.dmca import (
    DmcaNoticeCreate, DmcaNoticeResponse, DmcaReviewRequest,
    DmcaCounterNoticeCreate, DmcaCounterNoticeResponse,
    DmcaAuditLogResponse, DmcaStrikeResponse,
)
from ....services.dmca_service import get_dmca_service
from ..auth import get_current_user
from .error_codes import error_detail

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/dmca", tags=["indie-dmca"])


# ---- Public (no auth required) ----

@router.post("/notices", response_model=DmcaNoticeResponse, status_code=201)
async def submit_takedown_notice(
    body: DmcaNoticeCreate,
    db: AsyncSession = Depends(get_db),
):
    """Submit a DMCA takedown notice (public, no login required)."""
    service = get_dmca_service()
    try:
        notice = await service.submit_notice(body.model_dump(), db)
        return DmcaNoticeResponse.model_validate(notice)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ---- Staff Review ----

@router.get("/staff/notices")
async def list_pending_notices(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100, alias="page_size"),
    status: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List DMCA notices for staff review."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail=error_detail("STAFF_REQUIRED"))
    service = get_dmca_service()
    notices, total = await service.get_pending_notices(db, page, per_page, status=status)
    return {
        "items": [DmcaNoticeResponse.model_validate(n) for n in notices],
        "total": total,
    }


@router.get("/staff/notices/{notice_id}", response_model=DmcaNoticeResponse)
async def get_notice_detail(
    notice_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get full notice detail with audit trail."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail=error_detail("STAFF_REQUIRED"))
    service = get_dmca_service()
    notice = await service.get_notice(notice_id, db)
    if not notice:
        raise HTTPException(status_code=404, detail=error_detail("DMCA_NOTICE_NOT_FOUND"))
    return DmcaNoticeResponse.model_validate(notice)


@router.post("/staff/notices/{notice_id}/review", response_model=DmcaNoticeResponse)
async def review_notice(
    notice_id: int,
    body: DmcaReviewRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Approve or reject a DMCA notice."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail=error_detail("STAFF_REQUIRED"))
    service = get_dmca_service()
    try:
        notice = await service.review_notice(notice_id, body.decision, current_user.id, body.notes, db)
        return DmcaNoticeResponse.model_validate(notice)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/notices/{notice_id}/audit", response_model=list[DmcaAuditLogResponse])
async def get_audit_trail(
    notice_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get audit trail for a DMCA notice."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail=error_detail("STAFF_REQUIRED"))
    service = get_dmca_service()
    notice = await service.get_notice(notice_id, db)
    if not notice:
        raise HTTPException(status_code=404, detail=error_detail("DMCA_NOTICE_NOT_FOUND"))
    return [DmcaAuditLogResponse.model_validate(log) for log in notice.audit_logs]


# ---- Author Counter-Notice ----

@router.post("/counter-notices", response_model=DmcaCounterNoticeResponse, status_code=201)
async def file_counter_notice(
    body: DmcaCounterNoticeCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Author files a counter-notice per § 512(g)."""
    service = get_dmca_service()
    try:
        counter = await service.file_counter_notice(body.model_dump(), current_user.id, db)
        return DmcaCounterNoticeResponse.model_validate(counter)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ---- Restore ----

@router.post("/staff/notices/{notice_id}/restore", response_model=DmcaNoticeResponse)
async def restore_content(
    notice_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Restore content after counter-notice waiting period (staff only)."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail=error_detail("STAFF_REQUIRED"))
    service = get_dmca_service()
    try:
        notice = await service.restore_after_waiting_period(notice_id, db)
        return DmcaNoticeResponse.model_validate(notice)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ---- Strikes ----

@router.get("/authors/{author_id}/strikes", response_model=list[DmcaStrikeResponse])
async def get_author_strikes(
    author_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get DMCA strikes for an author (staff or the author themselves)."""
    from sqlalchemy import select as sa_select
    # Authorization: only the author themselves or staff can view strikes
    is_staff = current_user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]
    if not is_staff:
        # Look up the IndieAuthor to check if current_user owns this author profile
        author_result = await db.execute(
            sa_select(IndieAuthor).where(IndieAuthor.id == author_id)
        )
        author = author_result.scalar_one_or_none()
        if not author or author.user_id != current_user.id:
            raise HTTPException(status_code=403, detail=error_detail("DMCA_STRIKE_NOT_AUTHORIZED"))
    service = get_dmca_service()
    strikes = await service.get_author_strikes(author_id, db)
    return [DmcaStrikeResponse.model_validate(s) for s in strikes]
