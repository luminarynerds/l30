"""Deprecated compatibility module for staff catalog endpoints.

TODO(2026-06-30): Remove this shim after import migration completes.
Use `app.api.v1.staff.catalog` directly.
"""

from .staff.catalog import *  # noqa: F401,F403
