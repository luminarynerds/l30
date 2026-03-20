"""Author identity verification API endpoints."""
import logging

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User, UserRole
from ....schemas.identity_verification import (
    EvidenceSubmitRequest, EvidenceResponse, EvidenceReviewRequest, StaffQueueItemResponse,
    VerificationLevelResponse,
)
from ....services.identity_verification_service import get_identity_verification_service
from ..auth import get_current_user
from .error_codes import error_detail

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/verification", tags=["indie-verification"])


# ---- Author Endpoints ----

@router.get("/my-level", response_model=VerificationLevelResponse)
async def get_my_level(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current author's verification level and requirements."""
    service = get_identity_verification_service()
    try:
        info = await service.get_level_info(current_user.id, db)
        return VerificationLevelResponse(**info)
    except ValueError:
        raise HTTPException(status_code=404, detail=error_detail("AUTHOR_NOT_REGISTERED"))


@router.post("/evidence", response_model=EvidenceResponse, status_code=201)
async def submit_evidence(
    body: EvidenceSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Submit identity evidence (URL-based: social profile or publication link)."""
    service = get_identity_verification_service()
    try:
        evidence = await service.submit_evidence(
            author_id=current_user.id,
            evidence_type=body.evidence_type,
            url=body.url,
            db=db,
        )
        return EvidenceResponse.model_validate(evidence)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/evidence/upload", response_model=EvidenceResponse, status_code=201)
async def upload_evidence_file(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upload government ID as identity evidence (encrypted at rest)."""
    allowed = {"image/jpeg", "image/png", "application/pdf"}
    if file.content_type not in allowed:
        raise HTTPException(status_code=400, detail=error_detail("EVIDENCE_INVALID_FILE_TYPE"))

    settings_max = 10 * 1024 * 1024  # 10MB
    data = await file.read()
    if len(data) > settings_max:
        raise HTTPException(status_code=400, detail=error_detail("EVIDENCE_FILE_TOO_LARGE"))

    service = get_identity_verification_service()
    try:
        evidence = await service.submit_evidence(
            author_id=current_user.id,
            evidence_type="government_id",
            file_data=data,
            file_name=file.filename,
            content_type=file.content_type,
            db=db,
        )
        return EvidenceResponse.model_validate(evidence)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/my-evidence", response_model=list[EvidenceResponse])
async def list_my_evidence(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List author's submitted evidence."""
    from sqlalchemy import select
    from ....models.identity_evidence import AuthorIdentityEvidence
    result = await db.execute(
        select(AuthorIdentityEvidence)
        .where(AuthorIdentityEvidence.author_id == current_user.id)
        .order_by(AuthorIdentityEvidence.created_at.desc())
    )
    return [EvidenceResponse.model_validate(e) for e in result.scalars().all()]


# ---- Staff Review ----

@router.get("/staff/queue", response_model=list[StaffQueueItemResponse])
async def staff_evidence_queue(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List pending identity evidence for staff review."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail=error_detail("STAFF_REQUIRED"))
    service = get_identity_verification_service()
    evidence_list = await service.get_pending_evidence(db)
    return [StaffQueueItemResponse(id=e.id, author_id=e.author_id, author_pen_name=e.author.pen_name if e.author else "Unknown", evidence_type=e.evidence_type.value if hasattr(e.evidence_type, "value") else e.evidence_type, status=e.status.value if hasattr(e.status, "value") else e.status, url=e.url, has_file=e.encrypted_file is not None, notes=e.review_notes, created_at=e.created_at) for e in evidence_list]


@router.post("/staff/evidence/{evidence_id}/review", response_model=EvidenceResponse)
async def review_evidence(
    evidence_id: int,
    body: EvidenceReviewRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Staff reviews identity evidence."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail=error_detail("STAFF_REQUIRED"))
    service = get_identity_verification_service()
    try:
        evidence = await service.review_evidence(evidence_id, body.decision, current_user.id, body.notes, db)
        return EvidenceResponse.model_validate(evidence)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
