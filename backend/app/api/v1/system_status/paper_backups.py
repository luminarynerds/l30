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

router = APIRouter()

from .common import *

@router.get("/system-status/paper-backups", tags=["system-status"])
async def get_paper_backups(
    component: Optional[IssueComponent] = None,
    backup_type: Optional[PaperBackupType] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Get paper backup procedures (staff only).

    When technology fails, library service doesn't stop. These are
    the printable forms and manual procedures that keep things running.
    """
    query = select(PaperBackupProcedure).where(PaperBackupProcedure.is_active == True)

    if backup_type:
        query = query.where(PaperBackupProcedure.backup_type == backup_type)

    result = await db.execute(query.order_by(PaperBackupProcedure.backup_type))
    procedures = result.scalars().all()

    # Filter by component if specified
    if component:
        procedures = [
            p for p in procedures
            if p.applicable_components and component.value in p.applicable_components
        ]

    return {
        "procedures": [
            {
                "id": p.id,
                "backup_type": p.backup_type,
                "title": p.title,
                "description": p.description,
                "instructions": p.instructions,
                "form_template": p.form_template,
                "trigger_conditions": p.trigger_conditions,
                "applicable_components": p.applicable_components,
                "version": p.version,
                "last_reviewed_at": p.last_reviewed_at.isoformat() if p.last_reviewed_at else None,
            }
            for p in procedures
        ],
    }


@router.post("/system-status/paper-backups", tags=["system-status"])
async def create_paper_backup(
    request: PaperBackupRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Create a new paper backup procedure (admin only)."""
    procedure = PaperBackupProcedure(
        organization_id=getattr(current_user, 'organization_id', 1),
        backup_type=request.backup_type,
        title=request.title,
        description=request.description,
        instructions=request.instructions,
        form_template=request.form_template,
        trigger_conditions=request.trigger_conditions,
        applicable_components=request.applicable_components,
        reviewed_by_id=current_user.id,
        last_reviewed_at=utc_now(),
    )
    db.add(procedure)
    await db.commit()
    await db.refresh(procedure)

    return {
        "message": "Paper backup procedure created",
        "procedure": {
            "id": procedure.id,
            "backup_type": procedure.backup_type,
            "title": procedure.title,
        },
    }


@router.get("/system-status/paper-backups/{procedure_id}/print", tags=["system-status"])
async def get_printable_form(
    procedure_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Get a printable version of a paper backup form (staff only).

    Returns the form template ready for printing so staff can
    immediately switch to paper procedures during an outage.
    """
    procedure = await get_or_404(db, PaperBackupProcedure, procedure_id, "Procedure not found")

    return {
        "title": procedure.title,
        "instructions": procedure.instructions,
        "form_template": procedure.form_template,
        "backup_type": procedure.backup_type,
        "version": procedure.version,
        "print_date": utc_now().isoformat(),
    }


# ---------------------------------------------------------------------------
# Offline mode
# ---------------------------------------------------------------------------

