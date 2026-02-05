"""
Test coverage for review response endpoints.

Tests creating, reading, updating, and deleting responses to reviews
for cannabis strains, indie ebooks, and events.
"""

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime, timezone

from app.models.user import User, UserRole
from app.models.review_response import (
    StrainReviewResponse,
    IndieEbookReviewResponse,
    EventReviewResponse,
)
from app.models.cannabis_strain import StrainReview
from app.models.event_review import EventReview
from app.models.indie_author import IndieEbookBorrow
from app.core.database import get_db


@pytest.fixture
async def author_user(db: AsyncSession) -> User:
    """Create an author/staff user."""
    user = User(
        email="author@example.com",
        full_name="Test Author",
        role=UserRole.STAFF,
        is_active=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@pytest.fixture
async def reviewer_user(db: AsyncSession) -> User:
    """Create a regular reviewer user."""
    user = User(
        email="reviewer@example.com",
        full_name="Test Reviewer",
        role=UserRole.PATRON,
        is_active=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@pytest.fixture
async def cannabis_review(db: AsyncSession, reviewer_user: User) -> StrainReview:
    """Create a cannabis strain review."""
    review = StrainReview(
        strain_id=1,
        user_id=reviewer_user.id,
        rating=4,
        review_text="Great strain!",
        title="Good quality",
    )
    db.add(review)
    await db.commit()
    await db.refresh(review)
    return review


@pytest.fixture
async def ebook_review(db: AsyncSession, reviewer_user: User) -> IndieEbookBorrow:
    """Create an indie ebook review."""
    review = IndieEbookBorrow(
        ebook_id=1,
        user_id=reviewer_user.id,
        rating=5,
        review_text="Excellent book!",
        title="Amazing read",
        is_anonymous=False,
    )
    db.add(review)
    await db.commit()
    await db.refresh(review)
    return review


@pytest.fixture
async def event_review(db: AsyncSession) -> EventReview:
    """Create an event review."""
    review = EventReview(
        event_id=1,
        patron_email="patron@example.com",
        rating=4,
        comment="Great event!",
    )
    db.add(review)
    await db.commit()
    await db.refresh(review)
    return review


# ============================================================================
# CANNABIS STRAIN REVIEW RESPONSES
# ============================================================================


@pytest.mark.asyncio
async def test_create_cannabis_response_success(
    client: AsyncClient,
    author_user: User,
    cannabis_review: StrainReview,
    db: AsyncSession,
):
    """Test successfully creating a cannabis review response."""
    # Log in as staff
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": author_user.email, "password": "password"},
    )
    assert response.status_code == 200
    token = response.json()["access_token"]

    # Create response
    response = await client.post(
        f"/api/v1/reviews/cannabis/{cannabis_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "Thank you for your review! We appreciate the feedback."},
    )

    assert response.status_code == 201
    data = response.json()
    assert data["response_text"] == "Thank you for your review! We appreciate the feedback."
    assert data["author_id"] == author_user.id
    assert data["review_id"] == cannabis_review.id
    assert data["is_staff_response"] is True


@pytest.mark.asyncio
async def test_create_cannabis_response_invalid_review(
    client: AsyncClient,
    author_user: User,
):
    """Test creating a response to a non-existent review."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": author_user.email, "password": "password"},
    )
    token = response.json()["access_token"]

    response = await client.post(
        "/api/v1/reviews/cannabis/999/responses",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "This should fail"},
    )

    assert response.status_code == 404


@pytest.mark.asyncio
async def test_create_cannabis_response_duplicate(
    client: AsyncClient,
    author_user: User,
    cannabis_review: StrainReview,
):
    """Test that a user cannot respond twice to the same review."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": author_user.email, "password": "password"},
    )
    token = response.json()["access_token"]

    # First response
    response = await client.post(
        f"/api/v1/reviews/cannabis/{cannabis_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "First response from author"},
    )
    assert response.status_code == 201

    # Second response should fail
    response = await client.post(
        f"/api/v1/reviews/cannabis/{cannabis_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "Second response from author"},
    )

    assert response.status_code == 400
    assert "already responded" in response.json()["detail"].lower()


