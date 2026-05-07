# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Compliance Tracking API Endpoints

Provides REST API for managing all compliance tracking features.
"""
from datetime import date, datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_

from ...core.database import get_db
from .dependencies import require_staff, require_admin
from ...models.user import User
from ...models.compliance_tracking import (
    ADACompliance, CIPACompliance, COPPACompliance, PCICompliance,
    StateLibraryRequirement, InsurancePolicy, LiabilityIncident,
    SafetyInspection, StaffCertification, PolicyReview, AuditReadinessChecklist,
    ComplianceDeadlineAlert
)
from ...services.compliance_service import ComplianceService

router = APIRouter(prefix="/compliance", tags=["compliance"])


# ============================================================================
# Dashboard and Overview Endpoints
# ============================================================================

@router.get("/dashboard")
async def get_compliance_dashboard(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """
    Get comprehensive compliance dashboard overview.

    Returns high-level status of all compliance items and upcoming deadlines.
    Requires staff access.
    """
    dashboard = await ComplianceService.get_compliance_dashboard(
        db=db,
        organization_id=(current_user.home_library_system_id or 1)
    )
    return {
        "status": "success",
        "data": dashboard
    }


@router.get("/alerts")
async def get_compliance_alerts(
    current_user: User = Depends(require_staff),
    skip: int = Query(0, ge=0),
    limit: int = Query(10, le=100),
    alert_type: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    """
    Get compliance deadline alerts.

    Optionally filter by alert type. Returns paginated results.
    """
    query = select(ComplianceDeadlineAlert).where(
        ComplianceDeadlineAlert.organization_id == (current_user.home_library_system_id or 1)
    )

    if alert_type:
        query = query.where(ComplianceDeadlineAlert.alert_type == alert_type)

    # Get total count
    count_result = await db.execute(
        select(func.count(ComplianceDeadlineAlert.id)).where(
            ComplianceDeadlineAlert.organization_id == (current_user.home_library_system_id or 1)
        )
    )
    total = count_result.scalar()

    # Get paginated results
    result = await db.execute(
        query.order_by(ComplianceDeadlineAlert.deadline_date).offset(skip).limit(limit)
    )
    alerts = result.scalars().all()

    return {
        "status": "success",
        "data": {
            "items": alerts,
            "total": total,
            "skip": skip,
            "limit": limit
        }
    }


# ============================================================================
# ADA Compliance Endpoints
# ============================================================================

@router.get("/ada")
async def get_ada_compliance(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get current ADA accessibility compliance status."""
    result = await db.execute(
        select(ADACompliance).where(ADACompliance.organization_id == (current_user.home_library_system_id or 1))
    )
    ada = result.scalar_one_or_none()

    if not ada:
        return {
            "status": "success",
            "data": None,
            "message": "No ADA compliance record found"
        }

    return {
        "status": "success",
        "data": ada
    }


