"""
Saga Pattern - orchestrates long-running business processes across bounded contexts.

A saga is a sequence of steps that must all complete (or compensate on failure).
Each step can trigger domain events and listen for responses from other contexts.

Example: Loan Lifecycle Saga
  1. ItemCheckedOut → start tracking
  2. DueDateApproaching → send reminder
  3. ItemOverdue → assess fine, send notice
  4. FineAccumulating → send escalating notices
  5. ItemReturned / FinesPaid → complete saga
  6. ItemLost → trigger replacement workflow
"""

from __future__ import annotations

import enum
import logging
import uuid
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Callable, Coroutine

from ..events.base import DomainEvent

logger = logging.getLogger(__name__)


class SagaState(str, enum.Enum):
    NOT_STARTED = "not_started"
    IN_PROGRESS = "in_progress"
    COMPENSATING = "compensating"
    COMPLETED = "completed"
    FAILED = "failed"


class SagaExecutionError(Exception):
    """Raised when a saga step fails and compensation is needed."""

    def __init__(self, step_name: str, original_error: Exception):
        self.step_name = step_name
        self.original_error = original_error
        super().__init__(f"Saga step '{step_name}' failed: {original_error}")


@dataclass
class SagaStep:
    """
    A single step in a saga with its compensating action.

    execute: the forward action
    compensate: the rollback action if a later step fails
    """

    name: str
    execute: Callable[..., Coroutine[Any, Any, Any]]
    compensate: Callable[..., Coroutine[Any, Any, Any]] | None = None
    timeout_seconds: int = 300


@dataclass
class SagaLog:
    """Records the execution history of a saga for debugging and recovery."""

    saga_id: str
    step_name: str
    action: str  # "execute" or "compensate"
    status: str  # "started", "completed", "failed"
    timestamp: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    error: str | None = None
    data: dict[str, Any] | None = None


class Saga(ABC):
    """
    Base class for saga orchestration.

    Subclasses define steps and the saga engine handles execution,
    compensation on failure, and state persistence.

    Usage:
        class LoanLifecycleSaga(Saga):
            def __init__(self):
                super().__init__(saga_name="LoanLifecycle")
                self.add_step(SagaStep(
                    name="create_checkout",
                    execute=self._create_checkout,
                    compensate=self._cancel_checkout,
                ))
                self.add_step(SagaStep(
                    name="update_item_status",
                    execute=self._mark_item_checked_out,
                    compensate=self._restore_item_status,
                ))
    """

    def __init__(self, saga_name: str) -> None:
        self.saga_id: str = str(uuid.uuid4())
        self.saga_name: str = saga_name
        self.state: SagaState = SagaState.NOT_STARTED
        self.steps: list[SagaStep] = []
        self.completed_steps: list[str] = []
        self.logs: list[SagaLog] = []
        self.context: dict[str, Any] = {}
        self.events_emitted: list[DomainEvent] = []

    def add_step(self, step: SagaStep) -> None:
        self.steps.append(step)

    async def execute(self, **kwargs: Any) -> dict[str, Any]:
        """
        Execute the saga steps in order.
        On failure, compensate completed steps in reverse order.
        """
        self.context.update(kwargs)
        self.state = SagaState.IN_PROGRESS

        for i, step in enumerate(self.steps):
            self._log(step.name, "execute", "started")
            try:
                result = await step.execute(self.context)
                if isinstance(result, dict):
                    self.context.update(result)
                self.completed_steps.append(step.name)
                self._log(step.name, "execute", "completed")
            except Exception as e:
                self._log(step.name, "execute", "failed", error=str(e))
                logger.error(f"Saga '{self.saga_name}' step '{step.name}' failed: {e}")
                await self._compensate(i - 1)
                raise SagaExecutionError(step.name, e)

        self.state = SagaState.COMPLETED
        return self.context

    async def _compensate(self, from_step_index: int) -> None:
        """Run compensation for completed steps in reverse order."""
        self.state = SagaState.COMPENSATING
        for i in range(from_step_index, -1, -1):
            step = self.steps[i]
            if step.compensate is None:
                logger.warning(f"No compensating action for step '{step.name}'")
                continue
            self._log(step.name, "compensate", "started")
            try:
                await step.compensate(self.context)
                self._log(step.name, "compensate", "completed")
            except Exception as e:
                self._log(step.name, "compensate", "failed", error=str(e))
                logger.error(
                    f"Saga '{self.saga_name}' compensation for '{step.name}' failed: {e}"
                )

        self.state = SagaState.FAILED

    def _log(
        self, step_name: str, action: str, status: str, error: str | None = None
    ) -> None:
        self.logs.append(
            SagaLog(
                saga_id=self.saga_id,
                step_name=step_name,
                action=action,
                status=status,
                error=error,
            )
        )

    @abstractmethod
    def on_event(self, event: DomainEvent) -> None:
        """React to domain events that may advance or affect this saga."""
        ...
