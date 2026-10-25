# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
import json
from unittest.mock import AsyncMock
import logging
from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import func, select, text

from app.core.config import get_settings
from app.core.security import hash_password
from app.models.circulation import Checkout, CheckoutStatus
from app.models.circulation_policy import CirculationPolicy
from app.models.notification_failure import (
    FailedNotificationRecord,
    NotificationChannel,
)
from app.models.operations_audit_log import OperationsAuditLog
from app.models.user import PatronStatus, User, UserRole
from app.services.help_agent import tools
from app.services.help_agent.tools import ToolContext, mint_patron_ref, run_tool


@pytest.fixture
async def ctx(db, test_staff):
    return ToolContext(db=db, staff=test_staff, conversation_id="conv-1")


@pytest.fixture
async def other_ctx(db, test_staff):
    return ToolContext(db=db, staff=test_staff, conversation_id="conv-2")


async def _patron(db, email, **kw):
    user = User(
        email=email,
        password_hash=hash_password("TestPassword123!"),
        first_name="Marguerite",
        last_name="Okonkwo",
        role=UserRole.PATRON,
        is_active=True,
        email_verified=True,
        **kw,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@pytest.fixture
async def expired_patron(db):
    return await _patron(
        db,
        "expired@example.com",
        card_expires_at=datetime.now(timezone.utc) - timedelta(days=60),
    )


@pytest.fixture
async def good_patron(db):
    return await _patron(
        db,
        "good@example.com",
        card_expires_at=datetime.now(timezone.utc) + timedelta(days=100),
    )


@pytest.fixture
async def failed_notices(db):
    for i in range(3):
        db.add(
            FailedNotificationRecord(
                channel=NotificationChannel.EMAIL,
                template_name="hold_ready",
                recipient_hash=f"hash{i}",
                recipient_hint="***@gmail.com",
                error_message="connection timed out",
                error_type="timeout",
            )
        )
    await db.commit()


async def test_notice_health_reports_config_flag_not_key(ctx, monkeypatch):
    monkeypatch.setattr(get_settings(), "resend_api_key", "re_secret")
    out, err = await run_tool("get_notice_health", {}, ctx)
    assert not err and out["email_provider_configured"] is True
    assert "re_secret" not in json.dumps(out)


async def test_notice_health_flag_false_when_key_empty(ctx, monkeypatch):
    monkeypatch.setattr(get_settings(), "resend_api_key", "")
    out, _ = await run_tool("get_notice_health", {}, ctx)
    assert out["email_provider_configured"] is False


async def test_notice_health_groups_failures_and_drops_recipient_hint(ctx, failed_notices):
    out, _ = await run_tool("get_notice_health", {}, ctx)
    row = out["failed_last_7_days"][0]
    assert (row["template_name"], row["error_type"], row["count"]) == ("hold_ready", "timeout", 3)
    assert row["last_error"] == "connection timed out"
    assert "gmail" not in json.dumps(out)


async def test_notice_health_ignores_old_failures(ctx, db, failed_notices):
    old = FailedNotificationRecord(
        channel=NotificationChannel.EMAIL,
        template_name="old_one",
        recipient_hash="x",
        error_message="stale",
        error_type="api_error",
        created_at=datetime.now(timezone.utc) - timedelta(days=30),
    )
    db.add(old)
    await db.commit()
    out, _ = await run_tool("get_notice_health", {}, ctx)
    assert [r["template_name"] for r in out["failed_last_7_days"]] == ["hold_ready"]


async def test_notice_health_scrubs_last_error(ctx, db):
    db.add(
        FailedNotificationRecord(
            channel=NotificationChannel.EMAIL,
            template_name="hold_ready",
            recipient_hash="h",
            error_message="rejected address jane.doe@example.com",
            error_type="validation",
        )
    )
    await db.commit()
    out, _ = await run_tool("get_notice_health", {}, ctx)
    assert "jane.doe@example.com" not in json.dumps(out)


async def test_notice_health_scrub_skips_ner(ctx, db, monkeypatch):
    from app.services.help_agent import privacy

    anonymize = AsyncMock()
    monkeypatch.setattr(privacy.AnonymizationService, "anonymize", anonymize)
    db.add(
        FailedNotificationRecord(
            channel=NotificationChannel.EMAIL,
            template_name="hold_ready",
            recipient_hash="h",
            error_message="rejected address jane.doe@example.com",
            error_type="validation",
        )
    )
    await db.commit()
    out, _ = await run_tool("get_notice_health", {}, ctx)
    anonymize.assert_not_called()
    assert "jane.doe@example.com" not in json.dumps(out)


async def test_list_loan_rules_shape(ctx, db):
    from app.models.multi_branch import LibrarySystem

    system = LibrarySystem(code="HELPTEST", name="Test System")
    db.add(system)
    await db.flush()
    policy = CirculationPolicy(
        library_system_id=system.id,
        role=UserRole.PATRON,
        item_type=None,
        loan_period_days=14,
        max_renewals=2,
        grace_period_days=1,
        hold_pickup_days=7,
        overdue_fine_per_day=0,
        max_fine=5,
    )
    db.add(policy)
    await db.commit()
    out, err = await run_tool("list_loan_rules", {}, ctx)
    assert not err
    row = next(r for r in out if r["policy_id"] == policy.id)
    assert row["loan_period_days"] == 14 and row["hold_pickup_days"] == 7
    assert row["role"] == "patron" and row["item_type"] == "any"
    assert row["overdue_fine_per_day"] == "0.00" and row["max_fine"] == "5.00"
    assert row["active"] is True


async def test_hold_eligibility_returns_facts_without_identity(ctx, expired_patron):
    ref = await mint_patron_ref(ctx, expired_patron.id)
    out, _ = await run_tool("check_hold_eligibility", {"patron_ref": ref}, ctx)
    assert out["can_place_hold"] is False and "card_expired" in out["reasons"]
    assert out["card_days_remaining"] < 0
    blob = json.dumps(out)
    assert expired_patron.first_name not in blob
    assert expired_patron.last_name not in blob
    assert expired_patron.email not in blob


async def test_hold_eligibility_ok_patron(ctx, good_patron):
    ref = await mint_patron_ref(ctx, good_patron.id)
    out, err = await run_tool("check_hold_eligibility", {"patron_ref": ref}, ctx)
    assert not err
    assert out["can_place_hold"] is True and out["reasons"] == []
    assert out["hold_count"] == 0 and out["hold_limit"] > 0
    assert 90 <= out["card_days_remaining"] <= 100


async def test_hold_eligibility_no_card_expiry_is_null(ctx, db):
    patron = await _patron(db, "noexpiry@example.com")
    ref = await mint_patron_ref(ctx, patron.id)
    out, _ = await run_tool("check_hold_eligibility", {"patron_ref": ref}, ctx)
    assert out["card_days_remaining"] is None and out["can_place_hold"] is True


async def test_hold_eligibility_suspended(ctx, db):
    patron = await _patron(db, "susp@example.com", patron_status=PatronStatus.BLOCKED)
    ref = await mint_patron_ref(ctx, patron.id)
    out, _ = await run_tool("check_hold_eligibility", {"patron_ref": ref}, ctx)
    assert out["can_place_hold"] is False and "blocked_or_suspended" in out["reasons"]
    assert patron.block_reason is None or patron.block_reason not in json.dumps(out)


async def test_patron_ref_from_another_conversation_is_rejected(ctx, other_ctx, expired_patron):
    ref = await mint_patron_ref(other_ctx, expired_patron.id)
    out, err = await run_tool("check_hold_eligibility", {"patron_ref": ref}, ctx)
    assert err and out["error"] == "unknown_patron_ref"


async def test_patron_ref_from_another_staff_user_is_rejected(ctx, db, test_admin, expired_patron):
    ref = await mint_patron_ref(ctx, expired_patron.id)
    admin_ctx = ToolContext(db=db, staff=test_admin, conversation_id=ctx.conversation_id)
    out, err = await run_tool("check_hold_eligibility", {"patron_ref": ref}, admin_ctx)
    assert err and out["error"] == "unknown_patron_ref"


async def test_missing_or_bad_patron_ref(ctx):
    out, err = await run_tool("check_hold_eligibility", {}, ctx)
    assert err and out["error"] == "unknown_patron_ref"
    out, err = await run_tool("check_hold_eligibility", {"patron_ref": 5}, ctx)
    assert err and out["error"] == "unknown_patron_ref"


async def test_unknown_tool(ctx):
    assert await run_tool("drop_tables", {}, ctx) == ({"error": "unknown_tool"}, True)


async def test_handler_exception_becomes_tool_failed(ctx, monkeypatch, caplog):
    async def boom(input, ctx):
        raise RuntimeError("db exploded for jane@example.com")

    monkeypatch.setitem(tools.TOOL_HANDLERS, "get_notice_health", boom)
    # "app" has propagate=False once app.main is imported, so caplog's root handler
    # can miss it. Attach to the logger itself.
    tools_logger = logging.getLogger("app.services.help_agent.tools")
    tools_logger.addHandler(caplog.handler)
    try:
        out, err = await run_tool("get_notice_health", {}, ctx)
    finally:
        tools_logger.removeHandler(caplog.handler)
    assert (out, err) == ({"error": "tool_failed"}, True)
    assert "jane@example.com" not in json.dumps(out)
    assert any("get_notice_health" in r.getMessage() for r in caplog.records)


async def _audit_count(db):
    return (await db.execute(select(func.count(OperationsAuditLog.id)))).scalar_one()


async def _status(db, user_id):
    return (await db.execute(select(User.patron_status).where(User.id == user_id))).scalar_one()


async def test_hold_check_does_not_lift_a_lapsed_suspension(ctx, db):
    patron = await _patron(
        db,
        "lapsed@example.com",
        patron_status=PatronStatus.SUSPENDED,
        suspension_reason="test",
        suspended_until=datetime.now(timezone.utc) - timedelta(days=1),
    )
    assert patron.should_lift_suspension()
    patron_id = patron.id
    ref = await mint_patron_ref(ctx, patron_id)
    before = await _audit_count(db)
    out, err = await run_tool("check_hold_eligibility", {"patron_ref": ref}, ctx)
    assert not err
    await db.commit()
    db.expire_all()
    assert await _status(db, patron_id) == PatronStatus.SUSPENDED
    assert await _audit_count(db) == before


async def test_hold_check_does_not_auto_suspend_overdue_patron(
    ctx, db, good_patron, test_catalog_item
):
    item_id = test_catalog_item.id
    db.add(
        Checkout(
            user_id=good_patron.id,
            item_id=item_id,
            status=CheckoutStatus.overdue,
            checked_out_at=datetime.now(timezone.utc) - timedelta(days=90),
            due_date=datetime.now(timezone.utc) - timedelta(days=60),
        )
    )
    await db.commit()
    patron_id = good_patron.id
    ref = await mint_patron_ref(ctx, patron_id)
    before = await _audit_count(db)
    out, err = await run_tool("check_hold_eligibility", {"patron_ref": ref}, ctx)
    assert not err and "overdue_items" in out["reasons"]
    await db.commit()
    db.expire_all()
    assert await _status(db, patron_id) == PatronStatus.ACTIVE
    assert await _audit_count(db) == before


async def test_db_error_in_handler_leaves_session_usable(ctx, monkeypatch):
    async def bad_sql(input, ctx):
        await ctx.db.execute(text("SELECT * FROM table_that_does_not_exist"))

    monkeypatch.setitem(tools.TOOL_HANDLERS, "get_notice_health", bad_sql)
    out, err = await run_tool("get_notice_health", {}, ctx)
    assert (out, err) == ({"error": "tool_failed"}, True)
    out, err = await run_tool("list_loan_rules", {}, ctx)
    assert not err and isinstance(out, list)
