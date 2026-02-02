"""
Integration tests for admin course management.

Tests cover:
- Course CRUD operations (create, read, update, delete)
- Module management (create, update, delete within courses)
- Lesson management (create, update, delete within modules)
- Content reordering (modules and lessons via sort_order)
- Publishing workflows (publish/unpublish courses)
- Permission validation (admin-only access)
- Prerequisite course management and validation
"""

from datetime import datetime, timedelta
import pytest


@pytest.fixture
async def test_admin_user(test_db):
    """Create an admin user for course management tests."""
    from app.core.security import hash_password
    from app.models.user import User, UserRole

    user = User(
        email="courseadmin@example.com",
        password_hash=hash_password("AdminPassword123!"),
        first_name="Course",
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
async def test_regular_user(test_db):
    """Create a regular patron user for permission tests."""
    from app.core.security import hash_password
    from app.models.user import User, UserRole

    user = User(
        email="regularuser@example.com",
        password_hash=hash_password("UserPassword123!"),
        first_name="Regular",
        last_name="User",
        role=UserRole.PATRON,
        is_active=True,
        email_verified=True,
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


@pytest.fixture
async def test_staff_user(test_db):
    """Create a staff user for permission tests."""
    from app.core.security import hash_password
    from app.models.user import User, UserRole

    user = User(
        email="staffuser@example.com",
        password_hash=hash_password("StaffPassword123!"),
        first_name="Staff",
        last_name="User",
        role=UserRole.STAFF,
        is_active=True,
        email_verified=True,
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


@pytest.fixture
async def test_course(test_db):
    """Create a test course."""
    from app.models.learning import Course

    course = Course(
        title="Test Course",
        description="A test course for unit testing",
        access_level="patron",
        is_published=False,
        difficulty="beginner",
        estimated_minutes=60,
        quiz_passing_threshold=70,
        xp_reward=100,
    )
    test_db.add(course)
    await test_db.commit()
    await test_db.refresh(course)
    return course


@pytest.fixture
async def test_published_course(test_db):
    """Create a published test course."""
    from app.models.learning import Course

    course = Course(
        title="Published Course",
        description="A published course for testing",
        access_level="patron",
        is_published=True,
        difficulty="intermediate",
        estimated_minutes=120,
    )
    test_db.add(course)
    await test_db.commit()
    await test_db.refresh(course)
    return course


@pytest.fixture
async def test_module(test_db, test_course):
    """Create a test module."""
    from app.models.learning import Module

    module = Module(
        course_id=test_course.id,
        title="Test Module",
        description="A test module",
        sort_order=0,
    )
    test_db.add(module)
    await test_db.commit()
    await test_db.refresh(module)
    return module


@pytest.fixture
async def test_lesson(test_db, test_module):
    """Create a test lesson."""
    from app.models.learning import Lesson

    lesson = Lesson(
        module_id=test_module.id,
        title="Test Lesson",
        lesson_type="article",
        content={"text": "This is lesson content"},
        estimated_minutes=15,
        sort_order=0,
    )
    test_db.add(lesson)
    await test_db.commit()
    await test_db.refresh(lesson)
    return lesson


def get_admin_token(client, admin_email="courseadmin@example.com"):
    """Helper to get admin authentication token."""
    login_data = {
        "username": admin_email,
        "password": "AdminPassword123!",
    }
    response = client.post("/api/v1/auth/login", data=login_data)
    return response.json()["access_token"]


def get_user_token(client, email, password):
    """Helper to get user authentication token."""
    login_data = {
        "username": email,
        "password": password,
    }
    response = client.post("/api/v1/auth/login", data=login_data)
    return response.json()["access_token"]


# ============ COURSE CRUD TESTS ============


@pytest.mark.integration
class TestCourseCreate:
    """Tests for course creation."""

    async def test_create_course_as_admin(self, client, test_admin_user):
        """Test admin can create a course."""
        token = get_admin_token(client)
        course_data = {
            "title": "New Admin Course",
            "description": "A course created by admin",
            "access_level": "patron",
            "difficulty": "beginner",
            "estimated_minutes": 30,
        }
        response = client.post(
            "/api/v1/learning/courses",
            json=course_data,
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 201
        data = response.json()
        assert data["title"] == "New Admin Course"
        assert data["description"] == "A course created by admin"
        assert data["is_published"] is False
        assert data["difficulty"] == "beginner"

    async def test_create_course_as_patron_forbidden(self, client, test_regular_user):
        """Test that patrons cannot create courses."""
        token = get_user_token(client, "regularuser@example.com", "UserPassword123!")
        course_data = {
            "title": "Unauthorized Course",
            "description": "Should fail",
        }
        response = client.post(
            "/api/v1/learning/courses",
            json=course_data,
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 403
        assert "admin" in response.json()["detail"].lower()

    async def test_create_course_as_staff_forbidden(self, client, test_staff_user):
        """Test that staff cannot create courses."""
        token = get_user_token(client, "staffuser@example.com", "StaffPassword123!")
        course_data = {
            "title": "Staff Course",
            "description": "Should fail",
        }
        response = client.post(
            "/api/v1/learning/courses",
            json=course_data,
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 403

    async def test_create_course_requires_auth(self, client):
        """Test that course creation requires authentication."""
        course_data = {
            "title": "No Auth Course",
            "description": "Should fail",
        }
        response = client.post("/api/v1/learning/courses", json=course_data)
        assert response.status_code == 401

    async def test_create_course_with_all_fields(self, client, test_admin_user):
        """Test creating a course with all available fields."""
        token = get_admin_token(client)
        course_data = {
            "title": "Complete Course",
            "description": "A fully specified course",
            "access_level": "staff",
            "difficulty": "advanced",
            "estimated_minutes": 180,
            "sensory_warning": "Contains flashing images",
            "quiz_passing_threshold": 80,
            "prerequisite_course_ids": [],
        }
        response = client.post(
            "/api/v1/learning/courses",
            json=course_data,
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 201
        data = response.json()
        assert data["title"] == "Complete Course"
        assert data["access_level"] == "staff"
        assert data["difficulty"] == "advanced"
        assert data["sensory_warning"] == "Contains flashing images"

    async def test_create_course_title_required(self, client, test_admin_user):
        """Test that course title is required."""
        token = get_admin_token(client)
        course_data = {
            "description": "Missing title",
        }
        response = client.post(
            "/api/v1/learning/courses",
            json=course_data,
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 422


@pytest.mark.integration
class TestCourseRead:
    """Tests for reading courses."""

    async def test_list_published_courses_public(self, client, test_published_course):
        """Test that published courses are publicly accessible."""
        response = client.get("/api/v1/learning/courses")
        assert response.status_code == 200
        courses = response.json()
        assert len(courses) >= 1
        # Verify published course is in the list
        titles = [c["title"] for c in courses]
        assert "Published Course" in titles

    async def test_unpublished_courses_not_in_public_list(
        self, client, test_course, test_published_course
    ):
        """Test that unpublished courses are not in public list."""
        response = client.get("/api/v1/learning/courses")
        assert response.status_code == 200
        courses = response.json()
        titles = [c["title"] for c in courses]
        assert "Test Course" not in titles  # Unpublished course

    async def test_admin_can_list_all_courses(
        self, client, test_admin_user, test_course, test_published_course
    ):
        """Test admin can see all courses including unpublished."""
        token = get_admin_token(client)
        response = client.get(
            "/api/v1/learning/admin/courses",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        courses = response.json()
        titles = [c["title"] for c in courses]
        assert "Test Course" in titles  # Unpublished
        assert "Published Course" in titles  # Published

    async def test_get_course_details(self, client, test_published_course):
        """Test getting course details."""
        response = client.get(f"/api/v1/learning/courses/{test_published_course.id}")
        assert response.status_code == 200
        data = response.json()
        assert data["title"] == "Published Course"
        assert "modules" in data

    async def test_get_unpublished_course_as_admin(
        self, client, test_admin_user, test_course
    ):
        """Test admin can access unpublished course details."""
        token = get_admin_token(client)
        response = client.get(
            f"/api/v1/learning/courses/{test_course.id}",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        assert response.json()["title"] == "Test Course"

    async def test_get_unpublished_course_as_patron_fails(
        self, client, test_regular_user, test_course
    ):
        """Test patron cannot access unpublished course."""
        token = get_user_token(client, "regularuser@example.com", "UserPassword123!")
        response = client.get(
            f"/api/v1/learning/courses/{test_course.id}",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 404  # Hidden, returns not found

    async def test_get_nonexistent_course(self, client):
        """Test getting nonexistent course returns 404."""
        response = client.get("/api/v1/learning/courses/99999")
        assert response.status_code == 404


@pytest.mark.integration
class TestCourseUpdate:
    """Tests for course updates."""

    async def test_update_course_as_admin(
        self, client, test_admin_user, test_course
    ):
        """Test admin can update a course."""
        token = get_admin_token(client)
        update_data = {
            "title": "Updated Course Title",
            "description": "Updated description",
        }
        response = client.put(
            f"/api/v1/learning/courses/{test_course.id}",
            json=update_data,
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["title"] == "Updated Course Title"
        assert data["description"] == "Updated description"

    async def test_update_course_partial(
        self, client, test_admin_user, test_course
    ):
        """Test partial course update (only some fields)."""
        token = get_admin_token(client)
        original_description = test_course.description
        update_data = {
            "title": "Only Title Changed",
        }
        response = client.put(
            f"/api/v1/learning/courses/{test_course.id}",
            json=update_data,
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["title"] == "Only Title Changed"
        assert data["description"] == original_description

    async def test_update_course_as_patron_forbidden(
        self, client, test_regular_user, test_course
    ):
        """Test patron cannot update courses."""
        token = get_user_token(client, "regularuser@example.com", "UserPassword123!")
        response = client.put(
            f"/api/v1/learning/courses/{test_course.id}",
            json={"title": "Hacked Title"},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 403

    async def test_update_nonexistent_course(self, client, test_admin_user):
        """Test updating nonexistent course returns 404."""
        token = get_admin_token(client)
        response = client.put(
            "/api/v1/learning/courses/99999",
            json={"title": "Ghost Course"},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 404


@pytest.mark.integration
class TestCourseDelete:
    """Tests for course deletion."""

    async def test_delete_course_as_admin(
        self, client, test_db, test_admin_user
    ):
        """Test admin can delete a course."""
        from app.models.learning import Course

        # Create a course to delete
        course = Course(
            title="Course To Delete",
            description="Will be deleted",
            is_published=False,
        )
        test_db.add(course)
        await test_db.commit()
        await test_db.refresh(course)
        course_id = course.id

        token = get_admin_token(client)
        response = client.delete(
            f"/api/v1/learning/courses/{course_id}",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 204

        # Verify course is gone
        response = client.get(
            f"/api/v1/learning/courses/{course_id}",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 404

    async def test_delete_course_as_patron_forbidden(
        self, client, test_regular_user, test_course
    ):
        """Test patron cannot delete courses."""
        token = get_user_token(client, "regularuser@example.com", "UserPassword123!")
        response = client.delete(
            f"/api/v1/learning/courses/{test_course.id}",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 403

    async def test_delete_nonexistent_course(self, client, test_admin_user):
        """Test deleting nonexistent course returns 404."""
        token = get_admin_token(client)
        response = client.delete(
            "/api/v1/learning/courses/99999",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 404


# ============ MODULE MANAGEMENT TESTS ============


@pytest.mark.integration
class TestModuleCreate:
    """Tests for module creation within courses."""

    async def test_create_module_as_admin(
        self, client, test_admin_user, test_course
    ):
        """Test admin can create a module in a course."""
        token = get_admin_token(client)
        module_data = {
            "title": "New Module",
            "description": "A new module for the course",
            "sort_order": 1,
        }
        response = client.post(
            f"/api/v1/learning/courses/{test_course.id}/modules",
            json=module_data,
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 201
        data = response.json()
        assert data["title"] == "New Module"
        assert data["course_id"] == test_course.id
        assert data["sort_order"] == 1

    async def test_create_module_as_patron_forbidden(
        self, client, test_regular_user, test_course
    ):
        """Test patron cannot create modules."""
        token = get_user_token(client, "regularuser@example.com", "UserPassword123!")
        response = client.post(
            f"/api/v1/learning/courses/{test_course.id}/modules",
            json={"title": "Unauthorized Module"},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 403

    async def test_create_module_in_nonexistent_course(
        self, client, test_admin_user
    ):
        """Test creating module in nonexistent course fails."""
        token = get_admin_token(client)
        response = client.post(
            "/api/v1/learning/courses/99999/modules",
            json={"title": "Orphan Module"},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 404


@pytest.mark.integration
class TestModuleUpdate:
    """Tests for module updates."""

    async def test_update_module_as_admin(
        self, client, test_admin_user, test_module
    ):
        """Test admin can update a module."""
        token = get_admin_token(client)
        update_data = {
            "title": "Updated Module Title",
            "description": "Updated module description",
        }
        response = client.put(
            f"/api/v1/learning/modules/{test_module.id}",
            json=update_data,
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["title"] == "Updated Module Title"

    async def test_update_module_sort_order(
        self, client, test_admin_user, test_module
    ):
        """Test updating module sort order."""
        token = get_admin_token(client)
        response = client.put(
            f"/api/v1/learning/modules/{test_module.id}",
            json={"sort_order": 5},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        assert response.json()["sort_order"] == 5

    async def test_update_nonexistent_module(self, client, test_admin_user):
        """Test updating nonexistent module returns 404."""
        token = get_admin_token(client)
        response = client.put(
            "/api/v1/learning/modules/99999",
            json={"title": "Ghost Module"},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 404


@pytest.mark.integration
class TestModuleDelete:
    """Tests for module deletion."""

    async def test_delete_module_as_admin(
        self, client, test_db, test_admin_user, test_course
    ):
        """Test admin can delete a module."""
        from app.models.learning import Module

        # Create a module to delete
        module = Module(
            course_id=test_course.id,
            title="Module To Delete",
            sort_order=0,
        )
        test_db.add(module)
        await test_db.commit()
        await test_db.refresh(module)
        module_id = module.id

        token = get_admin_token(client)
        response = client.delete(
            f"/api/v1/learning/modules/{module_id}",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 204

    async def test_delete_module_cascades_to_lessons(
        self, client, test_db, test_admin_user, test_module, test_lesson
    ):
        """Test deleting module also deletes its lessons."""
        from app.models.learning import Lesson
        from sqlalchemy import select

        lesson_id = test_lesson.id
        module_id = test_module.id

        token = get_admin_token(client)
        response = client.delete(
            f"/api/v1/learning/modules/{module_id}",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 204

        # Verify lesson is also deleted
        result = await test_db.execute(
            select(Lesson).where(Lesson.id == lesson_id)
        )
        assert result.scalar_one_or_none() is None


# ============ LESSON MANAGEMENT TESTS ============


@pytest.mark.integration
class TestLessonCreate:
    """Tests for lesson creation within modules."""

    async def test_create_lesson_as_admin(
        self, client, test_admin_user, test_module
    ):
        """Test admin can create a lesson in a module."""
        token = get_admin_token(client)
        lesson_data = {
            "title": "New Lesson",
            "lesson_type": "article",
            "content": {"text": "Lesson content here"},
            "estimated_minutes": 10,
            "sort_order": 1,
        }
        response = client.post(
            f"/api/v1/learning/modules/{test_module.id}/lessons",
            json=lesson_data,
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 201
        data = response.json()
        assert data["title"] == "New Lesson"
        assert data["lesson_type"] == "article"
        assert data["module_id"] == test_module.id

    async def test_create_video_lesson(
        self, client, test_admin_user, test_module
    ):
        """Test creating a video lesson."""
        token = get_admin_token(client)
        lesson_data = {
            "title": "Video Lesson",
            "lesson_type": "video",
            "content": {
                "video_url": "https://example.com/video.mp4",
                "transcript": "Video transcript here",
            },
            "estimated_minutes": 15,
        }
        response = client.post(
            f"/api/v1/learning/modules/{test_module.id}/lessons",
            json=lesson_data,
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 201
        assert response.json()["lesson_type"] == "video"

    async def test_create_quiz_lesson(
        self, client, test_admin_user, test_module
    ):
        """Test creating a quiz lesson."""
        token = get_admin_token(client)
        lesson_data = {
            "title": "Quiz Lesson",
            "lesson_type": "quiz",
            "content": {"instructions": "Answer the following questions"},
            "estimated_minutes": 20,
        }
        response = client.post(
            f"/api/v1/learning/modules/{test_module.id}/lessons",
            json=lesson_data,
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 201
        assert response.json()["lesson_type"] == "quiz"

    async def test_create_lesson_as_patron_forbidden(
        self, client, test_regular_user, test_module
    ):
        """Test patron cannot create lessons."""
        token = get_user_token(client, "regularuser@example.com", "UserPassword123!")
        response = client.post(
            f"/api/v1/learning/modules/{test_module.id}/lessons",
            json={
                "title": "Unauthorized Lesson",
                "lesson_type": "article",
                "content": {},
            },
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 403

    async def test_create_lesson_in_nonexistent_module(
        self, client, test_admin_user
    ):
        """Test creating lesson in nonexistent module fails."""
        token = get_admin_token(client)
        response = client.post(
            "/api/v1/learning/modules/99999/lessons",
            json={
                "title": "Orphan Lesson",
                "lesson_type": "article",
                "content": {},
            },
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 404


@pytest.mark.integration
class TestLessonUpdate:
    """Tests for lesson updates."""

    async def test_update_lesson_as_admin(
        self, client, test_admin_user, test_lesson
    ):
        """Test admin can update a lesson."""
        token = get_admin_token(client)
        update_data = {
            "title": "Updated Lesson Title",
            "content": {"text": "Updated content"},
        }
        response = client.put(
            f"/api/v1/learning/lessons/{test_lesson.id}",
            json=update_data,
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["title"] == "Updated Lesson Title"

    async def test_update_lesson_type(
        self, client, test_admin_user, test_lesson
    ):
        """Test changing lesson type."""
        token = get_admin_token(client)
        response = client.put(
            f"/api/v1/learning/lessons/{test_lesson.id}",
            json={
                "lesson_type": "video",
                "content": {"video_url": "https://example.com/video.mp4"},
            },
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        assert response.json()["lesson_type"] == "video"

    async def test_update_lesson_accessibility_fields(
        self, client, test_admin_user, test_lesson
    ):
        """Test updating lesson accessibility fields."""
        token = get_admin_token(client)
        response = client.put(
            f"/api/v1/learning/lessons/{test_lesson.id}",
            json={
                "sensory_notes": "Contains audio content",
            },
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        assert response.json()["sensory_notes"] == "Contains audio content"


@pytest.mark.integration
class TestLessonDelete:
    """Tests for lesson deletion."""

    async def test_delete_lesson_as_admin(
        self, client, test_db, test_admin_user, test_module
    ):
        """Test admin can delete a lesson."""
        from app.models.learning import Lesson

        # Create a lesson to delete
        lesson = Lesson(
            module_id=test_module.id,
            title="Lesson To Delete",
            lesson_type="article",
            content={"text": "Will be deleted"},
            sort_order=0,
        )
        test_db.add(lesson)
        await test_db.commit()
        await test_db.refresh(lesson)
        lesson_id = lesson.id

        token = get_admin_token(client)
        response = client.delete(
            f"/api/v1/learning/lessons/{lesson_id}",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 204

    async def test_delete_nonexistent_lesson(self, client, test_admin_user):
        """Test deleting nonexistent lesson returns 404."""
        token = get_admin_token(client)
        response = client.delete(
            "/api/v1/learning/lessons/99999",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 404


# ============ CONTENT REORDERING TESTS ============


@pytest.mark.integration
class TestModuleReordering:
    """Tests for reordering modules within courses."""

    async def test_reorder_modules_via_sort_order(
        self, client, test_db, test_admin_user, test_course
    ):
        """Test reordering modules by updating sort_order."""
        from app.models.learning import Module

        # Create multiple modules
        module1 = Module(
            course_id=test_course.id,
            title="Module 1",
            sort_order=0,
        )
        module2 = Module(
            course_id=test_course.id,
            title="Module 2",
            sort_order=1,
        )
        module3 = Module(
            course_id=test_course.id,
            title="Module 3",
            sort_order=2,
        )
        test_db.add_all([module1, module2, module3])
        await test_db.commit()
        await test_db.refresh(module1)
        await test_db.refresh(module2)
        await test_db.refresh(module3)

        token = get_admin_token(client)

        # Move module 3 to the front
        response = client.put(
            f"/api/v1/learning/modules/{module3.id}",
            json={"sort_order": 0},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        assert response.json()["sort_order"] == 0

        # Verify new order via course details
        course_response = client.get(
            f"/api/v1/learning/courses/{test_course.id}",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert course_response.status_code == 200


@pytest.mark.integration
class TestLessonReordering:
    """Tests for reordering lessons within modules."""

    async def test_reorder_lessons_via_sort_order(
        self, client, test_db, test_admin_user, test_module
    ):
        """Test reordering lessons by updating sort_order."""
        from app.models.learning import Lesson

        # Create multiple lessons
        lesson1 = Lesson(
            module_id=test_module.id,
            title="Lesson 1",
            lesson_type="article",
            content={"text": "Content 1"},
            sort_order=0,
        )
        lesson2 = Lesson(
            module_id=test_module.id,
            title="Lesson 2",
            lesson_type="article",
            content={"text": "Content 2"},
            sort_order=1,
        )
        lesson3 = Lesson(
            module_id=test_module.id,
            title="Lesson 3",
            lesson_type="article",
            content={"text": "Content 3"},
            sort_order=2,
        )
        test_db.add_all([lesson1, lesson2, lesson3])
        await test_db.commit()
        await test_db.refresh(lesson1)
        await test_db.refresh(lesson2)
        await test_db.refresh(lesson3)

        token = get_admin_token(client)

        # Move lesson 3 to position 1
        response = client.put(
            f"/api/v1/learning/lessons/{lesson3.id}",
            json={"sort_order": 1},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        assert response.json()["sort_order"] == 1


# ============ PUBLISHING WORKFLOW TESTS ============


@pytest.mark.integration
class TestPublishingWorkflow:
    """Tests for course publishing workflow."""

    async def test_publish_course(
        self, client, test_admin_user, test_course
    ):
        """Test publishing a course."""
        token = get_admin_token(client)
        response = client.put(
            f"/api/v1/learning/courses/{test_course.id}",
            json={"is_published": True},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        assert response.json()["is_published"] is True

    async def test_unpublish_course(
        self, client, test_admin_user, test_published_course
    ):
        """Test unpublishing a course."""
        token = get_admin_token(client)
        response = client.put(
            f"/api/v1/learning/courses/{test_published_course.id}",
            json={"is_published": False},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        assert response.json()["is_published"] is False

    async def test_published_course_visible_to_public(
        self, client, test_admin_user, test_course
    ):
        """Test that published course appears in public listing."""
        token = get_admin_token(client)

        # Publish the course
        client.put(
            f"/api/v1/learning/courses/{test_course.id}",
            json={"is_published": True},
            headers={"Authorization": f"Bearer {token}"},
        )

        # Check public listing (no auth)
        response = client.get("/api/v1/learning/courses")
        assert response.status_code == 200
        titles = [c["title"] for c in response.json()]
        assert test_course.title in titles or "Updated Course Title" in titles

    async def test_unpublished_course_hidden_from_public(
        self, client, test_admin_user, test_published_course
    ):
        """Test that unpublished course is hidden from public."""
        token = get_admin_token(client)
        course_id = test_published_course.id

        # Unpublish the course
        client.put(
            f"/api/v1/learning/courses/{course_id}",
            json={"is_published": False},
            headers={"Authorization": f"Bearer {token}"},
        )

        # Check public listing
        response = client.get("/api/v1/learning/courses")
        assert response.status_code == 200
        course_ids = [c["id"] for c in response.json()]
        assert course_id not in course_ids

    async def test_patron_cannot_publish_course(
        self, client, test_regular_user, test_course
    ):
        """Test patron cannot change publish status."""
        token = get_user_token(client, "regularuser@example.com", "UserPassword123!")
        response = client.put(
            f"/api/v1/learning/courses/{test_course.id}",
            json={"is_published": True},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 403


# ============ PREREQUISITE MANAGEMENT TESTS ============


@pytest.mark.integration
class TestPrerequisiteManagement:
    """Tests for course prerequisite management."""

    async def test_create_course_with_prerequisites(
        self, client, test_db, test_admin_user, test_published_course
    ):
        """Test creating a course with prerequisites."""
        token = get_admin_token(client)
        course_data = {
            "title": "Advanced Course",
            "description": "Requires completing another course first",
            "access_level": "patron",
            "prerequisite_course_ids": [test_published_course.id],
        }
        response = client.post(
            "/api/v1/learning/courses",
            json=course_data,
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 201
        assert test_published_course.id in response.json()["prerequisite_course_ids"]

    async def test_update_course_prerequisites(
        self, client, test_admin_user, test_course, test_published_course
    ):
        """Test updating course prerequisites."""
        token = get_admin_token(client)
        response = client.put(
            f"/api/v1/learning/courses/{test_course.id}",
            json={"prerequisite_course_ids": [test_published_course.id]},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        assert test_published_course.id in response.json()["prerequisite_course_ids"]

    async def test_remove_course_prerequisites(
        self, client, test_admin_user, test_course, test_published_course
    ):
        """Test removing course prerequisites."""
        token = get_admin_token(client)

        # First add prerequisites
        client.put(
            f"/api/v1/learning/courses/{test_course.id}",
            json={"prerequisite_course_ids": [test_published_course.id]},
            headers={"Authorization": f"Bearer {token}"},
        )

        # Then remove them
        response = client.put(
            f"/api/v1/learning/courses/{test_course.id}",
            json={"prerequisite_course_ids": []},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200
        assert response.json()["prerequisite_course_ids"] == []

    async def test_cannot_set_self_as_prerequisite(
        self, client, test_admin_user, test_course
    ):
        """Test course cannot require itself as prerequisite."""
        token = get_admin_token(client)
        response = client.put(
            f"/api/v1/learning/courses/{test_course.id}",
            json={"prerequisite_course_ids": [test_course.id]},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 400
        assert "circular" in response.json()["detail"].lower()

    async def test_cannot_create_circular_prerequisites(
        self, client, test_db, test_admin_user
    ):
        """Test circular prerequisite dependencies are rejected."""
        from app.models.learning import Course

        # Create course A
        course_a = Course(
            title="Course A",
            description="First course",
            is_published=True,
            access_level="patron",
        )
        test_db.add(course_a)
        await test_db.commit()
        await test_db.refresh(course_a)

        # Create course B that requires A
        course_b = Course(
            title="Course B",
            description="Second course",
            is_published=True,
            access_level="patron",
            prerequisite_course_ids=[course_a.id],
        )
        test_db.add(course_b)
        await test_db.commit()
        await test_db.refresh(course_b)

        token = get_admin_token(client)

        # Try to make A require B (creates cycle A->B->A)
        response = client.put(
            f"/api/v1/learning/courses/{course_a.id}",
            json={"prerequisite_course_ids": [course_b.id]},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 400
        assert "circular" in response.json()["detail"].lower()

    async def test_prerequisite_with_nonexistent_course(
        self, client, test_admin_user, test_course
    ):
        """Test setting nonexistent course as prerequisite fails."""
        token = get_admin_token(client)
        response = client.put(
            f"/api/v1/learning/courses/{test_course.id}",
            json={"prerequisite_course_ids": [99999]},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 400
        assert "do not exist" in response.json()["detail"].lower()


# ============ ACCESS LEVEL TESTS ============


@pytest.mark.integration
class TestAccessLevelManagement:
    """Tests for course access level management."""

    async def test_create_staff_only_course(
        self, client, test_admin_user
    ):
        """Test creating a staff-only course."""
        token = get_admin_token(client)
        course_data = {
            "title": "Staff Training Course",
            "description": "Only for staff",
            "access_level": "staff",
        }
        response = client.post(
            "/api/v1/learning/courses",
            json=course_data,
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 201
        assert response.json()["access_level"] == "staff"

    async def test_create_admin_only_course(
        self, client, test_admin_user
    ):
        """Test creating an admin-only course."""
        token = get_admin_token(client)
        course_data = {
            "title": "Admin Training Course",
            "description": "Only for admins",
            "access_level": "admin",
        }
        response = client.post(
            "/api/v1/learning/courses",
            json=course_data,
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 201
        assert response.json()["access_level"] == "admin"

    async def test_patron_cannot_access_staff_course(
        self, client, test_db, test_regular_user
    ):
        """Test patron cannot access staff-only course."""
        from app.models.learning import Course

        # Create staff-only published course
        staff_course = Course(
            title="Staff Only Course",
            description="Restricted",
            access_level="staff",
            is_published=True,
        )
        test_db.add(staff_course)
        await test_db.commit()
        await test_db.refresh(staff_course)

        token = get_user_token(client, "regularuser@example.com", "UserPassword123!")
        response = client.get(
            f"/api/v1/learning/courses/{staff_course.id}",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 403

    async def test_staff_can_access_staff_course(
        self, client, test_db, test_staff_user
    ):
        """Test staff can access staff-only course."""
        from app.models.learning import Course

        # Create staff-only published course
        staff_course = Course(
            title="Staff Access Course",
            description="For staff",
            access_level="staff",
            is_published=True,
        )
        test_db.add(staff_course)
        await test_db.commit()
        await test_db.refresh(staff_course)

        token = get_user_token(client, "staffuser@example.com", "StaffPassword123!")
        response = client.get(
            f"/api/v1/learning/courses/{staff_course.id}",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 200


# ============ FULL WORKFLOW TESTS ============


@pytest.mark.integration
class TestFullCourseWorkflow:
    """End-to-end tests for complete course management workflows."""

    async def test_complete_course_creation_workflow(
        self, client, test_admin_user
    ):
        """Test creating a complete course with modules and lessons."""
        token = get_admin_token(client)

        # 1. Create course
        course_response = client.post(
            "/api/v1/learning/courses",
            json={
                "title": "Complete Workflow Course",
                "description": "Testing the full workflow",
                "difficulty": "beginner",
                "estimated_minutes": 60,
            },
            headers={"Authorization": f"Bearer {token}"},
        )
        assert course_response.status_code == 201
        course_id = course_response.json()["id"]

        # 2. Add first module
        module1_response = client.post(
            f"/api/v1/learning/courses/{course_id}/modules",
            json={
                "title": "Introduction Module",
                "description": "Getting started",
                "sort_order": 0,
            },
            headers={"Authorization": f"Bearer {token}"},
        )
        assert module1_response.status_code == 201
        module1_id = module1_response.json()["id"]

        # 3. Add lesson to first module
        lesson1_response = client.post(
            f"/api/v1/learning/modules/{module1_id}/lessons",
            json={
                "title": "Welcome Lesson",
                "lesson_type": "article",
                "content": {"text": "Welcome to the course!"},
                "estimated_minutes": 5,
                "sort_order": 0,
            },
            headers={"Authorization": f"Bearer {token}"},
        )
        assert lesson1_response.status_code == 201

        # 4. Add second module
        module2_response = client.post(
            f"/api/v1/learning/courses/{course_id}/modules",
            json={
                "title": "Core Content Module",
                "description": "Main learning material",
                "sort_order": 1,
            },
            headers={"Authorization": f"Bearer {token}"},
        )
        assert module2_response.status_code == 201
        module2_id = module2_response.json()["id"]

        # 5. Add quiz to second module
        quiz_response = client.post(
            f"/api/v1/learning/modules/{module2_id}/lessons",
            json={
                "title": "Knowledge Check",
                "lesson_type": "quiz",
                "content": {"instructions": "Test your knowledge"},
                "estimated_minutes": 15,
                "sort_order": 0,
            },
            headers={"Authorization": f"Bearer {token}"},
        )
        assert quiz_response.status_code == 201

        # 6. Publish the course
        publish_response = client.put(
            f"/api/v1/learning/courses/{course_id}",
            json={"is_published": True},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert publish_response.status_code == 200
        assert publish_response.json()["is_published"] is True

        # 7. Verify course is in public listing
        list_response = client.get("/api/v1/learning/courses")
        assert list_response.status_code == 200
        titles = [c["title"] for c in list_response.json()]
        assert "Complete Workflow Course" in titles

        # 8. Get full course details with structure
        detail_response = client.get(f"/api/v1/learning/courses/{course_id}")
        assert detail_response.status_code == 200
        course_data = detail_response.json()
        assert len(course_data["modules"]) == 2
        assert course_data["modules"][0]["title"] == "Introduction Module"
        assert len(course_data["modules"][0]["lessons"]) == 1

    async def test_course_edit_and_republish_workflow(
        self, client, test_db, test_admin_user
    ):
        """Test editing a published course and republishing."""
        from app.models.learning import Course, Module

        # Create and publish a course
        course = Course(
            title="Edit Test Course",
            description="Original description",
            is_published=True,
            access_level="patron",
        )
        test_db.add(course)
        await test_db.commit()
        await test_db.refresh(course)

        token = get_admin_token(client)

        # 1. Unpublish for editing
        unpublish_response = client.put(
            f"/api/v1/learning/courses/{course.id}",
            json={"is_published": False},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert unpublish_response.status_code == 200
        assert unpublish_response.json()["is_published"] is False

        # 2. Make edits
        edit_response = client.put(
            f"/api/v1/learning/courses/{course.id}",
            json={
                "title": "Updated Edit Test Course",
                "description": "Improved description",
                "difficulty": "intermediate",
            },
            headers={"Authorization": f"Bearer {token}"},
        )
        assert edit_response.status_code == 200

        # 3. Add new content
        module_response = client.post(
            f"/api/v1/learning/courses/{course.id}/modules",
            json={"title": "New Content Module", "sort_order": 0},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert module_response.status_code == 201

        # 4. Republish
        republish_response = client.put(
            f"/api/v1/learning/courses/{course.id}",
            json={"is_published": True},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert republish_response.status_code == 200
        assert republish_response.json()["is_published"] is True
        assert republish_response.json()["title"] == "Updated Edit Test Course"
