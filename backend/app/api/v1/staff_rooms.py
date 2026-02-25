"""Deprecated compatibility module for staff rooms endpoints.

TODO(2026-06-30): Remove this shim after import migration completes.
Use `app.api.v1.staff.rooms` directly.
"""

from .staff.rooms import *  # noqa: F401,F403
