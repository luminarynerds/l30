"""
Integration tests for board governance API endpoints.

Tests cover board member management, meeting management, and voting functionality
including various majority types (simple, two-thirds, unanimous).
"""

from datetime import datetime, timedelta, timezone

import pytest


# ============ Fixtures ============


@pytest.fixture
async def admin_user(test_db):
    """Create an admin user for board management operations."""
    from app.core.security import hash_password
    from app.models.user import User, UserRole

    user = User(
        email="board_admin@example.com",
        password_hash=hash_password("AdminPassword123!"),
        first_name="Board",
        last_name="Admin",
        role=UserRole.ADMIN,
        is_active=True,
        email_verified=True,
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


@pytest.fixture
async def staff_user(test_db):
    """Create a staff user for meeting management."""
    from app.core.security import hash_password
    from app.models.user import User, UserRole

    user = User(
        email="board_staff@example.com",
        password_hash=hash_password("StaffPassword123!"),
        first_name="Board",
        last_name="Staff",
        role=UserRole.STAFF,
        is_active=True,
        email_verified=True,
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


@pytest.fixture
async def board_member_user(test_db):
    """Create a user who will be linked to a board member."""
    from app.core.security import hash_password
    from app.models.user import User, UserRole

    user = User(
        email="board_member@example.com",
        password_hash=hash_password("MemberPassword123!"),
        first_name="Board",
        last_name="Member",
        role=UserRole.PATRON,  # Board members can be patrons with board_member record
        is_active=True,
        email_verified=True,
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


@pytest.fixture
async def board_member(test_db, board_member_user):
    """Create a board member linked to a user."""
    from app.models.board import BoardMember

    member = BoardMember(
        user_id=board_member_user.id,
        full_name=f"{board_member_user.first_name} {board_member_user.last_name}",
        email=board_member_user.email,
        position="member",
        term_start_date=datetime.now(timezone.utc) - timedelta(days=30),
        term_end_date=datetime.now(timezone.utc) + timedelta(days=365),
        is_current=True,
    )
    test_db.add(member)
    await test_db.commit()
    await test_db.refresh(member)
    return member


@pytest.fixture
async def additional_board_members(test_db):
    """Create additional board members for quorum testing."""
    from app.core.security import hash_password
    from app.models.board import BoardMember
    from app.models.user import User, UserRole

    members = []
    for i in range(5):
        user = User(
            email=f"member{i}@example.com",
            password_hash=hash_password("Password123!"),
            first_name=f"Member{i}",
            last_name="Test",
            role=UserRole.PATRON,
            is_active=True,
            email_verified=True,
        )
        test_db.add(user)
        await test_db.commit()
        await test_db.refresh(user)

        member = BoardMember(
            user_id=user.id,
            full_name=f"Member{i} Test",
            email=user.email,
            position="member",
            term_start_date=datetime.now(timezone.utc) - timedelta(days=30),
            is_current=True,
        )
        test_db.add(member)
        await test_db.commit()
        await test_db.refresh(member)
        members.append((user, member))

    return members


@pytest.fixture
async def test_meeting(test_db, admin_user):
    """Create a test board meeting."""
    from app.models.board import BoardMeeting

    meeting = BoardMeeting(
        meeting_type="regular",
        title="Test Board Meeting",
        description="A test meeting for integration tests",
        scheduled_date=datetime.now(timezone.utc) + timedelta(days=7),
        location="Conference Room A",
        is_virtual=False,
        created_by_id=admin_user.id,
    )
    test_db.add(meeting)
    await test_db.commit()
    await test_db.refresh(meeting)
    return meeting


@pytest.fixture
async def test_motion(test_db, admin_user, test_meeting):
    """Create a test motion (vote) that is open for voting."""
    from app.models.board import BoardVote

    vote = BoardVote(
        meeting_id=test_meeting.id,
        title="Test Motion",
        description="A test motion for integration tests",
        vote_type="simple_majority",
        opens_at=datetime.now(timezone.utc) - timedelta(hours=1),
        closes_at=datetime.now(timezone.utc) + timedelta(hours=24),
        status="open",
        quorum_required=3,
        created_by_id=admin_user.id,
    )
    test_db.add(vote)
    await test_db.commit()
    await test_db.refresh(vote)
    return vote


def get_auth_headers(client, email, password):
    """Helper function to get authentication headers."""
    login_response = client.post(
        "/api/v1/auth/login",
        data={"username": email, "password": password},
    )
    if login_response.status_code != 200:
        return None
    access_token = login_response.json()["access_token"]
    return {"Authorization": f"Bearer {access_token}"}


# ============ Board Member Management Tests ============


@pytest.mark.integration
class TestBoardMemberManagement:
    """Test board member management endpoints."""

    async def test_create_board_member(self, client, admin_user):
        """Test creating a board member as admin."""
        headers = get_auth_headers(client, "board_admin@example.com", "AdminPassword123!")
        assert headers is not None, "Admin login failed"

        member_data = {
            "full_name": "New Board Member",
            "email": "newmember@example.com",
            "phone": "555-1234",
            "position": "treasurer",
            "term_start_date": datetime.now(timezone.utc).isoformat(),
            "is_current": True,
            "bio": "A new board member for testing",
        }

        response = client.post("/api/v1/board/members", json=member_data, headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert data["full_name"] == "New Board Member"
        assert data["position"] == "treasurer"
        assert data["is_current"] is True

    async def test_create_board_member_unauthorized(self, client, board_member_user):
        """Test that non-admin cannot create board members."""
        headers = get_auth_headers(client, "board_member@example.com", "MemberPassword123!")
        assert headers is not None, "User login failed"

        member_data = {
            "full_name": "Unauthorized Member",
            "email": "unauthorized@example.com",
            "position": "member",
            "term_start_date": datetime.now(timezone.utc).isoformat(),
        }

        response = client.post("/api/v1/board/members", json=member_data, headers=headers)
        assert response.status_code == 403
        assert "admin" in response.json()["detail"].lower()

    async def test_list_board_members(self, client, board_member):
        """Test listing board members (public endpoint)."""
        response = client.get("/api/v1/board/members")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1
        # Verify the created board member is in the list
        member_names = [m["full_name"] for m in data]
        assert "Board Member" in member_names

    async def test_list_board_members_current_only(self, client, test_db, admin_user):
        """Test that listing board members filters current members by default."""
        from app.models.board import BoardMember

        # Create a non-current member
        past_member = BoardMember(
            full_name="Past Member",
            email="past@example.com",
            position="member",
            term_start_date=datetime.now(timezone.utc) - timedelta(days=365),
            term_end_date=datetime.now(timezone.utc) - timedelta(days=30),
            is_current=False,
        )
        test_db.add(past_member)
        await test_db.commit()

        # Default query should not include past members
        response = client.get("/api/v1/board/members")
        assert response.status_code == 200
        data = response.json()
        member_names = [m["full_name"] for m in data]
        assert "Past Member" not in member_names

        # Query with current_only=false should include past members
        response = client.get("/api/v1/board/members?current_only=false")
        assert response.status_code == 200
        data = response.json()
        member_names = [m["full_name"] for m in data]
        assert "Past Member" in member_names

    async def test_update_board_member(self, client, admin_user, board_member):
        """Test updating a board member as admin."""
        headers = get_auth_headers(client, "board_admin@example.com", "AdminPassword123!")
        assert headers is not None

        update_data = {
            "position": "president",
            "bio": "Updated biography",
        }

        response = client.put(
            f"/api/v1/board/members/{board_member.id}",
            json=update_data,
            headers=headers,
        )
        assert response.status_code == 200
        data = response.json()
        assert data["position"] == "president"
        assert data["bio"] == "Updated biography"


# ============ Meeting Management Tests ============


@pytest.mark.integration
class TestMeetingManagement:
    """Test meeting management endpoints."""

    async def test_create_meeting(self, client, staff_user):
        """Test creating a meeting as staff."""
        headers = get_auth_headers(client, "board_staff@example.com", "StaffPassword123!")
        assert headers is not None, "Staff login failed"

        meeting_data = {
            "meeting_type": "regular",
            "title": "Monthly Board Meeting",
            "description": "Regular monthly board meeting",
            "scheduled_date": (datetime.now(timezone.utc) + timedelta(days=14)).isoformat(),
            "location": "Main Conference Room",
            "is_virtual": False,
        }

        response = client.post("/api/v1/board/meetings", json=meeting_data, headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert data["title"] == "Monthly Board Meeting"
        assert data["meeting_type"] == "regular"
        assert data["is_cancelled"] is False

    async def test_create_meeting_without_quorum_members(self, client, staff_user):
        """Test that meetings can be created even without enough board members for quorum."""
        headers = get_auth_headers(client, "board_staff@example.com", "StaffPassword123!")
        assert headers is not None

        # Meeting creation should succeed - quorum is checked at meeting time, not creation
        meeting_data = {
            "meeting_type": "special",
            "title": "Special Meeting",
            "description": "Special meeting with minimal notice",
            "scheduled_date": (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
            "is_virtual": True,
            "virtual_meeting_url": "https://meet.example.com/board",
        }

        response = client.post("/api/v1/board/meetings", json=meeting_data, headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert data["title"] == "Special Meeting"
        assert data["is_virtual"] is True

    async def test_update_meeting_status(self, client, admin_user, test_meeting):
        """Test updating meeting details."""
        headers = get_auth_headers(client, "board_admin@example.com", "AdminPassword123!")
        assert headers is not None

        update_data = {
            "title": "Updated Board Meeting Title",
            "location": "Updated Location",
        }

        response = client.put(
            f"/api/v1/board/meetings/{test_meeting.id}",
            json=update_data,
            headers=headers,
        )
        assert response.status_code == 200
        data = response.json()
        assert data["title"] == "Updated Board Meeting Title"
        assert data["location"] == "Updated Location"

    async def test_close_meeting(self, client, admin_user, test_meeting):
        """Test cancelling a meeting."""
        headers = get_auth_headers(client, "board_admin@example.com", "AdminPassword123!")
        assert headers is not None

        response = client.post(
            f"/api/v1/board/meetings/{test_meeting.id}/cancel?reason=Weather%20emergency",
            headers=headers,
        )
        assert response.status_code == 200
        assert "cancelled" in response.json()["message"].lower()

        # Verify meeting is marked as cancelled
        response = client.get(f"/api/v1/board/meetings/{test_meeting.id}")
        assert response.status_code == 200
        data = response.json()
        assert data["is_cancelled"] is True


# ============ Voting Tests ============


@pytest.mark.integration
class TestVoting:
    """Test voting endpoints."""

    async def test_create_motion(self, client, admin_user, test_meeting):
        """Test creating a motion/vote as admin."""
        headers = get_auth_headers(client, "board_admin@example.com", "AdminPassword123!")
        assert headers is not None

        vote_data = {
            "title": "Approve Budget Amendment",
            "description": "Motion to approve the proposed budget amendment for Q2",
            "vote_type": "simple_majority",
            "opens_at": datetime.now(timezone.utc).isoformat(),
            "closes_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
            "quorum_required": 4,
            "meeting_id": test_meeting.id,
        }

        response = client.post("/api/v1/board/votes", json=vote_data, headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert data["title"] == "Approve Budget Amendment"
        assert data["vote_type"] == "simple_majority"
        assert data["status"] == "upcoming"

    async def test_cast_vote_simple_majority(
        self, client, board_member_user, board_member, test_motion
    ):
        """Test casting a vote on a simple majority motion."""
        headers = get_auth_headers(client, "board_member@example.com", "MemberPassword123!")
        assert headers is not None

        vote_cast_data = {
            "choice": "yes",
            "comment": "I support this motion",
        }

        response = client.post(
            f"/api/v1/board/votes/{test_motion.id}/cast",
            json=vote_cast_data,
            headers=headers,
        )
        assert response.status_code == 200
        data = response.json()
        assert data["choice"] == "yes"
        assert data["vote_id"] == test_motion.id
        assert data["comment"] == "I support this motion"

    async def test_cast_vote_two_thirds_majority(
        self, client, test_db, admin_user, board_member_user, board_member, test_meeting
    ):
        """Test casting a vote on a two-thirds majority motion."""
        from app.models.board import BoardVote

        # Create a two-thirds majority vote
        vote = BoardVote(
            meeting_id=test_meeting.id,
            title="Bylaws Amendment",
            description="Motion to amend bylaws requiring two-thirds vote",
            vote_type="two_thirds",
            opens_at=datetime.now(timezone.utc) - timedelta(hours=1),
            closes_at=datetime.now(timezone.utc) + timedelta(hours=24),
            status="open",
            quorum_required=3,
            created_by_id=admin_user.id,
        )
        test_db.add(vote)
        await test_db.commit()
        await test_db.refresh(vote)

        headers = get_auth_headers(client, "board_member@example.com", "MemberPassword123!")
        assert headers is not None

        vote_cast_data = {"choice": "yes"}
        response = client.post(
            f"/api/v1/board/votes/{vote.id}/cast",
            json=vote_cast_data,
            headers=headers,
        )
        assert response.status_code == 200
        data = response.json()
        assert data["choice"] == "yes"

    async def test_cast_vote_unanimous(
        self, client, test_db, admin_user, board_member_user, board_member, test_meeting
    ):
        """Test casting a vote on a unanimous vote motion."""
        from app.models.board import BoardVote

        # Create a unanimous vote
        vote = BoardVote(
            meeting_id=test_meeting.id,
            title="Emergency Resolution",
            description="Emergency resolution requiring unanimous consent",
            vote_type="unanimous",
            opens_at=datetime.now(timezone.utc) - timedelta(hours=1),
            closes_at=datetime.now(timezone.utc) + timedelta(hours=24),
            status="open",
            quorum_required=3,
            created_by_id=admin_user.id,
        )
        test_db.add(vote)
        await test_db.commit()
        await test_db.refresh(vote)

        headers = get_auth_headers(client, "board_member@example.com", "MemberPassword123!")
        assert headers is not None

        vote_cast_data = {"choice": "yes"}
        response = client.post(
            f"/api/v1/board/votes/{vote.id}/cast",
            json=vote_cast_data,
            headers=headers,
        )
        assert response.status_code == 200
        data = response.json()
        assert data["choice"] == "yes"

    async def test_cast_vote_not_board_member(self, client, admin_user, test_motion):
        """Test that non-board members cannot cast votes."""
        # Admin is not a board member
        headers = get_auth_headers(client, "board_admin@example.com", "AdminPassword123!")
        assert headers is not None

        vote_cast_data = {"choice": "yes"}
        response = client.post(
            f"/api/v1/board/votes/{test_motion.id}/cast",
            json=vote_cast_data,
            headers=headers,
        )
        assert response.status_code == 403
        assert "board member" in response.json()["detail"].lower()

    async def test_cast_vote_duplicate_rejected(
        self, client, board_member_user, board_member, test_motion
    ):
        """Test that duplicate votes are rejected."""
        headers = get_auth_headers(client, "board_member@example.com", "MemberPassword123!")
        assert headers is not None

        vote_cast_data = {"choice": "yes"}

        # First vote should succeed
        response = client.post(
            f"/api/v1/board/votes/{test_motion.id}/cast",
            json=vote_cast_data,
            headers=headers,
        )
        assert response.status_code == 200

        # Second vote should be rejected
        response = client.post(
            f"/api/v1/board/votes/{test_motion.id}/cast",
            json=vote_cast_data,
            headers=headers,
        )
        assert response.status_code == 400
        assert "already voted" in response.json()["detail"].lower()


# ============ Vote Tally Tests ============


@pytest.mark.integration
class TestVoteTally:
    """Test vote tallying and result determination."""

    async def test_vote_tally_simple_majority_pass(
        self, client, test_db, admin_user, test_meeting, additional_board_members
    ):
        """Test that simple majority passes with more yes than no votes."""
        from app.models.board import BoardVote, BoardVoteCast

        # Create vote
        vote = BoardVote(
            meeting_id=test_meeting.id,
            title="Simple Majority Test - Pass",
            description="Testing simple majority pass",
            vote_type="simple_majority",
            opens_at=datetime.now(timezone.utc) - timedelta(hours=1),
            closes_at=datetime.now(timezone.utc) + timedelta(hours=24),
            status="open",
            quorum_required=3,
            created_by_id=admin_user.id,
        )
        test_db.add(vote)
        await test_db.commit()
        await test_db.refresh(vote)

        # Cast votes: 3 yes, 1 no (should pass)
        for i, (user, member) in enumerate(additional_board_members[:4]):
            choice = "yes" if i < 3 else "no"
            vote_cast = BoardVoteCast(
                vote_id=vote.id,
                board_member_id=user.id,
                choice=choice,
            )
            test_db.add(vote_cast)
        await test_db.commit()

        # Close vote
        headers = get_auth_headers(client, "board_admin@example.com", "AdminPassword123!")
        response = client.post(f"/api/v1/board/votes/{vote.id}/close", headers=headers)

        assert response.status_code == 200
        data = response.json()
        assert data["passed"] is True
        assert data["yes"] == 3
        assert data["no"] == 1

    async def test_vote_tally_simple_majority_fail(
        self, client, test_db, admin_user, test_meeting, additional_board_members
    ):
        """Test that simple majority fails with more no than yes votes."""
        from app.models.board import BoardVote, BoardVoteCast

        # Create vote
        vote = BoardVote(
            meeting_id=test_meeting.id,
            title="Simple Majority Test - Fail",
            description="Testing simple majority fail",
            vote_type="simple_majority",
            opens_at=datetime.now(timezone.utc) - timedelta(hours=1),
            closes_at=datetime.now(timezone.utc) + timedelta(hours=24),
            status="open",
            quorum_required=3,
            created_by_id=admin_user.id,
        )
        test_db.add(vote)
        await test_db.commit()
        await test_db.refresh(vote)

        # Cast votes: 1 yes, 3 no (should fail)
        for i, (user, member) in enumerate(additional_board_members[:4]):
            choice = "yes" if i < 1 else "no"
            vote_cast = BoardVoteCast(
                vote_id=vote.id,
                board_member_id=user.id,
                choice=choice,
            )
            test_db.add(vote_cast)
        await test_db.commit()

        # Close vote
        headers = get_auth_headers(client, "board_admin@example.com", "AdminPassword123!")
        response = client.post(f"/api/v1/board/votes/{vote.id}/close", headers=headers)

        assert response.status_code == 200
        data = response.json()
        assert data["passed"] is False
        assert data["yes"] == 1
        assert data["no"] == 3

    async def test_vote_tally_two_thirds_pass(
        self, client, test_db, admin_user, test_meeting, additional_board_members
    ):
        """Test that two-thirds majority passes with sufficient yes votes."""
        from app.models.board import BoardVote, BoardVoteCast

        # Create vote
        vote = BoardVote(
            meeting_id=test_meeting.id,
            title="Two Thirds Test - Pass",
            description="Testing two-thirds majority pass",
            vote_type="two_thirds",
            opens_at=datetime.now(timezone.utc) - timedelta(hours=1),
            closes_at=datetime.now(timezone.utc) + timedelta(hours=24),
            status="open",
            quorum_required=3,
            created_by_id=admin_user.id,
        )
        test_db.add(vote)
        await test_db.commit()
        await test_db.refresh(vote)

        # Cast votes: 4 yes, 1 no (80% > 66.67%, should pass)
        for i, (user, member) in enumerate(additional_board_members[:5]):
            choice = "yes" if i < 4 else "no"
            vote_cast = BoardVoteCast(
                vote_id=vote.id,
                board_member_id=user.id,
                choice=choice,
            )
            test_db.add(vote_cast)
        await test_db.commit()

        # Close vote
        headers = get_auth_headers(client, "board_admin@example.com", "AdminPassword123!")
        response = client.post(f"/api/v1/board/votes/{vote.id}/close", headers=headers)

        assert response.status_code == 200
        data = response.json()
        assert data["passed"] is True
        assert data["yes"] == 4
        assert data["no"] == 1

    async def test_vote_tally_two_thirds_fail(
        self, client, test_db, admin_user, test_meeting, additional_board_members
    ):
        """Test that two-thirds majority fails with insufficient yes votes."""
        from app.models.board import BoardVote, BoardVoteCast

        # Create vote
        vote = BoardVote(
            meeting_id=test_meeting.id,
            title="Two Thirds Test - Fail",
            description="Testing two-thirds majority fail",
            vote_type="two_thirds",
            opens_at=datetime.now(timezone.utc) - timedelta(hours=1),
            closes_at=datetime.now(timezone.utc) + timedelta(hours=24),
            status="open",
            quorum_required=3,
            created_by_id=admin_user.id,
        )
        test_db.add(vote)
        await test_db.commit()
        await test_db.refresh(vote)

        # Cast votes: 2 yes, 2 no (50% < 66.67%, should fail)
        for i, (user, member) in enumerate(additional_board_members[:4]):
            choice = "yes" if i < 2 else "no"
            vote_cast = BoardVoteCast(
                vote_id=vote.id,
                board_member_id=user.id,
                choice=choice,
            )
            test_db.add(vote_cast)
        await test_db.commit()

        # Close vote
        headers = get_auth_headers(client, "board_admin@example.com", "AdminPassword123!")
        response = client.post(f"/api/v1/board/votes/{vote.id}/close", headers=headers)

        assert response.status_code == 200
        data = response.json()
        assert data["passed"] is False

    async def test_vote_tally_unanimous_pass(
        self, client, test_db, admin_user, test_meeting, additional_board_members
    ):
        """Test that unanimous vote passes with all yes votes."""
        from app.models.board import BoardVote, BoardVoteCast

        # Create vote
        vote = BoardVote(
            meeting_id=test_meeting.id,
            title="Unanimous Test - Pass",
            description="Testing unanimous pass",
            vote_type="unanimous",
            opens_at=datetime.now(timezone.utc) - timedelta(hours=1),
            closes_at=datetime.now(timezone.utc) + timedelta(hours=24),
            status="open",
            quorum_required=3,
            created_by_id=admin_user.id,
        )
        test_db.add(vote)
        await test_db.commit()
        await test_db.refresh(vote)

        # Cast votes: 4 yes, 0 no (should pass)
        for i, (user, member) in enumerate(additional_board_members[:4]):
            vote_cast = BoardVoteCast(
                vote_id=vote.id,
                board_member_id=user.id,
                choice="yes",
            )
            test_db.add(vote_cast)
        await test_db.commit()

        # Close vote
        headers = get_auth_headers(client, "board_admin@example.com", "AdminPassword123!")
        response = client.post(f"/api/v1/board/votes/{vote.id}/close", headers=headers)

        assert response.status_code == 200
        data = response.json()
        assert data["passed"] is True
        assert data["yes"] == 4
        assert data["no"] == 0

    async def test_vote_tally_unanimous_fail_with_no_vote(
        self, client, test_db, admin_user, test_meeting, additional_board_members
    ):
        """Test that unanimous vote fails with any no vote."""
        from app.models.board import BoardVote, BoardVoteCast

        # Create vote
        vote = BoardVote(
            meeting_id=test_meeting.id,
            title="Unanimous Test - Fail",
            description="Testing unanimous fail",
            vote_type="unanimous",
            opens_at=datetime.now(timezone.utc) - timedelta(hours=1),
            closes_at=datetime.now(timezone.utc) + timedelta(hours=24),
            status="open",
            quorum_required=3,
            created_by_id=admin_user.id,
        )
        test_db.add(vote)
        await test_db.commit()
        await test_db.refresh(vote)

        # Cast votes: 3 yes, 1 no (should fail for unanimous)
        for i, (user, member) in enumerate(additional_board_members[:4]):
            choice = "yes" if i < 3 else "no"
            vote_cast = BoardVoteCast(
                vote_id=vote.id,
                board_member_id=user.id,
                choice=choice,
            )
            test_db.add(vote_cast)
        await test_db.commit()

        # Close vote
        headers = get_auth_headers(client, "board_admin@example.com", "AdminPassword123!")
        response = client.post(f"/api/v1/board/votes/{vote.id}/close", headers=headers)

        assert response.status_code == 200
        data = response.json()
        assert data["passed"] is False
        assert data["yes"] == 3
        assert data["no"] == 1

    async def test_abstention_counts_for_quorum(
        self, client, test_db, admin_user, test_meeting, additional_board_members
    ):
        """Test that abstentions count toward quorum but not toward vote totals."""
        from app.models.board import BoardVote, BoardVoteCast

        # Create vote with quorum of 4
        vote = BoardVote(
            meeting_id=test_meeting.id,
            title="Abstention Quorum Test",
            description="Testing abstention counts for quorum",
            vote_type="simple_majority",
            opens_at=datetime.now(timezone.utc) - timedelta(hours=1),
            closes_at=datetime.now(timezone.utc) + timedelta(hours=24),
            status="open",
            quorum_required=4,
            created_by_id=admin_user.id,
        )
        test_db.add(vote)
        await test_db.commit()
        await test_db.refresh(vote)

        # Cast votes: 2 yes, 1 no, 2 abstain (5 participants, meets quorum of 4)
        # Yes/no voting is 2-1, should pass with simple majority
        choices = ["yes", "yes", "no", "abstain", "abstain"]
        for i, (user, member) in enumerate(additional_board_members[:5]):
            vote_cast = BoardVoteCast(
                vote_id=vote.id,
                board_member_id=user.id,
                choice=choices[i],
            )
            test_db.add(vote_cast)
        await test_db.commit()

        # Close vote
        headers = get_auth_headers(client, "board_admin@example.com", "AdminPassword123!")
        response = client.post(f"/api/v1/board/votes/{vote.id}/close", headers=headers)

        assert response.status_code == 200
        data = response.json()
        assert data["quorum_met"] is True
        assert data["members_participating"] == 5  # All 5 count for quorum
        assert data["yes"] == 2
        assert data["no"] == 1
        assert data["abstain"] == 2
        assert data["passed"] is True  # 2 yes > 1 no

    async def test_vote_fails_without_quorum(
        self, client, test_db, admin_user, test_meeting, additional_board_members
    ):
        """Test that vote fails if quorum is not met."""
        from app.models.board import BoardVote, BoardVoteCast

        # Create vote with high quorum requirement
        vote = BoardVote(
            meeting_id=test_meeting.id,
            title="Quorum Fail Test",
            description="Testing quorum failure",
            vote_type="simple_majority",
            opens_at=datetime.now(timezone.utc) - timedelta(hours=1),
            closes_at=datetime.now(timezone.utc) + timedelta(hours=24),
            status="open",
            quorum_required=5,  # Require 5 members
            created_by_id=admin_user.id,
        )
        test_db.add(vote)
        await test_db.commit()
        await test_db.refresh(vote)

        # Only 3 members vote (below quorum of 5)
        for i, (user, member) in enumerate(additional_board_members[:3]):
            vote_cast = BoardVoteCast(
                vote_id=vote.id,
                board_member_id=user.id,
                choice="yes",
            )
            test_db.add(vote_cast)
        await test_db.commit()

        # Close vote
        headers = get_auth_headers(client, "board_admin@example.com", "AdminPassword123!")
        response = client.post(f"/api/v1/board/votes/{vote.id}/close", headers=headers)

        assert response.status_code == 200
        data = response.json()
        assert data["quorum_met"] is False
        assert data["passed"] is False  # Should fail due to no quorum


# ============ Vote State Management Tests ============


@pytest.mark.integration
class TestVoteStateManagement:
    """Test vote state transitions."""

    async def test_open_vote(self, client, test_db, admin_user, test_meeting):
        """Test opening a vote."""
        from app.models.board import BoardVote

        # Create upcoming vote
        vote = BoardVote(
            meeting_id=test_meeting.id,
            title="Vote To Open",
            description="Testing vote opening",
            vote_type="simple_majority",
            opens_at=datetime.now(timezone.utc) - timedelta(hours=1),
            closes_at=datetime.now(timezone.utc) + timedelta(hours=24),
            status="upcoming",
            quorum_required=3,
            created_by_id=admin_user.id,
        )
        test_db.add(vote)
        await test_db.commit()
        await test_db.refresh(vote)

        headers = get_auth_headers(client, "board_admin@example.com", "AdminPassword123!")
        response = client.post(f"/api/v1/board/votes/{vote.id}/open", headers=headers)

        assert response.status_code == 200
        assert "opened" in response.json()["message"].lower()

    async def test_cannot_open_already_open_vote(
        self, client, admin_user, test_motion
    ):
        """Test that already open votes cannot be opened again."""
        headers = get_auth_headers(client, "board_admin@example.com", "AdminPassword123!")
        response = client.post(f"/api/v1/board/votes/{test_motion.id}/open", headers=headers)

        assert response.status_code == 400
        assert "upcoming" in response.json()["detail"].lower()

    async def test_cannot_close_non_open_vote(
        self, client, test_db, admin_user, test_meeting
    ):
        """Test that non-open votes cannot be closed."""
        from app.models.board import BoardVote

        # Create upcoming vote (not open)
        vote = BoardVote(
            meeting_id=test_meeting.id,
            title="Not Open Vote",
            description="Testing close on non-open vote",
            vote_type="simple_majority",
            opens_at=datetime.now(timezone.utc) + timedelta(hours=1),
            closes_at=datetime.now(timezone.utc) + timedelta(hours=24),
            status="upcoming",
            quorum_required=3,
            created_by_id=admin_user.id,
        )
        test_db.add(vote)
        await test_db.commit()
        await test_db.refresh(vote)

        headers = get_auth_headers(client, "board_admin@example.com", "AdminPassword123!")
        response = client.post(f"/api/v1/board/votes/{vote.id}/close", headers=headers)

        assert response.status_code == 400
        assert "open" in response.json()["detail"].lower()

    async def test_cannot_vote_on_closed_vote(
        self, client, test_db, admin_user, board_member_user, board_member, test_meeting
    ):
        """Test that votes cannot be cast on closed votes."""
        from app.models.board import BoardVote

        # Create closed vote
        vote = BoardVote(
            meeting_id=test_meeting.id,
            title="Closed Vote",
            description="Testing vote on closed vote",
            vote_type="simple_majority",
            opens_at=datetime.now(timezone.utc) - timedelta(hours=48),
            closes_at=datetime.now(timezone.utc) - timedelta(hours=24),
            status="closed",
            quorum_required=3,
            created_by_id=admin_user.id,
        )
        test_db.add(vote)
        await test_db.commit()
        await test_db.refresh(vote)

        headers = get_auth_headers(client, "board_member@example.com", "MemberPassword123!")
        vote_cast_data = {"choice": "yes"}
        response = client.post(
            f"/api/v1/board/votes/{vote.id}/cast",
            json=vote_cast_data,
            headers=headers,
        )

        assert response.status_code == 400
        assert "not open" in response.json()["detail"].lower()

    async def test_cannot_vote_on_upcoming_vote(
        self, client, test_db, admin_user, board_member_user, board_member, test_meeting
    ):
        """Test that votes cannot be cast on upcoming (not yet open) votes."""
        from app.models.board import BoardVote

        # Create upcoming vote
        vote = BoardVote(
            meeting_id=test_meeting.id,
            title="Future Vote",
            description="Testing vote on upcoming vote",
            vote_type="simple_majority",
            opens_at=datetime.now(timezone.utc) + timedelta(hours=24),
            closes_at=datetime.now(timezone.utc) + timedelta(hours=48),
            status="upcoming",
            quorum_required=3,
            created_by_id=admin_user.id,
        )
        test_db.add(vote)
        await test_db.commit()
        await test_db.refresh(vote)

        headers = get_auth_headers(client, "board_member@example.com", "MemberPassword123!")
        vote_cast_data = {"choice": "yes"}
        response = client.post(
            f"/api/v1/board/votes/{vote.id}/cast",
            json=vote_cast_data,
            headers=headers,
        )

        assert response.status_code == 400
        assert "not open" in response.json()["detail"].lower()
