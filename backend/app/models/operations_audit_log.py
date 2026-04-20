"""
Operations Audit Log - Comprehensive audit trail for answering future questions.

This module goes beyond the existing AuditLog (focused on admin/user actions) to capture
the full operational picture of the library. It's designed to answer questions like:

- "Why did circulation drop 40% in March 2027?"
- "Which staff member waived $50K in fines?"
- "When did we change the checkout limit policy?"
- "What happened to patron #12847's account?"
- "Why do we have 500 items with no checkout history?"

Design principles:
- Append-only: rows are never updated or deleted
- Self-contained: each row captures enough context to be meaningful years later
  (no reliance on foreign keys that might be nulled by cascading deletes)
- Queryable: indexed for the access patterns auditors actually use
- Migration-safe: uses a dedicated table so schema changes to core tables don't
  destroy the audit trail
"""

from enum import Enum

from sqlalchemy import Column, DateTime, Index, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.sql import func

from ..core.database import Base


class OperationCategory(str, Enum):
    """High-level categories of operations being audited."""
    CIRCULATION = "CIRCULATION"
    FINE = "FINE"
    ACCOUNT = "ACCOUNT"
    PATRON = "PATRON"
    CATALOG = "CATALOG"
    MODERATION = "MODERATION"
    POLICY = "POLICY"
    SYSTEM = "SYSTEM"


class OperationType(str, Enum):
    """Specific operation types within each category.

    Named to be self-documenting when read years from now.
    """
    # Circulation operations
    CHECKOUT_CREATED = "CHECKOUT_CREATED"
    CHECKOUT_RETURNED = "CHECKOUT_RETURNED"
    CHECKOUT_RENEWED = "CHECKOUT_RENEWED"
    CHECKOUT_MARKED_OVERDUE = "CHECKOUT_MARKED_OVERDUE"
    CHECKOUT_MARKED_LOST = "CHECKOUT_MARKED_LOST"
    CHECKOUT_UNDONE = "CHECKOUT_UNDONE"
    HOLD_PLACED = "HOLD_PLACED"
    HOLD_FULFILLED = "HOLD_FULFILLED"
    HOLD_CANCELLED = "HOLD_CANCELLED"
    HOLD_EXPIRED = "HOLD_EXPIRED"

    # Fine operations
    FINE_ASSESSED = "FINE_ASSESSED"
    FINE_WAIVED = "FINE_WAIVED"
    FINE_PAID = "FINE_PAID"
    FINE_PARTIAL_PAYMENT = "FINE_PARTIAL_PAYMENT"
    FINE_PAYMENT_REVERSED = "FINE_PAYMENT_REVERSED"

    # Patron operations
    PATRON_CREATED = "PATRON_CREATED"
    PATRON_UPDATED = "PATRON_UPDATED"
    PATRON_DEACTIVATED = "PATRON_DEACTIVATED"
    PATRON_REACTIVATED = "PATRON_REACTIVATED"
    PATRON_SUSPENDED = "PATRON_SUSPENDED"
    PATRON_UNSUSPENDED = "PATRON_UNSUSPENDED"
    PATRON_BLOCKED = "PATRON_BLOCKED"
    PATRON_UNBLOCKED = "PATRON_UNBLOCKED"
    PATRON_MERGED = "PATRON_MERGED"
    PATRON_DELETED = "PATRON_DELETED"
    PATRON_ROLE_CHANGED = "PATRON_ROLE_CHANGED"

    # Catalog operations
    ITEM_CREATED = "ITEM_CREATED"
    ITEM_STATUS_CHANGED = "ITEM_STATUS_CHANGED"
    ITEM_WITHDRAWN = "ITEM_WITHDRAWN"
    ITEM_MARKED_MISSING = "ITEM_MARKED_MISSING"
    ITEM_MARKED_DAMAGED = "ITEM_MARKED_DAMAGED"

    # Policy operations
    POLICY_CHECKOUT_LIMIT_CHANGED = "POLICY_CHECKOUT_LIMIT_CHANGED"
    POLICY_LOAN_PERIOD_CHANGED = "POLICY_LOAN_PERIOD_CHANGED"
    POLICY_FINE_RATE_CHANGED = "POLICY_FINE_RATE_CHANGED"
    POLICY_HOLD_LIMIT_CHANGED = "POLICY_HOLD_LIMIT_CHANGED"
    POLICY_RENEWAL_LIMIT_CHANGED = "POLICY_RENEWAL_LIMIT_CHANGED"
    POLICY_ROLE_SETTINGS_CHANGED = "POLICY_ROLE_SETTINGS_CHANGED"
    POLICY_FINE_POLICY_CHANGED = "POLICY_FINE_POLICY_CHANGED"

    # Account / financial operations
    ACCOUNT_DEPOSIT = "ACCOUNT_DEPOSIT"
    ACCOUNT_CHARGE = "ACCOUNT_CHARGE"
    ACCOUNT_REFUND = "ACCOUNT_REFUND"

    # Content moderation operations
    EBOOK_APPROVED = "EBOOK_APPROVED"
    EBOOK_DECLINED = "EBOOK_DECLINED"

    # System operations
    SYSTEM_DATA_RETENTION_RUN = "SYSTEM_DATA_RETENTION_RUN"
    SYSTEM_BULK_OPERATION = "SYSTEM_BULK_OPERATION"
    SYSTEM_MIGRATION_APPLIED = "SYSTEM_MIGRATION_APPLIED"
    SYSTEM_REPORT_GENERATED = "SYSTEM_REPORT_GENERATED"


