"""
Pydantic schemas for board governance module.
"""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field

# ============ Board Member Schemas ============


class BoardMemberBase(BaseModel):
    full_name: str = Field(..., max_length=200)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=50)
    position: str = Field("member", max_length=50)
    term_start_date: datetime
    term_end_date: Optional[datetime] = None
    is_current: bool = True
    bio: Optional[str] = None
    photo_url: Optional[str] = Field(None, max_length=500)
    public_email: Optional[str] = Field(None, max_length=255)
    office_hours: Optional[str] = None


class BoardMemberCreate(BoardMemberBase):
    pass


class BoardMemberUpdate(BaseModel):
    full_name: Optional[str] = Field(None, max_length=200)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=50)
    position: Optional[str] = Field(None, max_length=50)
    term_start_date: Optional[datetime] = None
    term_end_date: Optional[datetime] = None
    is_current: Optional[bool] = None
    bio: Optional[str] = None
    photo_url: Optional[str] = Field(None, max_length=500)
    public_email: Optional[str] = Field(None, max_length=255)
    office_hours: Optional[str] = None


class BoardMemberResponse(BoardMemberBase):
    id: int
    user_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ============ Board Meeting Schemas ============


class NoticePostingLocation(BaseModel):
    """Schema for notice posting location tracking."""
    location: str = Field(..., max_length=100)  # e.g., "website", "bulletin_board", "newspaper"
    url: Optional[str] = Field(None, max_length=1000)
    posted_at: Optional[datetime] = None
    notes: Optional[str] = None


class BoardMeetingBase(BaseModel):
    meeting_type: str = Field("regular", max_length=30)
    title: str = Field(..., max_length=500)
    description: Optional[str] = None
    scheduled_date: datetime
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    location: Optional[str] = Field(None, max_length=500)
    is_virtual: bool = False
    virtual_meeting_url: Optional[str] = Field(None, max_length=1000)
    # Public participation
    public_comment_enabled: bool = True
    public_comment_instructions: Optional[str] = None
    accessibility_info: Optional[str] = None
    # Executive session
    has_executive_session: bool = False
    executive_session_reason: Optional[str] = None
    # Notice settings
    notice_lead_days_required: int = 2


class BoardMeetingCreate(BoardMeetingBase):
    pass


class BoardMeetingUpdate(BaseModel):
    meeting_type: Optional[str] = Field(None, max_length=30)
    title: Optional[str] = Field(None, max_length=500)
    description: Optional[str] = None
    scheduled_date: Optional[datetime] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    location: Optional[str] = Field(None, max_length=500)
    is_virtual: Optional[bool] = None
    virtual_meeting_url: Optional[str] = Field(None, max_length=1000)
    # Public participation
    public_comment_enabled: Optional[bool] = None
    public_comment_instructions: Optional[str] = None
    accessibility_info: Optional[str] = None
    # Executive session
    has_executive_session: Optional[bool] = None
    executive_session_reason: Optional[str] = None
    # Notice settings
    notice_lead_days_required: Optional[int] = None


class BoardMeetingResponse(BoardMeetingBase):
    id: int
    is_cancelled: bool = False
    cancellation_reason: Optional[str] = None
    quorum_met: Optional[bool] = None
    minutes_approved: bool = False
    agenda_published_at: Optional[datetime] = None
    agenda_published_by_id: Optional[int] = None
    # Notice compliance fields
    notice_status: str = "not_posted"
    notice_posted_at: Optional[datetime] = None
    notice_posted_by_id: Optional[int] = None
    notice_posting_locations: Optional[List[NoticePostingLocation]] = []
    notice_document_id: Optional[int] = None
    created_at: datetime
    created_by_id: int
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ============ Public Meeting Notice Schemas ============


class NoticeGenerateRequest(BaseModel):
    """Request to generate a public meeting notice."""
    include_agenda: bool = True
    include_accessibility_info: bool = True
    custom_header: Optional[str] = None
    custom_footer: Optional[str] = None


class NoticePostRequest(BaseModel):
    """Request to post a notice to a location."""
    location: str = Field(..., max_length=100)  # e.g., "website", "bulletin_board", "newspaper"
    url: Optional[str] = Field(None, max_length=1000)
    notes: Optional[str] = None


