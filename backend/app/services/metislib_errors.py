"""Error types for MetisLib API client."""


class MetisLibError(Exception):
    """Base error for MetisLib API failures."""
    def __init__(self, message: str, status_code: int | None = None):
        self.status_code = status_code
        super().__init__(message)


class MetisLibUnavailable(MetisLibError):
    """MetisLib API is down or unreachable."""


class MetisLibTimeout(MetisLibError):
    """Request to MetisLib timed out."""


class MetisLibNotFound(MetisLibError):
    """Resource not found on MetisLib."""


class MetisLibAuthError(MetisLibError):
    """API key rejected or expired."""


class MetisLibValidationError(MetisLibError):
    """Request validation failed on MetisLib side."""
