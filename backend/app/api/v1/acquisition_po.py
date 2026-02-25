"""Deprecated compatibility module for acquisition PO endpoints.

TODO(2026-06-30): Remove this shim after import migration completes.
Use `app.api.v1.acquisition.po` directly.
"""

from .acquisition.po import *  # noqa: F401,F403
