# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Pydantic schemas for Cash Drawer API."""
from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, Field

from app.schemas._base import StrictInputSchema

from ..models.cash_drawer import (
    DrawerMode, CashSessionStatus, TransactionCategory, TransactionDirection,
)


# --- Drawer ---

class CashDrawerCreate(StrictInputSchema):
    name: str = Field(..., min_length=1, max_length=100)
    default_float: Decimal = Field(default=Decimal("100.00"), ge=0)
    mode: DrawerMode = DrawerMode.day_based
    discrepancy_threshold: Decimal = Field(default=Decimal("5.00"), ge=0)


class CashDrawerUpdate(StrictInputSchema):
    name: str | None = Field(None, min_length=1, max_length=100)
    default_float: Decimal | None = Field(None, ge=0)
    mode: DrawerMode | None = None
    discrepancy_threshold: Decimal | None = Field(None, ge=0)
    is_active: bool | None = None


class CashDrawerResponse(BaseModel):
    id: int
    name: str
    default_float: Decimal
    mode: DrawerMode
    discrepancy_threshold: Decimal
    is_active: bool
    created_at: datetime | None = None
    updated_at: datetime | None = None
    model_config = {"from_attributes": True}


# --- Session ---

class OpenSessionRequest(StrictInputSchema):
    opening_float: Decimal = Field(..., ge=0)


class CloseSessionRequest(StrictInputSchema):
    counted_total: Decimal = Field(..., ge=0)
    denomination_breakdown: dict[str, int] | None = None
    notes: str | None = Field(None, max_length=2000)


class ApproveSessionRequest(StrictInputSchema):
    notes: str | None = Field(None, max_length=2000)


class SessionSummary(BaseModel):
    total_inflows: Decimal
    total_outflows: Decimal
    transaction_count: int
    inflow_by_category: dict[str, Decimal]
    outflow_by_category: dict[str, Decimal]


class CashDrawerSessionResponse(BaseModel):
    id: int
    drawer_id: int
    opened_by: int
    closed_by: int | None
    approved_by: int | None
    status: CashSessionStatus
    opening_float: Decimal
    expected_total: Decimal | None
    counted_total: Decimal | None
    discrepancy: Decimal | None
    denomination_breakdown: dict[str, int] | None
    notes: str | None
    opened_at: datetime
    closed_at: datetime | None
    opener_name: str | None = None
    closer_name: str | None = None
    approver_name: str | None = None
    summary: SessionSummary | None = None

    model_config = {"from_attributes": True}


# --- Transaction ---

class CreateTransactionRequest(StrictInputSchema):
    direction: TransactionDirection
    category: TransactionCategory
    amount: Decimal = Field(..., gt=0)
    amount_tendered: Decimal | None = Field(None, gt=0)
    description: str | None = Field(None, max_length=1000)
    reference_type: str | None = Field(None, max_length=50)
    reference_id: int | None = None


class CashTransactionResponse(BaseModel):
    id: int
    session_id: int
    staff_id: int
    direction: TransactionDirection
    category: TransactionCategory
    amount: Decimal
    amount_tendered: Decimal | None
    change_given: Decimal | None
    description: str | None
    reference_type: str | None
    reference_id: int | None
    voided: bool
    created_at: datetime | None = None
    staff_name: str | None = None

    model_config = {"from_attributes": True}


class TransactionListResponse(BaseModel):
    transactions: list[CashTransactionResponse]
    total: int


# --- History ---

class SessionHistoryParams(BaseModel):
    start_date: datetime | None = None
    end_date: datetime | None = None
    staff_id: int | None = None
    status: CashSessionStatus | None = None
    page: int = Field(default=1, ge=1)
    per_page: int = Field(default=20, ge=1, le=100)


class SessionHistoryResponse(BaseModel):
    sessions: list[CashDrawerSessionResponse]
    total: int
    page: int
    per_page: int
