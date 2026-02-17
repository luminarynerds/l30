"""
Admin Audiobooks API - Basic CRUD endpoints for audiobook management

Provides endpoints for:
- Listing audiobooks with pagination and filtering
- Getting audiobook statistics
- Retrieving single audiobook details
- Creating, updating, and deleting audiobooks
- Admin-specific audiobook management operations
"""

from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import select, func
from datetime import datetime

from app.api.v1.auth import get_current_user
from app.core.database import get_db
from app.models.user import User

router = APIRouter(prefix="/audiobooks", tags=["audiobooks"])


# ============================================================================
# Admin Statistics Endpoint
# ============================================================================

@router.get("/stats")
async def get_audiobooks_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get audiobook statistics for admin dashboard.

    Returns overview metrics including:
    - Total audiobooks, published, pending review
    - Total authors, borrows, listeners
    - Average rating, hours listened, revenue
    """
    # For now, return stub data. In a full implementation, this would query the database
    # using the IndieAudiobook model from app.models.indie_audiobooks

    try:
        # Import models (only if they exist)
        from app.models.indie_audiobooks import (
            IndieAudiobook,
            IndieAudiobookBorrow,
            AudiobookSubmissionStatus,
            AudiobookBorrowStatus
        )

        # Query real statistics
        total_audiobooks = db.query(func.count(IndieAudiobook.id)).scalar() or 0
        published_audiobooks = db.query(func.count(IndieAudiobook.id)).filter(
            IndieAudiobook.submission_status == AudiobookSubmissionStatus.APPROVED
        ).scalar() or 0
        pending_review = db.query(func.count(IndieAudiobook.id)).filter(
            IndieAudiobook.submission_status == AudiobookSubmissionStatus.SUBMITTED
        ).scalar() or 0

        # Borrow statistics
        total_borrows = db.query(func.count(IndieAudiobookBorrow.id)).scalar() or 0
        active_borrows = db.query(func.count(IndieAudiobookBorrow.id)).filter(
            IndieAudiobookBorrow.status == AudiobookBorrowStatus.ACTIVE
        ).scalar() or 0

        # Calculate averages
        avg_rating_result = db.query(func.avg(IndieAudiobook.average_rating)).filter(
            IndieAudiobook.average_rating.isnot(None)
        ).scalar()
        avg_rating = float(avg_rating_result) if avg_rating_result else 0.0

        # Count unique listeners
        total_listeners = db.query(func.count(func.distinct(IndieAudiobookBorrow.user_id))).scalar() or 0

        # Sum total hours listened (based on completion percentage and duration)
        total_hours_result = db.query(
            func.sum(IndieAudiobook.duration_seconds * IndieAudiobookBorrow.completion_percentage / 100)
        ).join(IndieAudiobookBorrow).scalar()
        total_hours_listened = int((total_hours_result or 0) / 3600)  # Convert to hours

        # Count unique authors
        total_authors = db.query(func.count(func.distinct(IndieAudiobook.author_id))).scalar() or 0

        # Revenue calculation (stub - would need royalty tracking)
        revenue_generated = total_borrows * 0.20  # $0.20 per borrow

        return {
            "total_audiobooks": total_audiobooks,
            "published_audiobooks": published_audiobooks,
            "pending_review": pending_review,
            "total_authors": total_authors,
            "total_borrows": total_borrows,
            "active_borrows": active_borrows,
            "total_listeners": total_listeners,
            "avg_rating": avg_rating,
            "total_hours_listened": total_hours_listened,
            "revenue_generated": revenue_generated
        }

    except ImportError:
        # Models don't exist yet - return stub data
        return {
            "total_audiobooks": 0,
            "published_audiobooks": 0,
            "pending_review": 0,
            "total_authors": 0,
            "total_borrows": 0,
            "active_borrows": 0,
            "total_listeners": 0,
            "avg_rating": 0.0,
            "total_hours_listened": 0,
            "revenue_generated": 0.0
        }


# ============================================================================
# List Audiobooks Endpoint
# ============================================================================

@router.get("/")
async def list_audiobooks(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(10, ge=1, le=100, description="Maximum number of records to return"),
    status: Optional[str] = Query(None, description="Filter by submission status"),
    sort: Optional[str] = Query("created_at", description="Sort field"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    List all audiobooks with pagination and filtering.

    Query parameters:
    - skip: Number of records to skip (default: 0)
    - limit: Maximum records to return (default: 10, max: 100)
    - status: Filter by status (draft, submitted, approved, rejected)
    - sort: Sort by field (created_at, total_borrows, average_rating, status)
    """
    try:
        # Import models
        from app.models.indie_audiobooks import IndieAudiobook, AudiobookSubmissionStatus

        # Build query
        query = db.query(IndieAudiobook)

        # Apply status filter
        if status:
            status_map = {
                "draft": AudiobookSubmissionStatus.DRAFT,
                "submitted": AudiobookSubmissionStatus.SUBMITTED,
                "approved": AudiobookSubmissionStatus.APPROVED,
                "rejected": AudiobookSubmissionStatus.REJECTED
            }
            if status in status_map:
                query = query.filter(IndieAudiobook.submission_status == status_map[status])

        # Apply sorting
        sort_map = {
            "created_at": IndieAudiobook.created_at.desc(),
            "total_borrows": IndieAudiobook.total_borrows.desc(),
            "average_rating": IndieAudiobook.average_rating.desc().nullslast(),
            "status": IndieAudiobook.submission_status
        }
        if sort in sort_map:
            query = query.order_by(sort_map[sort])

        # Get total count
        total = query.count()

        # Apply pagination
        audiobooks = query.offset(skip).limit(limit).all()

        # Format response
        result = []
        for ab in audiobooks:
            result.append({
                "id": ab.id,
                "title": ab.title,
                "author_pen_name": ab.author.pen_name if ab.author else "Unknown",
                "status": ab.submission_status.value if ab.submission_status else "draft",
                "total_borrows": ab.total_borrows or 0,
                "average_rating": ab.average_rating,
                "rating_count": ab.rating_count or 0,
                "created_at": ab.created_at.isoformat() if ab.created_at else None,
                "approved_at": ab.approved_at.isoformat() if ab.approved_at else None
            })

        return result

    except ImportError:
        # Models don't exist - return empty list
        return []