@pytest.mark.asyncio
async def test_get_cannabis_responses(
    client: AsyncClient,
    author_user: User,
    cannabis_review: StrainReview,
):
    """Test getting all responses for a cannabis review."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": author_user.email, "password": "password"},
    )
    token = response.json()["access_token"]

    # Create response
    await client.post(
        f"/api/v1/reviews/cannabis/{cannabis_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "Thank you for your feedback!"},
    )

    # Get responses
    response = await client.get(
        f"/api/v1/reviews/cannabis/{cannabis_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["response_text"] == "Thank you for your feedback!"


@pytest.mark.asyncio
async def test_update_cannabis_response(
    client: AsyncClient,
    author_user: User,
    cannabis_review: StrainReview,
):
    """Test updating a cannabis review response."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": author_user.email, "password": "password"},
    )
    token = response.json()["access_token"]

    # Create response
    create_response = await client.post(
        f"/api/v1/reviews/cannabis/{cannabis_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "Original response"},
    )
    response_id = create_response.json()["id"]

    # Update response
    response = await client.patch(
        f"/api/v1/reviews/cannabis/{cannabis_review.id}/responses/{response_id}",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "Updated response text"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["response_text"] == "Updated response text"
    assert data["edited_at"] is not None


@pytest.mark.asyncio
async def test_delete_cannabis_response(
    client: AsyncClient,
    author_user: User,
    cannabis_review: StrainReview,
):
    """Test deleting a cannabis review response."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": author_user.email, "password": "password"},
    )
    token = response.json()["access_token"]

    # Create response
    create_response = await client.post(
        f"/api/v1/reviews/cannabis/{cannabis_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "Response to delete"},
    )
    response_id = create_response.json()["id"]

    # Delete response
    response = await client.delete(
        f"/api/v1/reviews/cannabis/{cannabis_review.id}/responses/{response_id}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 204

    # Verify deletion
    response = await client.get(
        f"/api/v1/reviews/cannabis/{cannabis_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert len(response.json()) == 0


# ============================================================================
# EBOOK REVIEW RESPONSES
# ============================================================================


@pytest.mark.asyncio
async def test_create_ebook_response_success(
    client: AsyncClient,
    author_user: User,
    ebook_review: IndieEbookBorrow,
):
    """Test successfully creating an ebook review response."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": author_user.email, "password": "password"},
    )
    token = response.json()["access_token"]

    response = await client.post(
        f"/api/v1/reviews/ebook/{ebook_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "Thank you for reading my book!"},
    )

    assert response.status_code == 201
    data = response.json()
    assert data["response_text"] == "Thank you for reading my book!"
    assert data["author_id"] == author_user.id
    assert data["is_staff_response"] is True


@pytest.mark.asyncio
async def test_get_ebook_responses(
    client: AsyncClient,
    author_user: User,
    ebook_review: IndieEbookBorrow,
):
    """Test getting all responses for an ebook review."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": author_user.email, "password": "password"},
    )
    token = response.json()["access_token"]

    # Create response
    await client.post(
        f"/api/v1/reviews/ebook/{ebook_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "Thanks for the feedback!"},
    )

    # Get responses
    response = await client.get(
        f"/api/v1/reviews/ebook/{ebook_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["response_text"] == "Thanks for the feedback!"


@pytest.mark.asyncio
async def test_update_ebook_response(
    client: AsyncClient,
    author_user: User,
    ebook_review: IndieEbookBorrow,
):
    """Test updating an ebook review response."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": author_user.email, "password": "password"},
    )
    token = response.json()["access_token"]

    # Create response
    create_response = await client.post(
        f"/api/v1/reviews/ebook/{ebook_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "Original response"},
    )
    response_id = create_response.json()["id"]

    # Update response
    response = await client.patch(
        f"/api/v1/reviews/ebook/{ebook_review.id}/responses/{response_id}",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "Improved response"},
    )

    assert response.status_code == 200
    assert response.json()["response_text"] == "Improved response"


@pytest.mark.asyncio
async def test_delete_ebook_response(
    client: AsyncClient,
    author_user: User,
    ebook_review: IndieEbookBorrow,
):
    """Test deleting an ebook review response."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": author_user.email, "password": "password"},
    )
    token = response.json()["access_token"]

    # Create response
    create_response = await client.post(
        f"/api/v1/reviews/ebook/{ebook_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "Response to delete"},
    )
    response_id = create_response.json()["id"]

    # Delete
    response = await client.delete(
        f"/api/v1/reviews/ebook/{ebook_review.id}/responses/{response_id}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 204


# ============================================================================
# EVENT REVIEW RESPONSES
# ============================================================================


@pytest.mark.asyncio
async def test_create_event_response_success(
    client: AsyncClient,
    author_user: User,
    event_review: EventReview,
):
    """Test successfully creating an event review response."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": author_user.email, "password": "password"},
    )
    token = response.json()["access_token"]

    response = await client.post(
        f"/api/v1/reviews/event/{event_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "We appreciate your feedback on the event!"},
    )

    assert response.status_code == 201
    data = response.json()
    assert data["response_text"] == "We appreciate your feedback on the event!"
    assert data["is_staff_response"] is True