class OperationsAuditLog(Base):
    """
    Append-only audit log designed for long-term operational forensics.

    Unlike the existing AuditLog (which tracks admin actions on users),
    this table captures every operationally significant event in the library
    with enough denormalized context to remain meaningful even after the
    referenced entities are modified or deleted.

    Key design decisions:
    - Denormalized: patron_identifier, staff_identifier, and item_identifier
      are snapshot strings (e.g., "card:29001234567" or "barcode:31201001234567")
      so the audit trail survives patron deletions and item withdrawals.
    - amount_cents: Financial impact stored as integer cents for precision.
    - before_state / after_state: JSONB snapshots of relevant state, so we can
      always reconstruct what changed without joining to potentially-altered tables.
    - correlation_id: Links related operations (e.g., a return that triggers a
      fine assessment and a hold promotion are all correlated).
    """
    __tablename__ = "operations_audit_log"

    __table_args__ = (
        # Primary access patterns for auditors:
        Index("ix_ops_audit_category_ts", "category", "created_at"),
        Index("ix_ops_audit_operation_ts", "operation_type", "created_at"),
        Index("ix_ops_audit_patron", "patron_id", "created_at"),
        Index("ix_ops_audit_staff", "staff_id", "created_at"),
        Index("ix_ops_audit_item", "item_id", "created_at"),
        Index("ix_ops_audit_correlation", "correlation_id"),
        # For answering "what happened on this date?"
        Index("ix_ops_audit_created_at", "created_at"),
        # For financial auditing: all fine operations by staff
        Index(
            "ix_ops_audit_fine_staff",
            "staff_id",
            "created_at",
            postgresql_where="category = 'FINE'",
        ),
    )

    id = Column(Integer, primary_key=True, autoincrement=True)

    # What happened
    category = Column(String(50), nullable=False)
    operation_type = Column(String(80), nullable=False)

    # Who was involved (denormalized snapshots)
    patron_id = Column(Integer, nullable=True)
    patron_identifier = Column(
        String(255), nullable=True,
        comment="Denormalized: e.g. 'card:29001234567' or 'email:jdoe@example.com'"
    )
    staff_id = Column(Integer, nullable=True)
    staff_identifier = Column(
        String(255), nullable=True,
        comment="Denormalized: e.g. 'email:staff@library.org'"
    )

    # What was affected
    item_id = Column(Integer, nullable=True)
    item_identifier = Column(
        String(255), nullable=True,
        comment="Denormalized: e.g. 'barcode:31201001234567' or 'title:The Great Gatsby'"
    )
    checkout_id = Column(Integer, nullable=True)
    fine_id = Column(Integer, nullable=True)
    hold_id = Column(Integer, nullable=True)

    # Financial impact (for fine operations)
    amount_cents = Column(
        Integer, nullable=True,
        comment="Financial amount in cents (e.g. 5000 = $50.00)"
    )

    # State snapshots for forensic reconstruction
    before_state = Column(
        JSONB, nullable=True,
        comment="Snapshot of relevant state before the operation"
    )
    after_state = Column(
        JSONB, nullable=True,
        comment="Snapshot of relevant state after the operation"
    )

    # Context
    reason = Column(Text, nullable=True, comment="Human-readable reason for the operation")
    correlation_id = Column(
        String(36), nullable=True,
        comment="UUID linking related operations in a single workflow"
    )
    ip_address = Column(String(45), nullable=True)
    user_agent = Column(String(500), nullable=True)

    # When
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    def __repr__(self) -> str:
        return (
            f"<OperationsAuditLog(id={self.id}, "
            f"op={self.operation_type}, "
            f"patron={self.patron_id}, "
            f"staff={self.staff_id}, "
            f"ts={self.created_at})>"
        )


class PolicyChangeLog(Base):
    """
    Dedicated table for tracking policy and configuration changes.

    Answers: "When did we change the checkout limit policy?" and
    "What were the old settings before the change?"

    Every policy change gets a full before/after snapshot so we can
    reconstruct the policy state at any point in time.
    """
    __tablename__ = "policy_change_log"

    __table_args__ = (
        Index("ix_policy_change_ts", "created_at"),
        Index("ix_policy_change_type", "policy_type", "created_at"),
        Index("ix_policy_change_staff", "changed_by_staff_id", "created_at"),
    )

    id = Column(Integer, primary_key=True, autoincrement=True)

    # What policy changed
    policy_type = Column(
        String(80), nullable=False,
        comment="e.g. 'role_settings', 'fine_policy', 'circulation_config'"
    )
    policy_name = Column(
        String(255), nullable=False,
        comment="Human-readable name, e.g. 'PATRON checkout limit' or 'Overdue daily rate'"
    )

    # Who changed it
    changed_by_staff_id = Column(Integer, nullable=True)
    changed_by_identifier = Column(
        String(255), nullable=True,
        comment="Denormalized: e.g. 'email:admin@library.org'"
    )

    # What changed
    before_value = Column(JSONB, nullable=True, comment="Complete policy state before change")
    after_value = Column(JSONB, nullable=True, comment="Complete policy state after change")
    fields_changed = Column(
        JSONB, nullable=True,
        comment="List of specific fields that changed, e.g. ['max_checkouts', 'checkout_duration_days']"
    )

    # Context
    reason = Column(Text, nullable=True, comment="Why the change was made")
    ip_address = Column(String(45), nullable=True)

    # When
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    def __repr__(self) -> str:
        return (
            f"<PolicyChangeLog(id={self.id}, "
            f"type={self.policy_type}, "
            f"name={self.policy_name}, "
            f"ts={self.created_at})>"
        )
