"""Deprecated compatibility module for staff reports endpoints.

TODO(2026-06-30): Remove this shim after import migration completes.
Use `app.api.v1.staff.reports` directly.
"""

from .staff.reports import *  # noqa: F401,F403