class NoticeComplianceStatus(BaseModel):
    """Status of public meeting notice compliance."""
    meeting_id: int
    meeting_title: str
    scheduled_date: datetime
    notice_status: str
    notice_posted_at: Optional[datetime] = None
    notice_lead_days_required: int
    actual_lead_days: Optional[float] = None
    is_compliant: bool
    compliance_issues: List[str] = []
    posting_locations: List[NoticePostingLocation] = []
    agenda_published: bool = False
    has_accessibility_info: bool = False


class NoticeResponse(BaseModel):
    """Response containing generated notice content."""
    meeting_id: int
    notice_content: str
    generated_at: datetime
    includes_agenda: bool
    includes_accessibility_info: bool


# ============ Agenda Item Schemas ============


class AgendaItemBase(BaseModel):
    item_number: str = Field(..., max_length=20)
    title: str = Field(..., max_length=500)
    description: Optional[str] = None
    presenter: Optional[str] = Field(None, max_length=200)
    estimated_duration_minutes: Optional[int] = None
    sort_order: int = 0
    requires_action: bool = False
    action_type: Optional[str] = Field(None, max_length=100)


class AgendaItemCreate(AgendaItemBase):
    meeting_id: int


class AgendaItemUpdate(BaseModel):
    item_number: Optional[str] = Field(None, max_length=20)
    title: Optional[str] = Field(None, max_length=500)
    description: Optional[str] = None
    presenter: Optional[str] = Field(None, max_length=200)
    estimated_duration_minutes: Optional[int] = None
    sort_order: Optional[int] = None
    requires_action: Optional[bool] = None
    action_type: Optional[str] = Field(None, max_length=100)
    action_taken: Optional[str] = None
    vote_result: Optional[str] = Field(None, max_length=200)


class AgendaItemResponse(AgendaItemBase):
    id: int
    meeting_id: int
    action_taken: Optional[str] = None
    vote_result: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ============ Board Minutes Schemas ============


class BoardMinutesBase(BaseModel):
    status: str = Field("not_started", max_length=50)
    sections: Optional[List] = []
    meeting_called_to_order_at: Optional[datetime] = None
    meeting_adjourned_at: Optional[datetime] = None
    members_present: Optional[List] = []
    members_absent: Optional[List] = []
    members_excused: Optional[List] = []
    guests_present: Optional[List] = []
    quorum_met: Optional[bool] = None
    quorum_count: Optional[str] = None
    recording_url: Optional[str] = None
    notes: Optional[str] = None
    public_notes: Optional[str] = None


class BoardMinutesCreate(BoardMinutesBase):
    meeting_id: int


class BoardMinutesUpdate(BoardMinutesBase):
    pass


class BoardMinutesResponse(BoardMinutesBase):
    id: int
    meeting_id: int
    approved: bool = False
    approved_at: Optional[datetime] = None
    approved_by_id: Optional[int] = None
    approval_vote_result: Optional[str] = None
    published_at: Optional[datetime] = None
    published_by_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class BoardMinutesPublish(BaseModel):
    public_notes: Optional[str] = None


# ============ Board Document Schemas ============


class BoardDocumentBase(BaseModel):
    document_type: str = Field(..., max_length=50)
    title: str = Field(..., max_length=500)
    description: Optional[str] = None
    filename: str = Field(..., max_length=500)
    file_path: str = Field(..., max_length=1000)
    file_size_bytes: Optional[int] = None
    mime_type: Optional[str] = Field(None, max_length=100)
    is_public: bool = True


class BoardDocumentCreate(BoardDocumentBase):
    meeting_id: Optional[int] = None


class BoardDocumentUpdate(BaseModel):
    document_type: Optional[str] = Field(None, max_length=50)
    title: Optional[str] = Field(None, max_length=500)
    description: Optional[str] = None
    is_public: Optional[bool] = None


class BoardDocumentResponse(BoardDocumentBase):
    id: int
    meeting_id: Optional[int] = None
    status: str
    published_date: Optional[datetime] = None
    published_by_id: Optional[int] = None
    view_count: int = 0
    download_count: int = 0
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ============ Board Vote Schemas ============


class BoardVoteBase(BaseModel):
    title: str = Field(..., max_length=500)
    description: str
    vote_type: str = Field("simple_majority", max_length=50)
    opens_at: datetime
    closes_at: datetime
    quorum_required: int = 4


class BoardVoteCreate(BoardVoteBase):
    meeting_id: Optional[int] = None


class BoardVoteUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=500)
    description: Optional[str] = None
    vote_type: Optional[str] = Field(None, max_length=50)
    opens_at: Optional[datetime] = None
    closes_at: Optional[datetime] = None
    quorum_required: Optional[int] = None


class BoardVoteResponse(BoardVoteBase):
    id: int
    meeting_id: Optional[int] = None
    status: str
    passed: Optional[bool] = None
    final_tally_yes: int = 0
    final_tally_no: int = 0
    final_tally_abstain: int = 0
    closed_at_actual: Optional[datetime] = None
    closed_by_id: Optional[int] = None
    created_at: datetime
    created_by_id: int
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ============ Vote Cast Schemas ============


class VoteCastCreate(BaseModel):
    choice: str = Field(..., pattern="^(yes|no|abstain)$")
    comment: Optional[str] = Field(None, max_length=1000)


class VoteCastResponse(BaseModel):
    id: int
    vote_id: int
    board_member_id: int
    choice: str
    comment: Optional[str] = None
    cast_at: datetime

    class Config:
        from_attributes = True


# ============ Meeting Attendance Schemas ============


class AttendanceBase(BaseModel):
    rsvp_status: str = Field("no_response", max_length=30)
    rsvp_notes: Optional[str] = None
    is_voting_member: bool = True
    is_guest: bool = False
    guest_affiliation: Optional[str] = Field(None, max_length=200)


class AttendanceCreate(AttendanceBase):
    user_id: int


class AttendanceUpdate(BaseModel):
    rsvp_status: Optional[str] = Field(None, max_length=30)
    rsvp_notes: Optional[str] = None
    attendance_status: Optional[str] = Field(None, max_length=30)
    attended_remotely: Optional[bool] = None
    remote_connection_method: Optional[str] = Field(None, max_length=100)
    absence_reason: Optional[str] = None


class AttendanceCheckIn(BaseModel):
    attendance_status: str = Field("present", pattern="^(present|tardy|left_early)$")
    attended_remotely: bool = False
    remote_connection_method: Optional[str] = Field(None, max_length=100)


class AttendanceResponse(AttendanceBase):
    id: int
    meeting_id: int
    user_id: int
    attendance_status: Optional[str] = None
    checked_in_at: Optional[datetime] = None
    checked_out_at: Optional[datetime] = None
    attended_remotely: bool = False
    remote_connection_method: Optional[str] = None
    absence_reason: Optional[str] = None
    rsvp_at: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ============ Action Item Schemas ============


class ActionItemBase(BaseModel):
    title: str = Field(..., max_length=500)
    description: Optional[str] = None
    assigned_to_name: Optional[str] = Field(None, max_length=200)
    priority: str = Field("medium", pattern="^(low|medium|high|critical)$")
    due_date: Optional[datetime] = None
    requires_board_update: bool = False


class ActionItemCreate(ActionItemBase):
    agenda_item_id: Optional[int] = None
    assigned_to_id: Optional[int] = None


class ActionItemUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=500)
    description: Optional[str] = None
    assigned_to_id: Optional[int] = None
    assigned_to_name: Optional[str] = Field(None, max_length=200)
    priority: Optional[str] = Field(None, pattern="^(low|medium|high|critical)$")
    due_date: Optional[datetime] = None
    progress_percentage: Optional[int] = Field(None, ge=0, le=100)
    notes: Optional[str] = None
    requires_board_update: Optional[bool] = None


class ActionItemStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(not_started|in_progress|completed|cancelled|on_hold)$")
    notes: Optional[str] = None


class ActionItemResponse(ActionItemBase):
    id: int
    meeting_id: int
    agenda_item_id: Optional[int] = None
    assigned_to_id: Optional[int] = None
    assigned_by_id: Optional[int] = None
    status: str
    progress_percentage: int = 0
    notes: Optional[str] = None
    completed_at: Optional[datetime] = None
    board_update_provided: bool = False
    board_update_meeting_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ============ Meeting Brief Schemas ============


class BriefResponse(BaseModel):
    id: int
    meeting_id: int
    status: str
    brief_content: Optional[str] = None
    key_discussion_points: Optional[List] = None
    recommended_questions: Optional[List] = None
    background_context: Optional[str] = None
    model_used: Optional[str] = None
    generation_time_ms: Optional[int] = None
    error_message: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
