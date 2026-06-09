# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Break-it fixtures: two real-token patrons (no auth override), recorder, flags.

CRITICAL: this module must NOT install
``app.dependency_overrides[get_current_user]``. The two patron fixtures create
real ``User`` rows in the test DB and mint real JWTs sent as
``Authorization: Bearer <token>`` so the real ``get_current_user`` dependency
runs. That is what gives the security signal.
"""
import pytest

from app.models.user import User, UserRole
# create_access_token(subject, expires_delta=None, email=None, role=None, **kw):
# accepts a dict subject and pops "sub"/"email" from it; auto-fills a default
# email if none given (verify_token requires sub+email+exp claims, all supplied).
from app.core.security import create_access_token

from tests.breakit.findings import Finding, render_report


def pytest_addoption(parser):
    parser.addoption(
        "--abuse", action="store_true", default=False,
        help="Run break-it abuse subset (rate-limit/race). May trip rate limits.",
    )


def pytest_collection_modifyitems(config, items):
    if config.getoption("--abuse"):
        return
    skip = pytest.mark.skip(reason="needs --abuse")
    for item in items:
        if "abuse" in item.keywords:
            item.add_marker(skip)


def _mint(user_id: int) -> str:
    # Real signature: create_access_token(subject, ...). A dict subject is
    # supported; "sub" is read by get_current_user to look up User.id.
    return create_access_token({"sub": str(user_id)})


async def _make_patron(db, email: str, first: str) -> User:
    user = User(
        email=email,
        first_name=first,
        last_name="Breakit",
        role=UserRole.PATRON,
        is_active=True,
        email_verified=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@pytest.fixture
async def patron_a(db):
    user = await _make_patron(db, "breakit-a@example.invalid", "Aaron")
    return {"user": user, "headers": {"Authorization": f"Bearer {_mint(user.id)}"}}


@pytest.fixture
async def patron_b(db):
    user = await _make_patron(db, "breakit-b@example.invalid", "Bea")
    return {"user": user, "headers": {"Authorization": f"Bearer {_mint(user.id)}"}}


@pytest.fixture
def findings():
    """Collects findings across a test module; flushed by the recorder fixture."""
    return []


@pytest.fixture(scope="session", autouse=True)
def _flush_findings(request):
    bucket: list = []
    request.session._breakit_findings = bucket
    yield
    if bucket:
        import pathlib
        run_id = str(len(bucket)) + "f"
        out = pathlib.Path(__file__).parent / f"findings-{run_id}.md"
        out.write_text(render_report(bucket, run_id=run_id))
        print(f"\n[breakit] {len(bucket)} findings -> {out}")


@pytest.fixture
def record(request):
    """Append a Finding to the session bucket."""
    def _record(f: Finding):
        request.session._breakit_findings.append(f)
    return _record
