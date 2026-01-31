"""Board document management endpoints."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.board import BoardDocument
from ....models.user import User
from ....schemas.board import (BoardDocumentCreate, BoardDocumentResponse,
                               BoardDocumentUpdate)
from ..auth import get_current_user

router = APIRouter()


# ============ Public Endpoints ============


@router.get("/documents", response_model=List[BoardDocumentResponse])
async def get_public_documents(
    document_type: Optional[str] = None,
    limit: int = Query(50, le=100),
    db: AsyncSession = Depends(get_db),
):
    """Get public board documents."""
    query = select(BoardDocument).where(
        and_(BoardDocument.is_public == True, BoardDocument.status == "published")
    )
    if document_type:
        query = query.where(BoardDocument.document_type == document_type)
    query = query.order_by(BoardDocument.published_date.desc()).limit(limit)

    result = await db.execute(query)
    return result.scalars().all()


# ============ Authenticated Endpoints (Board Members/Staff) ============


@router.post("/documents", response_model=BoardDocumentResponse)
async def upload_document(
    document: BoardDocumentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upload a board document (staff/admin)."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    db_doc = BoardDocument(
        **document.model_dump(), status="draft", created_by_id=current_user.id
    )
    db.add(db_doc)
    await db.commit()
    await db.refresh(db_doc)
    return db_doc


@router.post("/documents/{document_id}/publish")
async def publish_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Publish a document (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await db.execute(
        select(BoardDocument).where(BoardDocument.id == document_id)
    )
    db_doc = result.scalar_one_or_none()
    if not db_doc:
        raise HTTPException(status_code=404, detail="Document not found")

    db_doc.status = "published"
    db_doc.published_date = datetime.now(timezone.utc)
    db_doc.published_by_id = current_user.id
    db_doc.updated_at = datetime.now(timezone.utc)
    await db.commit()
    return {"message": "Document published"}


@router.delete("/documents/{document_id}")
async def delete_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a document (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await db.execute(
        select(BoardDocument).where(BoardDocument.id == document_id)
    )
    db_doc = result.scalar_one_or_none()
    if not db_doc:
        raise HTTPException(status_code=404, detail="Document not found")

    await db.delete(db_doc)
    await db.commit()
    return {"message": "Document deleted"}


@router.post("/documents/{document_id}/archive")
async def archive_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Archive a document (admin only)."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    result = await db.execute(
        select(BoardDocument).where(BoardDocument.id == document_id)
    )
    db_doc = result.scalar_one_or_none()
    if not db_doc:
        raise HTTPException(status_code=404, detail="Document not found")

    db_doc.status = "archived"
    db_doc.is_public = False
    db_doc.updated_at = datetime.now(timezone.utc)
    await db.commit()
    return {"message": "Document archived"}
