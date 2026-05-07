# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""MetisLib platform error types."""


class MetisLibError(Exception):
    """Base exception for MetisLib errors."""

    def __init__(self, message: str, status_code: int | None = None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class MetisLibUnavailable(MetisLibError):
    """MetisLib service is unreachable."""

    pass


class MetisLibTimeout(MetisLibError):
    """MetisLib request timed out."""

    pass


class MetisLibNotFound(MetisLibError):
    """Requested resource not found."""

    pass


class MetisLibAuthError(MetisLibError):
    """Authentication/authorization failed."""

    pass


class MetisLibValidationError(MetisLibError):
    """Request validation failed."""

    pass
