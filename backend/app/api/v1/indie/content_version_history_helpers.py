"""
Indie Content Management - Consolidated Author & Ebook Management

Unified endpoints for:
- Author registration and profile management
- Author dashboard and statistics
- Ebook creation and metadata management
- File upload and validation
- Submission workflow
- Lending configuration
- Version history management
- Ebook deletion

This module consolidates indie_authors.py and indie_ebooks.py
for better code organization and reduced duplication.
"""
import logging
from datetime import datetime, timezone
from typing import Optional
from io import BytesIO

from fastapi import APIRouter, Depends, HTTPException, Request, Query, UploadFile, File, BackgroundTasks, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....core.rate_limit import limiter
from ....models.user import User
from ....models.indie_author import (
    IndieAuthor, IndieEbook, IndieEbookVersion,
    AuthorVerificationStatus, EbookSubmissionStatus
)
from ....schemas.indie_author import (
    IndieAuthorCreate, IndieAuthorUpdate, IndieAuthorResponse,
    AuthorDashboardStats,
    IndieEbookCreate, IndieEbookUpdate, IndieEbookResponse,
    IndieEbookLendingConfig, FileUploadResponse, AuthorEbookSummary,
    IndieEbookVersionResponse, IndieEbookVersionListResponse,
    IndieEbookRevertRequest, IndieEbookRevertResponse,
    IndieEbookDeleteRequest, IndieEbookDeleteResponse, FileCleanupDetail
)
from ..auth import get_current_user
from ....services.indie_ebook_service import get_file_service
from ....services.metislib_client import get_metislib_client
from ....services.metislib_errors import (
    MetisLibError, MetisLibUnavailable, MetisLibNotFound, MetisLibValidationError
)
from ....utils.patron_hash import generate_patron_hash
from ....services.virus_scanner import get_virus_scanner, ScanResult
from ....core.file_validation import validate_file_type, validate_file_size
from .._core.indie_common import (
    get_author_profile, get_author_ebook, check_duplicate_title,
    log_author_action, log_ebook_action
)

logger = logging.getLogger(__name__)


router = APIRouter()


async def create_version_record(
    ebook: IndieEbook,
    changed_fields: list[str],
    user_id: int,
    db: AsyncSession,
    change_reason: Optional[str] = None
) -> IndieEbookVersion:
    """
    Create a version history record before applying changes to an ebook.

    Args:
        ebook: The ebook being modified
        changed_fields: List of field names that are being changed
        user_id: ID of the user making the change
        db: Database session
        change_reason: Optional description of why the change was made

    Returns:
        The created version record
    """
    result = await db.execute(
        select(func.coalesce(func.max(IndieEbookVersion.version_number), 0))
        .where(IndieEbookVersion.ebook_id == ebook.id)
    )
    current_max_version = result.scalar()
    next_version = current_max_version + 1

    snapshot = {}
    for field in IndieEbookVersion.VERSIONED_FIELDS:
        value = getattr(ebook, field, None)
        if hasattr(value, 'value'):
            value = value.value
        snapshot[field] = value

    version = IndieEbookVersion(
        ebook_id=ebook.id,
        version_number=next_version,
        snapshot=snapshot,
        changed_fields=changed_fields,
        changed_by_id=user_id,
        change_reason=change_reason
    )

    db.add(version)
    return version


async def get_latest_version_number(ebook_id: int, db: AsyncSession) -> int:
    """Get the latest version number for an ebook, or 0 if no versions exist."""
    result = await db.execute(
        select(func.coalesce(func.max(IndieEbookVersion.version_number), 0))
        .where(IndieEbookVersion.ebook_id == ebook_id)
    )
    return result.scalar()


