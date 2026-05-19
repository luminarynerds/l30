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
from datetime import date, datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.parent_onboarding import (
    CareCoordinatorAssignment, CareCoordinatorCheckIn,
    ChildcareRegistration, ChildcareSession,
    ParentConnectionGroup, ParentConnectionGroupMember,
    ParentHomeVisit, ParentOnboardingSession,
    ParentResourceGuideItem, ParentResourceGuideSection,
    ServiceEnrollmentFacilitation,
)
from ...models.user import User, UserRole
from ...schemas.parent_onboarding import (
    CareCheckInCreate, CareCheckInListResponse, CareCheckInResponse,
    CareCoordinatorAssignmentCreate, CareCoordinatorAssignmentListResponse,
    CareCoordinatorAssignmentResponse, CareCoordinatorAssignmentUpdate,
    ChildcareRegistrationCreate, ChildcareRegistrationResponse,
    ChildcareRegistrationUpdate,
    ChildcareSessionCreate, ChildcareSessionListResponse,
    ChildcareSessionResponse, ChildcareSessionUpdate,
    EnrollMemberResponse, GroupMemberDetailResponse, GroupMemberResponse,
    GroupMembersListResponse, StaffEnrollRequest,
    ParentConnectionGroupCreate, ParentConnectionGroupListResponse,
    ParentConnectionGroupResponse, ParentConnectionGroupUpdate,
    ParentHomeVisitComplete, ParentHomeVisitCreate,
    ParentHomeVisitListResponse, ParentHomeVisitResponse,
    ParentHomeVisitUpdate,
    ParentOnboardingDashboard,
    ParentOnboardingSessionComplete, ParentOnboardingSessionCreate,
    ParentOnboardingSessionListResponse, ParentOnboardingSessionResponse,
    ParentOnboardingSessionUpdate,
    ResourceGuideItemCreate, ResourceGuideItemResponse, ResourceGuideItemUpdate,
    ResourceGuideSectionCreate, ResourceGuideSectionResponse,
    ResourceGuideSectionUpdate,
    ServiceEnrollmentCreate, ServiceEnrollmentListResponse,
    ServiceEnrollmentResponse, ServiceEnrollmentUpdate,
)
from ...services.parent_onboarding_service import (
    CareCoordinatorService, ChildcareService, ConnectionGroupService,
    HomeVisitService, ParentOnboardingDashboardService,
    ParentOnboardingSessionService, ResourceGuideService,
    ServiceEnrollmentService,
)
from .auth import get_current_user
from .dependencies import require_authenticated, require_staff

router = APIRouter(prefix="/parent-onboarding", tags=["parent-onboarding"])


# ============================================================================
# Component 1: Welcome Onboarding Sessions
# ============================================================================

