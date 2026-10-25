# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Shared query predicates for who counts as a patron in staff tools."""

from sqlalchemy import or_

from app.models.user import User, UserRole


def cardholder_filter():
    """Patrons, plus non-patron users who hold a library card."""
    return or_(User.role == UserRole.PATRON, User.library_card.isnot(None))
