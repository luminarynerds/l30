# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Shared helpers for the school_reading sub-routers.

Extracted from the former monolith ``school_reading_partnerships.py`` so that
each sub-router (lists_and_badges, programs, tiers, family_engagement) can
import the same authorization gate and patron-PII scrub without circular
imports.
"""

from fastapi import HTTPException, status

from ....models.user import User, UserRole


def require_teacher_or_staff(user: User):
    """Allow teachers (real role) and elevated staff roles."""
    if user.role in (
        UserRole.STAFF,
        UserRole.ADMIN,
        UserRole.SUPER_ADMIN,
        UserRole.DIRECTOR,
        UserRole.TEACHER,
    ):
        return
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Teacher or staff access required",
    )


# --------------------------------------------------------------------------
# Data isolation boundary for student/patron data.
# Teachers see aggregate metrics only.  Any dict returned to a teacher-facing
# endpoint MUST pass through _strip_patron_identifiers() so that individual
# student records can never leak, even if the upstream query or serialization
# changes.  This is a defense-in-depth measure -- do not rely on the query or
# Pydantic schema alone to enforce this.
# --------------------------------------------------------------------------

_PATRON_ID_FIELDS = frozenset({
    "user_id", "patron_id", "patron_name", "email", "library_card",
    "barcode", "parent_user_id", "child_user_id", "requestor_email",
    "requestor_phone",
})


def _strip_patron_identifiers(data):
    """Remove patron-identifying fields from a dict or list of dicts.

    Operates recursively on nested dicts/lists so that no patron PII can
    survive serialization regardless of nesting depth.
    """
    if isinstance(data, dict):
        return {
            k: _strip_patron_identifiers(v)
            for k, v in data.items()
            if k not in _PATRON_ID_FIELDS
        }
    if isinstance(data, list):
        return [_strip_patron_identifiers(item) for item in data]
    return data
