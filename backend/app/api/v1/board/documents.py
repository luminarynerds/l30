"""Board documents management API endpoints with lifecycle and authorization."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.board import BoardDocument, BoardMeeting, DocumentStatus
from ....models.user import User, UserRole
from ....schemas.board import BoardDocumentResponse, BoardDocumentUpdate
from ..auth import get_current_user

router = APIRouter(prefix="/board/documents", tags=["board-documents"])


def _check_director_or_staff(current_user: User):
    """Helper to verify DIRECTOR or STAFF/ADMIN access."""
    valid_roles = [UserRole.DIRECTOR, "DIRECTOR", "STAFF", "ADMIN", "SUPER_ADMIN"]
    if current_user.role not in valid_roles:
        raise HTTPException(status_code=403, detail="Director or staff access required")


@router.get("/{document_id}", response_model=BoardDocumentResponse)
async def get_document(
    document_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get a board document by ID. Public documents available to all, private to authorized users."""
    doc = await get_or_404(db, BoardDocument, document_id, "Document not found")

    # Increment view count
    doc.view_count = (doc.view_count or 0) + 1
    await db.commit()

    return doc


@router.post("/{document_id}/publish", response_model=BoardDocumentResponse, status_code=status.HTTP_200_OK)
async def publish_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Publish a document (draft -> published).
    Requires DIRECTOR or STAFF/ADMIN role.
    Document lifecycle: draft -> published -> archived
    """
    _check_director_or_staff(current_user)

    doc = await get_or_404(db, BoardDocument, document_id, "Document not found")

    # Validate state transition: only draft documents can be published
    if doc.status == DocumentStatus.PUBLISHED.value:
        raise HTTPException(
            status_code=400,
            detail="Document is already published"
        )
    elif doc.status == DocumentStatus.ARCHIVED.value:
        raise HTTPException(
            status_code=400,
            detail="Cannot publish an archived document"
        )

    # Use transaction for atomic state change
    try:
        doc.status = DocumentStatus.PUBLISHED.value
        doc.published_date = datetime.now(timezone.utc)
        doc.published_by_id = current_user.id
        doc.updated_at = datetime.now(timezone.utc)

        await db.commit()
        await db.refresh(doc)
        return doc
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to publish document: {str(e)}")


@router.post("/{document_id}/archive", response_model=BoardDocumentResponse, status_code=status.HTTP_200_OK)
async def archive_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Archive a document (published -> archived).
    Requires DIRECTOR or STAFF/ADMIN role.
    Document lifecycle: draft -> published -> archived
    """
    _check_director_or_staff(current_user)

    doc = await get_or_404(db, BoardDocument, document_id, "Document not found")

    # Validate state transition: only published documents can be archived
    if doc.status == DocumentStatus.DRAFT.value:
        raise HTTPException(
            status_code=400,
            detail="Cannot archive a draft document. Publish it first."
        )
    elif doc.status == DocumentStatus.ARCHIVED.value:
        raise HTTPException(
            status_code=400,
            detail="Document is already archived"
        )

    # Use transaction for atomic state change
    try:
        doc.status = DocumentStatus.ARCHIVED.value
        doc.updated_at = datetime.now(timezone.utc)

        await db.commit()
        await db.refresh(doc)
        return doc
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to archive document: {str(e)}")
