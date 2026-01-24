"""
Pytest configuration and fixtures for LSC Library tests.

IMPORTANT: Tests require a running PostgreSQL database named 'lsc_test'
or modify the TEST_DATABASE_URL to match your test database.

To set up test database:
  createdb -U lsc -h localhost lsc_test
"""

import asyncio
import os
from datetime import datetime, timedelta
from decimal import Decimal

import pytest

# Set test environment variables BEFORE importing app modules
TEST_DATABASE_URL = "postgresql+asyncpg://lsc:lsc_dev_pwd@localhost:5432/lsc_test"
os.environ["DATABASE_URL"] = TEST_DATABASE_URL
os.environ.setdefault("SECRET_KEY", "test-secret-key-do-not-use-in-production")
os.environ.setdefault("DEBUG", "false")
os.environ.setdefault("ENVIRONMENT", "test")
os.environ.setdefault("CORS_ORIGINS", "http://localhost")
os.environ.setdefault("LOG_LEVEL", "WARNING")  # Reduce noise in tests
os.environ.setdefault("LOG_FORMAT", "text")
os.environ.setdefault("SENTRY_DSN", "")  # Disable Sentry in tests


@pytest.fixture(scope="session")
def event_loop():
    """Create an event loop for the entire test session."""
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    yield loop
    loop.close()


@pytest.fixture
async def test_db():
    """Create a test database and return an async session."""
    from sqlalchemy.ext.asyncio import (AsyncSession, async_sessionmaker,
                                        create_async_engine)

    from app.core.database import Base

    # Conditionally apply database-specific parameters
    connect_args = {}
    engine_kwargs = {
        "echo": False,
        "future": True,
    }

    if "sqlite" in TEST_DATABASE_URL.lower():
        # SQLite-specific parameters
        connect_args = {"check_same_thread": False}
        engine_kwargs["connect_args"] = connect_args
    elif "postgresql" in TEST_DATABASE_URL.lower():
        # PostgreSQL-specific parameters for better connection handling
        engine_kwargs["pool_pre_ping"] = True
        engine_kwargs["pool_size"] = 5
        engine_kwargs["max_overflow"] = 10

    engine = create_async_engine(TEST_DATABASE_URL, **engine_kwargs)

    # Create all tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    # Create session factory
    SessionLocal = async_sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )

    async with SessionLocal() as session:
        yield session

    # Drop all tables after test
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)

    await engine.dispose()


@pytest.fixture
def client(test_db):
    """Create a test client with overridden database dependency."""
    from fastapi.testclient import TestClient

    from app.core.database import get_db
    from app.main import app

    async def override_get_db():
        yield test_db

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()


@pytest.fixture
def test_user_data():
    """Standard test user data."""
    return {
        "email": "testuser@example.com",
        "password": "TestPassword123!",
        "first_name": "Test",
        "last_name": "User",
    }


@pytest.fixture
def test_staff_data():
    """Test staff user data."""
    return {
        "email": "staff@example.com",
        "password": "StaffPassword123!",
        "first_name": "Staff",
        "last_name": "Member",
    }


@pytest.fixture
def test_admin_data():
    """Test admin user data."""
    return {
        "email": "admin@example.com",
        "password": "AdminPassword123!",
        "first_name": "Admin",
        "last_name": "User",
    }


@pytest.fixture
async def test_patron(test_db, test_user_data):
    """Create a test patron user."""
    from app.core.security import hash_password
    from app.models.user import User, UserRole

    user = User(
        email=test_user_data["email"],
        password_hash=hash_password(test_user_data["password"]),
        first_name=test_user_data["first_name"],
        last_name=test_user_data["last_name"],
        role=UserRole.PATRON,
        is_active=True,
        email_verified=True,
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


@pytest.fixture
async def test_staff(test_db, test_staff_data):
    """Create a test staff user."""
    from app.core.security import hash_password
    from app.models.user import User, UserRole

    user = User(
        email=test_staff_data["email"],
        password_hash=hash_password(test_staff_data["password"]),
        first_name=test_staff_data["first_name"],
        last_name=test_staff_data["last_name"],
        role=UserRole.STAFF,
        is_active=True,
        email_verified=True,
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


@pytest.fixture
async def test_admin(test_db, test_admin_data):
    """Create a test admin user."""
    from app.core.security import hash_password
    from app.models.user import User, UserRole

    user = User(
        email=test_admin_data["email"],
        password_hash=hash_password(test_admin_data["password"]),
        first_name=test_admin_data["first_name"],
        last_name=test_admin_data["last_name"],
        role=UserRole.ADMIN,
        is_active=True,
        email_verified=True,
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


@pytest.fixture
async def test_catalog_item(test_db):
    """Create a test catalog item."""
    from app.models.catalog import CatalogItem, ItemStatus

    item = CatalogItem(
        title="Test Book",
        author="Test Author",
        isbn="978-0-123456-78-9",
        description="A test book for unit testing",
        status=ItemStatus.available,
        call_number="TEST-001",
        language="en",
        published_year=2024,
        total_copies=1,
    )
    test_db.add(item)
    await test_db.commit()
    await test_db.refresh(item)
    return item


@pytest.fixture
async def test_item_copy(test_db, test_catalog_item):
    """Create a test item copy."""
    from app.models.inventory import ItemCopy

    copy = ItemCopy(
        catalog_item_id=test_catalog_item.id,
        barcode="COPY-001",
        condition="excellent",
        status="available",
    )
    test_db.add(copy)
    await test_db.commit()
    await test_db.refresh(copy)
    return copy


@pytest.fixture
async def test_checkout(test_db, test_patron, test_catalog_item):
    """Create a test checkout."""
    from app.models.circulation import Checkout, CheckoutStatus

    checkout = Checkout(
        user_id=test_patron.id,
        item_id=test_catalog_item.id,
        status=CheckoutStatus.active,
        checked_out_at=datetime.now(),
        due_date=datetime.now() + timedelta(days=21),
    )
    test_db.add(checkout)
    await test_db.commit()
    await test_db.refresh(checkout)
    return checkout


@pytest.fixture
async def test_hold(test_db, test_patron, test_catalog_item):
    """Create a test hold."""
    from app.models.circulation import Hold, HoldStatus

    hold = Hold(
        user_id=test_patron.id,
        item_id=test_catalog_item.id,
        status=HoldStatus.pending,
        position=1,
        created_at=datetime.now(),
    )
    test_db.add(hold)
    await test_db.commit()
    await test_db.refresh(hold)
    return hold


@pytest.fixture
async def test_fine(test_db, test_patron):
    """Create a test fine."""
    from app.models.fine import Fine, FineStatus, FineType

    fine = Fine(
        user_id=test_patron.id,
        fine_type=FineType.overdue,
        status=FineStatus.unpaid,
        amount=Decimal("10.00"),
        amount_paid=Decimal("0.00"),
        description="Late return fine",
        created_at=datetime.now(),
    )
    test_db.add(fine)
    await test_db.commit()
    await test_db.refresh(fine)
    return fine
