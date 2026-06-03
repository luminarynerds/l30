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
