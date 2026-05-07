# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Error hierarchy for Lulu Direct API client."""


class LuluError(Exception):
    def __init__(self, message: str, status_code: int | None = None):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class LuluUnavailable(LuluError):
    def __init__(self, message: str = "Lulu Direct is unreachable"):
        super().__init__(message, 503)


class LuluTimeout(LuluError):
    def __init__(self, message: str = "Lulu request timed out"):
        super().__init__(message, 504)


class LuluAuthError(LuluError):
    def __init__(self, message: str = "Lulu authentication failed"):
        super().__init__(message, 401)


class LuluValidationError(LuluError):
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message, status_code)


class LuluNotFound(LuluError):
    def __init__(self, message: str = "Resource not found"):
        super().__init__(message, 404)
