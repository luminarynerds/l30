# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Pydantic schemas for the learning-path cohort feature (V1).

Privacy: cohort member listings expose first name only — no last name,
no email. Matches the patron-privacy framing in the feature spec.
"""

from datetime import datetime
from typing import List

from pydantic import BaseModel, ConfigDict, Field

from app.schemas._base import StrictInputSchema


class CohortMemberPublic(BaseModel):
    """A cohort member as visible to other cohort members."""

    model_config = ConfigDict(from_attributes=True)

    user_id: int
    first_name: str
    opted_in_at: datetime


class CohortStatusResponse(BaseModel):
    """Caller's cohort membership status for a learning path.

    ``member_count`` is the count of *active* (non-soft-deleted)
    members. Returned to both joined and non-joined callers so the UI
    can show a meaningful "N learners in this cohort" badge before
    opting in. ``members`` is only populated when the caller is joined.
    """

    is_member: bool
    member_count: int
    members: List[CohortMemberPublic] = Field(default_factory=list)


class CohortDiscussionPostCreate(StrictInputSchema):
    """Schema for posting to the shared discussion wall."""

    body: str = Field(..., min_length=1, max_length=4000)


class CohortDiscussionPostResponse(BaseModel):
    """A single post on the shared discussion wall."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    learning_path_id: int
    user_id: int | None
    author_display_name: str
    body: str
    created_at: datetime
