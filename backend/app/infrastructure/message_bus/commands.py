"""
Commands - explicit intent to change state in the system.

Commands are named in imperative mood (e.g., CheckOutItem, PlaceHold, AssessFine).
Unlike events (which record something that happened), commands request
that something should happen.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any


@dataclass
class Command:
    """
    Base class for all commands.

    Commands carry the data needed to execute a specific action.
    They are handled by exactly one handler (unlike events which can have many).
    """

    command_id: str = field(default_factory=lambda: str(uuid.uuid4()))
    timestamp: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    actor_id: str | None = None
    correlation_id: str | None = None

    @property
    def command_type(self) -> str:
        return self.__class__.__name__
