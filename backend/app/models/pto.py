"""
PTO (Paid Time Off) Management Models

This module handles PTO requests, approvals, accruals, and balance tracking.
Emphasizes positive messaging: time off is essential, not weakness.
"""

from datetime import date
from enum import Enum
from typing import Optional
from sqlalchemy import Column, String, Integer, Float, DateTime, Date, ForeignKey, Boolean, Text, Enum as SQLEnum, func
from sqlalchemy.orm import relationship

from app.core.database import Base


class PTORequestStatus(str, Enum):
    """Status of a PTO request"""
    DRAFT = "draft"
    SUBMITTED = "submitted"
    APPROVED = "approved"
    DENIED = "denied"
    CANCELLED = "cancelled"


class PTOType(str, Enum):
    """Types of PTO available"""
    VACATION = "vacation"
    SICK = "sick"
    PERSONAL = "personal"
    BEREAVEMENT = "bereavement"
    MEDICAL = "medical"


class PTORequest(Base):
    """
    Represents a PTO request submitted by staff.
    Encourages advance planning with visibility into coverage.
    """
    __tablename__ = "pto_requests"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    pto_type = Column(SQLEnum(PTOType), default=PTOType.VACATION, nullable=False)
    status = Column(SQLEnum(PTORequestStatus), default=PTORequestStatus.DRAFT, nullable=False, index=True)

    # Reason for PTO (optional but encouraged for planning)
    reason = Column(Text, nullable=True)

    # Coverage planning
    coverage_notes = Column(Text, nullable=True, default="Coverage is manageable with team coordination")
    coverage_manager_assigned = Column(Integer, ForeignKey("users.id"), nullable=True)

    # Delegate work items while away
    delegation_notes = Column(Text, nullable=True)
    auto_delegate = Column(Boolean, default=False)

    # Approval tracking
    approved_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    approval_date = Column(DateTime, nullable=True)
    denial_reason = Column(Text, nullable=True)

    # Inbox management
    gradual_return_enabled = Column(Boolean, default=True)
    return_inbox_date = Column(Date, nullable=True)

    # Track created/updated
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    user = relationship("User", foreign_keys=[user_id], backref="pto_requests")
    coverage_manager = relationship("User", foreign_keys=[coverage_manager_assigned])
    approver = relationship("User", foreign_keys=[approved_by])

    # Number of days (calculated)
    @property
    def number_of_days(self) -> int:
        """Calculate number of business days requested"""
        if not self.start_date or not self.end_date:
            return 0
        delta = self.end_date - self.start_date
        return delta.days + 1


class PTOApproval(Base):
    """
    Approval history for PTO requests.
    Maintains audit trail of all approval decisions.
    """
    __tablename__ = "pto_approvals"

    id = Column(Integer, primary_key=True, index=True)
    pto_request_id = Column(Integer, ForeignKey("pto_requests.id"), nullable=False)
    approver_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    status = Column(SQLEnum(PTORequestStatus), nullable=False)
    notes = Column(Text, nullable=True)
    coverage_assessment = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    pto_request = relationship("PTORequest", backref="approvals")
    approver = relationship("User", foreign_keys=[approver_id])


class PTOBalance(Base):
    """
    Tracks PTO accrual and usage for each staff member.
    Encourages using earned time off without guilt.
    """
    __tablename__ = "pto_balance"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False, index=True)
    pto_type = Column(SQLEnum(PTOType), nullable=False)

    # Accrual tracking
    annual_allotment = Column(Float, default=0.0)  # Days per year
    accrued_days = Column(Float, default=0.0)  # Total accrued
    used_days = Column(Float, default=0.0)  # Days used
    pending_days = Column(Float, default=0.0)  # Days in pending requests
    carryover_days = Column(Float, default=0.0)  # Days carried over from previous year
    carryover_limit = Column(Float, default=5.0)  # Max carryover allowed

    # Dates
    year = Column(Integer, nullable=False)  # Calendar year for accrual
    last_accrual_date = Column(DateTime, nullable=True)
    last_updated = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    user = relationship("User", backref="pto_balance")


class PTOReminder(Base):
    """
    Tracks PTO balance reminders and notifications sent to users.
    Encourages advance planning: "You have X days to use!"
    """
    __tablename__ = "pto_reminders"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    pto_type = Column(SQLEnum(PTOType), nullable=False)

    # Reminder details
    days_available = Column(Float, nullable=False)
    reminder_type = Column(String(50), nullable=False)  # "balance_warning", "upcoming_expiry", "encouragement"
    message = Column(Text, nullable=False)

    # Tracking
    sent_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    read_at = Column(DateTime, nullable=True)
    dismissed_at = Column(DateTime, nullable=True)

    # Relationships
    user = relationship("User", backref="pto_reminders")


class PTOVacationCelebration(Base):
    """
    Celebrates staff taking vacations to reinforce positive culture.
    "Time off isn't weakness" - normalize and celebrate rest.
    """
    __tablename__ = "pto_vacation_celebrations"

    id = Column(Integer, primary_key=True, index=True)
    pto_request_id = Column(Integer, ForeignKey("pto_requests.id"), nullable=False, unique=True)

    # Celebration message
    celebration_message = Column(Text, nullable=False)
    celebration_sent_at = Column(DateTime, nullable=True)

    # Team notification
    team_notified = Column(Boolean, default=False)

    # Return message
    welcome_back_message = Column(Text, nullable=True)
    welcome_back_sent_at = Column(DateTime, nullable=True)

    # Relationships
    pto_request = relationship("PTORequest", backref="celebration")
