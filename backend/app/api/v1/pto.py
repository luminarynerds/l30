"""
PTO Management API endpoints

Routes:
- GET /pto/balance - Get user's PTO balance
- GET /pto/reminders - Get PTO reminders
- POST /pto/requests - Create PTO request
- GET /pto/requests - List PTO requests
- GET /pto/requests/{id} - Get specific request
- PUT /pto/requests/{id} - Update request
- POST /pto/requests/{id}/approve - Approve request
- POST /pto/requests/{id}/deny - Deny request
- GET /pto/upcoming - Get upcoming approved PTO
- POST /pto/requests/{id}/celebrate - Create vacation celebration
- GET /pto/requests/{id}/delegation - Get delegation info
- GET /pto/requests/{id}/inbox-return - Get gradual inbox return schedule
"""

from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.auth import get_current_user
from app.models.user import User
from app.models.pto import PTOType, PTORequestStatus
from app.services.pto_service import PTOService
from app.schemas.pto import (
    PTORequestCreate, PTORequestUpdate, PTORequestResponse,
    PTOBalanceResponse, PTOApprovalRequest, PTOReminderResponse,
    PTOVacationCelebrationResponse, PTODelegationResponse,
    PTOInboxReturnResponse,
)

router = APIRouter(prefix="/pto", tags=["pto"])


@router.post("/requests", response_model=PTORequestResponse)
def create_pto_request(
    request_data: PTORequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new PTO request"""
    try:
        pto_request = PTOService.create_pto_request(
            db=db,
            user_id=current_user.id,
            start_date=request_data.start_date,
            end_date=request_data.end_date,
            pto_type=request_data.pto_type,
            reason=request_data.reason,
            coverage_notes=request_data.coverage_notes,
            delegation_notes=request_data.delegation_notes,
            auto_delegate=request_data.auto_delegate,
            gradual_return_enabled=request_data.gradual_return_enabled,
        )
        return pto_request
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/balance", response_model=List[PTOBalanceResponse])
def get_pto_balance(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get current PTO balance for user"""
    from app.models.pto import PTOBalance
    balances = db.query(PTOBalance).filter(PTOBalance.user_id == current_user.id).all()
    return balances


@router.get("/reminders", response_model=List[PTOReminderResponse])
def get_pto_reminders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    unread_only: bool = Query(False),
):
    """Get PTO reminders for user"""
    from app.models.pto import PTOReminder
    query = db.query(PTOReminder).filter(PTOReminder.user_id == current_user.id)

    if unread_only:
        query = query.filter(PTOReminder.read_at.is_(None))

    return query.order_by(PTOReminder.sent_at.desc()).all()


