# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""PatronCategory: librarian-managed differentiation axis for patrons.

Distinct from UserRole (staff-vs-patron axis). A typical small library
seeds ADULT / JUVENILE / SENIOR / STUDENT / TEACHER / NONRES and assigns
each patron to one category. Per-category policy overrides (loan period,
max holds, etc.) are deliberately NOT in v1 -- circulation_policy.py
already resolves those by item/format/system; adding a patron-category
override layer is a future PR if a real library needs it.
"""

from sqlalchemy import Boolean, Column, Integer, String

from app.core.database import Base
from app.models.mixins import TimestampMixin


class PatronCategory(Base, TimestampMixin):
    """Library-managed patron differentiation category.

    Codes are stored uppercase by convention (matching Branch.code).
    Seeded canonical defaults on migration: ADULT, JUVENILE, SENIOR,
    STUDENT, TEACHER, NONRES.
    """

    __tablename__ = "patron_categories"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(20), unique=True, nullable=False, index=True)
    label = Column(String(100), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
