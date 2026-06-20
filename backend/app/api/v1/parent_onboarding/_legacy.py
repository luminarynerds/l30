# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Parent Onboarding API Endpoints

Provides endpoints for the 7-component parent onboarding system:
1. Welcome onboarding sessions (in-person intake)
2. Care coordinator assignments and check-ins
3. Resource guide management (hybrid CMS/i18n)
4. Emergency childcare sessions and registration
5. Parent connection groups
6. Social service enrollment facilitation
7. Home visit scheduling and tracking
"""
import contextlib
from datetime import date, datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....models.parent_onboarding import (
    CareCoordinatorAssignment, CareCoordinatorCheckIn,
    ChildcareRegistration, ChildcareRegistrationStatus, ChildcareSession,
    HomeVisitAccessNotes,
    ParentConnectionGroup, ParentConnectionGroupMeeting, ParentConnectionGroupMember,
    ParentHomeVisit, ParentOnboardingSession,
    ParentResourceGuideFlag,
    ParentResourceGuideItem, ParentResourceGuideSection,
    ResourceGuideFlagReason, ResourceGuideFlagStatus,
    ServiceEnrollmentFacilitation,
)
from ....models.user import User, UserRole
from ....schemas.parent_onboarding import (
    ArchiveGroupRequest, ArchiveGroupResponse,
    CancelMeetingRequest, CapacityConflictDetail,
    CareCheckInCreate, CareCheckInListResponse, CareCheckInResponse,
    CareCoordinatorAssignmentCreate, CareCoordinatorAssignmentListResponse,
    CareCoordinatorAssignmentResponse, CareCoordinatorAssignmentUpdate,
    ChildcareCheckoutRequest,
    ChildcareRegistrationCreate, ChildcareRegistrationResponse,
    ChildcareRegistrationUpdate,
    ChildcareRosterCounts, ChildcareRosterEntry, ChildcareRosterResponse,
    ChildcareSessionCreate, ChildcareSessionListResponse,
    ChildcareSessionResponse, ChildcareSessionUpdate,
    EnrollMemberResponse, GroupMemberDetailResponse,
    GroupMembersListResponse, GroupMeetingResponse, GroupMeetingsListResponse,
    MeetingDispatchResponse, RescheduleMeetingRequest, StaffEnrollRequest,
    ParentConnectionGroupCreate, ParentConnectionGroupListResponse,
    ParentConnectionGroupResponse, ParentConnectionGroupUpdate,
    ConfidentialJoinRequest, ConfidentialJoinRequestResponse,
    ApprovalQueueResponse, DecideRequestPayload, DecideRequestResponse,
    ParentHomeVisitComplete, ParentHomeVisitCreate,
    ParentHomeVisitListResponse, ParentHomeVisitResponse,
    ParentHomeVisitUpdate,
    HomeVisitCancelRequest, HomeVisitCompleteRequest, HomeVisitConfirmRequest,
    HomeVisitConflictItem, HomeVisitConflictResponse,
    HomeVisitRescheduleRequest, HomeVisitRescheduleResponse,
    HomeVisitSafetyCheckinRequest, HomeVisitSafetyResponse,
    HomeVisitStatusHistoryItem, HomeVisitStatusHistoryResponse,
    OverdueHomeVisitListResponse, OverdueHomeVisitSummary,
    DayPlanResponse, DayPlanSortPatch,
    GeocodeManualOverride,
    HomeVisitAccessNotesRead, HomeVisitAccessNotesUpsert,
    ParentOnboardingDashboard,
    ParentOnboardingSessionComplete, ParentOnboardingSessionCreate,
    ParentOnboardingSessionListResponse, ParentOnboardingSessionResponse,
    ParentOnboardingSessionUpdate,
    ResourceGuideFlagCreate, ResourceGuideFlagItemSnapshot,
    ResourceGuideFlagResponse, ResourceGuideFlagUpdate,
    ResourceGuideItemCreate, ResourceGuideItemResponse, ResourceGuideItemUpdate,
    ResourceGuideSectionCreate, ResourceGuideSectionResponse,
    ResourceGuideSectionUpdate,
    ServiceEnrollmentCreate, ServiceEnrollmentListResponse,
    ServiceEnrollmentResponse, ServiceEnrollmentUpdate,
)
from ....services.organization_features_service import OrganizationFeaturesService
from ....services.parent_onboarding import (
    CareCoordinatorService, ChildcareService, ConnectionGroupService,
    HomeVisitSafetyService, HomeVisitService, InvalidHomeVisitTransitionError,
    ParentOnboardingDashboardService,
    ParentOnboardingSessionService, PickupNotAuthorized,
    ResourceGuideService, ServiceEnrollmentService,
)
from ....services.organization_features_service import OrganizationFeaturesService
from ....services import home_visit_day_plan_service as day_plan_service
from ....services import pii_access_log_service
from ....services import family_snapshot_service
from ....schemas.family_snapshot import (
    FamilySnapshotResponse,
    PatronConsentDecision,
    PatronConsentRead,
    PatronConsentStatusResponse,
)
# pii_audit imported *after* models to avoid a known circular when this
# module is loaded before app.models.__init__ finishes resolving.
from ....core.pii_audit import log_pii_access
from ..auth import get_current_user
from ..dependencies import require_authenticated, require_library_admin, require_staff

legacy_router = APIRouter()


# ============================================================================
# Component 1: Welcome Onboarding Sessions
# ============================================================================

@legacy_router.post("/sessions", response_model=ParentOnboardingSessionResponse, status_code=status.HTTP_201_CREATED)
async def create_session(
    data: ParentOnboardingSessionCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Schedule a new parent onboarding session (staff-only)."""
    session = await ParentOnboardingSessionService.create_session(db, data.model_dump())
    return ParentOnboardingSessionResponse.model_validate(session)


