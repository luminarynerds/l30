# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Pydantic schemas for the parent onboarding system.
"""
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, Field, field_validator, model_validator

from app.schemas._base import StrictInputSchema

from ..models.parent_onboarding import (
    CareAssignmentStatus, CareCheckInType, CheckInFrequency,
    ChildcareRegistrationStatus, ChildcareSessionStatus,
    ConnectionGroupType, EnrollmentFacilitationStatus,
    GroupMemberStatus, HomeVisitPurpose, HomeVisitStatus,
    MeetingFrequency, ParentOnboardingStatus, RiskLevel,
    ResourceGuideFlagReason, ResourceGuideFlagResolution,
    ResourceGuideFlagStatus,
)


# ============================================================================
# Component 1: Welcome Onboarding Sessions
# ============================================================================

class ParentOnboardingSessionCreate(StrictInputSchema):
    """Schema for scheduling a parent onboarding session."""
    patron_id: int
    staff_id: Optional[int] = None
    branch_id: int
    scheduled_at: datetime
    baby_age_months: Optional[int] = Field(None, ge=0, le=60)
    languages_spoken: list[str] = []


class ParentOnboardingSessionUpdate(StrictInputSchema):
    """Schema for updating a session."""
    staff_id: Optional[int] = None
    scheduled_at: Optional[datetime] = None
    status: Optional[ParentOnboardingStatus] = None
    baby_age_months: Optional[int] = Field(None, ge=0, le=60)
    languages_spoken: Optional[list[str]] = None
    family_situation_notes: Optional[str] = Field(None, max_length=5000)
    needs_identified: Optional[list[dict]] = None
    services_referred: Optional[list[dict]] = None
    welcome_packet_id: Optional[int] = None


class ParentOnboardingSessionComplete(BaseModel):
    """Schema for completing a session with outcomes."""
    family_situation_notes: Optional[str] = Field(None, max_length=5000)
    needs_identified: list[dict] = []
    services_referred: list[dict] = []
    welcome_packet_id: Optional[int] = None


class ParentOnboardingSessionResponse(BaseModel):
    """Response schema for a parent onboarding session."""
    id: int
    patron_id: int
    staff_id: Optional[int] = None
    branch_id: int
    status: ParentOnboardingStatus
    scheduled_at: datetime
    completed_at: Optional[datetime] = None
    baby_age_months: Optional[int] = None
    languages_spoken: list[str] = []
    family_situation_notes: Optional[str] = None
    needs_identified: list[dict] = []
    services_referred: list[dict] = []
    welcome_packet_id: Optional[int] = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    class Config:
        from_attributes = True


class ParentOnboardingSessionListResponse(BaseModel):
    """Paginated list of sessions."""
    sessions: list[ParentOnboardingSessionResponse]
    total: int
    limit: int
    offset: int


# ============================================================================
# Component 2: Care Coordinator
# ============================================================================

class CareCoordinatorAssignmentCreate(StrictInputSchema):
    """Schema for assigning a care coordinator."""
    patron_id: int
    coordinator_id: int
    parent_session_id: Optional[int] = None
    check_in_frequency: CheckInFrequency = CheckInFrequency.biweekly
    risk_level: RiskLevel = RiskLevel.low
    start_date: date
    notes: Optional[str] = Field(None, max_length=5000)


class CareCoordinatorAssignmentUpdate(StrictInputSchema):
    """Schema for updating an assignment."""
    coordinator_id: Optional[int] = None
    status: Optional[CareAssignmentStatus] = None
    check_in_frequency: Optional[CheckInFrequency] = None
    risk_level: Optional[RiskLevel] = None
    end_date: Optional[date] = None
    notes: Optional[str] = Field(None, max_length=5000)


class CareCoordinatorAssignmentResponse(BaseModel):
    """Response schema for a care coordinator assignment."""
    id: int
    patron_id: int
    coordinator_id: Optional[int] = None
    parent_session_id: Optional[int] = None
    status: CareAssignmentStatus
    check_in_frequency: CheckInFrequency
    risk_level: RiskLevel
    start_date: date
    end_date: Optional[date] = None
    notes: Optional[str] = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    class Config:
        from_attributes = True


class CareCoordinatorAssignmentListResponse(BaseModel):
    """Paginated list of assignments."""
    assignments: list[CareCoordinatorAssignmentResponse]
    total: int
    limit: int
    offset: int


class CareCheckInCreate(StrictInputSchema):
    """Schema for logging a check-in."""
    check_in_type: CareCheckInType
    scheduled_date: date
    completed_date: Optional[date] = None
    mood_assessment: Optional[int] = Field(None, ge=1, le=5)
    concerns_raised: Optional[str] = Field(None, max_length=5000)
    actions_taken: Optional[str] = Field(None, max_length=5000)
    follow_up_needed: bool = False
    next_check_in_date: Optional[date] = None


class CareCheckInResponse(BaseModel):
    """Response schema for a check-in."""
    id: int
    assignment_id: int
    check_in_type: CareCheckInType
    scheduled_date: date
    completed_date: Optional[date] = None
    mood_assessment: Optional[int] = None
    concerns_raised: Optional[str] = None
    actions_taken: Optional[str] = None
    follow_up_needed: bool
    next_check_in_date: Optional[date] = None
    created_at: datetime | None = None
    class Config:
        from_attributes = True


class CareCheckInListResponse(BaseModel):
    """Paginated list of check-ins."""
    check_ins: list[CareCheckInResponse]
    total: int
    limit: int
    offset: int


# ============================================================================
# Component 3: Resource Guide
# ============================================================================

class ResourceGuideSectionCreate(StrictInputSchema):
    """Schema for creating a resource guide section."""
    title_key: str = Field(..., max_length=100)
    icon: Optional[str] = Field(None, max_length=50)
    display_order: int = 0
    branch_id: Optional[int] = None


class ResourceGuideSectionUpdate(StrictInputSchema):
    """Schema for updating a section."""
    title_key: Optional[str] = Field(None, max_length=100)
    icon: Optional[str] = Field(None, max_length=50)
    display_order: Optional[int] = None
    is_active: Optional[bool] = None
    branch_id: Optional[int] = None


class ResourceGuideItemTranslation(BaseModel):
    """Per-language override for an item's user-facing copy.

    Spec: docs/superpowers/specs/2026-05-18-l30-parent-onboarding-resources-multilingual.md

    `eligibility` is intentionally absent: the source-of-truth schema has
    no `eligibility` column today, so there is nothing to translate. If a
    future spec adds the column, add it here in lockstep.
    """
    title: Optional[str] = Field(None, max_length=300)
    description: Optional[str] = Field(None, max_length=2000)

    class Config:
        # Permissive on read (existing rows may carry future fields from a
        # later schema), strict-by-default on write via StrictInputSchema
        # callers below.
        extra = "ignore"


class ResourceGuideItemCreate(StrictInputSchema):
    """Schema for adding an item to a section."""
    title: str = Field(..., min_length=1, max_length=300)
    description: Optional[str] = Field(None, max_length=2000)
    contact_info: Optional[str] = Field(None, max_length=300)
    url: Optional[str] = Field(None, max_length=500)
    languages: list[str] = []
    # Per-language overrides keyed by ISO 639-1 code. Empty {} on create
    # is the common case; staff add translations via PATCH later.
    translations: dict[str, ResourceGuideItemTranslation] = {}
    display_order: int = 0


class ResourceGuideItemUpdate(StrictInputSchema):
    """Schema for updating a guide item.

    `translations` is diff-merged in the route handler, not replaced
    wholesale. To remove a single language, callers send
    `{"translations": {"es": null}}`. Pass `None` (omitted entirely) to
    leave translations untouched.
    """
    title: Optional[str] = Field(None, max_length=300)
    description: Optional[str] = Field(None, max_length=2000)
    contact_info: Optional[str] = Field(None, max_length=300)
    url: Optional[str] = Field(None, max_length=500)
    languages: Optional[list[str]] = None
    # Optional[None | dict[str, ResourceGuideItemTranslation | None]] in
    # spirit; pydantic doesn't let us express "value can be explicitly
    # null to delete" through the schema, so the route handler accepts
    # raw dict and validates each entry by hand.
    translations: Optional[dict[str, Optional[ResourceGuideItemTranslation]]] = None
    display_order: Optional[int] = None


class ResourceGuideItemResponse(BaseModel):
    """Response schema for a guide item.

    Verification trail fields (spec
    docs/superpowers/specs/2026-05-18-l30-parent-onboarding-resources-verification-trail.md):
    `stale` and `open_flag_count` are computed at response time, not stored.

    Multilingual (spec
    docs/superpowers/specs/2026-05-18-l30-parent-onboarding-resources-multilingual.md):
    When the route is called with `?lang=es`, the top-level `title` and
    `description` are substituted with the Spanish translation if
    present. The full `translations` map is always returned so the staff
    edit UI can render every language without a second fetch.
    """
    id: int
    section_id: int
    title: str
    description: Optional[str] = None
    contact_info: Optional[str] = None
    url: Optional[str] = None
    languages: list[str] = []
    translations: dict[str, ResourceGuideItemTranslation] = {}
    display_order: int
    last_verified_at: Optional[datetime] = None
    verified_by_id: Optional[int] = None
    verified_by_name: Optional[str] = None
    stale: bool = False
    open_flag_count: int = 0

    class Config:
        from_attributes = True


class ResourceGuideSectionResponse(BaseModel):
    """Response schema for a section with items."""
    id: int
    title_key: str
    icon: Optional[str] = None
    display_order: int
    is_active: bool
    branch_id: Optional[int] = None
    items: list[ResourceGuideItemResponse] = []
    created_at: datetime | None = None
    class Config:
        from_attributes = True


# ----------------------------------------------------------------------------
# Resource guide flags (verification trail)
# ----------------------------------------------------------------------------

class ResourceGuideFlagCreate(StrictInputSchema):
    """Body for POST /resource-guide/items/{id}/flags.

    `reason_code` is validated against the ResourceGuideFlagReason enum.
    422 on any value not in the enum -- L30 enum values are lowercase
    strings (feedback_l30_enum_case).
    """
    reason_code: ResourceGuideFlagReason
    comment: Optional[str] = Field(None, max_length=500)


class ResourceGuideFlagUpdate(StrictInputSchema):
    """Body for PATCH /resource-guide/flags/{id}.

    Staff triage action; the verb-route /items/{id}/verify is the
    convenience path. This endpoint exists for the queue UI to triage
    without forcing a verify-or-edit.
    """
    status: ResourceGuideFlagStatus
    resolution: Optional[ResourceGuideFlagResolution] = None
    resolution_notes: Optional[str] = Field(None, max_length=2000)


class ResourceGuideFlagItemSnapshot(BaseModel):
    """Subset of item fields embedded in a flag list response so the queue
    page can show item context without a second round-trip per row."""
    id: int
    section_id: int
    title: str
    contact_info: Optional[str] = None
    url: Optional[str] = None

    class Config:
        from_attributes = True


class ResourceGuideFlagResponse(BaseModel):
    """Response for a single flag row."""
    id: int
    item_id: int
    flagged_by_id: Optional[int] = None
    flagged_by_name: Optional[str] = None
    reason_code: str
    comment: Optional[str] = None
    status: str
    resolution: Optional[str] = None
    resolution_notes: Optional[str] = None
    resolved_by_id: Optional[int] = None
    resolved_by_name: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    item: Optional[ResourceGuideFlagItemSnapshot] = None

    class Config:
        from_attributes = True


# ============================================================================
# Component 4: Emergency Childcare
# ============================================================================

class ChildcareSessionCreate(StrictInputSchema):
    """Schema for creating a childcare session."""
    branch_id: int
    room_id: Optional[int] = None
    staff_id: Optional[int] = None
    date: date
    start_time: str = Field(..., pattern=r"^\d{2}:\d{2}$")
    end_time: str = Field(..., pattern=r"^\d{2}:\d{2}$")
    max_children: int = Field(6, ge=1, le=20)
    age_range_min_months: int = Field(0, ge=0)
    age_range_max_months: int = Field(60, ge=0)


class ChildcareSessionUpdate(StrictInputSchema):
    """Schema for updating a childcare session."""
    room_id: Optional[int] = None
    staff_id: Optional[int] = None
    start_time: Optional[str] = Field(None, pattern=r"^\d{2}:\d{2}$")
    end_time: Optional[str] = Field(None, pattern=r"^\d{2}:\d{2}$")
    max_children: Optional[int] = Field(None, ge=1, le=20)
    status: Optional[ChildcareSessionStatus] = None


class ChildcareSessionResponse(BaseModel):
    """Response schema for a childcare session."""
    id: int
    branch_id: int
    room_id: Optional[int] = None
    staff_id: Optional[int] = None
    date: date
    start_time: str
    end_time: str
    max_children: int
    age_range_min_months: int
    age_range_max_months: int
    status: ChildcareSessionStatus
    registered_count: int = 0
    created_at: datetime | None = None
    class Config:
        from_attributes = True


class ChildcareSessionListResponse(BaseModel):
    """Paginated list of childcare sessions."""
    sessions: list[ChildcareSessionResponse]
    total: int
    limit: int
    offset: int


class AuthorizedPickupEntry(StrictInputSchema):
    """One adult the parent has authorized to pick the child up."""
    name: str = Field(..., min_length=1, max_length=200)
    phone: str = Field(..., min_length=7, max_length=50)
    relationship: str = Field(..., min_length=1, max_length=100)
    id_required: bool = False


class ChildcareRegistrationCreate(StrictInputSchema):
    """Schema for registering a child for childcare."""
    child_name: str = Field(..., min_length=1, max_length=200)
    child_age_months: int = Field(..., ge=0, le=60)
    special_needs_notes: Optional[str] = Field(None, max_length=2000)
    emergency_contact_name: str = Field(..., min_length=1, max_length=200)
    emergency_contact_phone: str = Field(..., min_length=10, max_length=50)
    authorized_pickup: list[AuthorizedPickupEntry] = Field(default_factory=list, max_length=10)


class ChildcareRegistrationUpdate(StrictInputSchema):
    """Schema for updating a childcare registration.

    ``authorized_pickup`` is the full replacement list — clients send the
    desired state, not a delta. Parents own their own list (router enforces
    ownership); staff may set it on any registration.

    ``no_show_reason`` is only meaningful when ``status == no_show``; the
    router stamps the audit triad (flagged_by_staff_id + flagged_at) from
    ``current_user`` and ``now()`` -- callers cannot forge those values.
    """
    status: Optional[ChildcareRegistrationStatus] = None
    special_needs_notes: Optional[str] = Field(None, max_length=2000)
    authorized_pickup: Optional[list[AuthorizedPickupEntry]] = Field(None, max_length=10)
    no_show_reason: Optional[str] = Field(None, max_length=500)


class ChildcareCheckoutRequest(StrictInputSchema):
    """Staff-side checkout: who is picking up + optional override reason.

    Behavior (when pickup_authorization_enabled is ON):
      * If registration has authorized_pickup entries and (name, phone)
        matches one (case-insensitive name, exact phone): checkout succeeds,
        audit columns populated from the matched entry.
      * Match fails AND staff_override_reason provided: checkout succeeds,
        audit columns populated from request body + override reason.
      * Match fails AND no override reason: 422.
      * Legacy registration (empty list) requires staff_override_reason
        regardless of provided name/phone -- there is nothing to match
        against, so the staff override is the only safe path forward.
    """
    picked_up_by_name: str = Field(..., min_length=1, max_length=200)
    picked_up_by_phone: str = Field(..., min_length=7, max_length=50)
    staff_override_reason: Optional[str] = Field(None, min_length=3, max_length=500)


class ChildcareRegistrationResponse(BaseModel):
    """Response schema for a childcare registration."""
    id: int
    session_id: int
    patron_id: int
    child_name: str
    child_age_months: int
    special_needs_notes: Optional[str] = None
    emergency_contact_name: str
    emergency_contact_phone: str
    status: ChildcareRegistrationStatus
    checked_in_at: Optional[datetime] = None
    checked_out_at: Optional[datetime] = None
    authorized_pickup: list[AuthorizedPickupEntry] = Field(default_factory=list)
    checked_out_by_name: Optional[str] = None
    checked_out_by_phone: Optional[str] = None
    pickup_override_reason: Optional[str] = None
    # Staff-side audit columns. ``checked_out_by_staff_id`` is who operated
    # the checkout UI, distinct from ``checked_out_by_name`` (the adult).
    checked_in_by_staff_id: Optional[int] = None
    checked_out_by_staff_id: Optional[int] = None
    no_show_flagged_by_staff_id: Optional[int] = None
    no_show_flagged_at: Optional[datetime] = None
    no_show_reason: Optional[str] = None
    created_at: datetime | None = None
    class Config:
        from_attributes = True


class ChildcareRosterEntry(BaseModel):
    """One row on the staff roster: the registration + parent display info."""
    registration: ChildcareRegistrationResponse
    parent_name: str
    parent_email: Optional[str] = None
    # Optional staff-name decoration: when populated lets the UI show
    # "checked in by Babbage" without a second lookup. None if the FK is
    # NULL or the User row was deleted.
    checked_in_by_name: Optional[str] = None
    checked_out_by_staff_name: Optional[str] = None
    no_show_flagged_by_name: Optional[str] = None
    class Config:
        from_attributes = True


class ChildcareRosterCounts(BaseModel):
    """Status-count summary attached to a roster response."""
    registered: int = 0
    checked_in: int = 0
    checked_out: int = 0
    no_show: int = 0
    cancelled: int = 0


class ChildcareRosterResponse(BaseModel):
    """Staff roster for a single childcare session."""
    session_id: int
    entries: list[ChildcareRosterEntry]
    # ``counts`` is optional in this schema (older clients pre-checkin-roster
    # don't read it) but the endpoint always populates it.
    counts: ChildcareRosterCounts = Field(default_factory=ChildcareRosterCounts)


# ============================================================================
# Component 5: Connection Groups
# ============================================================================

_CONFIDENTIAL_DEFAULT_TYPES = {
    ConnectionGroupType.teen_parents,
    ConnectionGroupType.postpartum_support,
}


class ParentConnectionGroupCreate(StrictInputSchema):
    """Schema for creating a connection group.

    Per spec Open Q1: groups of type `teen_parents` or `postpartum_support`
    default to confidential=True at create time. Admin can override by
    explicitly passing confidential=False.
    """
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    facilitator_id: Optional[int] = None
    branch_id: int
    group_type: ConnectionGroupType = ConnectionGroupType.general
    max_members: int = Field(12, ge=2, le=30)
    meeting_frequency: MeetingFrequency = MeetingFrequency.weekly
    meeting_day_of_week: Optional[str] = Field(None, max_length=20)
    meeting_time: Optional[str] = Field(None, pattern=r"^\d{2}:\d{2}$")
    location: Optional[str] = Field(None, max_length=300)
    languages: list[str] = []
    confidential: Optional[bool] = None
    confidential_card_description: Optional[str] = Field(None, max_length=300)
    confidential_approval_message: Optional[str] = Field(None, max_length=500)
    estimated_response_window_hours: int = Field(48, ge=1, le=336)
    # Optional cohort window. Both nullable — "leave blank for ongoing" per spec.
    cohort_start_date: Optional[date] = None
    cohort_end_date: Optional[date] = None

    @model_validator(mode="after")
    def _default_confidential_for_sensitive_types(self):
        # Privacy-by-default for stigma-risk group types unless caller explicit.
        if self.confidential is None:
            self.confidential = self.group_type in _CONFIDENTIAL_DEFAULT_TYPES
        return self


class ParentConnectionGroupUpdate(StrictInputSchema):
    """Schema for updating a connection group."""
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    facilitator_id: Optional[int] = None
    group_type: Optional[ConnectionGroupType] = None
    max_members: Optional[int] = Field(None, ge=2, le=30)
    meeting_frequency: Optional[MeetingFrequency] = None
    meeting_day_of_week: Optional[str] = Field(None, max_length=20)
    meeting_time: Optional[str] = None
    location: Optional[str] = Field(None, max_length=300)
    languages: Optional[list[str]] = None
    is_active: Optional[bool] = None
    confidential: Optional[bool] = None
    confidential_card_description: Optional[str] = Field(None, max_length=300)
    confidential_approval_message: Optional[str] = Field(None, max_length=500)
    estimated_response_window_hours: Optional[int] = Field(None, ge=1, le=336)
    cohort_start_date: Optional[date] = None
    cohort_end_date: Optional[date] = None


class ParentConnectionGroupResponse(BaseModel):
    """Response schema for a connection group.

    NOTE: list / detail / members endpoints return a hand-built dict (NOT
    this model) for confidential groups when the caller is not staff, so
    they can OMIT keys (not null them). This model documents the staff
    shape and is the OpenAPI source of truth.
    """
    id: int
    name: str
    description: Optional[str] = None
    facilitator_id: Optional[int] = None
    branch_id: int
    group_type: ConnectionGroupType
    max_members: int
    meeting_frequency: MeetingFrequency
    meeting_day_of_week: Optional[str] = None
    meeting_time: Optional[str] = None
    location: Optional[str] = None
    languages: list[str] = []
    is_active: bool
    member_count: int = 0
    confidential: bool = False
    confidential_card_description: Optional[str] = None
    confidential_approval_message: Optional[str] = None
    estimated_response_window_hours: int = 48
    cohort_start_date: Optional[date] = None
    cohort_end_date: Optional[date] = None
    archived_at: Optional[datetime] = None
    archived_by_id: Optional[int] = None
    archive_reason: Optional[str] = None
    archive_notes: Optional[str] = None
    created_at: datetime | None = None
    class Config:
        from_attributes = True


# ============================================================================
# Lifecycle: archive / unarchive / meeting instances (cg_lifecycle_001).
# ============================================================================
#
# Archive reasons + cancel reasons are *closed* enums on the wire. Backend
# accepts the string value; frontend renders via i18n keys whose names match
# the enum value 1:1 so the mapping stays mechanical (see spec i18n section).


_ARCHIVE_REASONS = ("cohort_complete", "low_attendance", "facilitator_departed", "other")
_CANCEL_REASONS = ("facilitator_sick", "venue_unavailable", "weather", "low_rsvp", "other")


class ArchiveGroupRequest(StrictInputSchema):
    """Body for POST /connection-groups/{id}/archive.

    notify_members defaults to False: archiving is the "this cohort is done"
    path and most cohorts don't need an email blast. Admin opts in per spec
    UX, and the optional patron_message is what they write into the email.
    """
    archive_reason: str = Field(..., max_length=40)
    archive_notes: Optional[str] = Field(None, max_length=2000)
    notify_members: bool = False
    patron_message: Optional[str] = Field(None, max_length=2000)

    @field_validator("archive_reason")
    @classmethod
    def _validate_archive_reason(cls, v: str) -> str:
        if v not in _ARCHIVE_REASONS:
            raise ValueError(
                f"archive_reason must be one of: {', '.join(_ARCHIVE_REASONS)}"
            )
        return v


class ArchiveGroupResponse(BaseModel):
    """Response for archive + unarchive endpoints."""
    id: int
    is_active: bool
    archived_at: Optional[datetime] = None
    archived_by_id: Optional[int] = None
    archive_reason: Optional[str] = None
    archive_notes: Optional[str] = None
    notified_member_count: int = 0
    email_dispatched: bool = False
    # email_partial is set to True if the daily-cap safeguard truncated the
    # send mid-batch. Caller surfaces this in a toast or admin log entry.
    email_partial: bool = False


class CapacityConflictDetail(BaseModel):
    """422 body when PATCH lowers max_members below the current active count.

    Carries the affected member ids so the admin can act before retrying
    (no UI scrape needed). The `excess` count is the number that must be
    removed to bring active <= new max.
    """
    error: str = "capacity_below_active_members"
    requested_max_members: int
    current_active_count: int
    excess: int
    affected_member_ids: list[int]


class GroupMeetingResponse(BaseModel):
    """A single meeting instance row."""
    id: int
    group_id: int
    meeting_date: date
    scheduled_time: Optional[str] = None
    location: Optional[str] = None
    status: str
    cancelled_reason: Optional[str] = None
    cancelled_at: Optional[datetime] = None
    cancelled_by_id: Optional[int] = None
    rescheduled_to_meeting_id: Optional[int] = None
    staff_notes: Optional[str] = None
    patron_message: Optional[str] = None
    email_dispatched_at: Optional[datetime] = None
    email_dispatched_count: int = 0
    class Config:
        from_attributes = True


class GroupMeetingsListResponse(BaseModel):
    """Response for GET /connection-groups/{id}/meetings."""
    meetings: list[GroupMeetingResponse]
    total: int


class CancelMeetingRequest(StrictInputSchema):
    """Body for POST /connection-groups/{id}/meetings/{meeting_id}/cancel."""
    reason: str = Field(..., max_length=40)
    notes: Optional[str] = Field(None, max_length=2000)
    patron_message: Optional[str] = Field(None, max_length=500)

    @field_validator("reason")
    @classmethod
    def _validate_reason(cls, v: str) -> str:
        if v not in _CANCEL_REASONS:
            raise ValueError(
                f"reason must be one of: {', '.join(_CANCEL_REASONS)}"
            )
        return v


class RescheduleMeetingRequest(StrictInputSchema):
    """Body for POST /connection-groups/{id}/meetings/{meeting_id}/reschedule.

    new_location is optional — if absent we reuse the group's default location
    (mirrors the same behavior as lazy materialization).
    """
    new_date: date
    new_time: Optional[str] = Field(None, pattern=r"^\d{2}:\d{2}$")
    new_location: Optional[str] = Field(None, max_length=300)
    notes: Optional[str] = Field(None, max_length=2000)
    patron_message: Optional[str] = Field(None, max_length=500)


class MeetingDispatchResponse(BaseModel):
    """Shared response shape for cancel + reschedule endpoints."""
    meeting: GroupMeetingResponse
    # On reschedule the new row is created; the old row is the historical one.
    new_meeting: Optional[GroupMeetingResponse] = None
    notified_member_count: int = 0
    email_dispatched: bool = False
    email_partial: bool = False


class ConfidentialJoinRequest(StrictInputSchema):
    """Request body for POST /connection-groups/{id}/request."""
    patron_id: int = Field(..., gt=0)
    request_message: Optional[str] = Field(None, max_length=500)
    consent_to_share_contact: bool = False


class ConfidentialJoinRequestResponse(BaseModel):
    """Response for POST /connection-groups/{id}/request."""
    id: int
    group_id: int
    patron_id: int
    status: GroupMemberStatus
    requested_at: datetime
    requested_by_id: int
    estimated_response_window_hours: int
    email_partial: bool = False


class ApprovalQueueEntry(BaseModel):
    """One row in the approval queue."""
    id: int
    group_id: int
    group_name: str
    patron_id: int
    patron_name: Optional[str] = None
    patron_contact_visible: bool = False
    patron_email: Optional[str] = None
    patron_phone: Optional[str] = None
    request_message: Optional[str] = None
    requested_at: datetime
    days_pending: int


class ApprovalDecisionLogEntry(BaseModel):
    """Audit-trail row for a decided request."""
    id: int
    patron_name: Optional[str] = None
    decision: GroupMemberStatus
    decided_at: datetime
    decided_by_id: Optional[int] = None
    decided_by_name: Optional[str] = None


class ApprovalQueueResponse(BaseModel):
    """Response for GET /connection-groups/{id}/approval-queue."""
    pending: list[ApprovalQueueEntry]
    approval_decision_log: list[ApprovalDecisionLogEntry]


class DecideRequestPayload(StrictInputSchema):
    """Body for POST .../approval-queue/{member_id}/decide."""
    decision: str = Field(..., description="approve|deny")
    decision_note: Optional[str] = Field(None, max_length=1000)
    patron_message: Optional[str] = Field(None, max_length=1000)

    @field_validator("decision")
    @classmethod
    def _validate_decision(cls, v: str) -> str:
        if v not in ("approve", "deny"):
            raise ValueError("decision must be 'approve' or 'deny'")
        return v


class DecideRequestResponse(BaseModel):
    """Response after decide."""
    id: int
    group_id: int
    patron_id: int
    status: GroupMemberStatus
    decided_at: datetime
    decided_by_id: int
    email_partial: bool = False


class ParentConnectionGroupListResponse(BaseModel):
    """Paginated list of connection groups."""
    groups: list[ParentConnectionGroupResponse]
    total: int
    limit: int
    offset: int


class GroupMemberResponse(BaseModel):
    """Response schema for a group member.

    Audit fields (enrolled_by_id, capacity_override, etc.) are NOT exposed
    here; the list endpoint returns this lean shape. Use EnrollMemberResponse
    for the enroll endpoint (richer shape with patron_name + audit fields)
    or GroupMemberDetailResponse for the members drawer.
    """
    id: int
    group_id: int
    patron_id: int
    status: GroupMemberStatus
    joined_date: date
    left_date: Optional[date] = None
    attendance_count: int

    class Config:
        from_attributes = True


class StaffEnrollRequest(StrictInputSchema):
    """Staff-mediated enrollment request payload."""
    patron_id: int = Field(..., gt=0)
    consent_note: Optional[str] = Field(default=None, max_length=500)
    override_capacity: bool = False
    override_justification: Optional[str] = Field(default=None, min_length=10, max_length=500)

    @model_validator(mode="after")
    def _require_justification_when_override(self):
        # Cross-field check: a field_validator wouldn'''t fire when justification
        # is omitted entirely; use model_validator so we catch the missing-field
        # case. Route handler also re-checks (defense in depth).
        if self.override_capacity and not self.override_justification:
            raise ValueError("override_justification is required when override_capacity is true")
        return self


class EnrollMemberResponse(BaseModel):
    """Response for POST /connection-groups/{id}/enroll.

    Computed fields (patron_name, enrolled_by_name) are populated by the
    service layer after selectinload-ing patron + enrolled_by, NOT via ORM
    @property — avoids the async-property MissingGreenlet landmine.
    """
    id: int
    group_id: int
    patron_id: int
    patron_name: Optional[str] = None
    status: GroupMemberStatus
    joined_date: date
    enrolled_by_id: Optional[int] = None
    enrolled_by_name: Optional[str] = None
    consent_note_recorded: bool = False
    capacity_overridden: bool = False

    class Config:
        from_attributes = True


class GroupMemberDetailResponse(BaseModel):
    """Detail row for the GroupMembersDrawer."""
    id: int
    group_id: int
    patron_id: int
    patron_name: Optional[str] = None
    status: GroupMemberStatus
    joined_date: date
    left_date: Optional[date] = None
    attendance_count: int
    enrolled_by_id: Optional[int] = None
    enrolled_by_name: Optional[str] = None
    capacity_override: bool = False

    class Config:
        from_attributes = True


class GroupMembersListResponse(BaseModel):
    """Response for GET /connection-groups/{id}/members."""
    members: list[GroupMemberDetailResponse]
    active_count: int
    waitlisted_count: int


# ============================================================================
# Component 6: Service Enrollment Facilitation
# ============================================================================

class ServiceEnrollmentCreate(StrictInputSchema):
    """Schema for starting service enrollment facilitation."""
    patron_id: int
    partner_id: Optional[int] = None
    staff_id: Optional[int] = None
    service_name: str = Field(..., min_length=1, max_length=300)
    documents_needed: list[str] = []
    notes: Optional[str] = Field(None, max_length=5000)


class ServiceEnrollmentUpdate(StrictInputSchema):
    """Schema for updating enrollment status."""
    status: Optional[EnrollmentFacilitationStatus] = None
    partner_id: Optional[int] = None
    application_date: Optional[date] = None
    enrollment_date: Optional[date] = None
    documents_needed: Optional[list[str]] = None
    documents_provided: Optional[list[str]] = None
    notes: Optional[str] = Field(None, max_length=5000)
    outcome_notes: Optional[str] = Field(None, max_length=5000)


class ServiceEnrollmentResponse(BaseModel):
    """Response schema for service enrollment facilitation."""
    id: int
    patron_id: int
    partner_id: Optional[int] = None
    staff_id: Optional[int] = None
    service_name: str
    status: EnrollmentFacilitationStatus
    application_date: Optional[date] = None
    enrollment_date: Optional[date] = None
    documents_needed: list[str] = []
    documents_provided: list[str] = []
    notes: Optional[str] = None
    outcome_notes: Optional[str] = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    class Config:
        from_attributes = True


class ServiceEnrollmentListResponse(BaseModel):
    """Paginated list of service enrollments."""
    enrollments: list[ServiceEnrollmentResponse]
    total: int
    limit: int
    offset: int


# ============================================================================
# Component 7: Home Visits
# ============================================================================

class ParentHomeVisitCreate(StrictInputSchema):
    """Schema for scheduling a home visit."""
    patron_id: int
    visitor_id: Optional[int] = None
    parent_session_id: Optional[int] = None
    purpose: HomeVisitPurpose
    scheduled_date: date
    scheduled_time: Optional[str] = Field(None, pattern=r"^\d{2}:\d{2}$")
    address: Optional[str] = Field(None, max_length=1000)
    safety_buddy_user_id: Optional[int] = None


class ParentHomeVisitUpdate(StrictInputSchema):
    """Schema for updating a home visit."""
    visitor_id: Optional[int] = None
    status: Optional[HomeVisitStatus] = None
    scheduled_date: Optional[date] = None
    scheduled_time: Optional[str] = None
    address: Optional[str] = Field(None, max_length=1000)
    visit_notes: Optional[str] = Field(None, max_length=5000)
    items_brought: Optional[list[dict]] = None
    services_discussed: Optional[list[dict]] = None
    follow_up_needed: Optional[bool] = None
    next_visit_date: Optional[date] = None
    safety_buddy_user_id: Optional[int] = None


class ParentHomeVisitComplete(BaseModel):
    """Legacy completion schema kept for the older
    ``POST /home-visits/{id}/complete`` route. New code should prefer
    ``HomeVisitCompleteRequest`` which captures outcomes properly.
    """
    visit_notes: Optional[str] = Field(None, max_length=5000)
    items_brought: list[dict] = []
    services_discussed: list[dict] = []
    follow_up_needed: bool = False
    next_visit_date: Optional[date] = None


# ----------------------------------------------------------------------------
# Status-mutation request bodies (home_visit_mutations_001, 2026-05-25)
# ----------------------------------------------------------------------------

class HomeVisitConfirmRequest(StrictInputSchema):
    """One-click confirm. No body fields beyond an optional reason
    string for the audit history row.
    """
    reason: Optional[str] = Field(None, max_length=500)


class HomeVisitCompleteRequest(StrictInputSchema):
    """Mark a visit complete with outcomes captured for the audit trail.

    Resources delivered is a list of free-form strings (matching the
    frontend checklist plus any "Other" entries). Empty list is fine
    -- the field is required so analytics callers can rely on a
    deterministic shape.
    """
    outcomes: str = Field(..., min_length=1, max_length=2000)
    resources_delivered: list[str] = Field(default_factory=list)
    follow_up_needed: bool = False
    follow_up_date: Optional[date] = None
    follow_up_notes: Optional[str] = Field(None, max_length=2000)
    referrals: list[str] = Field(default_factory=list)


class HomeVisitCancelRequest(StrictInputSchema):
    """Cancel a visit with a required reason (free text or selected from
    the frontend dropdown). The ``notify_acknowledged`` flag captures
    that staff has notified or will notify the family; the value is
    stored in audit history metadata.
    """
    cancelled_reason: str = Field(..., min_length=1, max_length=1000)
    notify_acknowledged: bool = False


class HomeVisitRescheduleRequest(StrictInputSchema):
    """Reschedule a visit: the original is marked rescheduled and a new
    visit row is created with the given date/time. Reason is required
    so the audit trail can answer "why was this moved?".
    """
    new_scheduled_date: date
    new_scheduled_time: Optional[str] = Field(
        None, pattern=r"^\d{2}:\d{2}$"
    )
    duration_minutes: Optional[int] = Field(None, ge=5, le=480)
    reason: str = Field(..., min_length=1, max_length=1000)


class HomeVisitConflictItem(BaseModel):
    """One conflicting visit on the same visitor."""
    id: int
    scheduled_date: date
    scheduled_time: Optional[str] = None
    patron_id: int
    patron_name: Optional[str] = None
    status: HomeVisitStatus

    class Config:
        from_attributes = True


class HomeVisitConflictResponse(BaseModel):
    """Response for the conflict-check endpoint."""
    has_conflict: bool
    conflicting_visits: list[HomeVisitConflictItem] = []


class HomeVisitStatusHistoryItem(BaseModel):
    """One audit-history row in the timeline response."""
    id: int
    visit_id: int
    from_status: Optional[HomeVisitStatus] = None
    to_status: HomeVisitStatus
    changed_by_id: Optional[int] = None
    changed_by_name: Optional[str] = None
    changed_at: datetime
    reason: Optional[str] = None
    metadata_json: Optional[dict] = None

    class Config:
        from_attributes = True


class HomeVisitStatusHistoryResponse(BaseModel):
    """Paginated history response (50/page is more than enough)."""
    history: list[HomeVisitStatusHistoryItem]
    total: int


class HomeVisitRescheduleResponse(BaseModel):
    """Reschedule returns both the original (now ``rescheduled``) and the
    new replacement visit so the frontend can update its cache without a
    full refetch.
    """
    visit: "ParentHomeVisitResponse"
    replacement_visit: "ParentHomeVisitResponse"


class ParentHomeVisitResponse(BaseModel):
    """Response schema for a home visit."""
    id: int
    patron_id: int
    visitor_id: Optional[int] = None
    parent_session_id: Optional[int] = None
    purpose: HomeVisitPurpose
    status: HomeVisitStatus
    scheduled_date: date
    scheduled_time: Optional[str] = None
    actual_start: Optional[datetime] = None
    actual_end: Optional[datetime] = None
    address: Optional[str] = None
    visit_notes: Optional[str] = None
    items_brought: list[dict] = []
    services_discussed: list[dict] = []
    follow_up_needed: bool
    next_visit_date: Optional[date] = None
    # Lifecycle fields backed by home_visit_mutations_001 columns.
    outcomes: Optional[str] = None
    resources_delivered: Optional[list[str]] = None
    follow_up_date: Optional[date] = None
    cancelled_reason: Optional[str] = None
    rescheduled_to_id: Optional[int] = None
    safety_checkin_at: Optional[datetime] = None
    safety_checkout_at: Optional[datetime] = None
    safety_checkout_due_at: Optional[datetime] = None
    safety_buddy_user_id: Optional[int] = None
    safety_overdue_flagged_at: Optional[datetime] = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    class Config:
        from_attributes = True


class ParentHomeVisitListResponse(BaseModel):
    """Paginated list of home visits."""
    visits: list[ParentHomeVisitResponse]
    total: int
    limit: int
    offset: int


class HomeVisitSafetyCheckinRequest(StrictInputSchema):
    """Body for POST /home-visits/{id}/safety-checkin.

    `visit_duration_minutes` is required (no column on ParentHomeVisit -- the
    expected duration is supplied at check-in time so this PR doesn't expand
    the data model beyond the safety fields). Grace period is a module
    constant; callers cannot extend it past the configured ceiling.
    """
    visit_duration_minutes: int = Field(..., ge=5, le=480)


class HomeVisitSafetyResponse(BaseModel):
    """Response for the two safety-action endpoints."""
    visit_id: int
    safety_checkin_at: Optional[datetime] = None
    safety_checkout_at: Optional[datetime] = None
    safety_checkout_due_at: Optional[datetime] = None
    safety_buddy_user_id: Optional[int] = None
    buddy_warning: Optional[str] = None


class OverdueHomeVisitSummary(BaseModel):
    """One row in the staff overdue-visits report."""
    visit_id: int
    visitor_id: Optional[int] = None
    visitor_name: Optional[str] = None
    safety_buddy_user_id: Optional[int] = None
    safety_buddy_name: Optional[str] = None
    safety_checkin_at: datetime
    safety_checkout_due_at: datetime
    safety_overdue_flagged_at: Optional[datetime] = None
    address: Optional[str] = None
    scheduled_date: date
    minutes_overdue: int


class OverdueHomeVisitListResponse(BaseModel):
    """Staff overdue list payload."""
    visits: list[OverdueHomeVisitSummary]
    total: int


# ============================================================================
# Dashboard
# ============================================================================

class ParentOnboardingSessionSummary(BaseModel):
    id: int
    patron_id: int
    patron_name: Optional[str] = None
    scheduled_date: datetime
    status: ParentOnboardingStatus


class CareAssignmentSummary(BaseModel):
    id: int
    patron_id: int
    patron_name: Optional[str] = None
    next_check_in_due: Optional[date] = None
    risk_level: RiskLevel


class ParentHomeVisitSummary(BaseModel):
    id: int
    patron_id: int
    patron_name: Optional[str] = None
    visitor_name: Optional[str] = None
    scheduled_date: date
    scheduled_time: Optional[str] = None
    purpose: HomeVisitPurpose
    status: HomeVisitStatus


class ParentOnboardingDashboard(BaseModel):
    """Staff dashboard summary."""
    active_families: int
    upcoming_sessions: int
    overdue_check_ins: int
    active_childcare_sessions: int
    active_connection_groups: int
    pending_enrollments: int
    upcoming_home_visits: int
    recent_sessions: list[ParentOnboardingSessionSummary] = []
    overdue_assignments: list[CareAssignmentSummary] = []
    upcoming_visits: list[ParentHomeVisitSummary] = []


# Forward-ref resolution for HomeVisitRescheduleResponse (declared
# before ParentHomeVisitResponse so its self-references resolve).
HomeVisitRescheduleResponse.model_rebuild()


# ============================================================================
# Component 8: Session follow-ups + referrals
# ============================================================================
#
# Spec: docs/superpowers/specs/2026-05-18-l30-parent-onboarding-session-followup-referrals.md
#
# All input schemas extend StrictInputSchema (extra=forbid) per the L30
# strict-input convention -- this keeps the OpenAPI contract honest and
# catches typos at request validation time rather than as a silent drop.


class PartnerAgencyBase(StrictInputSchema):
    name: str = Field(..., min_length=1, max_length=255)
    slug: str = Field(..., min_length=1, max_length=64)
    agency_type: Optional[str] = Field(None, max_length=64)
    contact_phone: Optional[str] = Field(None, max_length=32)
    contact_email: Optional[str] = Field(None, max_length=255)
    website_url: Optional[str] = Field(None, max_length=500)
    service_area: Optional[str] = Field(None, max_length=255)
    languages_served: list[str] = []
    notes: Optional[str] = None
    is_active: bool = True


class PartnerAgencyResponse(BaseModel):
    id: int
    name: str
    slug: str
    agency_type: Optional[str] = None
    contact_phone: Optional[str] = None
    contact_email: Optional[str] = None
    website_url: Optional[str] = None
    service_area: Optional[str] = None
    languages_served: list[str] = []
    notes: Optional[str] = None
    is_active: bool
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PartnerAgencyListResponse(BaseModel):
    agencies: list[PartnerAgencyResponse]
    total: int


# ----- Follow-ups -----------------------------------------------------------

class FollowupCreate(StrictInputSchema):
    """Schema for creating a follow-up task on a session.

    `session_id` is taken from the URL, not the body, so it is not declared
    here; including it would let a malicious payload retarget the followup
    to a different session.
    """
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    assignee_id: Optional[int] = None
    due_date: date
    priority: str = Field("normal", pattern=r"^(low|normal|high)$")


class FollowupUpdate(StrictInputSchema):
    """Schema for partial-update of a follow-up. Cannot change session_id."""
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    assignee_id: Optional[int] = None
    due_date: Optional[date] = None
    status: Optional[str] = Field(
        None, pattern=r"^(open|in_progress|completed|cancelled)$",
    )
    priority: Optional[str] = Field(None, pattern=r"^(low|normal|high)$")


class FollowupComplete(StrictInputSchema):
    """Schema for the dedicated /complete endpoint -- adds a completion note."""
    completion_note: Optional[str] = None


class FollowupResponse(BaseModel):
    id: int
    session_id: int
    title: str
    description: Optional[str] = None
    assignee_id: Optional[int] = None
    assignee_name: Optional[str] = None
    due_date: date
    status: str
    priority: str
    completed_at: Optional[datetime] = None
    completed_by_id: Optional[int] = None
    completion_note: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    created_by_id: Optional[int] = None

    class Config:
        from_attributes = True


class FollowupListResponse(BaseModel):
    followups: list[FollowupResponse]
    total: int


# ----- Referrals ------------------------------------------------------------

class ReferralCreate(StrictInputSchema):
    """Schema for creating a referral on a session.

    Caller supplies EITHER `partner_agency_id` (canonical row) OR
    `agency_name_freetext` (no row yet). The model_validator below enforces
    that at least one is present; the DB-level CHECK constraint is a
    belt-and-suspenders defense.
    """
    partner_agency_id: Optional[int] = None
    agency_name_freetext: Optional[str] = Field(None, max_length=255)
    purpose: str = Field(..., min_length=1, max_length=255)
    status: str = Field(
        "made",
        pattern=r"^(made|scheduled|completed|declined_by_patron|declined_by_agency)$",
    )
    warm_handoff: bool = False
    patron_consent_to_share: bool = False
    notes: Optional[str] = None

    @model_validator(mode="after")
    def _check_agency_present(self):
        if self.partner_agency_id is None and not self.agency_name_freetext:
            raise ValueError(
                "Either partner_agency_id or agency_name_freetext is required.",
            )
        return self


class ReferralUpdate(StrictInputSchema):
    partner_agency_id: Optional[int] = None
    agency_name_freetext: Optional[str] = Field(None, max_length=255)
    purpose: Optional[str] = Field(None, min_length=1, max_length=255)
    status: Optional[str] = Field(
        None,
        pattern=r"^(made|scheduled|completed|declined_by_patron|declined_by_agency)$",
    )
    warm_handoff: Optional[bool] = None
    patron_consent_to_share: Optional[bool] = None
    notes: Optional[str] = None


class ReferralResponse(BaseModel):
    id: int
    session_id: int
    partner_agency_id: Optional[int] = None
    partner_agency_name: Optional[str] = None
    agency_name_freetext: Optional[str] = None
    purpose: str
    status: str
    warm_handoff: bool
    patron_consent_to_share: bool
    notes: Optional[str] = None
    made_at: datetime
    made_by_id: Optional[int] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ReferralListResponse(BaseModel):
    referrals: list[ReferralResponse]
    total: int


# ============================================================================
# Component 7b: Home Visit Day Plan (map-aware "Today's route" view)
# ----------------------------------------------------------------------------
# Feature flag: ``home_visit_day_plan_enabled`` (org-wide, default off).
# Endpoints under /api/v1/parent-onboarding/home-visits/day-plan and
# /api/v1/parent-onboarding/home-visit-access-notes.
# ============================================================================


class HomeVisitAccessNotesRead(BaseModel):
    """Per-patron residence accessibility notes (read shape).

    All boolean fields default to false in the DB; nullable text fields
    return None when the staff hasn't filled them in. The response shape
    is denormalized -- the patron_id stays in the URL, not the body, so
    the consuming UI doesn't have to thread it through.
    """
    has_steps: bool = False
    has_elevator: bool = False
    multi_floor: bool = False
    dog_on_premises: bool = False
    dog_safety_note: Optional[str] = None
    primary_language: Optional[str] = None
    needs_interpreter: bool = False
    buzzer_or_intercom: Optional[str] = None
    parking_notes: Optional[str] = None
    other_notes: Optional[str] = None
    updated_at: Optional[datetime] = None
    updated_by_id: Optional[int] = None

    class Config:
        from_attributes = True


class HomeVisitAccessNotesUpsert(StrictInputSchema):
    """PUT body for /home-visit-access-notes/{patron_id}.

    All fields optional so partial updates are explicit. Server-side, a
    missing field is left unchanged; existing rows are upserted on
    (patron_id) and a new row is created with defaults if none exists.

    ``primary_language`` accepts ISO 639-1 codes optionally with region
    (e.g. ``es-MX``), max 20 chars; format validation is intentionally
    loose -- not all languages staff might enter are in 639-1.
    """
    has_steps: Optional[bool] = None
    has_elevator: Optional[bool] = None
    multi_floor: Optional[bool] = None
    dog_on_premises: Optional[bool] = None
    dog_safety_note: Optional[str] = Field(None, max_length=500)
    primary_language: Optional[str] = Field(None, max_length=20)
    needs_interpreter: Optional[bool] = None
    buzzer_or_intercom: Optional[str] = Field(None, max_length=500)
    parking_notes: Optional[str] = Field(None, max_length=500)
    other_notes: Optional[str] = Field(None, max_length=2000)


class DayPlanLeg(BaseModel):
    """Routing leg between two consecutive day-plan stops.

    ``provider`` is either 'osrm' (real routing) or 'haversine' (great-circle
    distance + speed estimate fallback when OSRM is unreachable). The UI
    surfaces the provider so staff know whether the ETA is real or a guess.
    """
    drive_minutes: int
    walk_minutes: int
    distance_km: float
    provider: str  # 'osrm' | 'haversine'


class DayPlanStop(BaseModel):
    """One stop on a staff visitor's day plan."""
    visit_id: int
    sort_index: int
    scheduled_time: Optional[str] = None
    patron_id: int
    patron_name: Optional[str] = None
    address: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    purpose: HomeVisitPurpose
    status: HomeVisitStatus
    access_notes: Optional[HomeVisitAccessNotesRead] = None
    leg_from_previous: Optional[DayPlanLeg] = None
    manual_order: bool = False


