# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Utility functions for job scheduling and execution."""

from decimal import Decimal
from ..core.config import get_settings

settings = get_settings()


def get_overdue_fine_per_day() -> Decimal:
    """Get the overdue fine amount per day from settings."""
    return Decimal(settings.overdue_fine_per_day)