@router.put("/ada")
async def update_ada_compliance(
    data: dict,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Update ADA accessibility compliance status."""
    result = await db.execute(
        select(ADACompliance).where(ADACompliance.organization_id == (current_user.home_library_system_id or 1))
    )
    ada = result.scalar_one_or_none()

    if not ada:
        ada = ADACompliance(organization_id=(current_user.home_library_system_id or 1))
        db.add(ada)

    # Update fields
    for key, value in data.items():
        if hasattr(ada, key):
            setattr(ada, key, value)

    await db.commit()
    await db.refresh(ada)

    return {
        "status": "success",
        "data": ada,
        "message": "ADA compliance updated"
    }


# ============================================================================
# CIPA Compliance Endpoints
# ============================================================================

@router.get("/cipa")
async def get_cipa_compliance(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get current CIPA compliance status."""
    result = await db.execute(
        select(CIPACompliance).where(CIPACompliance.organization_id == (current_user.home_library_system_id or 1))
    )
    cipa = result.scalar_one_or_none()

    if not cipa:
        return {
            "status": "success",
            "data": None,
            "message": "No CIPA compliance record found"
        }

    return {
        "status": "success",
        "data": cipa
    }


@router.put("/cipa")
async def update_cipa_compliance(
    data: dict,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Update CIPA compliance status."""
    result = await db.execute(
        select(CIPACompliance).where(CIPACompliance.organization_id == (current_user.home_library_system_id or 1))
    )
    cipa = result.scalar_one_or_none()

    if not cipa:
        cipa = CIPACompliance(organization_id=(current_user.home_library_system_id or 1))
        db.add(cipa)

    for key, value in data.items():
        if hasattr(cipa, key):
            setattr(cipa, key, value)

    await db.commit()
    await db.refresh(cipa)

    return {
        "status": "success",
        "data": cipa,
        "message": "CIPA compliance updated"
    }


# ============================================================================
# COPPA Compliance Endpoints
# ============================================================================

@router.get("/coppa")
async def get_coppa_compliance(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get current COPPA compliance status."""
    result = await db.execute(
        select(COPPACompliance).where(COPPACompliance.organization_id == (current_user.home_library_system_id or 1))
    )
    coppa = result.scalar_one_or_none()

    if not coppa:
        return {
            "status": "success",
            "data": None,
            "message": "No COPPA compliance record found"
        }

    return {
        "status": "success",
        "data": coppa
    }


@router.put("/coppa")
async def update_coppa_compliance(
    data: dict,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Update COPPA compliance status."""
    result = await db.execute(
        select(COPPACompliance).where(COPPACompliance.organization_id == (current_user.home_library_system_id or 1))
    )
    coppa = result.scalar_one_or_none()

    if not coppa:
        coppa = COPPACompliance(organization_id=(current_user.home_library_system_id or 1))
        db.add(coppa)

    for key, value in data.items():
        if hasattr(coppa, key):
            setattr(coppa, key, value)

    await db.commit()
    await db.refresh(coppa)

    return {
        "status": "success",
        "data": coppa,
        "message": "COPPA compliance updated"
    }


# ============================================================================
# PCI Compliance Endpoints
# ============================================================================

@router.get("/pci")
async def get_pci_compliance(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get current PCI DSS compliance status."""
    result = await db.execute(
        select(PCICompliance).where(PCICompliance.organization_id == (current_user.home_library_system_id or 1))
    )
    pci = result.scalar_one_or_none()

    if not pci:
        return {
            "status": "success",
            "data": None,
            "message": "No PCI compliance record found"
        }

    return {
        "status": "success",
        "data": pci
    }


@router.put("/pci")
async def update_pci_compliance(
    data: dict,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Update PCI DSS compliance status."""
    result = await db.execute(
        select(PCICompliance).where(PCICompliance.organization_id == (current_user.home_library_system_id or 1))
    )
    pci = result.scalar_one_or_none()

    if not pci:
        pci = PCICompliance(organization_id=(current_user.home_library_system_id or 1))
        db.add(pci)

    for key, value in data.items():
        if hasattr(pci, key):
            setattr(pci, key, value)

    await db.commit()
    await db.refresh(pci)

    return {
        "status": "success",
        "data": pci,
        "message": "PCI compliance updated"
    }


# ============================================================================
# Insurance Policy Endpoints
# ============================================================================

@router.get("/insurance")
async def list_insurance_policies(
    current_user: User = Depends(require_staff),
    skip: int = Query(0, ge=0),
    limit: int = Query(10, le=100),
    db: AsyncSession = Depends(get_db)
):
    """Get list of insurance policies."""
    query = select(InsurancePolicy).where(
        InsurancePolicy.organization_id == (current_user.home_library_system_id or 1)
    )

    count_result = await db.execute(
        select(func.count(InsurancePolicy.id)).where(
            InsurancePolicy.organization_id == (current_user.home_library_system_id or 1)
        )
    )
    total = count_result.scalar()

    result = await db.execute(
        query.order_by(InsurancePolicy.expiration_date).offset(skip).limit(limit)
    )
    policies = result.scalars().all()

    return {
        "status": "success",
        "data": {
            "items": policies,
            "total": total,
            "skip": skip,
            "limit": limit
        }
    }


@router.post("/insurance")
async def create_insurance_policy(
    data: dict,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Create a new insurance policy."""
    policy = InsurancePolicy(
        organization_id=(current_user.home_library_system_id or 1),
        **data
    )
    db.add(policy)
    await db.commit()
    await db.refresh(policy)

    return {
        "status": "success",
        "data": policy,
        "message": "Insurance policy created"
    }


@router.get("/insurance/{policy_id}")
async def get_insurance_policy(
    policy_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get specific insurance policy."""
    result = await db.execute(
        select(InsurancePolicy).where(
            and_(
                InsurancePolicy.id == policy_id,
                InsurancePolicy.organization_id == (current_user.home_library_system_id or 1)
            )
        )
    )
    policy = result.scalar_one_or_none()

    if not policy:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Insurance policy not found"
        )

    return {
        "status": "success",
        "data": policy
    }


@router.put("/insurance/{policy_id}")
async def update_insurance_policy(
    policy_id: int,
    data: dict,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Update insurance policy."""
    from sqlalchemy import select, and_

    result = await db.execute(
        select(InsurancePolicy).where(
            and_(
                InsurancePolicy.id == policy_id,
                InsurancePolicy.organization_id == (current_user.home_library_system_id or 1)
            )
        )
    )
    policy = result.scalar_one_or_none()

    if not policy:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Insurance policy not found"
        )

    for key, value in data.items():
        if hasattr(policy, key):
            setattr(policy, key, value)

    await db.commit()
    await db.refresh(policy)

    return {
        "status": "success",
        "data": policy,
        "message": "Insurance policy updated"
    }


# ============================================================================
# Safety Inspection Endpoints
# ============================================================================

@router.get("/inspections")
async def list_safety_inspections(
    current_user: User = Depends(require_staff),
    skip: int = Query(0, ge=0),
    limit: int = Query(10, le=100),
    db: AsyncSession = Depends(get_db)
):
    """Get list of safety inspections."""
    query = select(SafetyInspection).where(
        SafetyInspection.organization_id == (current_user.home_library_system_id or 1)
    )

    count_result = await db.execute(
        select(func.count(SafetyInspection.id)).where(
            SafetyInspection.organization_id == (current_user.home_library_system_id or 1)
        )
    )
    total = count_result.scalar()

    result = await db.execute(
        query.order_by(SafetyInspection.next_inspection_due).offset(skip).limit(limit)
    )
    inspections = result.scalars().all()

    return {
        "status": "success",
        "data": {
            "items": inspections,
            "total": total,
            "skip": skip,
            "limit": limit
        }
    }


@router.post("/inspections")
async def create_safety_inspection(
    data: dict,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Create a new safety inspection."""
    inspection = SafetyInspection(
        organization_id=(current_user.home_library_system_id or 1),
        **data
    )
    db.add(inspection)
    await db.commit()
    await db.refresh(inspection)

    return {
        "status": "success",
        "data": inspection,
        "message": "Safety inspection created"
    }


# ============================================================================
# Staff Certification Endpoints
# ============================================================================

@router.get("/certifications")
async def list_staff_certifications(
    current_user: User = Depends(require_staff),
    skip: int = Query(0, ge=0),
    limit: int = Query(10, le=100),
    user_id: Optional[int] = None,
    db: AsyncSession = Depends(get_db)
):
    """Get list of staff certifications."""
    query = select(StaffCertification).where(
        StaffCertification.organization_id == (current_user.home_library_system_id or 1)
    )

    if user_id:
        query = query.where(StaffCertification.user_id == user_id)

    count_result = await db.execute(
        select(func.count(StaffCertification.id)).where(
            StaffCertification.organization_id == (current_user.home_library_system_id or 1)
        )
    )
    total = count_result.scalar()

    result = await db.execute(
        query.order_by(StaffCertification.expiration_date).offset(skip).limit(limit)
    )
    certs = result.scalars().all()

    return {
        "status": "success",
        "data": {
            "items": certs,
            "total": total,
            "skip": skip,
            "limit": limit
        }
    }


@router.post("/certifications")
async def create_staff_certification(
    data: dict,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Create a new staff certification record."""
    cert = StaffCertification(
        organization_id=(current_user.home_library_system_id or 1),
        **data
    )
    db.add(cert)
    await db.commit()
    await db.refresh(cert)

    # Update renewal date if applicable
    if cert.renewal_frequency_months:
        await ComplianceService.update_certification_renewal_date(db, cert.id)

    return {
        "status": "success",
        "data": cert,
        "message": "Staff certification created"
    }


@router.get("/certifications/expiring-soon")
async def get_expiring_certifications(
    days_until: int = Query(30, ge=1, le=365),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get staff certifications expiring within specified days."""
    certs = await ComplianceService.check_staff_certifications_expiring(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
        days_until=days_until
    )

    return {
        "status": "success",
        "data": {
            "items": certs,
            "total": len(certs),
            "days_until": days_until
        }
    }


# ============================================================================
# Policy Review Endpoints
# ============================================================================

@router.get("/policies")
async def list_policy_reviews(
    current_user: User = Depends(require_staff),
    skip: int = Query(0, ge=0),
    limit: int = Query(10, le=100),
    db: AsyncSession = Depends(get_db)
):
    """Get list of policies requiring review."""
    query = select(PolicyReview).where(
        PolicyReview.organization_id == (current_user.home_library_system_id or 1)
    )

    count_result = await db.execute(
        select(func.count(PolicyReview.id)).where(
            PolicyReview.organization_id == (current_user.home_library_system_id or 1)
        )
    )
    total = count_result.scalar()

    result = await db.execute(
        query.order_by(PolicyReview.next_review_due).offset(skip).limit(limit)
    )
    policies = result.scalars().all()

    return {
        "status": "success",
        "data": {
            "items": policies,
            "total": total,
            "skip": skip,
            "limit": limit
        }
    }


@router.post("/policies")
async def create_policy_review(
    data: dict,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Create a new policy review schedule."""
    policy = PolicyReview(
        organization_id=(current_user.home_library_system_id or 1),
        **data
    )
    db.add(policy)
    await db.commit()
    await db.refresh(policy)

    return {
        "status": "success",
        "data": policy,
        "message": "Policy review created"
    }


# ============================================================================
# Audit Readiness Endpoints
# ============================================================================

@router.get("/audit/{audit_type}")
async def get_audit_checklist(
    audit_type: str,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Get audit readiness checklist for a specific audit type."""
    checklist = await ComplianceService.get_audit_readiness_summary(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
        audit_type=audit_type
    )

    if not checklist:
        return {
            "status": "success",
            "data": None,
            "message": "No audit checklist found for this type"
        }

    return {
        "status": "success",
        "data": checklist
    }


@router.post("/audit")
async def create_audit_checklist(
    data: dict,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Create a new audit readiness checklist."""
    checklist = AuditReadinessChecklist(
        organization_id=(current_user.home_library_system_id or 1),
        checklist_created_date=date.today(),
        checklist_last_updated_date=date.today(),
        **data
    )
    db.add(checklist)
    await db.commit()
    await db.refresh(checklist)

    return {
        "status": "success",
        "data": checklist,
        "message": "Audit checklist created"
    }


@router.put("/audit/{checklist_id}/item/{item_id}")
async def update_audit_item(
    checklist_id: int,
    item_id: str,
    status: str,
    notes: Optional[str] = None,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Update status of an audit checklist item."""
    checklist = await ComplianceService.update_audit_checklist_item(
        db=db,
        checklist_id=checklist_id,
        item_id=item_id,
        status=status,
        notes=notes
    )

    return {
        "status": "success",
        "data": checklist,
        "message": "Audit item updated"
    }


# ============================================================================
# Liability Incident Endpoints
# ============================================================================

@router.get("/incidents")
async def list_incidents(
    current_user: User = Depends(require_staff),
    skip: int = Query(0, ge=0),
    limit: int = Query(10, le=100),
    db: AsyncSession = Depends(get_db)
):
    """Get list of liability incidents."""
    query = select(LiabilityIncident).where(
        LiabilityIncident.organization_id == (current_user.home_library_system_id or 1)
    )

    count_result = await db.execute(
        select(func.count(LiabilityIncident.id)).where(
            LiabilityIncident.organization_id == (current_user.home_library_system_id or 1)
        )
    )
    total = count_result.scalar()

    result = await db.execute(
        query.order_by(LiabilityIncident.incident_date.desc()).offset(skip).limit(limit)
    )
    incidents = result.scalars().all()

    return {
        "status": "success",
        "data": {
            "items": incidents,
            "total": total,
            "skip": skip,
            "limit": limit
        }
    }


@router.post("/incidents")
async def create_liability_incident(
    data: dict,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db)
):
    """Create a new liability incident record."""
    incident = await ComplianceService.create_liability_incident(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
        **data
    )

    return {
        "status": "success",
        "data": incident,
        "message": "Liability incident recorded"
    }