class DayPlanResponse(BaseModel):
    """Day-plan response. The frontend consumes the entire shape per page load."""
    date: date
    visitor_id: int
    stops: list[DayPlanStop]
    total_drive_minutes: int = 0
    total_distance_km: float = 0.0
    warnings: list[str] = []


class DayPlanSortPatch(StrictInputSchema):
    """PATCH body for /home-visits/{id}/day-plan-sort.

    ``sort_index`` = None resets the stop to auto-order by scheduled_time.
    A positive integer places the stop at that 1-based position. The server
    re-normalizes neighbouring indexes so the manual ordering is dense.
    """
    sort_index: Optional[int] = Field(None, ge=1, le=100)


class GeocodeManualOverride(StrictInputSchema):
    """POST body for manual-pin entry on un-geocoded visits.

    Used by the "Drop pin manually" UI on the Today view. Lat/lng are
    written to both the visit row AND the geocode cache (provider='manual')
    so future visits to the same address benefit from the human input.
    """
    lat: float = Field(..., ge=-90, le=90)
    lng: float = Field(..., ge=-180, le=180)


# ----------------------------------------------------------------------------
# Component 9: Resource handouts (catalog + per-session assignments)
# ----------------------------------------------------------------------------
# Spec: docs/superpowers/specs/2026-05-18-l30-parent-onboarding-session-catalog-handout.md


