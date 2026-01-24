from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field

from ..models.fine import FineStatus, FineType


class FineBase(BaseModel):
    fine_type: FineType = FineType.overdue
    amount: Decimal = Field(..., gt=0, description="Fine amount in dollars")
    description: str | None = Field(None, max_length=1000)


class FineCreate(FineBase):
    user_id: int
    checkout_id: int | None = None
    notes: str | None = Field(None, max_length=2000)


class FineUpdate(BaseModel):
    description: str | None = Field(None, max_length=1000)
    notes: str | None = Field(None, max_length=2000)


class FinePayment(BaseModel):
    amount: Decimal = Field(..., gt=0, description="Payment amount")
    notes: str | None = Field(None, max_length=1000)


class FineWaive(BaseModel):
    reason: str = Field(
        ..., min_length=1, max_length=2000, description="Reason for waiving the fine"
    )


class FineResponse(BaseModel):
    id: int
    user_id: int
    checkout_id: int | None
    fine_type: FineType
    status: FineStatus
    amount: Decimal
    amount_paid: Decimal
    balance: Decimal
    description: str | None
    notes: str | None
    created_at: datetime
    paid_at: datetime | None
    waived_at: datetime | None
    waived_by_id: int | None

    patron_name: str | None = None
    patron_email: str | None = None
    patron_library_card: str | None = None

    class Config:
        from_attributes = True


class FineListResponse(BaseModel):
    fines: list[FineResponse]
    total_count: int
    total_unpaid: Decimal


class FineSummary(BaseModel):
    total_outstanding: Decimal
    total_paid: Decimal
    outstanding_count: int
    paid_count: int
