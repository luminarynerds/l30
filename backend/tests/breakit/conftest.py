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
from uuid import uuid4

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


class _PatronRef:
    """Detached snapshot of a created patron (id + email), safe to read after
    the creating session closes."""

    __slots__ = ("id", "email")

    def __init__(self, id: int, email: str):
        self.id = id
        self.email = email


async def _make_patron(email: str, first: str) -> "_PatronRef":
    # Create the patron in its own short-lived committed session, NOT the shared
    # ``test_db`` session. The ``test_db`` fixture lazily runs
    # ``ensure_tables_created()`` (a DROP + create_all) on first use; a patron
    # committed before that init would be silently wiped. Patron fixtures
    # therefore depend on ``client`` (forcing table init first) and create here
    # in a fresh session whose commit is durably visible to the request's own
    # per-request session -- so the real ``get_current_user`` lookup succeeds.
    from tests.conftest import get_session_factory

    SessionLocal = get_session_factory()
    async with SessionLocal() as session:
        user = User(
            email=email,
            first_name=first,
            last_name="Breakit",
            role=UserRole.PATRON,
            is_active=True,
            email_verified=True,
        )
        session.add(user)
        await session.commit()
        await session.refresh(user)
        return _PatronRef(user.id, user.email)


@pytest.fixture
async def client(test_db):
    """Break-it HTTP client that does NOT override ``get_current_user``.

    The root ``client`` fixture makes ``override_get_db`` yield the single
    fixture session. Under NullPool that session is mid-transaction after the
    patron fixtures commit, so the request's ``get_current_user`` user lookup
    reads a stale snapshot and 401s ("USER_NOT_FOUND") even though the patron
    is durably committed. Here ``override_get_db`` opens a FRESH session per
    request (production behavior), which reads the committed patron rows, so
    the real auth dependency runs against real data -- the security signal.
    """
    from httpx import AsyncClient, ASGITransport
    from app.core.database import get_db
    from app.main import app
    from tests.conftest import get_session_factory

    SessionLocal = get_session_factory()

    async def override_get_db():
        async with SessionLocal() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    app.state.setup_complete = True
    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
            yield ac
    finally:
        app.dependency_overrides.pop(get_db, None)


@pytest.fixture
async def patron_a(client):
    # Depends on ``client`` so the lazy ``test_db`` table init (DROP +
    # create_all) has already run before the patron is committed. Unique uuid
    # email avoids colliding with any straggler the best-effort teardown left.
    email = f"breakit-a-{uuid4().hex[:12]}@example.invalid"
    user = await _make_patron(email, "Aaron")
    return {"user": user, "headers": {"Authorization": f"Bearer {_mint(user.id)}"}}


@pytest.fixture
async def patron_b(client):
    email = f"breakit-b-{uuid4().hex[:12]}@example.invalid"
    user = await _make_patron(email, "Bea")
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