class ResourceHandoutResponse(BaseModel):
    """Read shape for a single catalog row.

    Note the path-vs-url naming: the DB stores ``file_path`` /
    ``preview_thumbnail_path`` (relative to the static handouts root); the
    API surfaces them as ``file_url`` / ``preview_thumbnail_url`` for the
    frontend, which is rendering a real URL. The compose helper in the
    route handler joins them with the static prefix.
    """
    id: int
    slug: str
    title: str
    category: str
    language: str
    description: Optional[str] = None
    file_url: str
    file_size_bytes: Optional[int] = None
    page_count: Optional[int] = None
    preview_thumbnail_url: Optional[str] = None
    tags: list[str] = []
    is_active: bool

    class Config:
        from_attributes = True


class ResourceHandoutListResponse(BaseModel):
    handouts: list[ResourceHandoutResponse]
    total: int


class SessionHandoutCreate(StrictInputSchema):
    """Schema for assigning a handout (or community-resource link) to a
    session.

    Caller supplies EITHER ``resource_handout_id`` (catalog PDF) OR
    ``community_resource_link_id`` (URL-only). The ``model_validator``
    below enforces exactly-one-set; the DB-level CHECK is the
    belt-and-suspenders defense.

    ``given_in_language`` is required (BCP-47): equity reports group by
    this column, so we never want it to drift to NULL.
    """
    resource_handout_id: Optional[int] = None
    community_resource_link_id: Optional[int] = None
    given_at: Optional[datetime] = None
    given_in_language: str = Field(..., min_length=2, max_length=8)
    delivery_method: str = Field(
        "printed",
        pattern=r"^(printed|emailed|linked|given_orally)$",
    )
    notes: Optional[str] = None

    @model_validator(mode="after")
    def _check_exactly_one_target(self):
        has_handout = self.resource_handout_id is not None
        has_link = self.community_resource_link_id is not None
        if not has_handout and not has_link:
            raise ValueError(
                "Either resource_handout_id or community_resource_link_id "
                "is required.",
            )
        if has_handout and has_link:
            raise ValueError(
                "Set exactly one of resource_handout_id or "
                "community_resource_link_id, not both.",
            )
        return self


class SessionHandoutResponse(BaseModel):
    id: int
    session_id: int
    resource_handout_id: Optional[int] = None
    community_resource_link_id: Optional[int] = None
    # Composed: surfaces the handout title or the link name so the FE can
    # render a row without a second round-trip.
    display_title: Optional[str] = None
    given_at: datetime
    given_by_id: Optional[int] = None
    given_by_name: Optional[str] = None
    given_in_language: str
    delivery_method: str
    notes: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class SessionHandoutListResponse(BaseModel):
    handouts: list[SessionHandoutResponse]
    total: int
