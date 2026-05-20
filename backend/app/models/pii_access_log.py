# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
PII Access Log model surface.

The canonical SQLAlchemy class lives in :mod:`app.core.pii_audit` -- this
module re-exports it so callers can do ``from app.models.pii_access_log
import PIIAccessLog`` consistently with the rest of the model layer.

Why the indirection: ``pii_audit`` predates the granular-access work and
also owns the structured-logging helper (``log_pii_access``). Splitting
those would require touching every existing import site.
"""

from __future__ import annotations

from ..core.pii_audit import PIIAccessLog

__all__ = ["PIIAccessLog"]
