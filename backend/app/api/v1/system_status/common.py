from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import and_, or_, select, desc
from sqlalchemy.ext.asyncio import AsyncSession
from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ..dependencies import require_staff, require_admin, get_current_user, get_optional_user
from ....models.system_status import *
from ....models.user import User
from app.core.datetime_utils import utc_now



from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import and_, or_, select, desc
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.shortcuts import get_or_404
from .dependencies import require_staff, require_admin, get_current_user, get_optional_user
from ...models.system_status import (
    AutoSaveEntry,
    IssueComponent,
    OfflineModeSession,
    PaperBackupProcedure,
    PaperBackupType,
    StaffNotificationType,
    StaffStatusNotification,
    SystemHealthMetrics,
    SystemStatus,
    SystemStatusLog,
)
from ...models.user import User
from app.core.datetime_utils import utc_now

router = APIRouter()


# ---------------------------------------------------------------------------
# Request/Response schemas
# ---------------------------------------------------------------------------

class ReportIssueRequest(BaseModel):
    status: SystemStatus
    title: str = Field(..., max_length=255)
    description: str
    component: Optional[IssueComponent] = None
    estimated_fix_time: Optional[datetime] = None
    is_scheduled: bool = False
    is_public: bool = True
    patron_message: Optional[str] = None
    technical_details: Optional[str] = None
    available_features: Optional[list] = None
    degraded_features: Optional[list] = None
    offline_alternatives: Optional[list] = None


class UpdateIssueRequest(BaseModel):
    status: Optional[SystemStatus] = None
    description: Optional[str] = None
    estimated_fix_time: Optional[datetime] = None
    patron_message: Optional[str] = None
    technical_details: Optional[str] = None
    available_features: Optional[list] = None
    degraded_features: Optional[list] = None


class ResolveIssueRequest(BaseModel):
    resolution_notes: str
    send_recovery_alert: bool = True


class AutoSaveRequest(BaseModel):
    context_type: str = Field(..., max_length=100)
    context_id: Optional[str] = Field(None, max_length=255)
    saved_data: dict


class PaperBackupRequest(BaseModel):
    backup_type: PaperBackupType
    title: str = Field(..., max_length=255)
    description: str
    instructions: str
    form_template: Optional[str] = None
    trigger_conditions: Optional[str] = None
    applicable_components: Optional[list] = None


# ---------------------------------------------------------------------------
# Public endpoints - anyone can check system status
# ---------------------------------------------------------------------------