@router.get("/requests", response_model=List[PTORequestResponse])
def list_pto_requests(
    status: Optional[PTORequestStatus] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List PTO requests for current user"""
    query = db.query(PTORequest).filter(PTORequest.user_id == current_user.id)

    if status:
        query = query.filter(PTORequest.status == status)

    return query.order_by(PTORequest.start_date.desc()).all()


@router.get("/requests/{request_id}", response_model=PTORequestResponse)
def get_pto_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific PTO request"""
    from app.models.pto import PTORequest
    request = db.query(PTORequest).filter(PTORequest.id == request_id).first()

    if not request:
        raise HTTPException(status_code=404, detail="PTO request not found")

    if request.user_id != current_user.id and request.coverage_manager_assigned != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this request")

    return request


@router.put("/requests/{request_id}", response_model=PTORequestResponse)
def update_pto_request(
    request_id: int,
    request_data: PTORequestUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a PTO request (only if draft/submitted)"""
    from app.models.pto import PTORequest
    request = db.query(PTORequest).filter(PTORequest.id == request_id).first()

    if not request:
        raise HTTPException(status_code=404, detail="PTO request not found")

    if request.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to update this request")

    if request.status not in [PTORequestStatus.DRAFT, PTORequestStatus.SUBMITTED]:
        raise HTTPException(status_code=400, detail="Cannot update approved or denied requests")

    # Update fields
    if request_data.start_date:
        request.start_date = request_data.start_date
    if request_data.end_date:
        request.end_date = request_data.end_date
    if request_data.reason is not None:
        request.reason = request_data.reason
    if request_data.delegation_notes is not None:
        request.delegation_notes = request_data.delegation_notes
    if request_data.auto_delegate is not None:
        request.auto_delegate = request_data.auto_delegate

    db.commit()
    db.refresh(request)
    return request


@router.post("/requests/{request_id}/approve", response_model=PTORequestResponse)
def approve_pto_request(
    request_id: int,
    approval_data: PTOApprovalRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Approve a PTO request (manager only)"""
    from app.models.pto import PTORequest
    request = db.query(PTORequest).filter(PTORequest.id == request_id).first()

    if not request:
        raise HTTPException(status_code=404, detail="PTO request not found")

    # Check if current user is manager/has approval rights
    if not hasattr(current_user, "is_manager") or not current_user.is_manager:
        raise HTTPException(status_code=403, detail="Not authorized to approve PTO requests")

    try:
        approved_request = PTOService.approve_pto_request(
            db=db,
            request_id=request_id,
            approver_id=current_user.id,
            coverage_assessment=approval_data.coverage_assessment,
            notes=approval_data.notes,
        )
        # Create celebration
        PTOService.create_vacation_celebration(db, request_id)

        return approved_request
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/requests/{request_id}/deny", response_model=PTORequestResponse)
def deny_pto_request(
    request_id: int,
    denial_data: PTOApprovalRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Deny a PTO request with reason (manager only)"""
    from app.models.pto import PTORequest
    request = db.query(PTORequest).filter(PTORequest.id == request_id).first()

    if not request:
        raise HTTPException(status_code=404, detail="PTO request not found")

    if not hasattr(current_user, "is_manager") or not current_user.is_manager:
        raise HTTPException(status_code=403, detail="Not authorized to deny PTO requests")

    try:
        denied_request = PTOService.deny_pto_request(
            db=db,
            request_id=request_id,
            approver_id=current_user.id,
            denial_reason=denial_data.notes or "Not provided",
            notes=denial_data.coverage_assessment,
        )
        return denied_request
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/upcoming", response_model=List[PTORequestResponse])
def get_upcoming_pto(
    days_ahead: int = Query(30),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get upcoming approved PTO for team coordination"""
    return PTOService.get_upcoming_pto(db, days_ahead)


@router.post("/requests/{request_id}/celebrate", response_model=PTOVacationCelebrationResponse)
def celebrate_vacation(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create vacation celebration message"""
    from app.models.pto import PTOVacationCelebration
    existing = db.query(PTOVacationCelebration).filter(
        PTOVacationCelebration.pto_request_id == request_id
    ).first()

    if existing:
        return existing

    try:
        celebration = PTOService.create_vacation_celebration(db, request_id)
        return celebration
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/requests/{request_id}/delegation", response_model=PTODelegationResponse)
def get_delegation_info(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get delegation information for coverage while away"""
    from app.models.pto import PTORequest
    request = db.query(PTORequest).filter(PTORequest.id == request_id).first()

    if not request:
        raise HTTPException(status_code=404, detail="PTO request not found")

    if request.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    return PTOService.get_delegation_handoff(db, request_id)


@router.get("/requests/{request_id}/inbox-return", response_model=PTOInboxReturnResponse)
def get_inbox_return_schedule(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get gradual inbox return schedule"""
    from app.models.pto import PTORequest
    request = db.query(PTORequest).filter(PTORequest.id == request_id).first()

    if not request:
        raise HTTPException(status_code=404, detail="PTO request not found")

    if request.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    return PTOService.get_gradual_inbox_return_schedule(db, request_id)


# Import models
from app.models.pto import PTORequest
