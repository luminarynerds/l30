"""Services module."""

from importlib import import_module

__all__ = ["legal_service"]


def __getattr__(name: str):
    """Lazy-load optional service packages on demand."""
    if name == "legal_service":
        return import_module("app.services.legal")
    raise AttributeError(f"module '{__name__}' has no attribute '{name}'")
