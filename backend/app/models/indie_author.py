# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Indie author model -- local metadata for MetisLib indie authors."""
from sqlalchemy import Column, Integer, String, Text

from app.core.database import Base


class IndieAuthor(Base):
    """Local metadata for indie authors (pen_name, bio, etc.).

    Author details (books, borrows, ratings) live in MetisLib.
    This table stores supplemental info managed by L30 staff.
    """
    __tablename__ = "indie_authors"

    id = Column(Integer, primary_key=True, index=True)
    pen_name = Column(String(200), nullable=True)
    bio = Column(Text, nullable=True)
    profile_image_url = Column(String(500), nullable=True)
