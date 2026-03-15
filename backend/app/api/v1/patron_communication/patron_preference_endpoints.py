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



@router.get("/{patron_id}/preferences", response_model=PatronPreferenceResponse)
async def get_patron_preferences(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get accessibility and handling preferences for a patron.

    Includes flags like large print preference, fragile item handling, etc.
    """
    # Verify patron exists
    await get_or_404(db, User, patron_id, "Patron not found")

    # Get or create preferences
    result = await db.execute(
        select(PatronPreference).where(PatronPreference.patron_id == patron_id)
    )
    prefs = result.scalar_one_or_none()

    if not prefs:
        # Create empty preferences for new patrons
        prefs = PatronPreference(patron_id=patron_id)
        db.add(prefs)
        await db.commit()
        await db.refresh(prefs)

    return PatronPreferenceResponse(
        id=prefs.id,
        patron_id=prefs.patron_id,
        prefers_large_print=prefs.prefers_large_print,
        prefers_audio_format=prefs.prefers_audio_format,
        prefers_braille=prefs.prefers_braille,
        handle_fragile_items_with_care=prefs.handle_fragile_items_with_care,
        limited_mobility_assistance_needed=prefs.limited_mobility_assistance_needed,
        needs_extra_time_checkout=prefs.needs_extra_time_checkout,
        preference_notes=prefs.preference_notes,
        created_at=prefs.created_at,
        updated_at=prefs.updated_at,
    )


@router.put("/{patron_id}/preferences", response_model=PatronPreferenceResponse)
async def update_patron_preferences(
    patron_id: int,
    prefs_in: PatronPreferenceUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Update patron accessibility and handling preferences.

    These preferences help staff provide better service by flagging:
    - Large print preference
    - Fragile items requiring careful handling
    - Limited mobility assistance needs
    - Extra time needed during checkout
    """
    # Verify patron exists
    await get_or_404(db, User, patron_id, "Patron not found")

    # Get or create preferences
    result = await db.execute(
        select(PatronPreference).where(PatronPreference.patron_id == patron_id)
    )
    prefs = result.scalar_one_or_none()

    if not prefs:
        prefs = PatronPreference(patron_id=patron_id)
        db.add(prefs)

    # Update fields
    if prefs_in.prefers_large_print is not None:
        prefs.prefers_large_print = prefs_in.prefers_large_print
    if prefs_in.prefers_audio_format is not None:
        prefs.prefers_audio_format = prefs_in.prefers_audio_format
    if prefs_in.prefers_braille is not None:
        prefs.prefers_braille = prefs_in.prefers_braille
    if prefs_in.handle_fragile_items_with_care is not None:
        prefs.handle_fragile_items_with_care = prefs_in.handle_fragile_items_with_care
    if prefs_in.limited_mobility_assistance_needed is not None:
        prefs.limited_mobility_assistance_needed = prefs_in.limited_mobility_assistance_needed
    if prefs_in.needs_extra_time_checkout is not None:
        prefs.needs_extra_time_checkout = prefs_in.needs_extra_time_checkout
    if prefs_in.preference_notes is not None:
        prefs.preference_notes = prefs_in.preference_notes

    prefs.set_by_id = staff_user.id
    await db.commit()
    await db.refresh(prefs)

    return PatronPreferenceResponse(
        id=prefs.id,
        patron_id=prefs.patron_id,
        prefers_large_print=prefs.prefers_large_print,
        prefers_audio_format=prefs.prefers_audio_format,
        prefers_braille=prefs.prefers_braille,
        handle_fragile_items_with_care=prefs.handle_fragile_items_with_care,
        limited_mobility_assistance_needed=prefs.limited_mobility_assistance_needed,
        needs_extra_time_checkout=prefs.needs_extra_time_checkout,
        preference_notes=prefs.preference_notes,
        created_at=prefs.created_at,
        updated_at=prefs.updated_at,
    )


