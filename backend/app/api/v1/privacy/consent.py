"""Consent records and data sharing disclosure endpoints."""

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....models.user import User
from ....models.privacy_ledger import (
    ConsentRecord,
    ConsentStatus,
    DataSharingLog,
)
from ..auth import get_current_user
from .common import (
    ConsentRecordResponse,
    ConsentRecordsListResponse,
    DataSharingListResponse,
    DataSharingRecordResponse,
    create_audit_log,
)

settings = get_settings()
logger = logging.getLogger(__name__)

router = APIRouter()

@router.get("/consent-records", response_model=ConsentRecordsListResponse)
async def get_my_consent_records(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get all consent records for the authenticated patron.

    Answers: "I never consented to this" — by providing a complete audit trail
    of when, how, and for what purpose consent was given or withdrawn.
    """
    result = await db.execute(
        select(ConsentRecord)
        .where(ConsentRecord.user_id == current_user.id)
        .order_by(ConsentRecord.created_at.desc())
    )
    records = result.scalars().all()

    return ConsentRecordsListResponse(
        records=[
            ConsentRecordResponse(
                id=r.id,
                consent_type=r.consent_type.value if hasattr(r.consent_type, 'value') else str(r.consent_type),
                status=r.status.value if hasattr(r.status, 'value') else str(r.status),
                method=r.method.value if hasattr(r.method, 'value') else str(r.method),
                policy_version=r.policy_version,
                details=r.details,
                expires_at=r.expires_at.isoformat() if r.expires_at else None,
                created_at=r.created_at.isoformat() if r.created_at else None,
            )
            for r in records
        ],
        total=len(records),
    )


@router.post("/consent-records/withdraw")
async def withdraw_consent(
    request: Request,
    consent_type: str = Body(..., description="The consent type to withdraw"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Withdraw a specific type of consent.

    Creates a new consent record with status WITHDRAWN and updates
    the related user settings accordingly.
    """
    # Validate consent_type
    try:
        ct = ConsentType(consent_type)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid consent type. Valid types: {[t.value for t in ConsentType]}"
        )

    # Record the withdrawal
    withdrawal = ConsentRecord(
        user_id=current_user.id,
        consent_type=ct,
        status=ConsentStatus.WITHDRAWN,
        method=ConsentMethod.WEB_FORM,
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("User-Agent", "")[:500],
        details={"action": "patron_initiated_withdrawal"},
    )
    db.add(withdrawal)

    # Apply setting changes based on consent type
    if ct == ConsentType.READING_HISTORY_TRACKING:
        current_user.track_reading_history = False
    elif ct == ConsentType.EMAIL_NOTIFICATIONS:
        current_user.notification_frequency = "never"
    elif ct == ConsentType.STAFF_ACCESS_TO_HISTORY:
        current_user.allow_staff_access_to_history = False

    await create_audit_log(
        db=db,
        action=AuditAction.PRIVACY_SETTING_CHANGED,
        target_user_id=current_user.id,
        details={
            "consent_type": ct.value,
            "new_status": "WITHDRAWN",
            "method": "web_form",
        },
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("User-Agent", "")[:500],
    )

    await db.commit()

    return {"message": f"Consent for {ct.value} has been withdrawn", "consent_type": ct.value}




@router.get("/data-sharing", response_model=DataSharingListResponse)
async def get_my_data_sharing_log(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get a complete log of every instance where the patron's data was shared
    with a third party.

    Answers: "Who have you shared my data with?" — including what data was shared,
    to whom, for what purpose, and the legal basis for sharing.
    """
    result = await db.execute(
        select(DataSharingLog)
        .where(DataSharingLog.user_id == current_user.id)
        .order_by(DataSharingLog.created_at.desc())
    )
    records = result.scalars().all()

    return DataSharingListResponse(
        records=[
            DataSharingRecordResponse(
                id=r.id,
                recipient_name=r.recipient_name,
                recipient_type=r.recipient_type,
                purpose=r.purpose.value if hasattr(r.purpose, 'value') else str(r.purpose),
                data_categories=r.data_categories if r.data_categories else [],
                legal_basis=r.legal_basis,
                patron_notified=r.patron_notified,
                patron_notified_at=r.patron_notified_at.isoformat() if r.patron_notified_at else None,
                notes=r.notes,
                created_at=r.created_at.isoformat() if r.created_at else None,
            )
            for r in records
        ],
        total=len(records),
    )