@router.post("/sessions", response_model=ParentOnboardingSessionResponse, status_code=status.HTTP_201_CREATED)
async def create_session(
    data: ParentOnboardingSessionCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Schedule a new parent onboarding session (staff-only)."""
    session = await ParentOnboardingSessionService.create_session(db, data.model_dump())
    return ParentOnboardingSessionResponse.model_validate(session)


@router.get("/sessions", response_model=ParentOnboardingSessionListResponse)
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


@router.get("/sessions/{session_id}", response_model=ParentOnboardingSessionResponse)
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


@router.patch("/sessions/{session_id}", response_model=ParentOnboardingSessionResponse)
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


@router.post("/sessions/{session_id}/complete", response_model=ParentOnboardingSessionResponse)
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

@router.post("/care-assignments", response_model=CareCoordinatorAssignmentResponse, status_code=status.HTTP_201_CREATED)
async def create_care_assignment(
    data: CareCoordinatorAssignmentCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Assign a care coordinator to a family (staff-only)."""
    assignment = await CareCoordinatorService.create_assignment(db, data.model_dump())
    return CareCoordinatorAssignmentResponse.model_validate(assignment)


@router.get("/care-assignments", response_model=CareCoordinatorAssignmentListResponse)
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


@router.get("/care-assignments/{assignment_id}", response_model=CareCoordinatorAssignmentResponse)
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


@router.patch("/care-assignments/{assignment_id}", response_model=CareCoordinatorAssignmentResponse)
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


@router.post("/care-assignments/{assignment_id}/check-ins", response_model=CareCheckInResponse, status_code=status.HTTP_201_CREATED)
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


@router.get("/care-assignments/{assignment_id}/check-ins", response_model=CareCheckInListResponse)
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

@router.get("/resource-guide/sections", response_model=list[ResourceGuideSectionResponse])
async def list_resource_guide_sections(
    branch_id: Optional[int] = None,
    db: AsyncSession = Depends(get_db),
):
    """List resource guide sections with items (public)."""
    sections = await ResourceGuideService.list_sections(db, branch_id=branch_id)
    return [ResourceGuideSectionResponse.model_validate(s) for s in sections]


@router.post("/resource-guide/sections", response_model=ResourceGuideSectionResponse, status_code=status.HTTP_201_CREATED)
async def create_resource_guide_section(
    data: ResourceGuideSectionCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a resource guide section (staff-only)."""
    section = await ResourceGuideService.create_section(db, data.model_dump())
    return ResourceGuideSectionResponse.model_validate(section)


@router.patch("/resource-guide/sections/{section_id}", response_model=ResourceGuideSectionResponse)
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


@router.post("/resource-guide/sections/{section_id}/items", response_model=ResourceGuideItemResponse, status_code=status.HTTP_201_CREATED)
async def create_resource_guide_item(
    section_id: int,
    data: ResourceGuideItemCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Add an item to a resource guide section (staff-only)."""
    item = await ResourceGuideService.create_item(db, section_id, data.model_dump())
    return ResourceGuideItemResponse.model_validate(item)


@router.patch("/resource-guide/items/{item_id}", response_model=ResourceGuideItemResponse)
async def update_resource_guide_item(
    item_id: int,
    data: ResourceGuideItemUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update a resource guide item (staff-only)."""
    result = await db.execute(
        select(ParentResourceGuideItem).where(ParentResourceGuideItem.id == item_id)
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(item, key, value)
    await db.flush()
    await db.refresh(item)
    return ResourceGuideItemResponse.model_validate(item)


@router.delete("/resource-guide/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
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


# ============================================================================
# Component 4: Emergency Childcare
# ============================================================================

@router.post("/childcare/sessions", response_model=ChildcareSessionResponse, status_code=status.HTTP_201_CREATED)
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


@router.get("/childcare/sessions", response_model=ChildcareSessionListResponse)
async def list_childcare_sessions(
    branch_id: Optional[int] = None,
    from_date: Optional[date] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """List childcare sessions."""
    sessions, total = await ChildcareService.list_sessions(
        db, branch_id=branch_id, from_date=from_date,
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


@router.post("/childcare/sessions/{session_id}/register", response_model=ChildcareRegistrationResponse, status_code=status.HTTP_201_CREATED)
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
        raise HTTPException(status_code=400, detail=str(e))


@router.patch("/childcare/registrations/{registration_id}", response_model=ChildcareRegistrationResponse)
async def update_childcare_registration(
    registration_id: int,
    data: ChildcareRegistrationUpdate,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Update a childcare registration (check-in/out, cancel)."""
    result = await db.execute(
        select(ChildcareRegistration).where(ChildcareRegistration.id == registration_id)
    )
    registration = result.scalar_one_or_none()
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(registration, key, value)
    # Auto-set check-in/out timestamps
    if data.status and str(data.status) == "checked_in" and not registration.checked_in_at:
        from datetime import timezone
        registration.checked_in_at = datetime.now(timezone.utc)
    if data.status and str(data.status) == "checked_out" and not registration.checked_out_at:
        from datetime import timezone
        registration.checked_out_at = datetime.now(timezone.utc)
    await db.flush()
    await db.refresh(registration)
    return ChildcareRegistrationResponse.model_validate(registration)


# ============================================================================
# Component 5: Connection Groups
# ============================================================================

@router.post("/connection-groups", response_model=ParentConnectionGroupResponse, status_code=status.HTTP_201_CREATED)
async def create_connection_group(
    data: ParentConnectionGroupCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a connection group (staff-only)."""
    group = await ConnectionGroupService.create_group(db, data.model_dump())
    return ParentConnectionGroupResponse(
        **{k: v for k, v in group.__dict__.items() if not k.startswith("_") and k != "members"},
        member_count=0,
    )


@router.get("/connection-groups", response_model=ParentConnectionGroupListResponse)
async def list_connection_groups(
    branch_id: Optional[int] = None,
    group_type: Optional[str] = None,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    """List connection groups (public)."""
    groups, total = await ConnectionGroupService.list_groups(
        db, branch_id=branch_id, group_type=group_type,
        limit=limit, offset=offset,
    )
    return ParentConnectionGroupListResponse(
        groups=[
            ParentConnectionGroupResponse(
                **{k: v for k, v in g.__dict__.items() if not k.startswith("_") and k != "members"},
                member_count=len([m for m in (g.members or []) if m.status == "active"]),
            )
            for g in groups
        ],
        total=total, limit=limit, offset=offset,
    )


@router.get("/connection-groups/{group_id}", response_model=ParentConnectionGroupResponse)
async def get_connection_group(
    group_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get a specific connection group."""
    group = await ConnectionGroupService.get_group(db, group_id)
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    return ParentConnectionGroupResponse(
        **{k: v for k, v in group.__dict__.items() if not k.startswith("_") and k != "members"},
        member_count=len([m for m in (group.members or []) if m.status == "active"]),
    )


@router.patch("/connection-groups/{group_id}", response_model=ParentConnectionGroupResponse)
async def update_connection_group(
    group_id: int,
    data: ParentConnectionGroupUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update a connection group (staff-only)."""
    group = await ConnectionGroupService.get_group(db, group_id)
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(group, key, value)
    await db.flush()
    await db.refresh(group)
    return ParentConnectionGroupResponse(
        **{k: v for k, v in group.__dict__.items() if not k.startswith("_") and k != "members"},
        member_count=len([m for m in (group.members or []) if m.status == "active"]),
    )


_REMOVAL_REASONS = {"patron_request", "attendance_lapse", "safety", "program_ended", "other"}
_ADMIN_ROLES = {UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR}


@router.post("/connection-groups/{group_id}/join", response_model=GroupMemberResponse, status_code=status.HTTP_201_CREATED)
async def join_connection_group(
    group_id: int,
    response: Response,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """DEPRECATED: patron self-join. Use POST /enroll instead (staff-mediated).

    Kept for backward compatibility; emits RFC 8594 Deprecation + Link headers
    so we can monitor remaining callers before removing the route.
    """
    response.headers["Deprecation"] = "true"
    response.headers["Link"] = (
        '</api/v1/parent-onboarding/connection-groups/{group_id}/enroll>; '
        'rel="successor-version"'
    )
    try:
        member = await ConnectionGroupService.join_group(db, group_id, current_user.id)
        return GroupMemberResponse.model_validate(member)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post(
    "/connection-groups/{group_id}/enroll",
    response_model=EnrollMemberResponse,
    status_code=status.HTTP_201_CREATED,
)
async def staff_enroll_connection_group(
    group_id: int,
    data: StaffEnrollRequest,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff-mediated enrollment of a patron into a connection group.

    Capacity overrides require admin role + a non-empty justification. The
    schema validator already catches missing justification (returns 422
    via FastAPI), so the only check left here is the role gate.
    """
    if data.override_capacity and current_user.role not in _ADMIN_ROLES:
        raise HTTPException(
            status_code=403,
            detail="Capacity override requires admin role",
        )
    try:
        payload = await ConnectionGroupService.staff_enroll(
            db,
            group_id=group_id,
            patron_id=data.patron_id,
            enrolled_by_id=current_user.id,
            consent_note=data.consent_note,
            capacity_override=data.override_capacity,
            override_justification=data.override_justification,
        )
        return EnrollMemberResponse.model_validate(payload)
    except ValueError as e:
        msg = str(e)
        if "not found" in msg.lower():
            raise HTTPException(status_code=404, detail=msg)
        raise HTTPException(status_code=400, detail=msg)


@router.get(
    "/connection-groups/{group_id}/members",
    response_model=GroupMembersListResponse,
)
async def list_connection_group_members(
    group_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List active + waitlisted members of a group (staff-only)."""
    group = await ConnectionGroupService.get_group(db, group_id)
    if group is None:
        raise HTTPException(status_code=404, detail="Group not found")
    rows = await ConnectionGroupService.list_members(db, group_id)
    active = sum(1 for r in rows if r["status"] == "active")
    waitlisted = sum(1 for r in rows if r["status"] == "waitlisted")
    return GroupMembersListResponse(
        members=[GroupMemberDetailResponse.model_validate(r) for r in rows],
        active_count=active,
        waitlisted_count=waitlisted,
    )


@router.delete("/connection-groups/{group_id}/members/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_connection_group_member(
    group_id: int,
    user_id: int,
    reason: str = Query(..., description="Short-code removal reason (audit trail)."),
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff-mediated remove. Requires ?reason= for audit trail."""
    if reason not in _REMOVAL_REASONS:
        # FastAPI Query has no easy enum-pattern for free-form short codes; do
        # explicit validation so the error message is helpful.
        raise HTTPException(
            status_code=422,
            detail=f"reason must be one of {sorted(_REMOVAL_REASONS)}",
        )
    try:
        await ConnectionGroupService.staff_remove(
            db,
            group_id=group_id,
            patron_id=user_id,
            removed_by_id=current_user.id,
            reason=reason,
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


# ============================================================================
# Component 6: Service Enrollments
# ============================================================================

@router.post("/service-enrollments", response_model=ServiceEnrollmentResponse, status_code=status.HTTP_201_CREATED)
async def create_service_enrollment(
    data: ServiceEnrollmentCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Start a service enrollment facilitation (staff-only)."""
    enrollment = await ServiceEnrollmentService.create_enrollment(db, data.model_dump())
    return ServiceEnrollmentResponse.model_validate(enrollment)


@router.get("/service-enrollments", response_model=ServiceEnrollmentListResponse)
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


@router.patch("/service-enrollments/{enrollment_id}", response_model=ServiceEnrollmentResponse)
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

@router.post("/home-visits", response_model=ParentHomeVisitResponse, status_code=status.HTTP_201_CREATED)
async def create_home_visit(
    data: ParentHomeVisitCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Schedule a home visit (staff-only)."""
    visit = await HomeVisitService.create_visit(db, data.model_dump())
    return ParentHomeVisitResponse.model_validate(visit)


@router.get("/home-visits", response_model=ParentHomeVisitListResponse)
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


@router.get("/home-visits/{visit_id}", response_model=ParentHomeVisitResponse)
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


@router.patch("/home-visits/{visit_id}", response_model=ParentHomeVisitResponse)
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


@router.post("/home-visits/{visit_id}/complete", response_model=ParentHomeVisitResponse)
async def complete_home_visit(
    visit_id: int,
    data: ParentHomeVisitComplete,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Mark a home visit as completed (staff-only)."""
    visit = await HomeVisitService.get_visit(db, visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Home visit not found")
    visit = await HomeVisitService.complete_visit(db, visit, data.model_dump())
    return ParentHomeVisitResponse.model_validate(visit)


# ============================================================================
# Dashboard
# ============================================================================

@router.get("/dashboard", response_model=ParentOnboardingDashboard)
async def get_dashboard(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get parent onboarding dashboard metrics (staff-only)."""
    metrics = await ParentOnboardingDashboardService.get_dashboard(db)
    return ParentOnboardingDashboard(**metrics)
