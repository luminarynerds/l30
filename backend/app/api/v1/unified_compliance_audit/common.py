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


# ============================================================================

class ComplianceRequirementCreate(BaseModel):
    regulation_type: str
    regulation_citation: Optional[str] = None
    regulation_url: Optional[str] = None
    requirement_code: str
    requirement_title: str
    requirement_description: str
    applies_to_minors: bool = False
    implementation_description: Optional[str] = None
    verification_method: Optional[str] = None
    verification_frequency_days: int = 90
    risk_if_non_compliant: Optional[str] = None
    penalty_description: Optional[str] = None
    state_code: Optional[str] = None
    notes: Optional[str] = None


class ComplianceRequirementUpdate(BaseModel):
    status: Optional[str] = None
    implementation_description: Optional[str] = None
    implementation_date: Optional[date] = None
    verification_method: Optional[str] = None
    verification_frequency_days: Optional[int] = None
    risk_if_non_compliant: Optional[str] = None
    notes: Optional[str] = None
    is_active: Optional[bool] = None


class ViolationUpdate(BaseModel):
    status: Optional[str] = None
    assigned_to_id: Optional[int] = None
    remediation_plan: Optional[str] = None
    remediation_deadline: Optional[date] = None
    remediation_notes: Optional[str] = None
    root_cause: Optional[str] = None


class IncidentCreate(BaseModel):
    category: str
    severity: str
    title: str
    description: str
    discovery_date: Optional[datetime] = None
    affected_systems: List[str] = []
    affected_data_types: List[str] = []
    affected_records_count: int = 0
    affected_individuals_count: int = 0
    involves_minors: bool = False
    regulations_implicated: List[str] = []


class IncidentStatusUpdate(BaseModel):
    status: str
    notes: Optional[str] = None


class RetentionRuleCreate(BaseModel):
    rule_name: str
    rule_description: Optional[str] = None
    data_category: str
    target_table: str
    target_conditions: dict = {}
    retention_days: int
    retention_basis: Optional[str] = None
    expiry_action: str
    regulation_type: Optional[str] = None
    regulation_citation: Optional[str] = None
    state_code: Optional[str] = None
    execution_frequency_hours: int = 24
    notes: Optional[str] = None


class ReportGenerateRequest(BaseModel):
    report_type: str
    period_start: date
    period_end: date


class PaginatedResponse(BaseModel):
    total: int
    page: int
    page_size: int
    total_pages: int


