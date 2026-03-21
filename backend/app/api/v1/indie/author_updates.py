"""
Author Updates (mini-blog) API.
Authors create updates, patrons react, staff moderates.
Trust-level gating for auto-approval is config-driven.
"""
import logging
from datetime import datetime, timezone as tz

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, delete, and_, or_
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....models.user import User
from ....models.indie_author import IndieAuthor, IndieEbook
from ....models.indie_engagement import (
    AuthorUpdate, AuthorUpdateType, UpdateReaction, PatronAuthorFollow,
)
from ....models.event import Event
from ....schemas.author_updates import (
    AuthorUpdateCreate,
    AuthorUpdateEdit,
    AuthorUpdateResponse,
    AuthorBrief,
    UpdateTypeBrief,
    LinkedEbookBrief,
    LinkedEventBrief,
    UpdateTypeCreate,
    UpdateTypeEdit,
    UpdateTypeResponse,
    StaffRejectRequest,
)
from ....services.indie_platform_settings_service import get_setting
from ..auth import get_current_user, get_optional_user
from ..dependencies import require_staff
from .error_codes import error_detail

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/updates", tags=["indie-author-updates"])


# ============================================================================
# Helpers
# ============================================================================

async def _require_verified_author(user: User, db: AsyncSession) -> IndieAuthor:
    """Get the current user's indie author record, or 403."""
    result = await db.execute(
        select(IndieAuthor).where(
            IndieAuthor.user_id == user.id,
            IndieAuthor.verification_status == "verified",
        )
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=error_detail("VERIFIED_AUTHOR_REQUIRED"),
        )
    return author


def _build_update_response(
    upd: AuthorUpdate,
    reaction_count: int = 0,
    user_reacted: bool = False,
) -> AuthorUpdateResponse:
    """Build an AuthorUpdateResponse from an AuthorUpdate ORM object."""
    author_brief = AuthorBrief(
        id=upd.author.id,
        pen_name=upd.author.pen_name,
        profile_image_url=upd.author.profile_image_url,
    )
    type_brief = UpdateTypeBrief(
        slug=upd.update_type.slug,
        label=upd.update_type.label,
        icon=upd.update_type.icon,
    )
    linked_ebook = None
    if upd.linked_ebook:
        linked_ebook = LinkedEbookBrief(
            id=upd.linked_ebook.id,
            title=upd.linked_ebook.title,
            cover_url=upd.linked_ebook.cover_url,
        )
    linked_event = None
    if upd.linked_event:
        linked_event = LinkedEventBrief(
            id=upd.linked_event.id,
            title=upd.linked_event.title,
            start_time=upd.linked_event.start_time,
        )

    return AuthorUpdateResponse(
        id=upd.id,
        author=author_brief,
        update_type=type_brief,
        title=upd.title,
        body=upd.body,
        image_url=upd.image_url,
        linked_ebook=linked_ebook,
        linked_event=linked_event,
        is_draft=upd.is_draft,
        staff_approved=upd.staff_approved,
        rejection_note=upd.rejection_note,
        published_at=upd.published_at,
        created_at=upd.created_at,
        updated_at=upd.updated_at,
        reaction_count=reaction_count,
        user_reacted=user_reacted,
    )


async def _load_update_with_relations(update_id: int, db: AsyncSession) -> AuthorUpdate | None:
    """Load an AuthorUpdate with all needed relationships."""
    result = await db.execute(
        select(AuthorUpdate)
        .options(
            selectinload(AuthorUpdate.author),
            selectinload(AuthorUpdate.update_type),
            selectinload(AuthorUpdate.linked_ebook),
            selectinload(AuthorUpdate.linked_event),
        )
        .where(AuthorUpdate.id == update_id)
    )
    return result.scalar_one_or_none()


async def _get_reaction_count(update_id: int, db: AsyncSession) -> int:
    result = await db.execute(
        select(func.count(UpdateReaction.id)).where(UpdateReaction.update_id == update_id)
    )
    return result.scalar() or 0


async def _user_has_reacted(update_id: int, user_id: int | None, db: AsyncSession) -> bool:
    if not user_id:
        return False
    result = await db.execute(
        select(UpdateReaction.id).where(
            UpdateReaction.update_id == update_id,
            UpdateReaction.patron_id == user_id,
        )
    )
    return result.scalar_one_or_none() is not None


# ============================================================================
# Author endpoints
# ============================================================================

