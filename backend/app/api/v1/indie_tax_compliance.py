"""
Indie Author Tax Compliance API Endpoints

Provides endpoints for:
- Tax ID verification and W-9 form management
- 1099-NEC reporting
- Backup withholding status
- Compliance documentation
"""

import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User, UserRole
from ...services.tax_compliance_service import TaxComplianceService
from ...services.indie_royalty_service_enhanced import EnhancedRoyaltyCalculationService
from ..v1.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie", tags=["indie-tax-compliance"])


# ============================================================================
# Tax ID Verification Endpoints
# ============================================================================

@router.post("/tax/verify-tax-id", response_model=dict)
async def verify_tax_id(
    tax_id_type: str,  # 'ssn', 'ein', 'itin', 'foreign'
    tax_id: str,
    verification_method: str,  # 'manual', 'stripe', 'third_party'
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Verify and record author's tax ID.

    SECURITY NOTE: Never log or transmit plain tax ID. Only hashed values stored.

    Requires:
    - SSN for US individuals
    - EIN for US businesses
    - ITIN for non-resident aliens
    - Foreign ID for international authors
    """
    from ...models.indie_author import IndieAuthor

    # Check if user is an indie author
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()

    if not author:
        raise HTTPException(
            status_code=404,
            detail="You are not registered as an indie author"
        )

    if tax_id_type not in ['ssn', 'ein', 'itin', 'foreign']:
        raise HTTPException(
            status_code=400,
            detail="Invalid tax ID type"
        )

    success, message = await TaxComplianceService.record_tax_id_verification(
        author_id=author.id,
        tax_id_type=tax_id_type,
        tax_id=tax_id,
        verification_method=verification_method,
        db=db
    )

    if not success:
        raise HTTPException(status_code=400, detail=message)

    return {
        "success": True,
        "message": message,
        "tax_id_type": tax_id_type,
        "verified_at": datetime.now(timezone.utc).isoformat()
    }


@router.post("/tax/sign-w9", response_model=dict)
async def sign_w9_form(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Record W-9 form signing for tax compliance.

    W-9 is required for US individuals and businesses receiving payments.
    Valid for 3 years from signing date.
    """
    from ...models.indie_author import IndieAuthor

    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()

    if not author:
        raise HTTPException(
            status_code=404,
            detail="You are not registered as an indie author"
        )

    if not author.tax_id_verified_at:
        raise HTTPException(
            status_code=400,
            detail="Tax ID must be verified before signing W-9"
        )

    success, message = await TaxComplianceService.record_w9_signing(
        author_id=author.id,
        signature_data={
            "signed_by": current_user.email,
            "signed_at": datetime.now(timezone.utc).isoformat(),
            "ip_address": current_user.last_ip if hasattr(current_user, 'last_ip') else None
        },
        db=db
    )

    if not success:
        raise HTTPException(status_code=400, detail=message)

    return {
        "success": True,
        "message": message,
        "w9_valid_until": (datetime.now(timezone.utc) + timedelta(days=365*3)).date().isoformat()
    }


# ============================================================================
# Compliance Status Endpoints
# ============================================================================

@router.get("/tax/compliance-status", response_model=dict)
async def get_compliance_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get current tax compliance status for the author.

    Returns:
    - Tax ID verification status
    - W-9 form status
    - Backup withholding requirements
    - 1099-NEC threshold status
    """
    from ...models.indie_author import IndieAuthor

    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()

    if not author:
        raise HTTPException(
            status_code=404,
            detail="You are not registered as an indie author"
        )

    # Check backup withholding
    withholding_required, withholding_reason = await TaxComplianceService.check_backup_withholding_required(
        author.id, db
    )

    # Check 1099 status
    current_year = datetime.now().year
    should_file_1099, ytd_earned = await TaxComplianceService.check_1099_threshold(
        author.id, current_year, db
    )

    return {
        "author_id": author.id,
        "tax_compliance": {
            "tax_id_verified": author.tax_id_verified_at is not None,
            "tax_id_type": author.tax_id_type,
            "tax_id_verified_date": author.tax_id_verified_at.isoformat() if author.tax_id_verified_at else None,
            "w9_signed": author.w9_signed_at is not None,
            "w9_signed_date": author.w9_signed_at.isoformat() if author.w9_signed_at else None,
            "w9_expires": author.w9_valid_until.isoformat() if author.w9_valid_until else None,
            "w9_is_valid": author.w9_valid_until > datetime.now(timezone.utc) if author.w9_valid_until else False,
        },
        "withholding": {
            "backup_withholding_required": withholding_required,
            "reason": withholding_reason,
            "withholding_rate": 0.26 if withholding_required else 0.0,
        },
        "1099_reporting": {
            "tax_year": current_year,
            "ytd_earned": float(ytd_earned),
            "should_file_1099": should_file_1099,
            "threshold": 600.00,
            "days_until_threshold": max(0, int((600 - float(ytd_earned)) / 0.15)) if ytd_earned < 600 else 0,
        },
        "compliance_complete": (
            author.tax_id_verified_at is not None and
            author.w9_signed_at is not None and
            (author.w9_valid_until is None or author.w9_valid_until > datetime.now(timezone.utc))
        )
    }


@router.get("/tax/1099-status", response_model=dict)
async def get_1099_status(
    tax_year: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get 1099-NEC reporting status for specified tax year.
    """
    from ...models.indie_author import IndieAuthor

    if tax_year is None:
        tax_year = datetime.now().year

    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()

    if not author:
        raise HTTPException(
            status_code=404,
            detail="You are not registered as an indie author"
        )

    should_file, total = await TaxComplianceService.check_1099_threshold(
        author.id, tax_year, db
    )

    return {
        "tax_year": tax_year,
        "author_id": author.id,
        "total_earned": float(total),
        "threshold": 600.00,
        "should_file_1099": should_file,
        "message": f"${float(total):.2f} earned in {tax_year}" + (
            f" - 1099-NEC will be filed" if should_file else f" - Below $600 threshold"
        )
    }


# ============================================================================
# Admin 1099-NEC Reporting Endpoints
# ============================================================================

@router.get("/admin/1099-report", response_model=dict)
async def generate_1099_report(
    tax_year: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Generate 1099-NEC report for all authors exceeding $600 threshold.

    Admin only - requires STAFF role.
    """
    if current_user.role != UserRole.STAFF:
        raise HTTPException(
            status_code=403,
            detail="Only staff can generate 1099 reports"
        )

    report = await TaxComplianceService.generate_1099_report(tax_year, db)

    if "error" in report:
        raise HTTPException(status_code=500, detail=report["error"])

    return {
        "success": True,
        "data": report,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "generated_by": current_user.id
    }


# ============================================================================
# Admin Withholding Management
# ============================================================================

@router.post("/admin/backup-withholding/enable", response_model=dict)
async def enable_backup_withholding(
    author_id: int,
    reason: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Manually enable backup withholding for an author (admin).
    """
    if current_user.role != UserRole.STAFF:
        raise HTTPException(
            status_code=403,
            detail="Only staff can manage withholding"
        )

    from ...models.indie_author import IndieAuthor

    author = await db.get(IndieAuthor, author_id)
    if not author:
        raise HTTPException(status_code=404, detail="Author not found")

    author.is_backup_withholding_applicable = True
    await db.commit()

    logger.info(
        f"Backup withholding enabled for author {author_id} by staff {current_user.id}: {reason}"
    )

    return {
        "success": True,
        "message": f"Backup withholding enabled for author {author_id}",
        "reason": reason
    }


@router.post("/admin/backup-withholding/disable", response_model=dict)
async def disable_backup_withholding(
    author_id: int,
    reason: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Manually disable backup withholding for an author (admin).
    """
    if current_user.role != UserRole.STAFF:
        raise HTTPException(
            status_code=403,
            detail="Only staff can manage withholding"
        )

    from ...models.indie_author import IndieAuthor

    author = await db.get(IndieAuthor, author_id)
    if not author:
        raise HTTPException(status_code=404, detail="Author not found")

    author.is_backup_withholding_applicable = False
    await db.commit()

    logger.info(
        f"Backup withholding disabled for author {author_id} by staff {current_user.id}: {reason}"
    )

    return {
        "success": True,
        "message": f"Backup withholding disabled for author {author_id}",
        "reason": reason
    }
