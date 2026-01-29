"""External API clients for library integrations."""

from .streaming_base import BaseStreamingClient, StreamingClientError
from .hoopla_client import HooplaClient
from .kanopy_client import KanopyClient

__all__ = [
    "BaseStreamingClient",
    "StreamingClientError",
    "HooplaClient",
    "KanopyClient",
]