@router.post("/", response_model=AuthorUpdateResponse, status_code=status.HTTP_201_CREATED)
async def create_update(
    body: AuthorUpdateCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create an update draft."""
    author = await _require_verified_author(current_user, db)

    # Validate update type
    type_result = await db.execute(
        select(AuthorUpdateType).where(
            AuthorUpdateType.id == body.update_type_id,
            AuthorUpdateType.is_active == True,
        )
    )
    update_type = type_result.scalar_one_or_none()
    if not update_type:
        raise HTTPException(status_code=400, detail=error_detail("INVALID_UPDATE_TYPE"))

    # Validate body length
    if len(body.body) > update_type.max_body_length:
        raise HTTPException(
            status_code=400,
            detail=f"Body exceeds max length of {update_type.max_body_length} characters",
        )

    # Validate linked ebook belongs to this author
    if body.linked_ebook_id:
        ebook_result = await db.execute(
            select(IndieEbook.id).where(
                IndieEbook.id == body.linked_ebook_id,
                IndieEbook.author_id == author.id,
            )
        )
        if not ebook_result.scalar_one_or_none():
            raise HTTPException(status_code=400, detail=error_detail("LINKED_EBOOK_NOT_FOUND"))

    # Validate linked event exists
    if body.linked_event_id:
        event_result = await db.execute(
            select(Event.id).where(Event.id == body.linked_event_id)
        )
        if not event_result.scalar_one_or_none():
            raise HTTPException(status_code=400, detail=error_detail("LINKED_EVENT_NOT_FOUND"))

    upd = AuthorUpdate(
        author_id=author.id,
        update_type_id=body.update_type_id,
        title=body.title,
        body=body.body,
        image_url=body.image_url,
        linked_ebook_id=body.linked_ebook_id,
        linked_event_id=body.linked_event_id,
        is_draft=True,
    )
    db.add(upd)
    await db.commit()

    upd = await _load_update_with_relations(upd.id, db)
    return _build_update_response(upd)


@router.get("/mine", response_model=list[AuthorUpdateResponse])
async def list_my_updates(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List the current author's updates (drafts + published)."""
    author = await _require_verified_author(current_user, db)

    result = await db.execute(
        select(AuthorUpdate)
        .options(
            selectinload(AuthorUpdate.author),
            selectinload(AuthorUpdate.update_type),
            selectinload(AuthorUpdate.linked_ebook),
            selectinload(AuthorUpdate.linked_event),
        )
        .where(AuthorUpdate.author_id == author.id)
        .order_by(AuthorUpdate.created_at.desc())
    )
    updates = result.scalars().all()

    responses = []
    for upd in updates:
        rc = await _get_reaction_count(upd.id, db)
        responses.append(_build_update_response(upd, reaction_count=rc))
    return responses


@router.put("/{update_id}", response_model=AuthorUpdateResponse)
async def edit_update(
    update_id: int,
    body: AuthorUpdateEdit,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Edit an update (must be draft or rejected, verify ownership)."""
    author = await _require_verified_author(current_user, db)

    upd = await _load_update_with_relations(update_id, db)
    if not upd or upd.author_id != author.id:
        raise HTTPException(status_code=404, detail=error_detail("UPDATE_NOT_FOUND"))

    if not upd.is_draft and upd.staff_approved:
        raise HTTPException(status_code=400, detail=error_detail("UPDATE_NOT_EDITABLE"))

    if body.update_type_id is not None:
        upd.update_type_id = body.update_type_id
    if body.title is not None:
        upd.title = body.title
    if body.body is not None:
        upd.body = body.body
    if body.image_url is not None:
        upd.image_url = body.image_url
    if body.linked_ebook_id is not None:
        upd.linked_ebook_id = body.linked_ebook_id
    if body.linked_event_id is not None:
        upd.linked_event_id = body.linked_event_id

    # Clear rejection on re-edit
    upd.rejection_note = None

    await db.commit()

    upd = await _load_update_with_relations(update_id, db)
    rc = await _get_reaction_count(upd.id, db)
    return _build_update_response(upd, reaction_count=rc)


@router.delete("/{update_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_update(
    update_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete an update (verify ownership)."""
    author = await _require_verified_author(current_user, db)

    result = await db.execute(
        select(AuthorUpdate).where(
            AuthorUpdate.id == update_id,
            AuthorUpdate.author_id == author.id,
        )
    )
    upd = result.scalar_one_or_none()
    if not upd:
        raise HTTPException(status_code=404, detail=error_detail("UPDATE_NOT_FOUND"))

    await db.delete(upd)
    await db.commit()
    return None


@router.post("/{update_id}/publish", response_model=AuthorUpdateResponse)
async def publish_update(
    update_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Publish an update. Trust-level determines if it's auto-approved."""
    author = await _require_verified_author(current_user, db)

    upd = await _load_update_with_relations(update_id, db)
    if not upd or upd.author_id != author.id:
        raise HTTPException(status_code=404, detail=error_detail("UPDATE_NOT_FOUND"))

    if not upd.is_draft:
        raise HTTPException(status_code=400, detail=error_detail("UPDATE_ALREADY_PUBLISHED"))

    # Check trust-level auto-approval
    trust_settings = await get_setting(db, "trust_level_auto_approve_updates")
    trust_level_key = str(author.trust_level)
    auto_approve = False
    if trust_settings and isinstance(trust_settings, dict):
        auto_approve = trust_settings.get(trust_level_key, False)

    upd.is_draft = False
    if auto_approve:
        upd.staff_approved = True
        upd.published_at = datetime.now(tz.utc)
    # else: stays staff_approved=False, published_at=None — enters approval queue

    await db.commit()

    upd = await _load_update_with_relations(update_id, db)
    rc = await _get_reaction_count(upd.id, db)
    return _build_update_response(upd, reaction_count=rc)


# ============================================================================
# Patron endpoints
# ============================================================================

@router.get("/feed", response_model=list[AuthorUpdateResponse])
async def get_update_feed(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Feed of published, approved updates from authors the patron follows."""
    offset = (page - 1) * limit

    # Subquery: authors this patron follows
    followed_ids = (
        select(PatronAuthorFollow.author_id)
        .where(PatronAuthorFollow.patron_id == current_user.id)
        .scalar_subquery()
    )

    result = await db.execute(
        select(AuthorUpdate)
        .options(
            selectinload(AuthorUpdate.author),
            selectinload(AuthorUpdate.update_type),
            selectinload(AuthorUpdate.linked_ebook),
            selectinload(AuthorUpdate.linked_event),
        )
        .where(
            AuthorUpdate.author_id.in_(followed_ids),
            AuthorUpdate.is_draft == False,
            AuthorUpdate.staff_approved == True,
            AuthorUpdate.published_at.isnot(None),
        )
        .order_by(AuthorUpdate.published_at.desc())
        .offset(offset)
        .limit(limit)
    )
    updates = result.scalars().all()

    responses = []
    for upd in updates:
        rc = await _get_reaction_count(upd.id, db)
        reacted = await _user_has_reacted(upd.id, current_user.id, db)
        responses.append(_build_update_response(upd, reaction_count=rc, user_reacted=reacted))
    return responses


@router.post("/{update_id}/react", status_code=status.HTTP_201_CREATED)
async def react_to_update(
    update_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Add a reaction to an update."""
    # Verify update exists and is published
    result = await db.execute(
        select(AuthorUpdate.id).where(
            AuthorUpdate.id == update_id,
            AuthorUpdate.is_draft == False,
            AuthorUpdate.staff_approved == True,
        )
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail=error_detail("UPDATE_NOT_PUBLISHED"))

    stmt = (
        pg_insert(UpdateReaction)
        .values(update_id=update_id, patron_id=current_user.id)
        .on_conflict_do_nothing(constraint="uq_update_reactions_update_patron")
    )
    await db.execute(stmt)
    await db.commit()

    return {"status": "reacted", "update_id": update_id}


@router.delete("/{update_id}/react", status_code=status.HTTP_204_NO_CONTENT)
async def unreact_to_update(
    update_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Remove a reaction from an update."""
    await db.execute(
        delete(UpdateReaction).where(
            UpdateReaction.update_id == update_id,
            UpdateReaction.patron_id == current_user.id,
        )
    )
    await db.commit()
    return None


# ============================================================================
# Public endpoints
# ============================================================================

@router.get("/author/{author_id}", response_model=list[AuthorUpdateResponse])
async def get_author_updates_public(
    author_id: int,
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    """Published updates for an author (public, for author profile page)."""
    result = await db.execute(
        select(AuthorUpdate)
        .options(
            selectinload(AuthorUpdate.author),
            selectinload(AuthorUpdate.update_type),
            selectinload(AuthorUpdate.linked_ebook),
            selectinload(AuthorUpdate.linked_event),
        )
        .where(
            AuthorUpdate.author_id == author_id,
            AuthorUpdate.is_draft == False,
            AuthorUpdate.staff_approved == True,
            AuthorUpdate.published_at.isnot(None),
        )
        .order_by(AuthorUpdate.published_at.desc())
        .limit(limit)
    )
    updates = result.scalars().all()

    responses = []
    for upd in updates:
        rc = await _get_reaction_count(upd.id, db)
        responses.append(_build_update_response(upd, reaction_count=rc))
    return responses


@router.get("/recent", response_model=list[AuthorUpdateResponse])
async def get_recent_updates(
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    """Recent published updates across all authors (for Happening Now)."""
    from datetime import timedelta
    seven_days_ago = datetime.now(tz.utc) - timedelta(days=7)

    result = await db.execute(
        select(AuthorUpdate)
        .options(
            selectinload(AuthorUpdate.author),
            selectinload(AuthorUpdate.update_type),
            selectinload(AuthorUpdate.linked_ebook),
            selectinload(AuthorUpdate.linked_event),
        )
        .where(
            AuthorUpdate.is_draft == False,
            AuthorUpdate.staff_approved == True,
            AuthorUpdate.published_at.isnot(None),
            AuthorUpdate.published_at >= seven_days_ago,
        )
        .order_by(AuthorUpdate.published_at.desc())
        .limit(limit)
    )
    updates = result.scalars().all()

    responses = []
    for upd in updates:
        rc = await _get_reaction_count(upd.id, db)
        responses.append(_build_update_response(upd, reaction_count=rc))
    return responses


# ============================================================================
# Staff endpoints
# ============================================================================

@router.get("/pending", response_model=list[AuthorUpdateResponse])
async def get_pending_updates(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff approval queue: updates submitted but not yet approved."""
    result = await db.execute(
        select(AuthorUpdate)
        .options(
            selectinload(AuthorUpdate.author),
            selectinload(AuthorUpdate.update_type),
            selectinload(AuthorUpdate.linked_ebook),
            selectinload(AuthorUpdate.linked_event),
        )
        .where(
            AuthorUpdate.is_draft == False,
            AuthorUpdate.staff_approved == False,
            AuthorUpdate.published_at.is_(None),
        )
        .order_by(AuthorUpdate.created_at.asc())
    )
    updates = result.scalars().all()

    responses = []
    for upd in updates:
        rc = await _get_reaction_count(upd.id, db)
        responses.append(_build_update_response(upd, reaction_count=rc))
    return responses


@router.post("/{update_id}/approve", response_model=AuthorUpdateResponse)
async def approve_update(
    update_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff approves a pending update."""
    upd = await _load_update_with_relations(update_id, db)
    if not upd:
        raise HTTPException(status_code=404, detail=error_detail("UPDATE_NOT_FOUND"))

    if upd.staff_approved:
        raise HTTPException(status_code=400, detail=error_detail("UPDATE_ALREADY_APPROVED"))

    upd.staff_approved = True
    upd.published_at = datetime.now(tz.utc)
    upd.rejection_note = None

    await db.commit()

    upd = await _load_update_with_relations(update_id, db)
    return _build_update_response(upd)


@router.post("/{update_id}/reject")
async def reject_update(
    update_id: int,
    body: StaffRejectRequest,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff rejects a pending update with a note."""
    result = await db.execute(
        select(AuthorUpdate).where(AuthorUpdate.id == update_id)
    )
    upd = result.scalar_one_or_none()
    if not upd:
        raise HTTPException(status_code=404, detail=error_detail("UPDATE_NOT_FOUND"))

    upd.rejection_note = body.note
    upd.staff_approved = False
    # Keep is_draft=False so author sees it was rejected, not still a draft
    await db.commit()

    return {"status": "rejected", "update_id": update_id, "note": body.note}


# ============================================================================
# Update type management (staff)
# ============================================================================

@router.get("/types", response_model=list[UpdateTypeResponse])
async def list_update_types(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List all update types (including inactive)."""
    result = await db.execute(
        select(AuthorUpdateType).order_by(AuthorUpdateType.sort_order.asc())
    )
    return result.scalars().all()


@router.post("/types", response_model=UpdateTypeResponse, status_code=status.HTTP_201_CREATED)
async def create_update_type(
    body: UpdateTypeCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a new update type."""
    ut = AuthorUpdateType(**body.model_dump())
    db.add(ut)
    await db.commit()
    await db.refresh(ut)
    return ut


@router.put("/types/{type_id}", response_model=UpdateTypeResponse)
async def edit_update_type(
    type_id: int,
    body: UpdateTypeEdit,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Edit an update type."""
    result = await db.execute(
        select(AuthorUpdateType).where(AuthorUpdateType.id == type_id)
    )
    ut = result.scalar_one_or_none()
    if not ut:
        raise HTTPException(status_code=404, detail=error_detail("UPDATE_TYPE_NOT_FOUND"))

    update_data = body.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(ut, key, value)

    await db.commit()
    await db.refresh(ut)
    return ut
