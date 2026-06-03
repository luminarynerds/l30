# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for annual report PLS financial data — ensures fabricated figures are not shipped.

Note: tests call _get_financial_data directly because _get_circulation_data has a
pre-existing COALESCE enum/varchar type mismatch that aborts the transaction on the
test DB, cascading all subsequent sections to return {} — making integration-path
assertions vacuous. That unrelated bug is out of scope here.
"""

import pytest
from datetime import date
from decimal import Decimal

from app.models.acquisition import Fund, FundStatus
from app.services.annual_report_service import AnnualReportService


@pytest.mark.asyncio
async def test_financial_fields_not_fabricated(db_session):
    """Finance fields derived from GL become None; only the real fines figure survives."""
    # Seed a Fund with a meaningful allocated_amount.
    # fiscal_year on Fund uses start_date.year; for FY2025 that is 2024 (July 2024 - June 2025).
    fund = Fund(
        code="TEST-GENERAL-2024",
        name="General Fund FY2025",
        fiscal_year=2024,
        allocated_amount=Decimal("500000.00"),
        status=FundStatus.ACTIVE,
    )
    db_session.add(fund)
    await db_session.commit()

    svc = AnnualReportService(db_session)
    fiscal_start = date(2024, 7, 1)
    fiscal_end = date(2025, 6, 30)

    result = await svc._get_financial_data(fiscal_start, fiscal_end)

    # The fabricated-equal revenue==expenditure==budget pattern must not appear
    revenue = result.get("total_operating_revenue")
    expenditure = result.get("total_operating_expenditure")
    assert not (
        revenue is not None
        and revenue != Decimal("0")
        and revenue == expenditure
    ), (
        f"revenue must not be fabricated as == expenditure == budget; "
        f"got revenue={revenue}, expenditure={expenditure}"
    )

    # No hardcoded ratio split for collections in expenditure_by_category
    exp_cat = result.get("expenditure_by_category") or {}
    assert exp_cat.get("collections") is None, (
        f"expenditure_by_category['collections'] must be None, got {exp_cat.get('collections')}"
    )

    # No contradiction: collection_expenditure must not be a fabricated 0
    assert result.get("collection_expenditure") is None, (
        f"collection_expenditure must be None (manual entry required), "
        f"got {result.get('collection_expenditure')}"
    )


@pytest.mark.asyncio
async def test_circulation_section_runs_on_postgres(db_session):
    """_get_circulation_data must not raise on Postgres due to COALESCE enum/varchar mismatch.

    Seeds a CatalogItem with a non-null item_type so COALESCE(enum, varchar) is
    actually evaluated by Postgres.  Without the cast(item_type, String) fix,
    Postgres raises "COALESCE types itemtype and character varying cannot be matched".
    """
    from app.models.catalog import CatalogItem, ItemType, ItemStatus, CatalogingStatus
    from app.models.inventory import ItemCopy
    from app.models.circulation import Checkout, CheckoutStatus
    from app.models.user import User, UserRole
    from app.core.security import hash_password
    from datetime import datetime, timezone

    # Minimal user
    user = User(
        email="circ_test_user@example.com",
        password_hash=hash_password("TestPass123!"),
        first_name="Circ",
        last_name="Test",
        role=UserRole.PATRON,
        is_active=True,
        email_verified=True,
    )
    db_session.add(user)
    await db_session.flush()

    # CatalogItem with a non-null item_type (triggers the COALESCE type check on Postgres)
    item = CatalogItem(
        title="COALESCE Test Book",
        author="Test Author",
        status=ItemStatus.checked_out,
        item_type=ItemType.book,
        cataloging_status=CatalogingStatus.CATALOGED,
    )
    db_session.add(item)
    await db_session.flush()

    copy = ItemCopy(
        catalog_item_id=item.id,
        barcode="COALESCE-TEST-001",
        copy_number=1,
        condition="good",
    )
    db_session.add(copy)
    await db_session.flush()

    checkout = Checkout(
        user_id=user.id,
        item_id=item.id,          # legacy NOT NULL FK to catalog_items
        item_copy_id=copy.id,
        status=CheckoutStatus.active,
        checked_out_at=datetime(2025, 6, 1, tzinfo=timezone.utc),
        due_date=datetime(2025, 6, 22, tzinfo=timezone.utc),
    )
    db_session.add(checkout)
    await db_session.commit()

    svc = AnnualReportService(db_session)
    data = await svc._get_circulation_data(date(2025, 1, 1), date(2025, 12, 31))
    # Without the cast fix the COALESCE error is swallowed and {} is returned.
    # Verify the section actually ran — the key is present in a successful run.
    assert "total_checkouts" in data, (
        f"_get_circulation_data returned {{}} — likely COALESCE enum/varchar error "
        f"was swallowed. Got: {data!r}"
    )


@pytest.mark.asyncio
async def test_program_section_runs_on_postgres(db_session):
    """_get_program_data must not raise UnboundLocalError (shadowing local import of Program).

    The bug: a local `from app.models.programs import Program` inside _get_program_data
    causes Python to treat Program as local throughout the function, so the earlier
    reference at `select(Program).where(...)` raises UnboundLocalError, which is
    swallowed and returns {}.  After the fix, the section must return a dict with
    the expected reporting keys.
    """
    svc = AnnualReportService(db_session)
    data = await svc._get_program_data(date(2025, 1, 1), date(2025, 12, 31))
    assert isinstance(data, dict), f"_get_program_data returned non-dict: {data!r}"
    assert "total_programs_offered" in data, (
        f"_get_program_data returned {{}} — likely UnboundLocalError on Program was "
        f"swallowed by the section except handler. Got: {data!r}"
    )


@pytest.mark.asyncio
async def test_generate_annual_report_persists_end_to_end(db_session):
    svc = AnnualReportService(db_session)
    report = await svc.generate_annual_report(
        fiscal_year=2025, state_code="OH", library_name="LSC", user_id=None
    )
    # Constructor must not crash (was raising TypeError: 'data_source_financial' invalid kwarg)
    assert report.id is not None
    # The invalid key must not exist on the model class
    assert not hasattr(type(report), "data_source_financial")
    # Finance section returns None for GL-sourced totals; ORM column default=0 applies
    # after flush so the persisted value may be Decimal("0") — that's fine, it was not
    # fabricated from a budget ratio. The important thing: it didn't crash.
    assert report.total_operating_revenue == Decimal("0") or report.total_operating_revenue is None
