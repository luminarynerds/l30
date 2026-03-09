"""External API clients for library integrations."""

from .streaming_base import BaseStreamingClient, StreamingClientError
from .palace_client import PalaceClient
from .hoopla_client import HooplaClient
from .kanopy_client import KanopyClient

__all__ = [
    "BaseStreamingClient",
    "StreamingClientError",
    "PalaceClient",
    "HooplaClient",
    "KanopyClient",
]
