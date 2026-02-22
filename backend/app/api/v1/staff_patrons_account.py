"""Deprecated compatibility module for staff patrons account endpoints.

TODO(2026-06-30): Remove this shim after import migration completes.
Use `app.api.v1.staff.patrons_account` directly.
"""

from .staff.patrons_account import *  # noqa: F401,F403
