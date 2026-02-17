"""Test utility functions for creating test users and fixtures.

This module provides helper functions for creating test users and common
test data structures used across integration tests.
"""

from app.core.security import hash_password
from app.models.user import User, UserRole
from sqlalchemy.ext.asyncio import AsyncSession


async def create_test_staff_user(
    db: AsyncSession,
    email: str = "test.staff@example.com",
    first_name: str = "Test",
    last_name: str = "Staff",
    password: str = "Test123!@#"
) -> User:
    """Create a test staff user in the database.

    Args:
        db: AsyncSession database connection
        email: Email address for the test user
        first_name: First name of the test user
        last_name: Last name of the test user
        password: Plain text password (will be hashed)

    Returns:
        The created User object
    """
    user = User(
        email=email,
        password_hash=hash_password(password),
        first_name=first_name,
        last_name=last_name,
        role=UserRole.STAFF,
        is_active=True,
        email_verified=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def create_test_admin_user(
    db: AsyncSession,
    email: str = "test.admin@example.com",
    first_name: str = "Test",
    last_name: str = "Admin",
    password: str = "Test123!@#"
) -> User:
    """Create a test admin user in the database.

    Args:
        db: AsyncSession database connection
        email: Email address for the test user
        first_name: First name of the test user
        last_name: Last name of the test user
        password: Plain text password (will be hashed)

    Returns:
        The created User object
    """
    user = User(
        email=email,
        password_hash=hash_password(password),
        first_name=first_name,
        last_name=last_name,
        role=UserRole.ADMIN,
        is_active=True,
        email_verified=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def create_test_patron_user(
    db: AsyncSession,
    email: str = "test.patron@example.com",
    first_name: str = "Test",
    last_name: str = "Patron",
    password: str = "Test123!@#"
) -> User:
    """Create a test patron user in the database.

    Args:
        db: AsyncSession database connection
        email: Email address for the test user
        first_name: First name of the test user
        last_name: Last name of the test user
        password: Plain text password (will be hashed)

    Returns:
        The created User object
    """
    user = User(
        email=email,
        password_hash=hash_password(password),
        first_name=first_name,
        last_name=last_name,
        role=UserRole.PATRON,
        is_active=True,
        email_verified=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user
