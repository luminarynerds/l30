import logging
from datetime import date, datetime, time, timedelta, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import and_, desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.database import get_db
from ....core.pagination_config import PaginationDefaults
from ....models.unified_compliance_audit import *
from ....models.user import User, UserRole
from ....services.unified_compliance_service import UnifiedComplianceService
from ..dependencies import require_admin, require_staff

logger = logging.getLogger(__name__)
router = APIRouter()

from .common import *

# ============================================================================

@router.get("/retention-rules")
async def list_retention_rules(
    is_active: bool = Query(True),
    data_category: Optional[str] = Query(None),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List data retention policy rules."""
    query = select(RetentionPolicyRule).where(
        and_(
            RetentionPolicyRule.organization_id == (current_user.home_library_system_id or 1),
            RetentionPolicyRule.is_active == is_active,
        )
    )
    if data_category:
        query = query.where(RetentionPolicyRule.data_category == data_category)

    result = await db.execute(query.order_by(RetentionPolicyRule.rule_name))
    rules = result.scalars().all()

    items = [
        {
            "id": r.id,
            "rule_name": r.rule_name,
            "rule_description": r.rule_description,
            "data_category": r.data_category.value,
            "target_table": r.target_table,
            "retention_days": r.retention_days,
            "retention_basis": r.retention_basis,
            "expiry_action": r.expiry_action.value,
            "regulation_type": r.regulation_type.value if r.regulation_type else None,
            "regulation_citation": r.regulation_citation,
            "state_code": r.state_code,
            "is_active": r.is_active,
            "last_executed_at": r.last_executed_at.isoformat() if r.last_executed_at else None,
            "next_execution_at": r.next_execution_at.isoformat() if r.next_execution_at else None,
            "execution_frequency_hours": r.execution_frequency_hours,
        }
        for r in rules
    ]

    return {"status": "success", "data": {"items": items, "total": len(items)}}


@router.post("/retention-rules")
async def create_retention_rule(
    data: RetentionRuleCreate,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Create a new data retention policy rule."""
    rule = RetentionPolicyRule(
        organization_id=(current_user.home_library_system_id or 1),
        rule_name=data.rule_name,
        rule_description=data.rule_description,
        data_category=DataCategory(data.data_category),
        target_table=data.target_table,
        target_conditions=data.target_conditions,
        retention_days=data.retention_days,
        retention_basis=data.retention_basis,
        expiry_action=RetentionAction(data.expiry_action),
        regulation_type=RegulationType(data.regulation_type) if data.regulation_type else None,
        regulation_citation=data.regulation_citation,
        state_code=data.state_code,
        execution_frequency_hours=data.execution_frequency_hours,
        approved_by_id=current_user.id,
        approved_at=datetime.now(timezone.utc),
        notes=data.notes,
    )
    db.add(rule)

    await UnifiedComplianceService.create_audit_entry(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
        actor_id=current_user.id,
        actor_role=current_user.role.value,
        actor_email=current_user.email,
        action="retention_rule_created",
        action_category="retention_management",
        resource_type="retention_policy_rule",
        resource_description=data.rule_name,
    )

    await db.commit()
    await db.refresh(rule)
    return {"status": "success", "data": {"id": rule.id}, "message": "Retention rule created"}


@router.post("/retention-rules/enforce")
async def enforce_retention_policies(
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Execute all due retention policies."""
    result = await UnifiedComplianceService.enforce_retention_policies(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
    )

    await UnifiedComplianceService.create_audit_entry(
        db=db,
        organization_id=(current_user.home_library_system_id or 1),
        actor_id=current_user.id,
        actor_role=current_user.role.value,
        actor_email=current_user.email,
        action="retention_enforcement_executed",
        action_category="retention_management",
        resource_type="retention_enforcement",
        resource_description=f"Executed {result['rules_executed']} rules",
    )

    await db.commit()
    return {"status": "success", "data": result}


