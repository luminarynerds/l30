"""
API Contracts - defines the public interfaces between bounded contexts.

These contracts are the ONLY way bounded contexts communicate.
They prevent contexts from depending on each other's internal models.

Each contract is a set of:
  - Commands (requests to change state)
  - Queries (requests for data)
  - Events (notifications of state changes)

Contracts are versioned for backward compatibility.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date
from typing import Any

from app.infrastructure.message_bus.commands import Command


# =============================================================================
# CIRCULATION CONTEXT - PUBLIC API
# =============================================================================


@dataclass
class CheckOutItem(Command):
    """Request to check out an item to a patron."""

    patron_id: str = ""
    item_copy_id: str = ""
    catalog_item_id: str = ""
    branch_id: str = ""
    fulfilling_hold_id: str | None = None


@dataclass
class ReturnItem(Command):
    """Request to return a checked-out item."""

    loan_id: str = ""
    return_date: str = ""  # ISO date, defaults to today
    branch_id: str = ""


@dataclass
class RenewLoan(Command):
    """Request to renew a loan."""

    loan_id: str = ""


@dataclass
class PlaceHold(Command):
    """Request to place a hold on a catalog item."""

    patron_id: str = ""
    catalog_item_id: str = ""
    pickup_branch_id: str = ""


@dataclass
class CancelHold(Command):
    """Request to cancel an existing hold."""

    hold_id: str = ""
    reason: str = ""


# =============================================================================
# FINANCE CONTEXT - PUBLIC API
# =============================================================================


@dataclass
class RecordPayment(Command):
    """Request to record a payment toward a fine."""

    patron_id: str = ""
    fine_id: str = ""
    amount_cents: int = 0
    payment_method: str = ""  # PaymentMethod value
    receipt_number: str = ""


@dataclass
class WaiveFine(Command):
    """Request to waive a fine."""

    patron_id: str = ""
    fine_id: str = ""
    waived_by: str = ""
    reason: str = ""


@dataclass
class CheckFinancialEligibility(Command):
    """Query: Can this patron check out items?"""

    patron_id: str = ""


# =============================================================================
# CATALOGING CONTEXT - PUBLIC API
# =============================================================================


@dataclass
class CatalogueItem(Command):
    """Request to add a new item to the catalog."""

    title: str = ""
    author: str = ""
    isbn: str = ""
    publisher: str = ""
    publication_year: str = ""
    item_type: str = "book"
    subjects: list[str] = field(default_factory=list)


@dataclass
class AddItemCopy(Command):
    """Request to add a physical copy of a cataloged item."""

    record_id: str = ""
    barcode: str = ""
    branch_id: str = ""


@dataclass
class UpdateCopyStatus(Command):
    """Request to change an item copy's status."""

    record_id: str = ""
    copy_id: str = ""
    new_status: str = ""  # ItemStatus value
    reason: str = ""


# =============================================================================
# PUBLISHING CONTEXT - PUBLIC API
# =============================================================================


@dataclass
class SubmitEbook(Command):
    """Request to submit an ebook for review."""

    author_id: str = ""
    title: str = ""
    genre: str = ""
    content_rating: str = "general"


@dataclass
class ReviewSubmission(Command):
    """Request to review an ebook submission."""

    submission_id: str = ""
    reviewer_id: str = ""
    decision: str = ""  # ReviewDecision value
    feedback: str = ""


@dataclass
class PublishEbook(Command):
    """Request to publish an approved ebook."""

    submission_id: str = ""


# =============================================================================
# GOVERNANCE CONTEXT - PUBLIC API
# =============================================================================


@dataclass
class ScheduleMeeting(Command):
    """Request to schedule a board meeting."""

    meeting_type: str = "regular"
    scheduled_date: str = ""  # ISO date
    location: str = ""
    is_virtual: bool = False
    virtual_url: str = ""


@dataclass
class ProposeMotion(Command):
    """Request to propose a motion during a meeting."""

    meeting_id: str = ""
    motion_text: str = ""
    proposed_by: str = ""


@dataclass
class RecordVote(Command):
    """Request to record a vote on a motion."""

    motion_id: str = ""
    vote_type: str = "roll_call"
    ayes: int = 0
    nays: int = 0
    abstentions: int = 0


# =============================================================================
# MAKERSPACES CONTEXT - PUBLIC API
# =============================================================================


@dataclass
class BookEquipment(Command):
    """Request to book makerspace equipment."""

    patron_id: str = ""
    equipment_id: str = ""
    start_time: str = ""  # ISO datetime
    end_time: str = ""  # ISO datetime
    certification_level: str = "none"


@dataclass
class CancelBooking(Command):
    """Request to cancel an equipment booking."""

    booking_id: str = ""
    reason: str = ""


# =============================================================================
# RESPONSE DTOs - returned by command handlers
# =============================================================================


@dataclass
class CheckoutResult:
    """Result of a checkout operation."""

    success: bool
    loan_id: str = ""
    due_date: str = ""
    error: str = ""


@dataclass
class ReturnResult:
    """Result of a return operation."""

    success: bool
    was_overdue: bool = False
    fine_assessed_cents: int = 0
    error: str = ""


@dataclass
class HoldResult:
    """Result of a hold placement."""

    success: bool
    hold_id: str = ""
    queue_position: int = 0
    error: str = ""


@dataclass
class PaymentResult:
    """Result of a payment operation."""

    success: bool
    remaining_balance_cents: int = 0
    receipt_number: str = ""
    error: str = ""


@dataclass
class EligibilityResult:
    """Result of a financial eligibility check."""

    eligible: bool
    outstanding_balance_cents: int = 0
    reason: str = ""
