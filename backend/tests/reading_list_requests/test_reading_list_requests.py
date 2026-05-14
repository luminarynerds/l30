# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for the Reading List Requests API.

Covers:
- POST /schools/{school_id}/reading-lists/{list_id}/request  (teacher creates)
- GET  /schools/{school_id}/reading-list-requests            (teacher lists own)
- POST /reading-list-requests/{id}/approve                   (staff)
- POST /reading-list-requests/{id}/fulfill                   (staff)
- POST /reading-list-requests/{id}/reject                    (staff)
- DELETE /reading-list-requests/{id}                         (teacher cancels)
- Cross-user isolation
"""

import pytest

from app.api.v1.auth import get_current_user
from app.main import app
from app.models.outreach import OutreachPartner
from app.models.reading import SharedReadingList
from app.models.user import User, UserRole


# ==================== Setup Fixtures ====================


@pytest.fixture
async def school(test_db):
    """A school (OutreachPartner) the teacher can request reading lists at."""
    s = OutreachPartner(
        name="Test Elementary School",
        partner_type="school",
        status="active",
    )
    test_db.add(s)
    await test_db.commit()
    await test_db.refresh(s)
    return s


@pytest.fixture
async def reading_list(test_db, school):
    """A SharedReadingList tied to the test school."""
    rl = SharedReadingList(
        name="3rd Grade Spring Picks",
        description="Curated picks for Q2",
        partner_id=school.id,
        curriculum_alignment="Language Arts",
        grade_levels=["3rd"],
        reading_levels=["AR 3.0-4.0"],
        topics=["nature", "friendship"],
        is_active=True,
    )
    test_db.add(rl)
    await test_db.commit()
    await test_db.refresh(rl)
    return rl


@pytest.fixture
async def other_teacher(test_db):
    """A second teacher for cross-user isolation."""
    from app.core.security import hash_password

    u = User(
        email="other.teacher.rlr@example.com",
        password_hash=hash_password("OtherPassword123!"),
        first_name="Other",
        last_name="Teacher",
        role=UserRole.PATRON,
        is_active=True,
        email_verified=True,
    )
    test_db.add(u)
    await test_db.commit()
    await test_db.refresh(u)
    return u


@pytest.fixture(autouse=True)
def _bypass_first_boot():
    """FirstBootMiddleware returns 503 until first-boot setup completes;
    flip the cached flag so it short-circuits."""
    app.state.setup_complete = True
    yield


@pytest.fixture
def teacher_client(client, test_patron):
    app.dependency_overrides[get_current_user] = lambda: test_patron
    yield client
    app.dependency_overrides.pop(get_current_user, None)


@pytest.fixture
def staff_client(client, test_staff):
    app.dependency_overrides[get_current_user] = lambda: test_staff
    yield client
    app.dependency_overrides.pop(get_current_user, None)


def _as(user):
    """Flip the get_current_user override mid-test to switch acting user."""
    app.dependency_overrides[get_current_user] = lambda: user


def _create_url(school_id: int, list_id: int) -> str:
    return f"/api/v1/school-partnerships/schools/{school_id}/reading-lists/{list_id}/request"


def _list_url(school_id: int) -> str:
    return f"/api/v1/school-partnerships/schools/{school_id}/reading-list-requests"


# ==================== POST /schools/.../reading-lists/.../request ====================


@pytest.mark.asyncio
async def test_create_request_returns_201_and_pending_status(
    teacher_client, school, reading_list
):
    resp = await teacher_client.post(
        _create_url(school.id, reading_list.id),
        json={"copies": 25, "notes": "For Spring unit"},
    )
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["status"] == "pending"
    assert body["schoolId"] == school.id
    assert body["listId"] == reading_list.id
    assert body["listTitle"] == "3rd Grade Spring Picks"
    assert body["copies"] == 25
    assert body["notes"] == "For Spring unit"
    assert body["id"] > 0
    assert body["requestDate"] is not None


@pytest.mark.asyncio
async def test_create_request_unknown_school_returns_404(
    teacher_client, reading_list
):
    resp = await teacher_client.post(
        _create_url(999_999, reading_list.id),
        json={"copies": 1},
    )
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_create_request_unknown_list_returns_404(teacher_client, school):
    resp = await teacher_client.post(
        _create_url(school.id, 999_999),
        json={"copies": 1},
    )
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_create_request_list_from_other_school_returns_404(
    teacher_client, test_db, school, reading_list
):
    # A second school with no reading list; using `reading_list.id` (which
    # belongs to `school`) should 404 when requested via the other school.
    other = OutreachPartner(
        name="Other School", partner_type="school", status="active"
    )
    test_db.add(other)
    await test_db.commit()
    await test_db.refresh(other)

    resp = await teacher_client.post(
        _create_url(other.id, reading_list.id),
        json={"copies": 1},
    )
    assert resp.status_code == 404


# ==================== GET /schools/.../reading-list-requests ====================


@pytest.mark.asyncio
async def test_list_requests_returns_only_my_requests(
    teacher_client, school, reading_list, test_patron, other_teacher
):
    # Teacher A submits two
    _as(test_patron)
    r1 = await teacher_client.post(
        _create_url(school.id, reading_list.id), json={"copies": 10}
    )
    r2 = await teacher_client.post(
        _create_url(school.id, reading_list.id), json={"copies": 5}
    )
    assert r1.status_code == 201
    assert r2.status_code == 201

    # Teacher B submits one - should NOT appear in A's list
    _as(other_teacher)
    r3 = await teacher_client.post(
        _create_url(school.id, reading_list.id), json={"copies": 3}
    )
    assert r3.status_code == 201

    # Teacher A lists
    _as(test_patron)
    listing = await teacher_client.get(_list_url(school.id))
    assert listing.status_code == 200
    requests = listing.json()["requests"]
    assert len(requests) == 2
    ids = {r["id"] for r in requests}
    assert r1.json()["id"] in ids
    assert r2.json()["id"] in ids
    assert r3.json()["id"] not in ids

    # Each row carries the page's required fields
    sample = requests[0]
    for key in ("listId", "listTitle", "requestDate", "status", "copies"):
        assert key in sample, f"missing key {key}: {sample}"


# ==================== POST /reading-list-requests/{id}/approve ====================


@pytest.mark.asyncio
async def test_staff_can_approve_pending_request(
    teacher_client, staff_client, school, reading_list
):
    create = await teacher_client.post(
        _create_url(school.id, reading_list.id), json={"copies": 12}
    )
    req_id = create.json()["id"]

    approve = await staff_client.post(
        f"/api/v1/school-partnerships/reading-list-requests/{req_id}/approve"
    )
    assert approve.status_code == 200, approve.text
    body = approve.json()
    assert body["status"] == "approved"
    assert body["id"] == req_id


@pytest.mark.asyncio
async def test_teacher_cannot_approve(teacher_client, school, reading_list):
    create = await teacher_client.post(
        _create_url(school.id, reading_list.id), json={"copies": 1}
    )
    req_id = create.json()["id"]

    approve = await teacher_client.post(
        f"/api/v1/school-partnerships/reading-list-requests/{req_id}/approve"
    )
    assert approve.status_code == 403


@pytest.mark.asyncio
async def test_approve_already_approved_returns_400(
    teacher_client, staff_client, school, reading_list
):
    create = await teacher_client.post(
        _create_url(school.id, reading_list.id), json={"copies": 1}
    )
    req_id = create.json()["id"]

    first = await staff_client.post(
        f"/api/v1/school-partnerships/reading-list-requests/{req_id}/approve"
    )
    assert first.status_code == 200

    second = await staff_client.post(
        f"/api/v1/school-partnerships/reading-list-requests/{req_id}/approve"
    )
    assert second.status_code == 400


# ==================== POST /reading-list-requests/{id}/fulfill ====================


@pytest.mark.asyncio
async def test_staff_can_fulfill_pending_request(
    teacher_client, staff_client, school, reading_list
):
    create = await teacher_client.post(
        _create_url(school.id, reading_list.id), json={"copies": 1}
    )
    req_id = create.json()["id"]

    fulfill = await staff_client.post(
        f"/api/v1/school-partnerships/reading-list-requests/{req_id}/fulfill"
    )
    assert fulfill.status_code == 200, fulfill.text
    body = fulfill.json()
    assert body["status"] == "fulfilled"
    assert body["fulfilledAt"] is not None
    assert body["fulfilledByUserId"] is not None


@pytest.mark.asyncio
async def test_staff_can_fulfill_approved_request(
    teacher_client, staff_client, school, reading_list
):
    create = await teacher_client.post(
        _create_url(school.id, reading_list.id), json={"copies": 1}
    )
    req_id = create.json()["id"]
    approve = await staff_client.post(
        f"/api/v1/school-partnerships/reading-list-requests/{req_id}/approve"
    )
    assert approve.status_code == 200

    fulfill = await staff_client.post(
        f"/api/v1/school-partnerships/reading-list-requests/{req_id}/fulfill"
    )
    assert fulfill.status_code == 200
    assert fulfill.json()["status"] == "fulfilled"


# ==================== POST /reading-list-requests/{id}/reject ====================


@pytest.mark.asyncio
async def test_staff_can_reject_pending_request(
    teacher_client, staff_client, school, reading_list
):
    create = await teacher_client.post(
        _create_url(school.id, reading_list.id), json={"copies": 1}
    )
    req_id = create.json()["id"]

    reject = await staff_client.post(
        f"/api/v1/school-partnerships/reading-list-requests/{req_id}/reject",
        json={"reason": "Out of stock"},
    )
    assert reject.status_code == 200, reject.text
    body = reject.json()
    assert body["status"] == "rejected"
    assert body["rejectionReason"] == "Out of stock"


@pytest.mark.asyncio
async def test_reject_after_fulfill_returns_400(
    teacher_client, staff_client, school, reading_list
):
    create = await teacher_client.post(
        _create_url(school.id, reading_list.id), json={"copies": 1}
    )
    req_id = create.json()["id"]
    fulfilled = await staff_client.post(
        f"/api/v1/school-partnerships/reading-list-requests/{req_id}/fulfill"
    )
    assert fulfilled.status_code == 200

    reject = await staff_client.post(
        f"/api/v1/school-partnerships/reading-list-requests/{req_id}/reject",
        json={"reason": "Changed mind"},
    )
    assert reject.status_code == 400


# ==================== DELETE /reading-list-requests/{id} ====================


@pytest.mark.asyncio
async def test_cancel_own_request_succeeds(
    teacher_client, school, reading_list
):
    create = await teacher_client.post(
        _create_url(school.id, reading_list.id), json={"copies": 1}
    )
    req_id = create.json()["id"]

    cancel = await teacher_client.delete(
        f"/api/v1/school-partnerships/reading-list-requests/{req_id}"
    )
    assert cancel.status_code == 200
    assert cancel.json()["status"] == "cancelled"

    # Cancelled does not appear in the teacher's list
    listing = await teacher_client.get(_list_url(school.id))
    ids = [r["id"] for r in listing.json()["requests"]]
    assert req_id not in ids


@pytest.mark.asyncio
async def test_cancel_other_users_request_returns_403(
    teacher_client, school, reading_list, test_patron, other_teacher
):
    _as(other_teacher)
    create = await teacher_client.post(
        _create_url(school.id, reading_list.id), json={"copies": 1}
    )
    req_id = create.json()["id"]

    _as(test_patron)
    cancel = await teacher_client.delete(
        f"/api/v1/school-partnerships/reading-list-requests/{req_id}"
    )
    assert cancel.status_code == 403
