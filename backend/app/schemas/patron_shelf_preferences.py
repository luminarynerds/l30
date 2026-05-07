# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Pydantic schemas for patron shelf preferences."""

from pydantic import BaseModel


class ShelfPreferencesUpdate(BaseModel):
    show_reading_activity: bool = False
    show_pace_stats: bool = False


class ShelfPreferencesResponse(BaseModel):
    show_reading_activity: bool
    show_pace_stats: bool

    class Config:
        from_attributes = True