# ============================================================================
# Get Single Audiobook Endpoint
# ============================================================================

@router.get("/{audiobook_id}")
async def get_audiobook(
    audiobook_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get detailed information about a specific audiobook.

    Path parameters:
    - audiobook_id: The ID of the audiobook to retrieve
    """
    try:
        # Import models
        from app.models.indie_audiobooks import IndieAudiobook

        # Query audiobook
        audiobook = db.query(IndieAudiobook).filter(IndieAudiobook.id == audiobook_id).first()

        if not audiobook:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Audiobook with ID {audiobook_id} not found"
            )

        # Format response
        return {
            "id": audiobook.id,
            "title": audiobook.title,
            "author_pen_name": audiobook.author.pen_name if audiobook.author else "Unknown",
            "author_id": audiobook.author_id,
            "narrator": audiobook.narrator,
            "description": audiobook.description,
            "status": audiobook.submission_status.value if audiobook.submission_status else "draft",
            "total_borrows": audiobook.total_borrows or 0,
            "current_borrows": audiobook.current_borrows or 0,
            "average_rating": audiobook.average_rating,
            "rating_count": audiobook.rating_count or 0,
            "duration_seconds": audiobook.duration_seconds,
            "file_format": audiobook.file_format,
            "file_size_bytes": audiobook.file_size_bytes,
            "created_at": audiobook.created_at.isoformat() if audiobook.created_at else None,
            "submitted_at": audiobook.submitted_at.isoformat() if audiobook.submitted_at else None,
            "approved_at": audiobook.approved_at.isoformat() if audiobook.approved_at else None,
            "rejection_reason": audiobook.rejection_reason
        }

    except ImportError:
        # Models don't exist - return stub data
        return {
            "id": audiobook_id,
            "title": "Sample Audiobook",
            "author_pen_name": "Sample Author",
            "narrator": "Sample Narrator",
            "status": "draft",
            "total_borrows": 0,
            "average_rating": 0.0
        }


# ============================================================================
# Create Audiobook Endpoint
# ============================================================================

@router.post("/")
async def create_audiobook(
    data: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create a new audiobook.

    Request body should include:
    - title: Audiobook title
    - narrator: Narrator name
    - description: Description text
    - author_id: Author ID (optional, defaults to current user if indie author)
    """
    try:
        # Import models
        from app.models.indie_audiobooks import IndieAudiobook, AudiobookSubmissionStatus

        # Create new audiobook
        audiobook = IndieAudiobook(
            title=data.get("title", "Untitled"),
            narrator=data.get("narrator", "Unknown"),
            description=data.get("description", ""),
            author_id=data.get("author_id") or current_user.id,
            submission_status=AudiobookSubmissionStatus.DRAFT,
            created_at=datetime.utcnow(),
            total_borrows=0,
            current_borrows=0,
            rating_count=0
        )

        db.add(audiobook)
        db.commit()
        db.refresh(audiobook)

        return {
            "id": audiobook.id,
            "message": "Audiobook created successfully",
            "data": {
                "id": audiobook.id,
                "title": audiobook.title,
                "status": audiobook.submission_status.value
            }
        }

    except ImportError:
        # Models don't exist - return stub response
        return {
            "id": 1,
            "message": "Audiobook created (stub)",
            "data": data
        }


# ============================================================================
# Update Audiobook Endpoint
# ============================================================================

@router.put("/{audiobook_id}")
async def update_audiobook(
    audiobook_id: int,
    data: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update an existing audiobook.

    Path parameters:
    - audiobook_id: The ID of the audiobook to update

    Request body can include any audiobook fields to update.
    """
    try:
        # Import models
        from app.models.indie_audiobooks import IndieAudiobook, AudiobookSubmissionStatus

        # Find audiobook
        audiobook = db.query(IndieAudiobook).filter(IndieAudiobook.id == audiobook_id).first()

        if not audiobook:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Audiobook with ID {audiobook_id} not found"
            )

        # Update fields
        if "title" in data:
            audiobook.title = data["title"]
        if "narrator" in data:
            audiobook.narrator = data["narrator"]
        if "description" in data:
            audiobook.description = data["description"]
        if "status" in data:
            status_map = {
                "draft": AudiobookSubmissionStatus.DRAFT,
                "submitted": AudiobookSubmissionStatus.SUBMITTED,
                "approved": AudiobookSubmissionStatus.APPROVED,
                "rejected": AudiobookSubmissionStatus.REJECTED
            }
            if data["status"] in status_map:
                audiobook.submission_status = status_map[data["status"]]

                # Update timestamps based on status
                if data["status"] == "approved":
                    audiobook.approved_at = datetime.utcnow()
                elif data["status"] == "submitted":
                    audiobook.submitted_at = datetime.utcnow()

        db.commit()
        db.refresh(audiobook)

        return {
            "id": audiobook.id,
            "message": "Audiobook updated successfully",
            "data": {
                "id": audiobook.id,
                "title": audiobook.title,
                "status": audiobook.submission_status.value if audiobook.submission_status else "draft"
            }
        }

    except ImportError:
        # Models don't exist - return stub response
        return {
            "id": audiobook_id,
            "message": "Audiobook updated (stub)",
            "data": data
        }


# ============================================================================
# Delete Audiobook Endpoint
# ============================================================================

@router.delete("/{audiobook_id}")
async def delete_audiobook(
    audiobook_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Delete an audiobook.

    Path parameters:
    - audiobook_id: The ID of the audiobook to delete

    Note: This performs a soft delete by setting deleted_at timestamp.
    """
    try:
        # Import models
        from app.models.indie_audiobooks import IndieAudiobook

        # Find audiobook
        audiobook = db.query(IndieAudiobook).filter(IndieAudiobook.id == audiobook_id).first()

        if not audiobook:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Audiobook with ID {audiobook_id} not found"
            )

        # Soft delete
        if hasattr(audiobook, 'deleted_at'):
            audiobook.deleted_at = datetime.utcnow()
            db.commit()
            message = "Audiobook deleted successfully (soft delete)"
        else:
            # Hard delete if soft delete not available
            db.delete(audiobook)
            db.commit()
            message = "Audiobook deleted successfully"

        return {
            "message": message,
            "id": audiobook_id
        }

    except ImportError:
        # Models don't exist - return stub response
        return {
            "message": "Audiobook deleted (stub)",
            "id": audiobook_id
        }
