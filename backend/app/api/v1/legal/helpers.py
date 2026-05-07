# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from typing import Any, Callable

from ....core.error_codes import ErrorCode
from ....core.exceptions import ResourceNotFoundError


def paginated_response(*, key: str, items: list[Any], total: int, limit: int, offset: int, mapper: Callable[[Any], Any] | None = None) -> dict[str, Any]:
    """Build a consistent paginated response payload for legal endpoints."""
    converter = mapper or (lambda item: item)
    return {
        key: [converter(item) for item in items],
        "total": total,
        "limit": limit,
        "offset": offset,
    }


def require_resource(resource: Any, *, message: str) -> Any:
    """Return a resource or raise a standardized not-found API error."""
    if resource is None:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message=message,
        )
    return resource