@legacy_router.get("/sessions", response_model=ParentOnboardingSessionListResponse)
async def list_sessions(
    status_filter: Optional[str] = Query(None, alias="status"),
    branch_id: Optional[int] = None,
    staff_id: Optional[int] = None,
    patron_id: Optional[int] = None,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """List parent onboarding sessions."""
    sessions, total = await ParentOnboardingSessionService.list_sessions(
        db, status=status_filter, branch_id=branch_id,
        staff_id=staff_id, patron_id=patron_id, limit=limit, offset=offset,
    )
    return ParentOnboardingSessionListResponse(
        sessions=[ParentOnboardingSessionResponse.model_validate(s) for s in sessions],
        total=total, limit=limit, offset=offset,
    )


@legacy_router.get("/sessions/{session_id}", response_model=ParentOnboardingSessionResponse)
async def get_session(
    session_id: int,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific session."""
    session = await ParentOnboardingSessionService.get_session(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return ParentOnboardingSessionResponse.model_validate(session)


@legacy_router.patch("/sessions/{session_id}", response_model=ParentOnboardingSessionResponse)
async def update_session(
    session_id: int,
    data: ParentOnboardingSessionUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update a session (staff-only)."""
    session = await ParentOnboardingSessionService.get_session(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(session, key, value)
    await db.flush()
    await db.refresh(session)
    return ParentOnboardingSessionResponse.model_validate(session)


@legacy_router.post("/sessions/{session_id}/complete", response_model=ParentOnboardingSessionResponse)
async def complete_session(
    session_id: int,
    data: ParentOnboardingSessionComplete,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Mark a session as completed with outcomes (staff-only)."""
    session = await ParentOnboardingSessionService.get_session(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    session = await ParentOnboardingSessionService.complete_session(db, session, data.model_dump())
    return ParentOnboardingSessionResponse.model_validate(session)


# ============================================================================
# Component 2: Care Coordinator
# ============================================================================

@legacy_router.post("/care-assignments", response_model=CareCoordinatorAssignmentResponse, status_code=status.HTTP_201_CREATED)
async def create_care_assignment(
    data: CareCoordinatorAssignmentCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Assign a care coordinator to a family (staff-only)."""
    assignment = await CareCoordinatorService.create_assignment(db, data.model_dump())
    return CareCoordinatorAssignmentResponse.model_validate(assignment)


@legacy_router.get("/care-assignments", response_model=CareCoordinatorAssignmentListResponse)
async def list_care_assignments(
    status_filter: Optional[str] = Query(None, alias="status"),
    coordinator_id: Optional[int] = None,
    patron_id: Optional[int] = None,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List care coordinator assignments (staff-only)."""
    assignments, total = await CareCoordinatorService.list_assignments(
        db, status=status_filter, coordinator_id=coordinator_id,
        patron_id=patron_id, limit=limit, offset=offset,
    )
    return CareCoordinatorAssignmentListResponse(
        assignments=[CareCoordinatorAssignmentResponse.model_validate(a) for a in assignments],
        total=total, limit=limit, offset=offset,
    )


@legacy_router.get("/care-assignments/{assignment_id}", response_model=CareCoordinatorAssignmentResponse)
async def get_care_assignment(
    assignment_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific care assignment with check-in history (staff-only)."""
    assignment = await CareCoordinatorService.get_assignment(db, assignment_id)
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return CareCoordinatorAssignmentResponse.model_validate(assignment)


@legacy_router.patch("/care-assignments/{assignment_id}", response_model=CareCoordinatorAssignmentResponse)
async def update_care_assignment(
    assignment_id: int,
    data: CareCoordinatorAssignmentUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update a care assignment (staff-only)."""
    assignment = await CareCoordinatorService.get_assignment(db, assignment_id)
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(assignment, key, value)
    await db.flush()
    await db.refresh(assignment)
    return CareCoordinatorAssignmentResponse.model_validate(assignment)


@legacy_router.post("/care-assignments/{assignment_id}/check-ins", response_model=CareCheckInResponse, status_code=status.HTTP_201_CREATED)
async def create_check_in(
    assignment_id: int,
    data: CareCheckInCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Log a check-in for a care assignment (staff-only)."""
    assignment = await CareCoordinatorService.get_assignment(db, assignment_id)
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    check_in = await CareCoordinatorService.create_check_in(db, assignment_id, data.model_dump())
    return CareCheckInResponse.model_validate(check_in)


@legacy_router.get("/care-assignments/{assignment_id}/check-ins", response_model=CareCheckInListResponse)
async def list_check_ins(
    assignment_id: int,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List check-ins for a care assignment (staff-only)."""
    result = await db.execute(
        select(CareCoordinatorCheckIn)
        .where(CareCoordinatorCheckIn.assignment_id == assignment_id)
        .order_by(CareCoordinatorCheckIn.scheduled_date.desc())
        .limit(limit).offset(offset)
    )
    check_ins = list(result.scalars().all())
    from sqlalchemy import func as sqlfunc
    total = (await db.execute(
        select(sqlfunc.count(CareCoordinatorCheckIn.id))
        .where(CareCoordinatorCheckIn.assignment_id == assignment_id)
    )).scalar() or 0
    return CareCheckInListResponse(
        check_ins=[CareCheckInResponse.model_validate(c) for c in check_ins],
        total=total, limit=limit, offset=offset,
    )


# ============================================================================
# Component 3: Resource Guide
# ============================================================================

def _build_item_response(
    item: ParentResourceGuideItem,
    *,
    stale_after_months: int,
    lang: Optional[str] = None,
) -> ResourceGuideItemResponse:
    verified_by_name: Optional[str] = None
    if item.verified_by is not None:
        # Prefer full_name; fall back to email local-part; ultimately the id
        # so the UI never renders "by None".
        full = getattr(item.verified_by, "full_name", None)
        if full and str(full).strip():
            verified_by_name = str(full)
        else:
            email = getattr(item.verified_by, "email", None) or ""
            verified_by_name = email.split("@", 1)[0] if email else f"#{item.verified_by_id}"

    # Multilingual: substitute title/description if a translation exists.
    translations_raw: dict = dict(item.translations or {})
    title_out: str = item.title
    description_out: Optional[str] = item.description
    if lang:
        # Empty string and missing key both fall back; only a non-empty
        # translated string overrides. This keeps a half-filled
        # translation document from blanking the UI.
        entry = translations_raw.get(lang) or {}
        if isinstance(entry, dict):
            t_title = entry.get("title")
            if isinstance(t_title, str) and t_title.strip():
                title_out = t_title
            t_desc = entry.get("description")
            if isinstance(t_desc, str) and t_desc.strip():
                description_out = t_desc

    return ResourceGuideItemResponse(
        id=item.id,
        section_id=item.section_id,
        title=title_out,
        description=description_out,
        contact_info=item.contact_info,
        url=item.url,
        languages=list(item.languages or []),
        translations=translations_raw,
        display_order=item.display_order,
        last_verified_at=item.last_verified_at,
        verified_by_id=item.verified_by_id,
        verified_by_name=verified_by_name,
        stale=ResourceGuideService.is_item_stale(item, stale_after_months),
        open_flag_count=ResourceGuideService.count_open_flags(item),
    )


def _build_section_response(
    section: ParentResourceGuideSection,
    *,
    stale_after_months: int,
    lang: Optional[str] = None,
) -> ResourceGuideSectionResponse:
    return ResourceGuideSectionResponse(
        id=section.id,
        title_key=section.title_key,
        icon=section.icon,
        display_order=section.display_order,
        is_active=section.is_active,
        branch_id=section.branch_id,
        items=[
            _build_item_response(it, stale_after_months=stale_after_months, lang=lang)
            for it in section.items
        ],
        created_at=getattr(section, "created_at", None),
    )


def _build_flag_response(flag: ParentResourceGuideFlag) -> ResourceGuideFlagResponse:
    flagged_by_name: Optional[str] = None
    if flag.flagged_by is not None:
        full = getattr(flag.flagged_by, "full_name", None)
        flagged_by_name = (
            str(full)
            if full and str(full).strip()
            else (getattr(flag.flagged_by, "email", "") or "").split("@", 1)[0] or None
        )
    resolved_by_name: Optional[str] = None
    if flag.resolved_by is not None:
        full = getattr(flag.resolved_by, "full_name", None)
        resolved_by_name = (
            str(full)
            if full and str(full).strip()
            else (getattr(flag.resolved_by, "email", "") or "").split("@", 1)[0] or None
        )
    snapshot: Optional[ResourceGuideFlagItemSnapshot] = None
    if flag.item is not None:
        snapshot = ResourceGuideFlagItemSnapshot(
            id=flag.item.id,
            section_id=flag.item.section_id,
            title=flag.item.title,
            contact_info=flag.item.contact_info,
            url=flag.item.url,
        )
    return ResourceGuideFlagResponse(
        id=flag.id,
        item_id=flag.item_id,
        flagged_by_id=flag.flagged_by_id,
        flagged_by_name=flagged_by_name,
        reason_code=flag.reason_code,
        comment=flag.comment,
        status=flag.status,
        resolution=flag.resolution,
        resolution_notes=flag.resolution_notes,
        resolved_by_id=flag.resolved_by_id,
        resolved_by_name=resolved_by_name,
        resolved_at=flag.resolved_at,
        created_at=flag.created_at,
        updated_at=flag.updated_at,
        item=snapshot,
    )


@legacy_router.get("/resource-guide/sections", response_model=list[ResourceGuideSectionResponse])
async def list_resource_guide_sections(
    branch_id: Optional[int] = None,
    lang: Optional[str] = Query(
        None,
        max_length=10,
        pattern=r"^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$",
        description=(
            "Optional ISO 639-1 code (lowercase, with optional region tag) "
            "to substitute title/description with that language's "
            "translation when present."
        ),
    ),
    db: AsyncSession = Depends(get_db),
):
    """List resource guide sections with items (public).

    Multilingual: when `lang` is provided, items whose `translations[lang]`
    has a non-empty `title`/`description` get those substituted at the
    top level. Items lacking that language are still returned -- the
    client decides whether to mark them with a fallback marker. The
    `translations` map is always present in each item for the staff edit
    surface.
    """
    from ...core.config import get_settings
    stale_months = get_settings().parent_resource_stale_after_months
    sections = await ResourceGuideService.list_sections(db, branch_id=branch_id)
    return [
        _build_section_response(s, stale_after_months=stale_months, lang=lang)
        for s in sections
    ]


@legacy_router.post("/resource-guide/sections", response_model=ResourceGuideSectionResponse, status_code=status.HTTP_201_CREATED)
async def create_resource_guide_section(
    data: ResourceGuideSectionCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a resource guide section (staff-only)."""
    section = await ResourceGuideService.create_section(db, data.model_dump())
    return ResourceGuideSectionResponse.model_validate(section)


@legacy_router.patch("/resource-guide/sections/{section_id}", response_model=ResourceGuideSectionResponse)
async def update_resource_guide_section(
    section_id: int,
    data: ResourceGuideSectionUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update a resource guide section (staff-only)."""
    result = await db.execute(
        select(ParentResourceGuideSection).where(ParentResourceGuideSection.id == section_id)
    )
    section = result.scalar_one_or_none()
    if not section:
        raise HTTPException(status_code=404, detail="Section not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(section, key, value)
    await db.flush()
    await db.refresh(section)
    return ResourceGuideSectionResponse.model_validate(section)


@legacy_router.post("/resource-guide/sections/{section_id}/items", response_model=ResourceGuideItemResponse, status_code=status.HTTP_201_CREATED)
async def create_resource_guide_item(
    section_id: int,
    data: ResourceGuideItemCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Add an item to a resource guide section (staff-only)."""
    item = await ResourceGuideService.create_item(db, section_id, data.model_dump())
    return ResourceGuideItemResponse.model_validate(item)


@legacy_router.patch("/resource-guide/items/{item_id}", response_model=ResourceGuideItemResponse)
async def update_resource_guide_item(
    item_id: int,
    data: ResourceGuideItemUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update a resource guide item (staff-only).

    `translations` is diff-merged: each key in the incoming map either
    sets (or replaces) a single language's entry, or -- when the value
    is null -- removes that language. Languages not mentioned in the
    payload are preserved untouched. Omitting `translations` from the
    payload leaves the whole map alone (the common case for non-i18n
    edits).
    """
    result = await db.execute(
        select(ParentResourceGuideItem).where(ParentResourceGuideItem.id == item_id)
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    payload = data.model_dump(exclude_unset=True)
    # Translations need merge semantics; pop them out of the generic
    # setattr loop and handle separately. The Pydantic schema validates
    # each entry's shape; the merge below preserves languages the caller
    # didn't mention.
    incoming_translations = payload.pop("translations", None)
    for key, value in payload.items():
        setattr(item, key, value)

    if incoming_translations is not None:
        # Copy existing JSONB into a plain dict so SQLAlchemy detects the
        # mutation (assigning back to item.translations triggers the
        # dirty flag; in-place mutation of a JSONB column can be missed
        # without MutableDict tracking, which is not configured here).
        merged: dict = dict(item.translations or {})
        for lang_code, entry in incoming_translations.items():
            if entry is None:
                # Explicit null = delete this language.
                merged.pop(lang_code, None)
            else:
                # Pydantic gave us a model_dump'd dict; store as-is.
                merged[lang_code] = entry
        item.translations = merged

    await db.flush()
    await db.refresh(item)
    return ResourceGuideItemResponse.model_validate(item)


@legacy_router.delete("/resource-guide/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_resource_guide_item(
    item_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Delete a resource guide item (staff-only)."""
    result = await db.execute(
        select(ParentResourceGuideItem).where(ParentResourceGuideItem.id == item_id)
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    await db.delete(item)


# ----------------------------------------------------------------------------
# Component 3: Resource Guide -- verification trail
# Spec: docs/superpowers/specs/2026-05-18-l30-parent-onboarding-resources-verification-trail.md
# ----------------------------------------------------------------------------

@legacy_router.post(
    "/resource-guide/items/{item_id}/verify",
    response_model=ResourceGuideItemResponse,
)
async def verify_resource_guide_item(
    item_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Mark a resource guide item as freshly verified (staff-only).

    Sets `last_verified_at = now()`, `verified_by_id = current_user.id`,
    auto-resolves any open flags on the item with `verified_current`.
    Idempotent: re-verifying just advances the timestamp.
    """
    item = await ResourceGuideService.verify_item(db, item_id, current_user)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    from ...core.config import get_settings
    return _build_item_response(
        item, stale_after_months=get_settings().parent_resource_stale_after_months
    )


@legacy_router.post(
    "/resource-guide/items/{item_id}/flags",
    response_model=ResourceGuideFlagResponse,
    status_code=status.HTTP_201_CREATED,
)
async def flag_resource_guide_item(
    item_id: int,
    data: ResourceGuideFlagCreate,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """File a flag against a resource guide item.

    Any authenticated user may flag (the staff page is the only entry today,
    but the endpoint is intentionally open so a future patron-facing
    resources page can reuse it). The route is fail-secure: an unknown
    `reason_code` 422s at the schema layer (StrictInputSchema + enum
    validation). On success the last verifier / editor is notified
    out-of-band; route returns the new flag immediately.
    """
    flag = await ResourceGuideService.flag_item(
        db,
        item_id=item_id,
        flagged_by=current_user,
        reason_code=data.reason_code,
        comment=data.comment,
    )
    if flag is None:
        raise HTTPException(status_code=404, detail="Item not found")

    # Fire notification path. Failures here MUST NOT 500 the flag-create
    # response: the flag is the system of record; the email is best-effort.
    # Daily cap can silently swallow the email (feedback_l30_email_safeguard_cap_masks_failure)
    # so we explicitly do not surface email failures to the client.
    try:
        from ...services.parent_resource_flag_notify import notify_flag_filed
        await notify_flag_filed(db, flag, flagged_by=current_user)
    except Exception:  # pragma: no cover -- notification failures are out-of-band
        import logging as _logging
        _logging.getLogger(__name__).exception(
            "parent_resource_flag notification failed; flag still created",
            extra={"flag_id": flag.id, "item_id": flag.item_id},
        )

    # Re-fetch the flag with item snapshot loaded so the response carries
    # context for the optimistic-UI toast / log entry.
    flag_full = (
        await db.execute(
            select(ParentResourceGuideFlag)
            .options(
                selectinload(ParentResourceGuideFlag.item),
                selectinload(ParentResourceGuideFlag.flagged_by),
                selectinload(ParentResourceGuideFlag.resolved_by),
            )
            .where(ParentResourceGuideFlag.id == flag.id)
        )
    ).scalar_one()
    return _build_flag_response(flag_full)


@legacy_router.get(
    "/resource-guide/flags",
    response_model=list[ResourceGuideFlagResponse],
)
async def list_resource_guide_flags(
    status_filter: Optional[ResourceGuideFlagStatus] = Query(
        None, alias="status",
        description="Filter by status; omit to return all statuses.",
    ),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff queue: list flags ordered oldest first (FIFO triage)."""
    flags = await ResourceGuideService.list_flags(db, status=status_filter)
    return [_build_flag_response(f) for f in flags]


@legacy_router.patch(
    "/resource-guide/flags/{flag_id}",
    response_model=ResourceGuideFlagResponse,
)
async def patch_resource_guide_flag(
    flag_id: int,
    data: ResourceGuideFlagUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Patch a flag's status / resolution (staff-only).

    The convenience verb is `POST /items/{id}/verify`, which auto-resolves
    all flags on the item; this endpoint exists for the queue UI to triage
    a single flag without forcing a verify-or-edit (e.g., dismissing an
    invalid flag).
    """
    flag = await ResourceGuideService.resolve_flag(
        db,
        flag_id=flag_id,
        user=current_user,
        new_status=data.status,
        resolution=data.resolution,
        resolution_notes=data.resolution_notes,
    )
    if flag is None:
        raise HTTPException(status_code=404, detail="Flag not found")
    return _build_flag_response(flag)


# ============================================================================
# Component 4: Emergency Childcare
# ============================================================================

@legacy_router.post("/childcare/sessions", response_model=ChildcareSessionResponse, status_code=status.HTTP_201_CREATED)
async def create_childcare_session(
    data: ChildcareSessionCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a childcare session (staff-only)."""
    session = await ChildcareService.create_session(db, data.model_dump())
    return ChildcareSessionResponse(
        **{k: v for k, v in session.__dict__.items() if not k.startswith("_")},
        registered_count=0,
    )


@legacy_router.get("/childcare/sessions", response_model=ChildcareSessionListResponse)
async def list_childcare_sessions(
    branch_id: Optional[int] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """List childcare sessions.

    Filters are inclusive on both ends. ``from_date`` and ``to_date`` are
    independent -- callers may pass either, both, or neither. ``status``
    accepts any value from :class:`ChildcareSessionStatus`.
    """
    sessions, total = await ChildcareService.list_sessions(
        db, branch_id=branch_id, from_date=from_date, to_date=to_date,
        status=status_filter, limit=limit, offset=offset,
    )
    return ChildcareSessionListResponse(
        sessions=[
            ChildcareSessionResponse(
                **{k: v for k, v in s.__dict__.items() if not k.startswith("_") and k != "registrations"},
                registered_count=len([r for r in (s.registrations or []) if r.status in ("registered", "checked_in")]),
            )
            for s in sessions
        ],
        total=total, limit=limit, offset=offset,
    )


@legacy_router.patch(
    "/childcare/sessions/{session_id}",
    response_model=ChildcareSessionResponse,
)
async def update_childcare_session(
    session_id: int,
    data: ChildcareSessionUpdate,
    # NOTE: gated to library_admin to match the pattern used by other
    # parent-onboarding admin endpoints in this module (resource-guide
    # sections, etc.). ``require_library_admin`` is STRICT -- only the
    # LIBRARY_ADMIN role passes; ADMIN / SUPER_ADMIN / DIRECTOR are NOT
    # included. This is intentional; see app/api/v1/dependencies.py.
    current_user: User = Depends(require_library_admin),
    db: AsyncSession = Depends(get_db),
):
    """Update an existing childcare session (library_admin only).

    Wires the previously orphaned :class:`ChildcareSessionUpdate` schema.
    ``branch_id`` and ``date`` are immutable post-create (mutating them
    would orphan existing registrations); the schema does not expose them.

    Returns 404 if the session does not exist. Returns 422 if
    ``max_children`` would drop below the current count of active
    registrations (``registered`` + ``checked_in``).
    """
    updates = data.model_dump(exclude_unset=True)
    try:
        session = await ChildcareService.update_session(db, session_id, updates)
    except ValueError as e:
        # Service surfaces "not found" and "max_children below active count"
        # as ValueError; map to the appropriate HTTP status.
        msg = str(e)
        if "not found" in msg.lower():
            raise HTTPException(status_code=404, detail=msg) from e
        raise HTTPException(status_code=422, detail=msg) from e

    return ChildcareSessionResponse(
        **{k: v for k, v in session.__dict__.items() if not k.startswith("_") and k != "registrations"},
        registered_count=len([
            r for r in (session.registrations or [])
            if r.status in ("registered", "checked_in")
        ]),
    )


@legacy_router.post("/childcare/sessions/{session_id}/register", response_model=ChildcareRegistrationResponse, status_code=status.HTTP_201_CREATED)
async def register_for_childcare(
    session_id: int,
    data: ChildcareRegistrationCreate,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Register a child for a childcare session."""
    try:
        registration = await ChildcareService.register_child(
            db, session_id, current_user.id, data.model_dump()
        )
        return ChildcareRegistrationResponse.model_validate(registration)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


@legacy_router.patch("/childcare/registrations/{registration_id}", response_model=ChildcareRegistrationResponse)
async def update_childcare_registration(
    registration_id: int,
    data: ChildcareRegistrationUpdate,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Update a childcare registration (check-in/out, cancel).

    When ``pickup_authorization_enabled`` is ON and the requested transition
    is ``checked_out``, this endpoint refuses and points the caller to
    ``POST /childcare/registrations/{id}/checkout`` -- that path requires the
    ``picked_up_by_*`` body fields and validates them against the authorized
    list.
    """
    result = await db.execute(
        select(ChildcareRegistration).where(ChildcareRegistration.id == registration_id)
    )
    registration = result.scalar_one_or_none()
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")

    payload = data.model_dump(exclude_unset=True)

    # Ownership: only the registering patron or staff may touch a
    # registration. Without this any authenticated patron could rewrite
    # anyone's authorized_pickup list.
    if not _is_staff(current_user) and registration.patron_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to modify this registration")

    # Flag-gate the authorized_pickup field. When the flag is OFF, we accept
    # the request shape (frontends may post it speculatively) but silently
    # drop the field rather than persist it -- avoids surfacing the feature
    # before the library has opted in.
    pickup_flag_on = await OrganizationFeaturesService.is_feature_enabled(
        db, "pickup_authorization_enabled"
    )
    if "authorized_pickup" in payload and not pickup_flag_on:
        payload.pop("authorized_pickup")
    elif "authorized_pickup" in payload and payload["authorized_pickup"] is not None:
        # Normalize Pydantic models to plain dicts for JSONB persistence.
        payload["authorized_pickup"] = [
            e.model_dump() if hasattr(e, "model_dump") else dict(e)
            for e in payload["authorized_pickup"]
        ]

    # When flag is ON, refuse a checkout transition through PATCH -- force
    # callers to use the validated /checkout endpoint instead. Legacy
    # frontends (flag OFF) keep working unchanged.
    if (
        pickup_flag_on
        and data.status is not None
        and data.status.value == "checked_out"
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "Use POST /childcare/registrations/{id}/checkout when "
                "pickup_authorization_enabled is on."
            ),
        )

    # Compare via .value because ChildcareRegistrationStatus is a
    # ``(str, Enum)`` mixin -- ``str(enum_member)`` returns
    # ``"ChildcareRegistrationStatus.checked_in"``, not ``"checked_in"``,
    # so the previous ``str(data.status) == "checked_in"`` check was
    # silently dead. ``data.status.value`` returns the lowercase string.
    status_value = data.status.value if data.status is not None else None

    # Status transitions that are *staff operations* on the floor
    # (signing kids in, marking no-shows, recording check-outs) require
    # the caller to actually be staff. The ownership gate above already
    # blocks unrelated patrons; this second gate blocks the registering
    # patron from forging their own check-in/no-show audit row.
    # ``cancelled`` is the one self-service patron mutation and is left
    # un-gated. ``checked_out`` is already routed through the dedicated
    # /checkout endpoint when pickup_flag_on; this branch covers the
    # legacy (flag off) path.
    _STAFF_ONLY_TRANSITIONS = {"checked_in", "checked_out", "no_show"}
    if status_value in _STAFF_ONLY_TRANSITIONS and not _is_staff(current_user):
        raise HTTPException(
            status_code=403,
            detail="Staff role required for check-in / check-out / no-show.",
        )

    # no_show_reason is only meaningful when the transition is no_show;
    # drop it silently if attached to any other status so a confused
    # client can't accidentally annotate an unrelated transition.
    if "no_show_reason" in payload and status_value != "no_show":
        payload.pop("no_show_reason")

    for key, value in payload.items():
        setattr(registration, key, value)
    # Auto-set check-in/out timestamps + staff-audit triad. The
    # ``not registration.checked_in_at`` guards make re-flips idempotent:
    # a second PATCH ``checked_in`` on an already-checked-in row keeps
    # the original timestamp + staff_id so we don't rewrite history.
    now = datetime.now(timezone.utc)
    if status_value == "checked_in" and not registration.checked_in_at:
        registration.checked_in_at = now
        registration.checked_in_by_staff_id = current_user.id
    if status_value == "checked_out" and not registration.checked_out_at:
        registration.checked_out_at = now
        registration.checked_out_by_staff_id = current_user.id
    if status_value == "no_show" and not registration.no_show_flagged_at:
        registration.no_show_flagged_at = now
        registration.no_show_flagged_by_staff_id = current_user.id
    await db.flush()
    await db.refresh(registration)
    return ChildcareRegistrationResponse.model_validate(registration)


@legacy_router.post(
    "/childcare/registrations/{registration_id}/checkout",
    response_model=ChildcareRegistrationResponse,
)
async def checkout_childcare_registration(
    registration_id: int,
    data: ChildcareCheckoutRequest,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Check a child out, validating against the authorized pickup list.

    Staff-only. Returns 404 when the feature flag is off so the endpoint
    doesn't leak its existence in OpenAPI scrapes.
    """
    if not await OrganizationFeaturesService.is_feature_enabled(
        db, "pickup_authorization_enabled"
    ):
        raise HTTPException(
            status_code=404,
            detail="Pickup authorization feature is not enabled",
        )
    if not _is_staff(current_user):
        raise HTTPException(status_code=403, detail="Staff only")

    result = await db.execute(
        select(ChildcareRegistration).where(ChildcareRegistration.id == registration_id)
    )
    registration = result.scalar_one_or_none()
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")

    if registration.checked_out_at is not None:
        raise HTTPException(status_code=409, detail="Already checked out")

    try:
        matched = ChildcareService.validate_pickup_authorization(
            registration,
            picked_up_by_name=data.picked_up_by_name,
            picked_up_by_phone=data.picked_up_by_phone,
            staff_override_reason=data.staff_override_reason,
        )
    except PickupNotAuthorized as exc:
        raise HTTPException(
            status_code=422,
            detail={
                "message": exc.detail,
                "has_authorized_list": exc.has_authorized_list,
            },
        ) from exc

    if matched is not None:
        # Audit columns from the matched entry (authoritative).
        registration.checked_out_by_name = str(matched.get("name", ""))[:200]
        registration.checked_out_by_phone = str(matched.get("phone", ""))[:50]
        registration.pickup_override_reason = None
    else:
        # Override path: log what the staff entered + the reason.
        registration.checked_out_by_name = data.picked_up_by_name[:200]
        registration.checked_out_by_phone = data.picked_up_by_phone[:50]
        registration.pickup_override_reason = (
            (data.staff_override_reason or "").strip()[:500] or None
        )

    registration.status = ChildcareRegistrationStatus.checked_out
    registration.checked_out_at = datetime.now(timezone.utc)
    # Stamp the staff member who operated this checkout. This is distinct
    # from checked_out_by_name (the adult who picked the child up).
    registration.checked_out_by_staff_id = current_user.id
    await db.flush()
    await db.refresh(registration)
    return ChildcareRegistrationResponse.model_validate(registration)


@legacy_router.get(
    "/childcare/sessions/{session_id}/roster",
    response_model=ChildcareRosterResponse,
)
async def get_childcare_roster(
    request: Request,
    session_id: int,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Staff-only roster for a childcare session.

    Returns kids + their parent + authorized-pickup list + status counts.
    Writes a single batched ``pii_access_log`` row covering every patron
    whose registration appears in the response (one row per request, not
    per registration, to keep the audit table from exploding under
    polling).

    Originally gated behind ``pickup_authorization_enabled`` (the flag
    introduced in PR #1037). Loosened in this PR: the roster is also the
    surface the check-in / no-show flow lives on, which is independent of
    whether the library has enabled the authorized-pickup feature. The
    parent_onboarding flag at the router level still applies.
    """
    if not _is_staff(current_user):
        raise HTTPException(status_code=403, detail="Staff only")

    # selectinload patron AND the three staff-audit relationships so
    # Pydantic serialization doesn't trip MissingGreenlet
    # (memory: feedback_l30_async_property_landmine).
    result = await db.execute(
        select(ChildcareRegistration)
        .where(ChildcareRegistration.session_id == session_id)
        .options(
            selectinload(ChildcareRegistration.patron),
            selectinload(ChildcareRegistration.checked_in_by),
            selectinload(ChildcareRegistration.checked_out_by),
            selectinload(ChildcareRegistration.no_show_flagged_by),
        )
        .order_by(ChildcareRegistration.id)
    )
    registrations = list(result.scalars().all())

    entries: list[ChildcareRosterEntry] = []
    counts = ChildcareRosterCounts()
    patron_ids: list[int] = []
    for reg in registrations:
        parent = reg.patron
        if parent is None:
            parent_name = "(unknown)"
            parent_email = None
        else:
            parent_name = f"{parent.first_name} {parent.last_name}".strip() or parent.email
            parent_email = parent.email
            patron_ids.append(parent.id)

        def _staff_name(u: Optional[User]) -> Optional[str]:
            if u is None:
                return None
            return f"{u.first_name} {u.last_name}".strip() or u.email

        entries.append(
            ChildcareRosterEntry(
                registration=ChildcareRegistrationResponse.model_validate(reg),
                parent_name=parent_name,
                parent_email=parent_email,
                checked_in_by_name=_staff_name(reg.checked_in_by),
                checked_out_by_staff_name=_staff_name(reg.checked_out_by),
                no_show_flagged_by_name=_staff_name(reg.no_show_flagged_by),
            )
        )

        # Tally counts. ``reg.status`` is either the enum or the raw
        # string (depends on driver); normalize via the enum's .value
        # when it's an enum, else use the str directly.
        s = reg.status.value if hasattr(reg.status, "value") else str(reg.status)
        if s == "registered":
            counts.registered += 1
        elif s == "checked_in":
            counts.checked_in += 1
        elif s == "checked_out":
            counts.checked_out += 1
        elif s == "no_show":
            counts.no_show += 1
        elif s == "cancelled":
            counts.cancelled += 1

    # PII access audit: one batched row per roster read covering every
    # parent whose record appeared (memory feedback_l30_pii_access_log_dual_flow:
    # the middleware-batched path is the right shape for a multi-record read).
    # The minor-child fields are listed under fields_accessed so a compliance
    # query can find "who looked at child PII when".
    if patron_ids:
        await log_pii_access(
            db=db,
            user_id=current_user.id,
            user_role=current_user.role,
            endpoint=str(request.url.path),
            fields_accessed=[
                "child_name",
                "child_age_months",
                "emergency_contact_name",
                "emergency_contact_phone",
                "special_needs_notes",
                "authorized_pickup",
            ],
            fields_redacted=[],
            patron_ids_accessed=patron_ids,
            ip_address=request.client.host if request.client else None,
            additional_context={
                "reason": "childcare_roster_view",
                "session_id": session_id,
                "registration_count": len(registrations),
            },
        )

    return ChildcareRosterResponse(
        session_id=session_id, entries=entries, counts=counts
    )


# ============================================================================
# Component 6: Service Enrollments
# ============================================================================

@legacy_router.post("/service-enrollments", response_model=ServiceEnrollmentResponse, status_code=status.HTTP_201_CREATED)
async def create_service_enrollment(
    data: ServiceEnrollmentCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Start a service enrollment facilitation (staff-only)."""
    enrollment = await ServiceEnrollmentService.create_enrollment(db, data.model_dump())
    return ServiceEnrollmentResponse.model_validate(enrollment)


@legacy_router.get("/service-enrollments", response_model=ServiceEnrollmentListResponse)
async def list_service_enrollments(
    patron_id: Optional[int] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """List service enrollments."""
    enrollments, total = await ServiceEnrollmentService.list_enrollments(
        db, patron_id=patron_id, status=status_filter,
        limit=limit, offset=offset,
    )
    return ServiceEnrollmentListResponse(
        enrollments=[ServiceEnrollmentResponse.model_validate(e) for e in enrollments],
        total=total, limit=limit, offset=offset,
    )


@legacy_router.patch("/service-enrollments/{enrollment_id}", response_model=ServiceEnrollmentResponse)
async def update_service_enrollment(
    enrollment_id: int,
    data: ServiceEnrollmentUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update a service enrollment (staff-only)."""
    result = await db.execute(
        select(ServiceEnrollmentFacilitation).where(ServiceEnrollmentFacilitation.id == enrollment_id)
    )
    enrollment = result.scalar_one_or_none()
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(enrollment, key, value)
    await db.flush()
    await db.refresh(enrollment)
    return ServiceEnrollmentResponse.model_validate(enrollment)


# ============================================================================
# Component 7: Home Visits
# ============================================================================

@legacy_router.post("/home-visits", response_model=ParentHomeVisitResponse, status_code=status.HTTP_201_CREATED)
async def create_home_visit(
    data: ParentHomeVisitCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Schedule a home visit (staff-only)."""
    visit = await HomeVisitService.create_visit(db, data.model_dump())
    return ParentHomeVisitResponse.model_validate(visit)


@legacy_router.get("/home-visits", response_model=ParentHomeVisitListResponse)
async def list_home_visits(
    patron_id: Optional[int] = None,
    visitor_id: Optional[int] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    from_date: Optional[date] = None,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """List home visits."""
    visits, total = await HomeVisitService.list_visits(
        db, patron_id=patron_id, visitor_id=visitor_id,
        status=status_filter, from_date=from_date,
        limit=limit, offset=offset,
    )
    return ParentHomeVisitListResponse(
        visits=[ParentHomeVisitResponse.model_validate(v) for v in visits],
        total=total, limit=limit, offset=offset,
    )


# NOTE: This literal path MUST be registered before "/home-visits/{visit_id}"
# below - FastAPI matches routes in declaration order, so a param route declared
# first would swallow "/home-visits/my" and 422 ("my" can't coerce to int).
@legacy_router.get("/home-visits/my", response_model=ParentHomeVisitListResponse)
async def list_my_home_visits(
    status_filter: Optional[str] = Query(None, alias="status"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """List home visits where the current user is the assigned visitor.

    Used by the staff-side `ParentHomeVisitsPage`, which shows a visitor
    their own scheduled and past visits. Filters by `visitor_id ==
    current_user.id`. Optional `status` query narrows to a single status.

    Returns the same paginated `ParentHomeVisitListResponse` shape as
    `GET /home-visits`, so the frontend `getMyHomeVisits()` reuses the
    same `ParentHomeVisit` type.
    """
    visits, total = await HomeVisitService.list_visits(
        db,
        visitor_id=current_user.id,
        status=status_filter,
        limit=limit,
        offset=offset,
    )
    return ParentHomeVisitListResponse(
        visits=[ParentHomeVisitResponse.model_validate(v) for v in visits],
        total=total, limit=limit, offset=offset,
    )


# ----------------------------------------------------------------------------
# Lone-worker safety check-in mechanic (feature flag: home_visit_safety_enabled)
#
# NOTE: All three literal-suffix routes below (/safety-checkin,
# /safety-checkout, and the /home-visits/overdue list) MUST stay above
# /home-visits/{visit_id} declared further down. FastAPI matches routes
# in declaration order; /{visit_id} would otherwise swallow the literal
# "overdue" segment with a 422 coercion error.
# ----------------------------------------------------------------------------

async def require_home_visit_safety_enabled(
    db: AsyncSession = Depends(get_db),
) -> None:
    enabled = await OrganizationFeaturesService.is_feature_enabled(
        db, "home_visit_safety_enabled"
    )
    if not enabled:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Home visit safety check-in is not enabled",
        )


@legacy_router.get(
    "/home-visits/eligible-buddies",
    dependencies=[Depends(require_home_visit_safety_enabled)],
)
async def list_eligible_safety_buddies(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> list[dict]:
    """Return a slim list of users eligible to be assigned as a safety buddy.

    "Eligible" = active users with staff / library_admin / admin / director /
    super_admin role. Returned shape is deliberately minimal (id + full_name)
    so the consuming `<select>` does not leak email or any other PII.
    """
    eligible_roles = [
        UserRole.STAFF.value, UserRole.LIBRARY_ADMIN.value,
        UserRole.ADMIN.value, UserRole.DIRECTOR.value,
        UserRole.SUPER_ADMIN.value,
    ]
    result = await db.execute(
        select(User.id, User.first_name, User.last_name)
        .where(User.role.in_(eligible_roles), User.is_active.is_(True))
        .order_by(User.last_name, User.first_name)
    )
    rows = result.all()
    return [
        {"id": row[0], "full_name": f"{row[1]} {row[2]}".strip()}
        for row in rows
    ]


@legacy_router.get(
    "/home-visits/overdue",
    response_model=OverdueHomeVisitListResponse,
    dependencies=[Depends(require_home_visit_safety_enabled)],
)
async def list_overdue_home_visits(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List currently-overdue safety check-outs (admin/director-only).

    "Overdue" = staff checked-in safely, the due-at deadline has passed,
    but no safe-departure check-out has been recorded. Includes both
    already-flagged-and-notified visits and brand-new ones still pending
    the next scanner pass, so the staff view shows the full picture.
    """
    # Admin / director / super_admin can view; ordinary staff cannot.
    if current_user.role not in (UserRole.ADMIN, UserRole.DIRECTOR, UserRole.SUPER_ADMIN):
        raise HTTPException(status_code=403, detail="Admin or Director role required")

    now = datetime.now(timezone.utc)
    visits = await HomeVisitSafetyService.list_overdue(db, include_flagged=True, now=now)

    rows: list[OverdueHomeVisitSummary] = []
    for v in visits:
        minutes_overdue = int(
            max(0, (now - v.safety_checkout_due_at).total_seconds() // 60)
        )
        rows.append(
            OverdueHomeVisitSummary(
                visit_id=v.id,
                visitor_id=v.visitor_id,
                visitor_name=(v.visitor.full_name if v.visitor else None),
                safety_buddy_user_id=v.safety_buddy_user_id,
                safety_buddy_name=(v.safety_buddy.full_name if v.safety_buddy else None),
                safety_checkin_at=v.safety_checkin_at,
                safety_checkout_due_at=v.safety_checkout_due_at,
                safety_overdue_flagged_at=v.safety_overdue_flagged_at,
                address=v.address,
                scheduled_date=v.scheduled_date,
                minutes_overdue=minutes_overdue,
            )
        )
    return OverdueHomeVisitListResponse(visits=rows, total=len(rows))


@legacy_router.post(
    "/home-visits/{visit_id}/safety-checkin",
    response_model=HomeVisitSafetyResponse,
    dependencies=[Depends(require_home_visit_safety_enabled)],
)
async def home_visit_safety_checkin(
    visit_id: int,
    payload: HomeVisitSafetyCheckinRequest,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff marks 'arrived safely'. Sets check-in time and due-at deadline.

    Returns a warning string if no `safety_buddy_user_id` was assigned;
    the visit still proceeds but the staff member is alerted that there
    is no per-visit buddy escalation path (supervisors will still be
    notified by the scanner).
    """
    visit = await HomeVisitService.get_visit(db, visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Home visit not found")
    # Only the assigned visitor (or admins/directors) can check in.
    if (
        visit.visitor_id != current_user.id
        and current_user.role not in (UserRole.ADMIN, UserRole.DIRECTOR, UserRole.SUPER_ADMIN)
    ):
        raise HTTPException(status_code=403, detail="Only the assigned visitor can safety check-in")

    await HomeVisitSafetyService.mark_safe_arrival(
        db,
        visit,
        visit_duration_minutes=payload.visit_duration_minutes,
    )

    warning: Optional[str] = None
    if visit.safety_buddy_user_id is None:
        warning = (
            "No safety buddy assigned to this visit. Supervisors will still be "
            "notified if you do not check out on time, but no per-visit buddy "
            "alert will be sent. Assign a buddy in the visit details."
        )

    return HomeVisitSafetyResponse(
        visit_id=visit.id,
        safety_checkin_at=visit.safety_checkin_at,
        safety_checkout_at=visit.safety_checkout_at,
        safety_checkout_due_at=visit.safety_checkout_due_at,
        safety_buddy_user_id=visit.safety_buddy_user_id,
        buddy_warning=warning,
    )


@legacy_router.post(
    "/home-visits/{visit_id}/safety-checkout",
    response_model=HomeVisitSafetyResponse,
    dependencies=[Depends(require_home_visit_safety_enabled)],
)
async def home_visit_safety_checkout(
    visit_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff marks 'left safely'. Stops the overdue scanner for this visit."""
    visit = await HomeVisitService.get_visit(db, visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Home visit not found")
    if (
        visit.visitor_id != current_user.id
        and current_user.role not in (UserRole.ADMIN, UserRole.DIRECTOR, UserRole.SUPER_ADMIN)
    ):
        raise HTTPException(status_code=403, detail="Only the assigned visitor can safety check-out")
    if visit.safety_checkin_at is None:
        raise HTTPException(status_code=409, detail="Cannot check out before checking in")

    await HomeVisitSafetyService.mark_safe_departure(db, visit)
    return HomeVisitSafetyResponse(
        visit_id=visit.id,
        safety_checkin_at=visit.safety_checkin_at,
        safety_checkout_at=visit.safety_checkout_at,
        safety_checkout_due_at=visit.safety_checkout_due_at,
        safety_buddy_user_id=visit.safety_buddy_user_id,
        buddy_warning=None,
    )


# NOTE: /home-visits/conflicts is a literal-suffix sibling of /home-visits/
# and MUST register before /home-visits/{visit_id}. See the route-shadowing
# comments at the top of the home-visits block; same trap, different word.
@legacy_router.get(
    "/home-visits/conflicts",
    response_model=HomeVisitConflictResponse,
)

async def check_home_visit_conflicts(
    visitor_id: int = Query(..., description="Visitor whose calendar to check"),
    date_param: date = Query(..., alias="date"),
    exclude_visit_id: Optional[int] = Query(None),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Return any same-visitor visits on the given date.

    Frontend uses this from the reschedule modal to warn (not block) staff
    when a visitor is double-booked. v1 is date-resolution only -- adding
    time-window arithmetic is a follow-up if libraries actually book
    multiple visits per visitor per day.
    """
    conflicts = await HomeVisitService.check_conflicts(
        db,
        visitor_id=visitor_id,
        scheduled_date=date_param,
        exclude_visit_id=exclude_visit_id,
    )
    items = [
        HomeVisitConflictItem(
            id=v.id,
            scheduled_date=v.scheduled_date,
            scheduled_time=v.scheduled_time,
            patron_id=v.patron_id,
            patron_name=(v.patron.full_name if v.patron else None),
            status=v.status,
        )
        for v in conflicts
    ]
    return HomeVisitConflictResponse(
        has_conflict=bool(items),
        conflicting_visits=items,
    )


# ----------------------------------------------------------------------------
# Day Plan / Map View (feature flag: home_visit_day_plan_enabled)
#
# NOTE: All five literal routes below (/day-plan, /day-plan-sort,
# /access-notes/*, /geocode) MUST stay above /home-visits/{visit_id}
# declared further down. FastAPI matches routes in declaration order;
# /{visit_id} would otherwise swallow "day-plan" and 422 on int coercion.
# This is the exact trap documented in feedback_l30_fastapi_literal_before_param_route
# and the existing /home-visits/my route already follows this pattern.
# ----------------------------------------------------------------------------

async def require_home_visit_day_plan_enabled(
    db: AsyncSession = Depends(get_db),
) -> None:
    enabled = await OrganizationFeaturesService.is_feature_enabled(
        db, "home_visit_day_plan_enabled"
    )
    if not enabled:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Home visit day plan is not enabled",
        )


@legacy_router.get(
    "/home-visits/day-plan",
    response_model=DayPlanResponse,
    dependencies=[Depends(require_home_visit_day_plan_enabled)],
)
async def get_home_visit_day_plan(
    plan_date: date = Query(..., alias="date"),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Return the current staff member's day plan for a given date.

    Day plan = ordered list of stops (visits assigned to current_user on
    ``date``), geocoded lat/lng for each, access notes joined from the
    per-patron table, and routing legs between consecutive stops.

    Visitor scoping is hard-coded to ``current_user.id``; admins viewing
    another visitor's plan would be a separate spec.
    """
    plan = await day_plan_service.assemble_day_plan(
        db, visitor_id=current_user.id, plan_date=plan_date
    )
    # Audit PII access: viewing the day plan reveals each patron's
    # address + access notes. One row per patron, action='read'.
    for stop in plan.stops:
        if stop.access_notes is not None:
            # log_access only raises ValueError on unknown action; we
            # control the action above, so this call cannot raise.
            await pii_access_log_service.log_access(
                db,
                user_id=current_user.id,
                patron_id=stop.patron_id,
                subject_type="home_visit_access_notes",
                action="read",
                user_role=current_user.role,
                reason="day_plan_view",
            )
    return plan


@legacy_router.patch(
    "/home-visits/{visit_id}/day-plan-sort",
    response_model=DayPlanResponse,
    dependencies=[Depends(require_home_visit_day_plan_enabled)],
)
async def patch_home_visit_day_plan_sort(
    visit_id: int,
    payload: DayPlanSortPatch,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Set or clear ``day_plan_sort_index`` for one visit, then re-return the plan.

    ``sort_index=None`` clears the manual override and reverts the stop to
    auto-order by scheduled_time.

    Only the assigned visitor (or admin/director/super_admin) can reorder
    their own day plan. Admins viewing another visitor's plan would need
    a separate spec; today this is a hard rule.
    """
    visit = await HomeVisitService.get_visit(db, visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Home visit not found")
    if (
        visit.visitor_id != current_user.id
        and current_user.role
        not in (UserRole.ADMIN, UserRole.DIRECTOR, UserRole.SUPER_ADMIN)
    ):
        raise HTTPException(
            status_code=403, detail="Only the assigned visitor can reorder a day plan"
        )

    visit.day_plan_sort_index = payload.sort_index
    await db.flush()

    return await day_plan_service.assemble_day_plan(
        db, visitor_id=visit.visitor_id, plan_date=visit.scheduled_date
    )


@legacy_router.post(
    "/home-visits/{visit_id}/geocode",
    response_model=ParentHomeVisitResponse,
    dependencies=[Depends(require_home_visit_day_plan_enabled)],
)
async def post_home_visit_geocode(
    visit_id: int,
    payload: Optional[GeocodeManualOverride] = None,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Manually pin a visit's coordinates, or trigger an automatic re-geocode.

    With a ``GeocodeManualOverride`` body, writes the staff-entered lat/lng
    to both the visit row and the geocode cache (provider='manual').
    Without a body, looks up the address via Nominatim again (skipping the
    cache freshness check) and stores the result.

    Either way, returns the updated visit so the UI can re-render the pin.
    """
    visit = await HomeVisitService.get_visit(db, visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Home visit not found")
    if not visit.address:
        raise HTTPException(status_code=400, detail="Visit has no address to geocode")

    if payload is not None:
        await day_plan_service.upsert_manual_geocode(
            db, visit.address, payload.lat, payload.lng
        )
        visit.geocoded_lat = payload.lat
        visit.geocoded_lng = payload.lng
    else:
        coords = await day_plan_service.get_or_geocode_address(db, visit.address)
        if coords is None:
            raise HTTPException(
                status_code=502, detail="Could not geocode this address"
            )
        visit.geocoded_lat, visit.geocoded_lng = coords

    await db.flush()
    await db.refresh(visit)
    return ParentHomeVisitResponse.model_validate(visit)


@legacy_router.get(
    "/home-visit-access-notes/{patron_id}",
    response_model=HomeVisitAccessNotesRead,
    dependencies=[Depends(require_home_visit_day_plan_enabled)],
)
async def get_home_visit_access_notes(
    patron_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Return per-patron access notes (steps, dog, language, parking).

    Restricted to admin/director/super_admin OR any staff with a current
    or upcoming visit to the patron. Implements the spec's "narrow the
    PII surface" recommendation -- "any staff" would be over-broad.

    Writes a ``pii_access_log`` row on every successful read.
    """
    is_admin = current_user.role in (
        UserRole.ADMIN, UserRole.DIRECTOR, UserRole.SUPER_ADMIN, UserRole.LIBRARY_ADMIN
    )
    if not is_admin:
        allowed = await day_plan_service.staff_has_visit_access(
            db, current_user.id, patron_id
        )
        if not allowed:
            raise HTTPException(
                status_code=403,
                detail="Access notes are limited to staff with a current or upcoming visit to this patron",
            )

    row = await day_plan_service.get_or_create_access_notes(db, patron_id)
    # log_access only raises ValueError on unknown action; action is hard-coded.
    await pii_access_log_service.log_access(
        db,
        user_id=current_user.id,
        patron_id=patron_id,
        subject_type="home_visit_access_notes",
        subject_id=row.id,
        action="read",
        user_role=current_user.role,
        reason="staff_view",
    )
    return HomeVisitAccessNotesRead.model_validate(row)


@legacy_router.put(
    "/home-visit-access-notes/{patron_id}",
    response_model=HomeVisitAccessNotesRead,
    dependencies=[Depends(require_home_visit_day_plan_enabled)],
)
async def put_home_visit_access_notes(
    patron_id: int,
    payload: HomeVisitAccessNotesUpsert,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Upsert per-patron access notes.

    Same visibility rule as the GET: admin/director OR staff with a
    current/upcoming visit. Missing fields in ``payload`` leave existing
    columns unchanged (partial update). ``updated_by_id`` and ``updated_at``
    are set on every write so the audit trail is complete.
    """
    is_admin = current_user.role in (
        UserRole.ADMIN, UserRole.DIRECTOR, UserRole.SUPER_ADMIN, UserRole.LIBRARY_ADMIN
    )
    if not is_admin:
        allowed = await day_plan_service.staff_has_visit_access(
            db, current_user.id, patron_id
        )
        if not allowed:
            raise HTTPException(
                status_code=403,
                detail="Access notes are limited to staff with a current or upcoming visit to this patron",
            )

    row = await day_plan_service.get_or_create_access_notes(db, patron_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(row, key, value)
    row.updated_by_id = current_user.id
    row.updated_at = datetime.now(timezone.utc)
    await db.flush()
    await db.refresh(row)
    return HomeVisitAccessNotesRead.model_validate(row)


@legacy_router.get("/home-visits/{visit_id}", response_model=ParentHomeVisitResponse)
async def get_home_visit(
    visit_id: int,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific home visit."""
    visit = await HomeVisitService.get_visit(db, visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Home visit not found")
    return ParentHomeVisitResponse.model_validate(visit)


@legacy_router.patch("/home-visits/{visit_id}", response_model=ParentHomeVisitResponse)
async def update_home_visit(
    visit_id: int,
    data: ParentHomeVisitUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update a home visit (staff-only)."""
    visit = await HomeVisitService.get_visit(db, visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Home visit not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(visit, key, value)
    await db.flush()
    await db.refresh(visit)
    return ParentHomeVisitResponse.model_validate(visit)


@legacy_router.post("/home-visits/{visit_id}/complete", response_model=ParentHomeVisitResponse)
async def complete_home_visit(
    visit_id: int,
    data: ParentHomeVisitComplete,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Legacy 'mark complete' route -- kept so the older /complete contract
    still works. New frontend code should call POST /complete-with-outcomes
    which captures outcomes properly and writes audit history.
    """
    visit = await HomeVisitService.get_visit(db, visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Home visit not found")
    visit = await HomeVisitService.complete_visit(db, visit, data.model_dump())
    return ParentHomeVisitResponse.model_validate(visit)


# ----------------------------------------------------------------------------
# Status-mutation routes (home_visit_mutations_001, 2026-05-25)
#
# These four routes are the inline-actions surface for the staff page.
# Each delegates to a service method that:
#   - validates the transition (raises InvalidHomeVisitTransitionError -> 409)
#   - updates the visit row
#   - writes a HomeVisitStatusHistory audit row
#   - writes a pii_access_log row tagged HOME_VISIT_STATUS_CHANGE
#
# The router owns the transaction boundary -- a commit happens implicitly
# via the get_db dependency; an HTTPException unwinds it.
# ----------------------------------------------------------------------------


def _map_transition_error(exc: InvalidHomeVisitTransitionError) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail={
            "code": "invalid_transition",
            "from_status": str(exc.from_status.value),
            "to_status": str(exc.to_status.value),
            "message": (
                f"Cannot transition home visit from {exc.from_status.value} "
                f"to {exc.to_status.value}."
            ),
        },
    )


@legacy_router.post(
    "/home-visits/{visit_id}/confirm",
    response_model=ParentHomeVisitResponse,
)
async def confirm_home_visit(
    visit_id: int,
    payload: HomeVisitConfirmRequest,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Confirm a scheduled visit (one-click)."""
    visit = await HomeVisitService.get_visit(db, visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Home visit not found")
    try:
        visit = await HomeVisitService.confirm_visit(
            db,
            visit,
            changed_by=current_user,
            reason=payload.reason,
        )
    except InvalidHomeVisitTransitionError as exc:
        raise _map_transition_error(exc) from exc
    return ParentHomeVisitResponse.model_validate(visit)


@legacy_router.post(
    "/home-visits/{visit_id}/complete-with-outcomes",
    response_model=ParentHomeVisitResponse,
)
async def complete_home_visit_with_outcomes(
    visit_id: int,
    payload: HomeVisitCompleteRequest,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Mark a visit complete and capture outcomes + resources + follow-up."""
    visit = await HomeVisitService.get_visit(db, visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Home visit not found")
    try:
        visit = await HomeVisitService.mark_complete(
            db,
            visit,
            changed_by=current_user,
            outcomes=payload.outcomes,
            resources_delivered=payload.resources_delivered,
            follow_up_needed=payload.follow_up_needed,
            follow_up_date=payload.follow_up_date,
            follow_up_notes=payload.follow_up_notes,
            referrals=payload.referrals,
        )
    except InvalidHomeVisitTransitionError as exc:
        raise _map_transition_error(exc) from exc
    return ParentHomeVisitResponse.model_validate(visit)


@legacy_router.post(
    "/home-visits/{visit_id}/cancel",
    response_model=ParentHomeVisitResponse,
)
async def cancel_home_visit(
    visit_id: int,
    payload: HomeVisitCancelRequest,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Cancel a scheduled or confirmed visit with a required reason."""
    visit = await HomeVisitService.get_visit(db, visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Home visit not found")
    try:
        visit = await HomeVisitService.cancel_visit(
            db,
            visit,
            changed_by=current_user,
            cancelled_reason=payload.cancelled_reason,
            notify_acknowledged=payload.notify_acknowledged,
        )
    except InvalidHomeVisitTransitionError as exc:
        raise _map_transition_error(exc) from exc
    return ParentHomeVisitResponse.model_validate(visit)


@legacy_router.post(
    "/home-visits/{visit_id}/reschedule",
    response_model=HomeVisitRescheduleResponse,
)
async def reschedule_home_visit(
    visit_id: int,
    payload: HomeVisitRescheduleRequest,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Reschedule a visit.

    Marks the original ``rescheduled`` and creates a new ``scheduled``
    row at the new date/time. Both visits are returned so the frontend
    can update its cache without a refetch.
    """
    visit = await HomeVisitService.get_visit(db, visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Home visit not found")
    try:
        original, replacement = await HomeVisitService.reschedule_visit(
            db,
            visit,
            changed_by=current_user,
            new_scheduled_date=payload.new_scheduled_date,
            new_scheduled_time=payload.new_scheduled_time,
            duration_minutes=payload.duration_minutes,
            reason=payload.reason,
        )
    except InvalidHomeVisitTransitionError as exc:
        raise _map_transition_error(exc) from exc
    return HomeVisitRescheduleResponse(
        visit=ParentHomeVisitResponse.model_validate(original),
        replacement_visit=ParentHomeVisitResponse.model_validate(replacement),
    )


@legacy_router.get(
    "/home-visits/{visit_id}/history",
    response_model=HomeVisitStatusHistoryResponse,
)
async def list_home_visit_status_history(
    visit_id: int,
    limit: int = Query(50, ge=1, le=200),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Return the audit-history rows for a visit (staff-only)."""
    visit = await HomeVisitService.get_visit(db, visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Home visit not found")
    rows, total = await HomeVisitService.get_history(db, visit_id, limit=limit)
    items = [
        HomeVisitStatusHistoryItem(
            id=r.id,
            visit_id=r.visit_id,
            from_status=r.from_status,
            to_status=r.to_status,
            changed_by_id=r.changed_by_id,
            changed_by_name=(r.changed_by.full_name if r.changed_by else None),
            changed_at=r.changed_at,
            reason=r.reason,
            metadata_json=r.metadata_json,
        )
        for r in rows
    ]
    return HomeVisitStatusHistoryResponse(history=items, total=total)


# ============================================================================
# Dashboard
# ============================================================================

@legacy_router.get("/dashboard", response_model=ParentOnboardingDashboard)
async def get_dashboard(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get parent onboarding dashboard metrics (staff-only)."""
    metrics = await ParentOnboardingDashboardService.get_dashboard(db)
    return ParentOnboardingDashboard(**metrics)


# ============================================================================
# Component 8: Session follow-ups + referrals
# ============================================================================
#
# Spec: docs/superpowers/specs/2026-05-18-l30-parent-onboarding-session-followup-referrals.md
#
# Route ordering note:
#   FastAPI matches routes in registration order, so any literal session
#   subpath ("/sessions/{session_id}/followups") must register BEFORE
#   broader param routes that could shadow it. The existing
#   "/sessions/{session_id}" GET is fine because FastAPI distinguishes by
#   path depth/segment, but we keep follow-up routes contiguous so future
#   refactors don't accidentally interleave a "/sessions/{session_id}/x"
#   under a "/sessions/{any}" handler.

from ....models.parent_onboarding import (  # noqa: E402
    FollowupPriority, FollowupStatus, ParentOnboardingFollowup,
    ParentOnboardingReferral, PartnerAgency, ReferralStatus,
)
from ....schemas.parent_onboarding import (  # noqa: E402
    FollowupComplete, FollowupCreate, FollowupListResponse, FollowupResponse,
    FollowupUpdate, PartnerAgencyListResponse, PartnerAgencyResponse,
    ReferralCreate, ReferralListResponse, ReferralResponse, ReferralUpdate,
)
from ....services.parent_onboarding import (  # noqa: E402
    FollowupService, PartnerAgencyService, ReferralService,
)


def _compose_followup_response(
    followup: ParentOnboardingFollowup,
) -> FollowupResponse:
    assignee_name: Optional[str] = None
    if followup.assignee is not None:
        first = followup.assignee.first_name or ""
        last = followup.assignee.last_name or ""
        full = f"{first} {last}".strip()
        assignee_name = full or followup.assignee.email
    return FollowupResponse(
        id=followup.id,
        session_id=followup.session_id,
        title=followup.title,
        description=followup.description,
        assignee_id=followup.assignee_id,
        assignee_name=assignee_name,
        due_date=followup.due_date,
        status=followup.status,
        priority=followup.priority,
        completed_at=followup.completed_at,
        completed_by_id=followup.completed_by_id,
        completion_note=followup.completion_note,
        created_at=followup.created_at,
        updated_at=followup.updated_at,
        created_by_id=followup.created_by_id,
    )


def _compose_referral_response(
    referral: ParentOnboardingReferral,
) -> ReferralResponse:
    agency_name: Optional[str] = None
    if referral.partner_agency is not None:
        agency_name = referral.partner_agency.name
    return ReferralResponse(
        id=referral.id,
        session_id=referral.session_id,
        partner_agency_id=referral.partner_agency_id,
        partner_agency_name=agency_name,
        agency_name_freetext=referral.agency_name_freetext,
        purpose=referral.purpose,
        status=referral.status,
        warm_handoff=referral.warm_handoff,
        patron_consent_to_share=referral.patron_consent_to_share,
        notes=referral.notes,
        made_at=referral.made_at,
        made_by_id=referral.made_by_id,
        created_at=referral.created_at,
        updated_at=referral.updated_at,
    )


# ----- Partner-agency autocomplete -----------------------------------------

@legacy_router.get(
    "/partner-agencies",
    response_model=PartnerAgencyListResponse,
)
async def list_partner_agencies(
    q: Optional[str] = Query(None, description="search prefix / fragment"),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Search canonical partner agencies for the referral autocomplete.

    Returns active agencies whose name or slug ILIKEs the query. Capped at
    `limit` results (default 20). Out-of-scope: an admin UI to manage these
    rows -- see spec section "Out of Scope".
    """
    agencies = await PartnerAgencyService.search(db, q=q, limit=limit)
    return PartnerAgencyListResponse(
        agencies=[PartnerAgencyResponse.model_validate(a) for a in agencies],
        total=len(agencies),
    )


# ----- Followups -----------------------------------------------------------

@legacy_router.get(
    "/sessions/{session_id}/followups",
    response_model=FollowupListResponse,
)
async def list_session_followups(
    session_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List all follow-ups attached to a session (staff-only)."""
    # Session-existence guard so we 404 on a stale URL rather than returning
    # an empty list (which would look like "no follow-ups" to the operator).
    session = await ParentOnboardingSessionService.get_session(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    rows, total = await FollowupService.list_for_session(db, session_id)
    return FollowupListResponse(
        followups=[_compose_followup_response(r) for r in rows],
        total=total,
    )


@legacy_router.post(
    "/sessions/{session_id}/followups",
    response_model=FollowupResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_session_followup(
    session_id: int,
    data: FollowupCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a new follow-up task on a session."""
    session = await ParentOnboardingSessionService.get_session(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    followup = await FollowupService.create(
        db,
        session_id=session_id,
        data=data.model_dump(),
        created_by_id=current_user.id,
    )
    await db.commit()
    # Re-fetch with assignee eager-loaded so the response composition can
    # read .assignee.first_name without MissingGreenlet.
    followup = await FollowupService.get(db, followup.id) or followup
    return _compose_followup_response(followup)


@legacy_router.patch(
    "/followups/{followup_id}",
    response_model=FollowupResponse,
)
async def update_followup(
    followup_id: int,
    data: FollowupUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Partial-update a follow-up (staff-only).

    Authorization: any staff user can update any follow-up. The spec's
    finer-grained "assignee or library_admin" gate is deferred to a follow-up
    PR once we have an in-app audit-of-edits panel; for now an audit log
    entry is written downstream.
    """
    followup = await FollowupService.get(db, followup_id)
    if not followup:
        raise HTTPException(status_code=404, detail="Follow-up not found")
    payload = data.model_dump(exclude_unset=True)
    followup = await FollowupService.update(db, followup, payload)
    await db.commit()
    followup = await FollowupService.get(db, followup.id) or followup
    return _compose_followup_response(followup)


@legacy_router.post(
    "/followups/{followup_id}/complete",
    response_model=FollowupResponse,
)
async def complete_followup(
    followup_id: int,
    data: FollowupComplete,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Mark a follow-up as completed with an optional completion note."""
    followup = await FollowupService.get(db, followup_id)
    if not followup:
        raise HTTPException(status_code=404, detail="Follow-up not found")
    followup = await FollowupService.complete(
        db,
        followup,
        completed_by=current_user,
        completion_note=data.completion_note,
    )
    await db.commit()
    followup = await FollowupService.get(db, followup.id) or followup
    return _compose_followup_response(followup)


@legacy_router.delete(
    "/followups/{followup_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_followup(
    followup_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Hard-delete a follow-up. The PII access log records the deletion."""
    followup = await FollowupService.get(db, followup_id)
    if not followup:
        raise HTTPException(status_code=404, detail="Follow-up not found")
    await FollowupService.delete(db, followup)
    await db.commit()


# ----- Referrals -----------------------------------------------------------

@legacy_router.get(
    "/sessions/{session_id}/referrals",
    response_model=ReferralListResponse,
)
async def list_session_referrals(
    session_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List all referrals attached to a session (staff-only)."""
    session = await ParentOnboardingSessionService.get_session(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    rows, total = await ReferralService.list_for_session(db, session_id)
    return ReferralListResponse(
        referrals=[_compose_referral_response(r) for r in rows],
        total=total,
    )


@legacy_router.post(
    "/sessions/{session_id}/referrals",
    response_model=ReferralResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_session_referral(
    session_id: int,
    data: ReferralCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a new referral on a session.

    Pass `partner_agency_id` to link to a canonical row, OR
    `agency_name_freetext` to capture a name that has no row yet. The
    request schema rejects payloads where both are blank with a 422.
    """
    session = await ParentOnboardingSessionService.get_session(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if data.partner_agency_id is not None:
        agency = await PartnerAgencyService.get(db, data.partner_agency_id)
        if agency is None:
            raise HTTPException(
                status_code=400, detail="Unknown partner_agency_id",
            )
    referral = await ReferralService.create(
        db,
        session_id=session_id,
        data=data.model_dump(),
        made_by_id=current_user.id,
    )
    await db.commit()
    referral = await ReferralService.get(db, referral.id) or referral
    return _compose_referral_response(referral)


@legacy_router.patch(
    "/referrals/{referral_id}",
    response_model=ReferralResponse,
)
async def update_referral(
    referral_id: int,
    data: ReferralUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Partial-update a referral (staff-only)."""
    referral = await ReferralService.get(db, referral_id)
    if not referral:
        raise HTTPException(status_code=404, detail="Referral not found")
    payload = data.model_dump(exclude_unset=True)
    referral = await ReferralService.update(db, referral, payload)
    await db.commit()
    referral = await ReferralService.get(db, referral.id) or referral
    return _compose_referral_response(referral)


@legacy_router.delete(
    "/referrals/{referral_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_referral(
    referral_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Hard-delete a referral."""
    referral = await ReferralService.get(db, referral_id)
    if not referral:
        raise HTTPException(status_code=404, detail="Referral not found")
    await ReferralService.delete(db, referral)
    await db.commit()


# ============================================================================
# Component 9: Session resource handouts (catalog + per-session assignments)
# ============================================================================
#
# Spec: docs/superpowers/specs/2026-05-18-l30-parent-onboarding-session-catalog-handout.md
#
# Route ordering: the literal "/sessions/{session_id}/handouts" subpaths are
# kept contiguous below so future refactors don't interleave a more-general
# "/sessions/{any}" handler in between.

from ....models.parent_onboarding import (  # noqa: E402
    ParentOnboardingSessionHandout, ResourceHandout,
)
from ....schemas.parent_onboarding import (  # noqa: E402
    ResourceHandoutListResponse, ResourceHandoutResponse,
    SessionHandoutCreate, SessionHandoutListResponse, SessionHandoutResponse,
)
from ....services.parent_onboarding import (  # noqa: E402
    ResourceHandoutService, SessionHandoutService,
)


# Static URL prefix where handout PDFs and thumbnails are served. Stored as
# a config setting so the relative ``file_path`` in the DB doesn't have to
# bake in a host. Default matches the spec's "/static/handouts/" / "/static/
# packets/" layout.
_HANDOUT_STATIC_PREFIX = "/static/handouts"


def _file_url(relative_path: Optional[str]) -> Optional[str]:
    if not relative_path:
        return None
    # Already absolute? Pass through. Catalog rows might point at an
    # external CDN someday and we don't want to mangle that.
    if relative_path.startswith(("http://", "https://", "/")):
        return relative_path
    return f"{_HANDOUT_STATIC_PREFIX}/{relative_path.lstrip('/')}"


def _compose_handout_response(
    handout: ResourceHandout,
) -> ResourceHandoutResponse:
    return ResourceHandoutResponse(
        id=handout.id,
        slug=handout.slug,
        title=handout.title,
        category=handout.category,
        language=handout.language,
        description=handout.description,
        file_url=_file_url(handout.file_path) or "",
        file_size_bytes=handout.file_size_bytes,
        page_count=handout.page_count,
        preview_thumbnail_url=_file_url(handout.preview_thumbnail_path),
        tags=list(handout.tags or []),
        is_active=handout.is_active,
    )


def _compose_session_handout_response(
    assignment: ParentOnboardingSessionHandout,
) -> SessionHandoutResponse:
    display_title: Optional[str] = None
    if assignment.resource_handout is not None:
        display_title = assignment.resource_handout.title
    elif assignment.community_resource_link is not None:
        display_title = assignment.community_resource_link.name

    given_by_name: Optional[str] = None
    if assignment.given_by is not None:
        first = assignment.given_by.first_name or ""
        last = assignment.given_by.last_name or ""
        full = f"{first} {last}".strip()
        given_by_name = full or assignment.given_by.email

    return SessionHandoutResponse(
        id=assignment.id,
        session_id=assignment.session_id,
        resource_handout_id=assignment.resource_handout_id,
        community_resource_link_id=assignment.community_resource_link_id,
        display_title=display_title,
        given_at=assignment.given_at,
        given_by_id=assignment.given_by_id,
        given_by_name=given_by_name,
        given_in_language=assignment.given_in_language,
        delivery_method=assignment.delivery_method,
        notes=assignment.notes,
        created_at=assignment.created_at,
        updated_at=assignment.updated_at,
    )


# ----- Catalog (staff-readable, admin CRUD deferred) ------------------------


@legacy_router.get(
    "/handouts",
    response_model=ResourceHandoutListResponse,
)
async def list_resource_handouts(
    language: Optional[str] = Query(
        None, max_length=8, description="BCP-47 language code",
    ),
    category: Optional[str] = Query(None, max_length=64),
    search: Optional[str] = Query(None, max_length=200),
    is_active: bool = Query(True),
    limit: int = Query(25, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Filter the resource-handout catalog (language + category + search).

    Used by the session-page picker; default ``is_active=True`` keeps
    deprecated handouts out of staff view. Returns the unpaginated
    ``total`` so the FE can render "All resources (47)".
    """
    rows, total = await ResourceHandoutService.list_catalog(
        db,
        language=language,
        category=category,
        search=search,
        is_active=is_active,
        limit=limit,
        offset=offset,
    )
    return ResourceHandoutListResponse(
        handouts=[_compose_handout_response(r) for r in rows],
        total=total,
    )


# ----- Session assignments --------------------------------------------------


@legacy_router.get(
    "/sessions/{session_id}/handouts",
    response_model=SessionHandoutListResponse,
)
async def list_session_handouts(
    session_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List handouts/links given to a family during a session."""
    session = await ParentOnboardingSessionService.get_session(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    rows, total = await SessionHandoutService.list_for_session(db, session_id)

    # PII access log: this read surfaces patron-linked handout history.
    # The session belongs to a patron, and the handout list reveals what
    # services were referenced for that family. Action ``read`` per the
    # ALLOWED_ACTIONS contract in pii_access_log_service.
    # PII log failure must not 500 the read; the middleware-batched
    # flow already captures the access at a coarser grain.
    with contextlib.suppress(Exception):  # noqa: BLE001 - any log failure is non-fatal to the read
        await pii_access_log_service.log_access(
            db,
            user_id=current_user.id,
            patron_id=session.patron_id,
            subject_type="parent_onboarding_session_handouts",
            subject_id=session_id,
            action="read",
            user_role=current_user.role,
        )

    return SessionHandoutListResponse(
        handouts=[_compose_session_handout_response(r) for r in rows],
        total=total,
    )


@legacy_router.post(
    "/sessions/{session_id}/handouts",
    response_model=SessionHandoutResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_session_handout(
    session_id: int,
    data: SessionHandoutCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Record a handout (or URL-only link) given to the family.

    Pass exactly one of ``resource_handout_id`` or
    ``community_resource_link_id``; the request schema enforces this. The
    server validates that the referenced row exists before write.
    """
    session = await ParentOnboardingSessionService.get_session(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    if data.resource_handout_id is not None:
        handout = await ResourceHandoutService.get(db, data.resource_handout_id)
        if handout is None:
            raise HTTPException(
                status_code=400, detail="Unknown resource_handout_id",
            )
    if data.community_resource_link_id is not None:
        # The model lives in app.models.community_resource; lazy import to
        # keep this module's imports tidy.
        from ...models.community_resource import CommunityResourceLink
        crl = (await db.execute(
            select(CommunityResourceLink).where(
                CommunityResourceLink.id == data.community_resource_link_id,
            )
        )).scalar_one_or_none()
        if crl is None:
            raise HTTPException(
                status_code=400, detail="Unknown community_resource_link_id",
            )

    assignment = await SessionHandoutService.create(
        db,
        session_id=session_id,
        data=data.model_dump(),
        given_by_id=current_user.id,
    )
    await db.commit()
    assignment = await SessionHandoutService.get(db, assignment.id) or assignment
    return _compose_session_handout_response(assignment)


@legacy_router.delete(
    "/sessions/{session_id}/handouts/{assignment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_session_handout(
    session_id: int,
    assignment_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Hard-delete a session-handout assignment.

    Only deletes the join row; the underlying catalog handout (or community
    resource link) is untouched. Path includes ``session_id`` so a
    misrouted delete on the wrong session 404s instead of silently
    succeeding.
    """
    assignment = await SessionHandoutService.get(db, assignment_id)
    if assignment is None or assignment.session_id != session_id:
        raise HTTPException(
            status_code=404, detail="Handout assignment not found",
        )
    await SessionHandoutService.delete(db, assignment)
    await db.commit()


# ----- Print packet (501 stub, behind the Resources print-handout-mode dep) -


@legacy_router.post(
    "/sessions/{session_id}/handouts/print-packet",
    status_code=status.HTTP_501_NOT_IMPLEMENTED,
)
async def print_session_handout_packet(
    session_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Generate a single PDF bundling the session's checked handouts.

    Currently returns 501. PR #1217 shipped the Resources page handout
    builder (FE-only, client-side print), but the server-side PDF
    generator that this spec depends on is its own follow-up PR. See spec
    "Out of Scope" + "Dependencies".

    The structured 501 body tells the FE to render the
    "Print packet (not available yet)" disabled state.
    """
    session = await ParentOnboardingSessionService.get_session(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return JSONResponse(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        content={
            "detail": "Print packet generator is not available yet.",
            "dependent_spec": (
                "2026-05-18-l30-resources-print-handout-mode"
            ),
        },
    )


# ============================================================================
# Component: Weekly Summary Export (CSV)
# ============================================================================
#
# Spec: docs/superpowers/specs/2026-05-18-l30-parent-onboarding-dashboard-weekly-export.md
#
# Generates an anonymized 7-day rollup of parent-onboarding activity for
# board packets. Patron names redact to F.L. initials at serialization
# time. See parent_onboarding_report_service for the (non-soft-able)
# anonymization rules.
#
# PDF format is reserved for a follow-up PR once weasyprint lands in the
# backend image; current behavior returns 422 for format=pdf.

from datetime import timedelta  # noqa: E402

from fastapi.responses import StreamingResponse  # noqa: E402

from ....services import parent_onboarding_report_service  # noqa: E402


@legacy_router.get(
    "/reports/weekly-summary",
    summary="Anonymized 7-day rollup of parent-onboarding activity (CSV)",
)
async def get_weekly_summary_report(
    format: str = Query(..., description="Output format: 'csv' (PDF deferred)"),
    end_date: Optional[date] = Query(
        None,
        description=(
            "End of the reporting window (exclusive). Defaults to today "
            "in the server timezone. The report covers [end_date - 7, end_date)."
        ),
    ),
    coordinator_id: Optional[str] = Query(
        None,
        description=(
            "Restrict the report to one coordinator's activity. "
            "Pass an integer user id or the literal string 'me' to use the "
            "requester's id. Omit for a whole-team report."
        ),
    ),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Return the anonymized weekly summary report.

    Staff-role gated. No feature flag (gated by the parent-onboarding
    module flag at the router level).

    PDF is intentionally rejected with 422 until weasyprint is added to
    the backend image; the spec defers PDF to v1.1.
    """
    if format not in {"csv", "pdf"}:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="format must be 'csv' or 'pdf'",
        )
    if format == "pdf":
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="PDF export is not yet available; use format=csv",
        )

    today = datetime.now(timezone.utc).date()
    effective_end_date = end_date or today
    # Guard against silly future dates. +1 leeway for clients on the
    # other side of a day boundary in a positive UTC offset.
    if effective_end_date > today + timedelta(days=1):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="end_date must not be more than one day in the future",
        )

    # Resolve coordinator scope.
    coordinator: Optional[User] = None
    resolved_coordinator_id: Optional[int] = None
    if coordinator_id is not None and coordinator_id != "":
        if coordinator_id == "me":
            coordinator = current_user
            resolved_coordinator_id = current_user.id
        else:
            try:
                coord_int = int(coordinator_id)
            except (TypeError, ValueError):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="coordinator_id must be an integer or 'me'",
                ) from None
            coord_row = (
                await db.execute(select(User).where(User.id == coord_int))
            ).scalar_one_or_none()
            if coord_row is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="coordinator not found",
                )
            coordinator = coord_row
            resolved_coordinator_id = coord_int

    summary = await parent_onboarding_report_service.compute_weekly_summary(
        db,
        end_date=effective_end_date,
        coordinator=coordinator,
    )

    csv_body = parent_onboarding_report_service.render_csv(summary)
    filename = parent_onboarding_report_service.filename_for(summary, "csv")

    # Audit log — write only on a successful render so 4xx paths don't
    # pollute the log. See parent_onboarding_export_log model docstring.
    await parent_onboarding_report_service.write_export_audit_log(
        db,
        user_id=current_user.id,
        fmt="csv",
        start_date=summary.start_date,
        end_date=summary.end_date,
        coordinator_id=resolved_coordinator_id,
        row_count=len(summary.activity),
    )

    return StreamingResponse(
        iter([csv_body]),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
        },
    )


# ============================================================================
# Family Snapshot pane (read-only, consent-gated)
#
# Spec: docs/superpowers/specs/2026-05-18-l30-parent-onboarding-session-family-snapshot.md
# Phase F (PII reveal). Every successful read writes one row to
# ``pii_access_log`` via the granular service. Reveal action writes a
# separate row tagged ``action="reveal"`` so the audit trail distinguishes
# passive view from sensitive-data unmask.
# ============================================================================


# NOTE: literal sub-route ``/sessions/{session_id}/family-snapshot/reveal``
# is declared BEFORE the plain ``/sessions/{session_id}/family-snapshot``
# GET so a future refactor that adds a path param converter can't shadow
# it. See ``feedback_l30_fastapi_literal_before_param_route``.

@legacy_router.post(
    "/sessions/{session_id}/family-snapshot/reveal",
    response_model=FamilySnapshotResponse,
)
async def reveal_session_family_snapshot(
    session_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Return the full (un-redacted) family-snapshot payload.

    Requires an active ``family_snapshot`` consent on the patron. Writes
    a ``pii_access_log`` row with ``action="reveal"``; the load-only GET
    writes ``action="read"``. The reveal write is the audit trail -- a
    staff member cannot see child first names or full household notes
    without leaving a record.
    """
    session = await ParentOnboardingSessionService.get_session(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    consent = await family_snapshot_service.get_consent_status(
        db, session.patron_id
    )
    if consent.consent_status != "granted":
        # 403 (not 404) so the UI can distinguish "no consent on file"
        # from "session id is bogus".
        raise HTTPException(
            status_code=403,
            detail="Patron has not consented to family-snapshot data sharing.",
        )

    payload = await family_snapshot_service.build_family_snapshot(
        db, session=session, reveal=True
    )

    # ``log_access`` only raises ValueError on unknown ``action``; the
    # action below is hard-coded so the call cannot raise.
    await pii_access_log_service.log_access(
        db,
        user_id=current_user.id,
        patron_id=session.patron_id,
        subject_type="parent_onboarding.family_snapshot.reveal",
        subject_id=session.id,
        action="reveal",
        user_role=current_user.role,
        reason="staff_reveal",
    )

    await db.commit()
    return payload


@legacy_router.get(
    "/sessions/{session_id}/family-snapshot",
    response_model=FamilySnapshotResponse,
)
async def get_session_family_snapshot(
    session_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Return the redacted family-snapshot for a parent-onboarding session.

    Sensitive fields (child first names, full household notes) are
    initial-redacted / truncated when consent is granted, and entirely
    omitted when consent is missing or revoked. Language preference is
    surfaced regardless -- it's not gated by minor-data consent because
    the coordinator needs it to run the conversation.

    Writes one ``pii_access_log`` row per call.
    """
    session = await ParentOnboardingSessionService.get_session(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    payload = await family_snapshot_service.build_family_snapshot(
        db, session=session, reveal=False
    )

    # log_access only raises ValueError on unknown action; action is hard-coded.
    await pii_access_log_service.log_access(
        db,
        user_id=current_user.id,
        patron_id=session.patron_id,
        subject_type="parent_onboarding.family_snapshot",
        subject_id=session.id,
        action="read",
        user_role=current_user.role,
        reason="staff_view",
    )

    await db.commit()
    return payload


@legacy_router.get(
    "/patrons/{patron_id}/consent/family-snapshot",
    response_model=PatronConsentStatusResponse,
)
async def get_patron_family_snapshot_consent(
    patron_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Lightweight read for the consent state on a patron.

    Used by the UI to render the "Record consent" affordance without
    pulling the full snapshot.
    """
    return await family_snapshot_service.get_consent_status(db, patron_id)


@legacy_router.post(
    "/patrons/{patron_id}/consent/family-snapshot",
    response_model=PatronConsentRead,
    status_code=status.HTTP_201_CREATED,
)
async def record_patron_family_snapshot_consent(
    patron_id: int,
    data: PatronConsentDecision,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Record (or revoke) a patron's family-snapshot consent.

    Staff capture this verbally during a session. Recording ``granted=False``
    writes a row with ``revoked_at = now()`` so the "we asked, they said
    no" event survives in the audit history.
    """
    # Validate patron exists; consent rows reference users.id with
    # ON DELETE CASCADE so creating a dangling row is technically safe,
    # but 404 here is friendlier than letting the DB raise.
    patron_stmt = select(User).where(User.id == patron_id)
    patron = (await db.execute(patron_stmt)).scalar_one_or_none()
    if patron is None:
        raise HTTPException(status_code=404, detail="Patron not found")

    row = await family_snapshot_service.record_consent(
        db,
        patron_id=patron_id,
        granted=data.granted,
        recorded_by_staff_id=current_user.id,
        notes=data.notes,
    )

    # The consent decision itself is a small piece of PII (we now know
    # what the patron answered). Log under a distinct subject_type so
    # the audit viewer can filter consent changes. log_access only
    # raises ValueError on unknown action; action is hard-coded.
    await pii_access_log_service.log_access(
        db,
        user_id=current_user.id,
        patron_id=patron_id,
        subject_type="patron_consent.family_snapshot",
        subject_id=row.id,
        action="read",
        user_role=current_user.role,
        reason="record_consent",
    )

    await db.commit()
    return PatronConsentRead.model_validate(row)
