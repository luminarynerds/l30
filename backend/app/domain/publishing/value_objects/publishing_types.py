"""
Value objects for the Publishing bounded context.
"""

from __future__ import annotations

import enum
from dataclasses import dataclass
from decimal import Decimal

from app.domain.shared.value_objects.base import ValueObject


class SubmissionStatus(str, enum.Enum):
    DRAFT = "draft"
    SUBMITTED = "submitted"
    IN_REVIEW = "in_review"
    APPROVED = "approved"
    REJECTED = "rejected"
    PUBLISHED = "published"
    WITHDRAWN = "withdrawn"


class ReviewDecision(str, enum.Enum):
    APPROVE = "approve"
    REJECT = "reject"
    REQUEST_CHANGES = "request_changes"


class ContentRating(str, enum.Enum):
    GENERAL = "general"
    TEEN = "teen"
    MATURE = "mature"


class AuthorVerificationStatus(str, enum.Enum):
    UNVERIFIED = "unverified"
    PENDING = "pending"
    VERIFIED = "verified"
    SUSPENDED = "suspended"


@dataclass(frozen=True)
class RoyaltyRate(ValueObject):
    """
    Royalty percentage owed to an indie author per borrow or sale.

    Stored as a Decimal percentage (e.g., 70 means 70%).
    Validated to be within 0-100 inclusive.
    """

    percentage: Decimal

    def __post_init__(self) -> None:
        if not isinstance(self.percentage, Decimal):
            object.__setattr__(self, "percentage", Decimal(str(self.percentage)))
        if self.percentage < Decimal("0") or self.percentage > Decimal("100"):
            raise ValueError(
                f"Royalty rate must be between 0 and 100, got {self.percentage}"
            )

    def apply_to(self, amount_cents: int) -> int:
        """Calculate royalty amount in cents from a gross amount."""
        return int(Decimal(amount_cents) * self.percentage / Decimal("100"))

    def __str__(self) -> str:
        return f"{self.percentage}%"
