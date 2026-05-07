# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
PII Filter Middleware / Decorator.

Provides a ``@pii_filtered`` decorator that can be applied to any FastAPI
endpoint.  When the decorated endpoint returns a response, the decorator:

1. Reads the current user's role from the request dependency context.
2. Applies ``filter_report_response`` to redact / mask PII fields the user
   is not entitled to see.
3. Logs the PII access event via ``log_pii_access``.

Usage::

    from app.middleware.pii_filter import pii_filtered

    @router.get("/reports/overdue")
    @pii_filtered
    async def get_overdue_report(
        db: AsyncSession = Depends(get_db),
        current_user: User = Depends(get_current_user),
    ):
        ...
        return {"items": [...]}

The decorator inspects the resolved keyword arguments for ``current_user``
(a ``User`` instance) and ``db`` (an ``AsyncSession``) so it can determine
the role and persist audit records.
"""

from __future__ import annotations

import functools
import inspect
import logging
from typing import Any, Callable

from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.responses import Response

from ..core.pii_audit import log_pii_access
from ..core.pii_scope import (
    FIELD_SENSITIVITY,
    PIISensitivity,
    filter_report_response,
    get_max_visibility,
)

logger = logging.getLogger(__name__)


def pii_filtered(fn: Callable) -> Callable:
    """Decorator that applies PII scoping to the endpoint's response.

    The decorated function **must** accept ``current_user`` and optionally
    ``db`` as keyword arguments (typically injected via ``Depends``).
    """

    @functools.wraps(fn)
    async def wrapper(*args: Any, **kwargs: Any) -> Any:
        # --- resolve the current user and db from kwargs ---
        current_user = kwargs.get("current_user")
        db = kwargs.get("db")
        request: Request | None = kwargs.get("request")

        # Call the original endpoint
        response = await fn(*args, **kwargs)

        # If there is no user context we cannot filter; return as-is
        if current_user is None:
            return response

        # If the response is already a streaming/file Response, skip filtering
        if isinstance(response, Response):
            return response

        user_role = current_user.role
        max_vis = get_max_visibility(user_role)

        # Apply PII filtering
        filtered_data, fields_redacted = filter_report_response(response, user_role)

        # Determine which fields were accessed (visible to the user)
        fields_accessed: list[str] = []
        if isinstance(response, dict):
            # Collect PII field names present in the original data
            _collect_pii_fields(response, fields_accessed)
        elif isinstance(response, list):
            for item in response:
                if isinstance(item, dict):
                    _collect_pii_fields(item, fields_accessed)

        # Deduplicate
        fields_accessed = list(dict.fromkeys(fields_accessed))
        fields_redacted = list(dict.fromkeys(fields_redacted))

        # Only the fields the user *could* see (not redacted)
        visible_fields = [f for f in fields_accessed if f not in fields_redacted]

        # Extract patron IDs from the data if present
        patron_ids = _extract_patron_ids(response)

        # Determine client IP
        ip_address: str | None = None
        if request is not None:
            ip_address = request.client.host if request.client else None

        # Determine endpoint path
        endpoint_path = ""
        if request is not None:
            endpoint_path = str(request.url.path)

        # Log PII access if any PII fields above PUBLIC were involved
        has_pii_above_public = any(
            FIELD_SENSITIVITY.get(f, PIISensitivity.PUBLIC) > PIISensitivity.PUBLIC
            for f in fields_accessed
        )
        if has_pii_above_public:
            await log_pii_access(
                db=db,
                user_id=current_user.id,
                user_role=user_role,
                endpoint=endpoint_path,
                fields_accessed=visible_fields,
                fields_redacted=fields_redacted,
                patron_ids_accessed=patron_ids,
                ip_address=ip_address,
            )

        return filtered_data

    return wrapper


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _collect_pii_fields(data: dict, accumulator: list[str]) -> None:
    """Walk *data* and collect field names that are classified as PII."""
    for key in data:
        if key in FIELD_SENSITIVITY and key not in accumulator:
            accumulator.append(key)
    # Check nested structures
    for value in data.values():
        if isinstance(value, list):
            for item in value:
                if isinstance(item, dict):
                    _collect_pii_fields(item, accumulator)
        elif isinstance(value, dict):
            _collect_pii_fields(value, accumulator)


def _extract_patron_ids(data: Any) -> list[int]:
    """Extract patron/user IDs from the response data."""
    patron_ids: list[int] = []
    if isinstance(data, dict):
        for key in ("patron_id", "user_id"):
            val = data.get(key)
            if isinstance(val, int) and val not in patron_ids:
                patron_ids.append(val)
        for value in data.values():
            if isinstance(value, list):
                for item in value:
                    if isinstance(item, dict):
                        patron_ids.extend(
                            pid for pid in _extract_patron_ids(item) if pid not in patron_ids
                        )
    elif isinstance(data, list):
        for item in data:
            if isinstance(item, dict):
                patron_ids.extend(
                    pid for pid in _extract_patron_ids(item) if pid not in patron_ids
                )
    return patron_ids
