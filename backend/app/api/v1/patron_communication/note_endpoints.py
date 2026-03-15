"""
Patron Communication API Endpoints

Staff-only endpoints for managing:
- Patron notes (internal staff notes)
- Patron messages (email/SMS communication history)
"""
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.patron_communication import (
    MessageChannel,
    MessageType,
    NoteCategory,
    NotePriority,
    PatronMessage,
    PatronNote,
    NoteAudit,
    NoteTemplate,
    PatronPreference,
)
from ....models.user import User, UserRole
from ..dependencies import require_staff


router = APIRouter()



@router.get("/{patron_id}/notes", response_model=PatronNoteListResponse)
async def get_patron_notes(
    patron_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    category: Optional[NoteCategory] = None,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get all notes for a patron.

    Staff only - notes are internal and not visible to patrons.
    """
    # Verify patron exists
    await get_or_404(db, User, patron_id, "Patron not found")

    # Build query
    query = select(PatronNote).where(
        and_(PatronNote.patron_id == patron_id, PatronNote.is_deleted == False)
    )

    if category:
        query = query.where(PatronNote.category == category)

    # Get total count
    count_result = await db.execute(
        select(PatronNote.id).where(
            and_(PatronNote.patron_id == patron_id, PatronNote.is_deleted == False)
        )
    )
    total = len(count_result.all())

    # Get notes with pagination
    query = query.order_by(PatronNote.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    notes = result.scalars().all()

    # Fetch author names
    author_ids = [n.author_id for n in notes if n.author_id]
    authors = {}
    if author_ids:
        author_result = await db.execute(
            select(User).where(User.id.in_(author_ids))
        )
        for author in author_result.scalars().all():
            authors[author.id] = f"{author.first_name} {author.last_name}"

    return PatronNoteListResponse(
        notes=[
            PatronNoteResponse(
                id=note.id,
                patron_id=note.patron_id,
                author_id=note.author_id,
                author_name=authors.get(note.author_id) if note.author_id else None,
                category=note.category.value,
                content=note.content,
                priority=note.priority.value,
                is_branch_shared=note.is_branch_shared,
                visible_to_branch_ids=note.visible_to_branch_ids,
                created_at=note.created_at,
                updated_at=note.updated_at,
            )
            for note in notes
        ],
        total=total,
    )


@router.post("/{patron_id}/notes", response_model=PatronNoteResponse, status_code=201)
async def create_patron_note(
    patron_id: int,
    note_in: PatronNoteCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Create a new note for a patron.

    Staff only - notes are internal and not visible to patrons.
    """
    # Verify patron exists
    await get_or_404(db, User, patron_id, "Patron not found")

    # If using a template, prepend template content
    content = note_in.content
    if note_in.template_id:
        template_result = await db.execute(
            select(NoteTemplate).where(
                and_(NoteTemplate.id == note_in.template_id, NoteTemplate.is_active == True)
            )
        )
        template = template_result.scalar_one_or_none()
        if template:
            # Update template usage stats
            template.usage_count = (template.usage_count or 0) + 1
            template.last_used_at = datetime.now(timezone.utc)
            db.add(template)

    # Create note
    note = PatronNote(
        patron_id=patron_id,
        author_id=staff_user.id,
        category=note_in.category,
        content=content,
        priority=note_in.priority,
        is_branch_shared=note_in.is_branch_shared,
        visible_to_branch_ids=note_in.visible_to_branch_ids,
    )
    db.add(note)
    await db.commit()
    await db.refresh(note)

    # Create audit entry
    audit = NoteAudit(
        note_id=note.id,
        action="created",
        changed_by_id=staff_user.id,
        new_content=note.content,
        new_category=note.category.value,
        new_priority=note.priority.value,
    )
    db.add(audit)
    await db.commit()

    return PatronNoteResponse(
        id=note.id,
        patron_id=note.patron_id,
        author_id=note.author_id,
        author_name=f"{staff_user.first_name} {staff_user.last_name}",
        category=note.category.value,
        content=note.content,
        priority=note.priority.value,
        is_branch_shared=note.is_branch_shared,
        visible_to_branch_ids=note.visible_to_branch_ids,
        created_at=note.created_at,
        updated_at=note.updated_at,
    )


@router.put("/{patron_id}/notes/{note_id}", response_model=PatronNoteResponse)
async def update_patron_note(
    patron_id: int,
    note_id: int,
    note_in: PatronNoteUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Update an existing patron note.

    Staff only - only the author or admin can edit notes.
    """
    # Get note
    result = await db.execute(
        select(PatronNote).where(
            and_(
                PatronNote.id == note_id,
                PatronNote.patron_id == patron_id,
                PatronNote.is_deleted == False,
            )
        )
    )
    note = result.scalar_one_or_none()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    # Check if user can edit (author or admin)
    if note.author_id != staff_user.id and staff_user.role not in [
        UserRole.ADMIN,
        UserRole.SUPER_ADMIN,
    ]:
        raise HTTPException(
            status_code=403, detail="Only the author or an admin can edit this note"
        )

    # Track changes for audit
    previous_content = note.content
    previous_category = note.category.value if note.category else None
    previous_priority = note.priority.value if note.priority else None

    # Update fields
    if note_in.content is not None:
        note.content = note_in.content
    if note_in.category is not None:
        note.category = note_in.category
    if note_in.priority is not None:
        note.priority = note_in.priority
    if note_in.is_branch_shared is not None:
        note.is_branch_shared = note_in.is_branch_shared
    if note_in.visible_to_branch_ids is not None:
        note.visible_to_branch_ids = note_in.visible_to_branch_ids

    await db.commit()
    await db.refresh(note)

    # Create audit entry
    audit = NoteAudit(
        note_id=note.id,
        action="updated",
        changed_by_id=staff_user.id,
        previous_content=previous_content,
        new_content=note.content,
        previous_category=previous_category,
        new_category=note.category.value,
        previous_priority=previous_priority,
        new_priority=note.priority.value,
        change_reason=note_in.change_reason,
    )
    db.add(audit)
    await db.commit()

    # Get author name
    author_name = None
    if note.author_id:
        author_result = await db.execute(
            select(User).where(User.id == note.author_id)
        )
        author = author_result.scalar_one_or_none()
        if author:
            author_name = f"{author.first_name} {author.last_name}"

    return PatronNoteResponse(
        id=note.id,
        patron_id=note.patron_id,
        author_id=note.author_id,
        author_name=author_name,
        category=note.category.value,
        content=note.content,
        priority=note.priority.value,
        is_branch_shared=note.is_branch_shared,
        visible_to_branch_ids=note.visible_to_branch_ids,
        created_at=note.created_at,
        updated_at=note.updated_at,
    )


@router.delete("/{patron_id}/notes/{note_id}", status_code=204)
async def delete_patron_note(
    patron_id: int,
    note_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Delete a patron note (soft delete).

    Staff only - only the author or admin can delete notes.
    """
    # Get note
    result = await db.execute(
        select(PatronNote).where(
            and_(
                PatronNote.id == note_id,
                PatronNote.patron_id == patron_id,
                PatronNote.is_deleted == False,
            )
        )
    )
    note = result.scalar_one_or_none()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    # Check if user can delete (author or admin)
    if note.author_id != staff_user.id and staff_user.role not in [
        UserRole.ADMIN,
        UserRole.SUPER_ADMIN,
    ]:
        raise HTTPException(
            status_code=403, detail="Only the author or an admin can delete this note"
        )

    # Soft delete
    note.is_deleted = True
    note.deleted_at = datetime.now(timezone.utc)
    note.deleted_by_id = staff_user.id

    await db.commit()

    # Create audit entry
    audit = NoteAudit(
        note_id=note.id,
        action="deleted",
        changed_by_id=staff_user.id,
    )
    db.add(audit)
    await db.commit()

    return None


@router.get("/{patron_id}/notes/{note_id}/audit")
async def get_note_audit_trail(
    patron_id: int,
    note_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get audit trail for a specific note.

    Shows all changes made to the note (created, updated, deleted).
    """
    # Verify note exists
    note_result = await db.execute(
        select(PatronNote).where(
            and_(
                PatronNote.id == note_id,
                PatronNote.patron_id == patron_id,
            )
        )
    )
    note = note_result.scalar_one_or_none()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    # Get audit entries
    query = select(NoteAudit).where(NoteAudit.note_id == note_id)
    count_result = await db.execute(select(NoteAudit.id).where(NoteAudit.note_id == note_id))
    total = len(count_result.all())

    query = query.order_by(NoteAudit.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    audits = result.scalars().all()

    # Fetch changed_by names
    changed_by_ids = [a.changed_by_id for a in audits if a.changed_by_id]
    changed_by_map = {}
    if changed_by_ids:
        user_result = await db.execute(
            select(User).where(User.id.in_(changed_by_ids))
        )
        for user in user_result.scalars().all():
            changed_by_map[user.id] = f"{user.first_name} {user.last_name}"

    return {
        "audits": [
            NoteAuditResponse(
                id=audit.id,
                note_id=audit.note_id,
                action=audit.action,
                changed_by_id=audit.changed_by_id,
                changed_by_name=changed_by_map.get(audit.changed_by_id),
                previous_content=audit.previous_content,
                new_content=audit.new_content,
                previous_priority=audit.previous_priority,
                new_priority=audit.new_priority,
                previous_category=audit.previous_category,
                new_category=audit.new_category,
                change_reason=audit.change_reason,
                created_at=audit.created_at,
            )
            for audit in audits
        ],
        "total": total,
    }


