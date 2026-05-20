# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Privacy and Compliance Pydantic Schemas."""

from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class ChildRegistrationRequest(BaseModel):
    """Request to register a child account (requires parental consent)."""
    email: EmailStr
    password: str
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    date_of_birth: date
    parent_email: EmailStr


class ParentalConsentRequest(BaseModel):
    """Request from parent to grant consent for child account."""
    token: str
    consent_given: bool = True


class ParentalConsentResponse(BaseModel):
    """Response after a parent grants or denies consent."""
    message: str
    consent_given: bool


class ConsentTokenInfoResponse(BaseModel):
    """Public preview of a parental consent request, looked up by token."""
    child_first_name: str
    child_last_initial: str
    parent_email: str
    expires_at: str
    already_decided: bool


class PrivacyChangeHistory(BaseModel):
    """Record of a privacy setting change."""
    id: int
    resource_type: str
    resource_id: int
    old_privacy: str
    new_privacy: str
    changed_at: str


class DataExportResponse(BaseModel):
    """Comprehensive data export for GDPR Article 20."""
    profile: dict
    checkouts: list
    holds: list
    fines: list
    reading_history: list
    favorites: list
    reading_lists: list
    event_registrations: list
    ai_conversations: list
    ebook_checkouts: list
    privacy_change_history: list  # New: privacy setting changes
    exported_at: str


class AccountDeletionRequest(BaseModel):
    """Request to delete account (GDPR Article 17)."""
    confirmation: str = Field(..., description="Must be 'DELETE' to confirm")
    password: str = Field(..., description="Current password for verification")


class DeletionRequestResponse(BaseModel):
    """Response when deletion is requested."""
    message: str
    deletion_scheduled_for: str
    can_cancel_until: str
    data_export_available: bool = True


class DeletionEligibilityResponse(BaseModel):
    """Response for checking deletion eligibility."""
    eligible: bool
    has_unpaid_fines: bool
    unpaid_fine_amount: Optional[float] = None
    has_active_checkouts: bool
    active_checkout_count: int = 0
    has_child_accounts: bool
    child_account_count: int = 0
    deletion_pending: bool
    deletion_scheduled_for: Optional[str] = None
    blockers: list[str]


class StaffDeletionRequest(BaseModel):
    """Request for staff to initiate patron deletion."""
    patron_id: int
    reason: Optional[str] = Field(None, max_length=500)
    identity_verified: bool = Field(..., description="Staff confirms identity was verified in person")


class ChildAccountInfo(BaseModel):
    """Info about a child account linked to parent."""
    id: int
    first_name: str
    last_name: str
    email: str
    parental_consent_given: bool
    created_at: datetime


class ConsentRecordResponse(BaseModel):
    """A single consent record showing when/how consent was given."""
    id: int
    consent_type: str
    status: str
    method: str
    policy_version: Optional[str] = None
    details: Optional[dict] = None
    expires_at: Optional[str] = None
    created_at: str


class ConsentRecordsListResponse(BaseModel):
    """All consent records for a patron."""
    records: list[ConsentRecordResponse]
    total: int


class DataSharingRecordResponse(BaseModel):
    """A single data sharing event."""
    id: int
    recipient_name: str
    recipient_type: Optional[str] = None
    purpose: str
    data_categories: list[str]
    legal_basis: Optional[str] = None
    patron_notified: bool
    patron_notified_at: Optional[str] = None
    notes: Optional[str] = None
    created_at: str


class DataSharingListResponse(BaseModel):
    """All data sharing records for a patron."""
    records: list[DataSharingRecordResponse]
    total: int


class DataCorrectionRequest(BaseModel):
    """Request to correct personal data."""
    field_name: str = Field(..., max_length=100, description="The field to correct (e.g., 'first_name', 'email', 'address')")
    new_value: str = Field(..., description="The corrected value")
    reason: str = Field(..., min_length=1, max_length=1000, description="Why this correction is needed")


class DataCorrectionResponse(BaseModel):
    """Response for a data correction request."""
    id: int
    field_name: str
    old_value: Optional[str] = None
    new_value: str
    reason: str
    status: str
    created_at: str


class DataCorrectionListResponse(BaseModel):
    """All correction requests for a patron."""
    records: list[DataCorrectionResponse]
    total: int


class DeletionVerificationResponse(BaseModel):
    """Verification of what happens during data deletion."""
    hard_deleted: list[str]
    anonymized: list[str]
    retained_in_backups: str
    backup_retention_policy: str
    audit_log_handling: str
    re_registration_block_days: int
    deletion_is_true_erasure: bool
    what_remains_after_deletion: list[str]


class EnhancedDataExportResponse(BaseModel):
    """Comprehensive data export including consent, sharing, and correction records."""
    profile: dict
    checkouts: list
    holds: list
    fines: list
    reading_history: list
    favorites: list
    reading_lists: list
    event_registrations: list
    ai_conversations: list
    ebook_checkouts: list
    privacy_change_history: list
    consent_records: list
    data_sharing_log: list
    data_corrections: list
    audit_trail: list
    exported_at: str


class PatronPrivacySettingsResponse(BaseModel):
    """Response with patron's privacy settings."""
    discreet_receipts: bool
    allow_staff_access_to_history: bool
    track_reading_history: bool
    aggregate_recommendations_opt_out: bool
    notification_frequency: str


class PatronPrivacySettingsUpdate(BaseModel):
    """Request to update patron privacy settings."""
    discreet_receipts: Optional[bool] = None
    allow_staff_access_to_history: Optional[bool] = None
    track_reading_history: Optional[bool] = None
    aggregate_recommendations_opt_out: Optional[bool] = None
    notification_frequency: Optional[str] = None


# --- Patron Data Controls ---


class HoldHistoryItem(BaseModel):
    """A single historical hold record."""
    id: int
    item_title: str
    status: str
    created_at: Optional[str] = None
    cancelled_at: Optional[str] = None


class HoldHistoryResponse(BaseModel):
    """Paginated list of historical holds."""
    items: list[HoldHistoryItem]
    total: int


class AIConversationListItem(BaseModel):
    """Truncated AI conversation for list view."""
    id: int
    session_id: str
    user_message: Optional[str] = None
    detected_intent: Optional[str] = None
    created_at: Optional[str] = None


class AIConversationListResponse(BaseModel):
    """Paginated list of AI conversations."""
    items: list[AIConversationListItem]
    total: int


class AIConversationDetail(BaseModel):
    """Full detail for a single AI conversation."""
    id: int
    session_id: str
    user_message: Optional[str] = None
    agent_response: Optional[str] = None
    conversation_context: Optional[dict] = None
    detected_intent: Optional[str] = None
    helpful: Optional[bool] = None
    feedback_note: Optional[str] = None
    created_at: Optional[str] = None


class NotificationHistoryClearResponse(BaseModel):
    """Response after clearing notification history."""
    deleted_count: int
