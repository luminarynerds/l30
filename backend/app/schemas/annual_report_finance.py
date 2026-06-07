# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Strict input schema for director-entered annual report finance (Phase 3.2).

PLS finance is entered by hand by the director, not derived, so the input is
strict (``extra="forbid"``): an unexpected key is a data-entry mistake and
should 422 rather than be silently dropped.
"""
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class RevenueLines(BaseModel):
    model_config = ConfigDict(extra="forbid")

    local: Decimal = Field(ge=0)
    state: Decimal = Field(ge=0)
    federal: Decimal = Field(ge=0)
    other: Decimal = Field(ge=0)


class ExpenditureLines(BaseModel):
    model_config = ConfigDict(extra="forbid")

    salaries: Decimal = Field(ge=0)
    benefits: Decimal = Field(ge=0)
    print: Decimal = Field(ge=0)  # print collection materials
    electronic: Decimal = Field(ge=0)  # electronic collection materials
    other: Decimal = Field(ge=0)  # other operating expenditure


class FinanceEntry(BaseModel):
    model_config = ConfigDict(extra="forbid")

    total_operating_revenue: Decimal = Field(ge=0)
    revenue: RevenueLines
    total_operating_expenditure: Decimal = Field(ge=0)
    expenditure: ExpenditureLines
    capital_outlay: Decimal = Field(ge=0, default=Decimal(0))
    capital_revenue: RevenueLines | None = None


class FinanceEntryResponse(BaseModel):
    report_id: int
    total_operating_revenue: Decimal
    total_operating_expenditure: Decimal
    capital_outlay: Decimal
    data_source: str
