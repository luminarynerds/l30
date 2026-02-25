"""Deprecated compatibility module for staff outreach endpoints.

TODO(2026-06-30): Remove this shim after import migration completes.
Use `app.api.v1.staff.outreach` directly.
"""

from .staff.outreach import *  # noqa: F401,F403