@pytest.mark.asyncio
async def test_get_event_responses(
    client: AsyncClient,
    author_user: User,
    event_review: EventReview,
):
    """Test getting all responses for an event review."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": author_user.email, "password": "password"},
    )
    token = response.json()["access_token"]

    # Create response
    await client.post(
        f"/api/v1/reviews/event/{event_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "Thank you!"},
    )

    # Get responses
    response = await client.get(
        f"/api/v1/reviews/event/{event_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert len(response.json()) == 1


@pytest.mark.asyncio
async def test_update_event_response(
    client: AsyncClient,
    author_user: User,
    event_review: EventReview,
):
    """Test updating an event review response."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": author_user.email, "password": "password"},
    )
    token = response.json()["access_token"]

    # Create response
    create_response = await client.post(
        f"/api/v1/reviews/event/{event_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "Original response"},
    )
    response_id = create_response.json()["id"]

    # Update
    response = await client.patch(
        f"/api/v1/reviews/event/{event_review.id}/responses/{response_id}",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "Updated event response"},
    )

    assert response.status_code == 200
    assert response.json()["response_text"] == "Updated event response"


@pytest.mark.asyncio
async def test_delete_event_response(
    client: AsyncClient,
    author_user: User,
    event_review: EventReview,
):
    """Test deleting an event review response."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": author_user.email, "password": "password"},
    )
    token = response.json()["access_token"]

    # Create response
    create_response = await client.post(
        f"/api/v1/reviews/event/{event_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "Response to delete"},
    )
    response_id = create_response.json()["id"]

    # Delete
    response = await client.delete(
        f"/api/v1/reviews/event/{event_review.id}/responses/{response_id}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 204


# ============================================================================
# AUTHORIZATION & VALIDATION
# ============================================================================


@pytest.mark.asyncio
async def test_cannot_update_others_response(
    client: AsyncClient,
    author_user: User,
    reviewer_user: User,
    cannabis_review: StrainReview,
):
    """Test that users cannot update responses from others."""
    # Create response as author
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": author_user.email, "password": "password"},
    )
    token_author = response.json()["access_token"]

    create_response = await client.post(
        f"/api/v1/reviews/cannabis/{cannabis_review.id}/responses",
        headers={"Authorization": f"Bearer {token_author}"},
        json={"response_text": "Author response"},
    )
    response_id = create_response.json()["id"]

    # Try to update as different user
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": reviewer_user.email, "password": "password"},
    )
    token_reviewer = response.json()["access_token"]

    response = await client.patch(
        f"/api/v1/reviews/cannabis/{cannabis_review.id}/responses/{response_id}",
        headers={"Authorization": f"Bearer {token_reviewer}"},
        json={"response_text": "Attempted update"},
    )

    assert response.status_code == 400


@pytest.mark.asyncio
async def test_response_validation_min_length(
    client: AsyncClient,
    author_user: User,
    cannabis_review: StrainReview,
):
    """Test response validation for minimum length."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": author_user.email, "password": "password"},
    )
    token = response.json()["access_token"]

    response = await client.post(
        f"/api/v1/reviews/cannabis/{cannabis_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": "short"},
    )

    assert response.status_code == 422  # Validation error


@pytest.mark.asyncio
async def test_response_validation_max_length(
    client: AsyncClient,
    author_user: User,
    cannabis_review: StrainReview,
):
    """Test response validation for maximum length."""
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": author_user.email, "password": "password"},
    )
    token = response.json()["access_token"]

    long_text = "a" * 6000  # Over 5000 character limit

    response = await client.post(
        f"/api/v1/reviews/cannabis/{cannabis_review.id}/responses",
        headers={"Authorization": f"Bearer {token}"},
        json={"response_text": long_text},
    )

    assert response.status_code == 422  # Validation error
