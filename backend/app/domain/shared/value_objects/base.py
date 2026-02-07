"""
Shared value objects used across all bounded contexts.
Value objects are immutable and compared by their attributes, not identity.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from datetime import date, datetime
from decimal import Decimal, ROUND_HALF_UP
from typing import Any


@dataclass(frozen=True)
class ValueObject:
    """Base class for all value objects. Immutable by design."""

    def __eq__(self, other: object) -> bool:
        if not isinstance(other, self.__class__):
            return NotImplemented
        return self.__dict__ == other.__dict__

    def __hash__(self) -> int:
        return hash(tuple(sorted(self.__dict__.items())))


@dataclass(frozen=True)
class EntityId(ValueObject):
    """Strongly-typed entity identifier."""

    value: str = field(default_factory=lambda: str(uuid.uuid4()))

    @classmethod
    def from_string(cls, id_string: str) -> EntityId:
        return cls(value=id_string)

    @classmethod
    def from_int(cls, id_int: int) -> EntityId:
        return cls(value=str(id_int))

    def __str__(self) -> str:
        return self.value


@dataclass(frozen=True)
class Money(ValueObject):
    """
    Monetary value object. Prevents floating-point errors by using Decimal.
    All financial calculations go through this object.
    """

    amount: Decimal
    currency: str = "USD"

    def __post_init__(self) -> None:
        if not isinstance(self.amount, Decimal):
            object.__setattr__(self, "amount", Decimal(str(self.amount)))
        object.__setattr__(
            self, "amount", self.amount.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        )

    @classmethod
    def zero(cls, currency: str = "USD") -> Money:
        return cls(amount=Decimal("0.00"), currency=currency)

    @classmethod
    def from_cents(cls, cents: int, currency: str = "USD") -> Money:
        return cls(amount=Decimal(cents) / Decimal(100), currency=currency)

    def to_cents(self) -> int:
        return int(self.amount * 100)

    def add(self, other: Money) -> Money:
        self._assert_same_currency(other)
        return Money(amount=self.amount + other.amount, currency=self.currency)

    def subtract(self, other: Money) -> Money:
        self._assert_same_currency(other)
        return Money(amount=self.amount - other.amount, currency=self.currency)

    def multiply(self, factor: int | float | Decimal) -> Money:
        return Money(amount=self.amount * Decimal(str(factor)), currency=self.currency)

    def is_positive(self) -> bool:
        return self.amount > 0

    def is_zero(self) -> bool:
        return self.amount == 0

    def _assert_same_currency(self, other: Money) -> None:
        if self.currency != other.currency:
            raise ValueError(
                f"Cannot operate on different currencies: {self.currency} vs {other.currency}"
            )

    def __str__(self) -> str:
        return f"{self.currency} {self.amount:.2f}"


@dataclass(frozen=True)
class DateRange(ValueObject):
    """Represents a date range with inclusive start and end."""

    start: date
    end: date

    def __post_init__(self) -> None:
        if self.end < self.start:
            raise ValueError(f"End date {self.end} cannot be before start date {self.start}")

    @property
    def days(self) -> int:
        return (self.end - self.start).days

    def contains(self, d: date) -> bool:
        return self.start <= d <= self.end

    def overlaps(self, other: DateRange) -> bool:
        return self.start <= other.end and other.start <= self.end
