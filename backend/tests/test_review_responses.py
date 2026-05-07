# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Test coverage for review response endpoints.

Tests creating, reading, updating, and deleting responses to reviews
for indie ebooks and events.
"""

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime, timezone

from app.models.user import User, UserRole
from app.models.review_response import (
    IndieEbookReviewResponse,
    EventReviewResponse,
)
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


