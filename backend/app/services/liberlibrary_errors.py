"""LiberLibrary platform error types."""


class LiberLibraryError(Exception):
    """Base exception for LiberLibrary errors."""

    def __init__(self, message: str, status_code: int | None = None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class LiberLibraryUnavailable(LiberLibraryError):
    """LiberLibrary service is unreachable."""

    pass


class LiberLibraryTimeout(LiberLibraryError):
    """LiberLibrary request timed out."""

    pass


class LiberLibraryNotFound(LiberLibraryError):
    """Requested resource not found."""

    pass


class LiberLibraryAuthError(LiberLibraryError):
    """Authentication/authorization failed."""

    pass


class LiberLibraryValidationError(LiberLibraryError):
    """Request validation failed."""

    pass
