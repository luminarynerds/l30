# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for MigrationWizardService P0 bug fixes (2026-05-25)."""

import pytest

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.pool import StaticPool

from app.models.migration_job import MigrationJob, MigrationJobStatus, MigrationSourceSystem
from app.models.user import User, UserRole
from app.services.migration_wizard_service import MigrationWizardService


@pytest.fixture
async def wizard_db():
    """Fresh in-memory SQLite for each test — only the tables we need."""
    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        poolclass=StaticPool,
        connect_args={"check_same_thread": False},
    )
    async with engine.begin() as conn:
        await conn.run_sync(User.__table__.create)
        await conn.run_sync(MigrationJob.__table__.create)
    Session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    async with Session() as session:
        yield session
    await engine.dispose()


@pytest.fixture
async def staff_user(wizard_db):
    """Persisted staff user to own migration jobs."""
    user = User(
        email="staff@example.com",
        password_hash="x",
        first_name="Staff",
        last_name="One",
        role=UserRole.STAFF,
        is_active=True,
    )
    wizard_db.add(user)
    await wizard_db.commit()
    await wizard_db.refresh(user)
    return user


@pytest.mark.asyncio
async def test_get_job_returns_existing_job(wizard_db, staff_user):
    """get_job must accept cls as @classmethod requires."""
    job = MigrationJob(
        status=MigrationJobStatus.READY,
        source_system=MigrationSourceSystem.KOHA,
        original_filename="t.csv",
        file_path="/tmp/t.csv",
        file_size_bytes=10,
        created_by_id=staff_user.id,
    )
    wizard_db.add(job)
    await wizard_db.commit()
    await wizard_db.refresh(job)

    # Before the cls-parameter fix, db was bound to cls and this crashed.
    fetched = await MigrationWizardService.get_job(wizard_db, job.id)
    assert fetched is not None
    assert fetched.id == job.id


@pytest.mark.asyncio
async def test_get_job_returns_none_for_missing(wizard_db):
    fetched = await MigrationWizardService.get_job(wizard_db, 999_999)
    assert fetched is None
