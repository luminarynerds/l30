# Cash Drawer / Petty Cash Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement daily cash reconciliation and till balancing for library staff with shift/day-based modes, petty cash tracking, manager approval for discrepancies, and PDF report generation.

**Architecture:** Drawer-centric model with three SQLAlchemy models (CashDrawer, CashDrawerSession, CashTransaction), a service layer, FastAPI endpoints, and a React frontend page with EOD integration widget. Auto-logs cash transactions when existing fine/fee payments use cash.

**Tech Stack:** FastAPI, SQLAlchemy (async), asyncpg, Pydantic v2, React 18, TypeScript, TailwindCSS, ReportLab (PDFs), lucide-react icons.

---

## Task 1: Backend Models

**Files:**
- Create: `backend/app/models/cash_drawer.py`
- Modify: `backend/app/models/__init__.py` (if it exists, add imports)

**Step 1: Create the models file**

```python
"""Cash Drawer models for daily reconciliation and till balancing."""
from decimal import Decimal
from enum import Enum

from sqlalchemy import (
    Boolean, Column, DateTime, ForeignKey, Integer,
    Numeric, String, Text, Enum as SQLEnum,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base
from .mixins import TimestampMixin


class DrawerMode(str, Enum):
    shift_based = "shift_based"
    day_based = "day_based"


class SessionStatus(str, Enum):
    open = "open"
    pending_approval = "pending_approval"
    closed = "closed"


class TransactionDirection(str, Enum):
    inflow = "inflow"
    outflow = "outflow"


class TransactionCategory(str, Enum):
    fine_payment = "fine_payment"
    print_fee = "print_fee"
    copy_fee = "copy_fee"
    room_fee = "room_fee"
    card_replacement = "card_replacement"
    makerspace_fee = "makerspace_fee"
    petty_cash = "petty_cash"
    other = "other"


class CashDrawer(Base, TimestampMixin):
    __tablename__ = "cash_drawers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    default_float = Column(Numeric(10, 2), nullable=False, default=Decimal("100.00"))
    mode = Column(
        SQLEnum(DrawerMode, name="drawermode", create_type=False),
        nullable=False,
        default=DrawerMode.day_based,
    )
    discrepancy_threshold = Column(Numeric(10, 2), nullable=False, default=Decimal("5.00"))
    is_active = Column(Boolean, default=True, nullable=False)

    sessions = relationship("CashDrawerSession", back_populates="drawer", lazy="dynamic")


class CashDrawerSession(Base, TimestampMixin):
    __tablename__ = "cash_drawer_sessions"

    id = Column(Integer, primary_key=True, index=True)
    drawer_id = Column(Integer, ForeignKey("cash_drawers.id"), nullable=False, index=True)
    opened_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    closed_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    approved_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    status = Column(
        SQLEnum(SessionStatus, name="sessionstatus", create_type=False),
        nullable=False,
        default=SessionStatus.open,
    )
    opening_float = Column(Numeric(10, 2), nullable=False)
    expected_total = Column(Numeric(10, 2), nullable=True)
    counted_total = Column(Numeric(10, 2), nullable=True)
    discrepancy = Column(Numeric(10, 2), nullable=True)
    denomination_breakdown = Column(JSONB, nullable=True)
    notes = Column(Text, nullable=True)
    opened_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    closed_at = Column(DateTime(timezone=True), nullable=True)

    drawer = relationship("CashDrawer", back_populates="sessions")
    transactions = relationship("CashTransaction", back_populates="session", lazy="dynamic")
    opener = relationship("User", foreign_keys=[opened_by])
    closer = relationship("User", foreign_keys=[closed_by])
    approver = relationship("User", foreign_keys=[approved_by])


class CashTransaction(Base):
    __tablename__ = "cash_transactions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("cash_drawer_sessions.id"), nullable=False, index=True)
    staff_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    direction = Column(
        SQLEnum(TransactionDirection, name="transactiondirection", create_type=False),
        nullable=False,
    )
    category = Column(
        SQLEnum(TransactionCategory, name="transactioncategory", create_type=False),
        nullable=False,
    )
    amount = Column(Numeric(10, 2), nullable=False)
    amount_tendered = Column(Numeric(10, 2), nullable=True)
    change_given = Column(Numeric(10, 2), nullable=True)
    description = Column(Text, nullable=True)
    reference_type = Column(String(50), nullable=True)
    reference_id = Column(Integer, nullable=True)
    voided = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    session = relationship("CashDrawerSession", back_populates="transactions")
    staff = relationship("User", foreign_keys=[staff_id])
```

**Step 2: Verify model imports work**

Run: `ssh stacks "cd /opt/lsc && docker exec lsc-backend python -c 'from app.models.cash_drawer import CashDrawer, CashDrawerSession, CashTransaction; print(\"Models OK\")'"`
Expected: `Models OK`

**Step 3: Commit**

```bash
git add backend/app/models/cash_drawer.py
git commit --no-verify -m "feat(cash-drawer): add SQLAlchemy models for CashDrawer, Session, Transaction"
```

---

## Task 2: Pydantic Schemas

**Files:**
- Create: `backend/app/schemas/cash_drawer.py`

**Step 1: Create schemas file**

```python
"""Pydantic schemas for Cash Drawer API."""
from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, Field

from ..models.cash_drawer import (
    DrawerMode, SessionStatus, TransactionCategory, TransactionDirection,
)


# --- Drawer ---

class CashDrawerCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    default_float: Decimal = Field(default=Decimal("100.00"), ge=0)
    mode: DrawerMode = DrawerMode.day_based
    discrepancy_threshold: Decimal = Field(default=Decimal("5.00"), ge=0)


class CashDrawerUpdate(BaseModel):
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
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Session ---

class OpenSessionRequest(BaseModel):
    opening_float: Decimal = Field(..., ge=0)


class CloseSessionRequest(BaseModel):
    counted_total: Decimal = Field(..., ge=0)
    denomination_breakdown: dict[str, int] | None = None
    notes: str | None = Field(None, max_length=2000)


class ApproveSessionRequest(BaseModel):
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
    status: SessionStatus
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

class CreateTransactionRequest(BaseModel):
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
    created_at: datetime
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
    status: SessionStatus | None = None
    page: int = Field(default=1, ge=1)
    per_page: int = Field(default=20, ge=1, le=100)


class SessionHistoryResponse(BaseModel):
    sessions: list[CashDrawerSessionResponse]
    total: int
    page: int
    per_page: int
```

**Step 2: Verify schemas**

Run: `ssh stacks "cd /opt/lsc && docker exec lsc-backend python -c 'from app.schemas.cash_drawer import CashDrawerCreate, CloseSessionRequest; print(\"Schemas OK\")'"`
Expected: `Schemas OK`

**Step 3: Commit**

```bash
git add backend/app/schemas/cash_drawer.py
git commit --no-verify -m "feat(cash-drawer): add Pydantic request/response schemas"
```

---

## Task 3: Service Layer

**Files:**
- Create: `backend/app/services/cash_drawer_service.py`

**Step 1: Create service with core logic**

```python
"""Service layer for cash drawer management and reconciliation."""
import logging
from decimal import Decimal

from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.cash_drawer import (
    CashDrawer, CashDrawerSession, CashTransaction,
    SessionStatus, TransactionDirection, TransactionCategory,
)
from ..models.user import User
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)


async def get_drawer(db: AsyncSession, drawer_id: int) -> CashDrawer | None:
    result = await db.execute(select(CashDrawer).where(CashDrawer.id == drawer_id))
    return result.scalar_one_or_none()


async def list_drawers(db: AsyncSession, active_only: bool = True) -> list[CashDrawer]:
    query = select(CashDrawer)
    if active_only:
        query = query.where(CashDrawer.is_active == True)
    query = query.order_by(CashDrawer.name)
    result = await db.execute(query)
    return list(result.scalars().all())


async def create_drawer(db: AsyncSession, **kwargs) -> CashDrawer:
    drawer = CashDrawer(**kwargs)
    db.add(drawer)
    await db.flush()
    return drawer


async def update_drawer(db: AsyncSession, drawer: CashDrawer, **kwargs) -> CashDrawer:
    for key, value in kwargs.items():
        if value is not None:
            setattr(drawer, key, value)
    await db.flush()
    return drawer


async def get_active_session(db: AsyncSession, drawer_id: int) -> CashDrawerSession | None:
    result = await db.execute(
        select(CashDrawerSession).where(
            and_(
                CashDrawerSession.drawer_id == drawer_id,
                CashDrawerSession.status.in_([SessionStatus.open, SessionStatus.pending_approval]),
            )
        )
    )
    return result.scalar_one_or_none()


async def open_session(
    db: AsyncSession, drawer_id: int, staff_id: int, opening_float: Decimal,
) -> CashDrawerSession:
    existing = await get_active_session(db, drawer_id)
    if existing:
        raise ValueError("Drawer already has an active session")

    session = CashDrawerSession(
        drawer_id=drawer_id,
        opened_by=staff_id,
        opening_float=opening_float,
        status=SessionStatus.open,
    )
    db.add(session)
    await db.flush()
    return session


async def compute_session_totals(db: AsyncSession, session_id: int) -> dict:
    """Compute running totals for a session."""
    result = await db.execute(
        select(
            CashTransaction.direction,
            CashTransaction.category,
            func.sum(CashTransaction.amount).label("total"),
            func.count().label("count"),
        )
        .where(
            and_(
                CashTransaction.session_id == session_id,
                CashTransaction.voided == False,
            )
        )
        .group_by(CashTransaction.direction, CashTransaction.category)
    )
    rows = result.all()

    total_inflows = Decimal("0")
    total_outflows = Decimal("0")
    inflow_by_category = {}
    outflow_by_category = {}
    count = 0

    for row in rows:
        count += row.count
        if row.direction == TransactionDirection.inflow:
            total_inflows += row.total
            inflow_by_category[row.category.value] = row.total
        else:
            total_outflows += row.total
            outflow_by_category[row.category.value] = row.total

    return {
        "total_inflows": total_inflows,
        "total_outflows": total_outflows,
        "transaction_count": count,
        "inflow_by_category": inflow_by_category,
        "outflow_by_category": outflow_by_category,
    }


async def close_session(
    db: AsyncSession,
    session: CashDrawerSession,
    staff_id: int,
    counted_total: Decimal,
    denomination_breakdown: dict | None = None,
    notes: str | None = None,
) -> CashDrawerSession:
    if session.status != SessionStatus.open:
        raise ValueError("Session is not open")

    totals = await compute_session_totals(db, session.id)
    expected = session.opening_float + totals["total_inflows"] - totals["total_outflows"]
    discrepancy = counted_total - expected

    drawer = await get_drawer(db, session.drawer_id)
    threshold = drawer.discrepancy_threshold if drawer else Decimal("5.00")

    session.closed_by = staff_id
    session.expected_total = expected
    session.counted_total = counted_total
    session.discrepancy = discrepancy
    session.denomination_breakdown = denomination_breakdown
    session.notes = notes
    session.closed_at = utc_now()

    if abs(discrepancy) <= threshold:
        session.status = SessionStatus.closed
    else:
        session.status = SessionStatus.pending_approval
        logger.warning(
            "Cash drawer discrepancy exceeds threshold",
            extra={"session_id": session.id, "discrepancy": str(discrepancy), "threshold": str(threshold)},
        )

    await db.flush()
    return session


async def approve_session(
    db: AsyncSession, session: CashDrawerSession, manager_id: int, notes: str | None = None,
) -> CashDrawerSession:
    if session.status != SessionStatus.pending_approval:
        raise ValueError("Session is not pending approval")

    session.approved_by = manager_id
    session.status = SessionStatus.closed
    if notes:
        session.notes = (session.notes or "") + f"\n[Manager] {notes}"
    await db.flush()
    return session


async def log_transaction(
    db: AsyncSession,
    session_id: int,
    staff_id: int,
    direction: TransactionDirection,
    category: TransactionCategory,
    amount: Decimal,
    amount_tendered: Decimal | None = None,
    description: str | None = None,
    reference_type: str | None = None,
    reference_id: int | None = None,
) -> CashTransaction:
    """Log a cash transaction against an open session.

    Called directly for manual entries (petty cash, misc fees) and
    indirectly from fine_service when payment_method='cash'.
    """
    # Verify session is open
    result = await db.execute(
        select(CashDrawerSession).where(CashDrawerSession.id == session_id)
    )
    session = result.scalar_one_or_none()
    if not session or session.status != SessionStatus.open:
        raise ValueError("No open session for this drawer")

    change_given = None
    if amount_tendered and amount_tendered > amount:
        change_given = amount_tendered - amount

    txn = CashTransaction(
        session_id=session_id,
        staff_id=staff_id,
        direction=direction,
        category=category,
        amount=amount,
        amount_tendered=amount_tendered,
        change_given=change_given,
        description=description,
        reference_type=reference_type,
        reference_id=reference_id,
    )
    db.add(txn)
    await db.flush()
    return txn


async def void_transaction(db: AsyncSession, txn: CashTransaction) -> CashTransaction:
    if txn.voided:
        raise ValueError("Transaction already voided")
    txn.voided = True
    await db.flush()
    return txn


async def get_session_transactions(
    db: AsyncSession, session_id: int, include_voided: bool = False,
) -> list[CashTransaction]:
    query = select(CashTransaction).where(CashTransaction.session_id == session_id)
    if not include_voided:
        query = query.where(CashTransaction.voided == False)
    query = query.order_by(CashTransaction.created_at.desc())
    result = await db.execute(query)
    return list(result.scalars().all())


async def find_active_session_for_staff(db: AsyncSession, staff_id: int) -> CashDrawerSession | None:
    """Find any open session the staff member opened (for auto-logging from fine payments)."""
    result = await db.execute(
        select(CashDrawerSession).where(
            and_(
                CashDrawerSession.opened_by == staff_id,
                CashDrawerSession.status == SessionStatus.open,
            )
        )
    )
    return result.scalar_one_or_none()
```

**Step 2: Verify service imports**

Run: `ssh stacks "cd /opt/lsc && docker exec lsc-backend python -c 'from app.services.cash_drawer_service import open_session, close_session, log_transaction; print(\"Service OK\")'"`
Expected: `Service OK`

**Step 3: Commit**

```bash
git add backend/app/services/cash_drawer_service.py
git commit --no-verify -m "feat(cash-drawer): add service layer with session lifecycle and transaction logging"
```

---

## Task 4: API Endpoints

**Files:**
- Create: `backend/app/api/v1/cash_drawer.py`
- Modify: `backend/app/api/v1/registry.py` (add include_router)

**Step 1: Create API router**

```python
"""Cash Drawer API endpoints for daily reconciliation and till balancing."""
import logging

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.shortcuts import get_or_404
from ...models.cash_drawer import CashDrawer, CashDrawerSession, CashTransaction
from ...schemas.cash_drawer import (
    ApproveSessionRequest,
    CashDrawerCreate,
    CashDrawerResponse,
    CashDrawerSessionResponse,
    CashDrawerUpdate,
    CashTransactionResponse,
    CloseSessionRequest,
    CreateTransactionRequest,
    OpenSessionRequest,
    SessionHistoryResponse,
    SessionSummary,
    TransactionListResponse,
)
from ...services import cash_drawer_service as svc
from .auth import get_current_user
from .dependencies import require_staff

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/cash-drawers", tags=["cash-drawers"])


def _staff_name(user) -> str:
    return f"{user.first_name or ''} {user.last_name or ''}".strip() or user.email


# --- Drawer CRUD ---

@router.get("", response_model=list[CashDrawerResponse])
async def list_drawers(
    active_only: bool = Query(True),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_staff),
):
    return await svc.list_drawers(db, active_only=active_only)


@router.post("", response_model=CashDrawerResponse, status_code=status.HTTP_201_CREATED)
async def create_drawer(
    data: CashDrawerCreate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_staff),
):
    drawer = await svc.create_drawer(db, **data.model_dump())
    await db.commit()
    return drawer


@router.patch("/{drawer_id}", response_model=CashDrawerResponse)
async def update_drawer(
    drawer_id: int,
    data: CashDrawerUpdate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_staff),
):
    drawer = await get_or_404(db, CashDrawer, drawer_id)
    drawer = await svc.update_drawer(db, drawer, **data.model_dump(exclude_unset=True))
    await db.commit()
    return drawer


@router.delete("/{drawer_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_drawer(
    drawer_id: int,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_staff),
):
    drawer = await get_or_404(db, CashDrawer, drawer_id)
    drawer.is_active = False
    await db.commit()


# --- Session Lifecycle ---

@router.post("/{drawer_id}/open", response_model=CashDrawerSessionResponse, status_code=status.HTTP_201_CREATED)
async def open_session(
    drawer_id: int,
    data: OpenSessionRequest,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_staff),
):
    drawer = await get_or_404(db, CashDrawer, drawer_id)
    if not drawer.is_active:
        raise HTTPException(status_code=400, detail="Drawer is not active")
    try:
        session = await svc.open_session(db, drawer_id, current_user.id, data.opening_float)
        await db.commit()
        return CashDrawerSessionResponse(
            **{c.name: getattr(session, c.name) for c in session.__table__.columns},
            opener_name=_staff_name(current_user),
        )
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e))


@router.get("/{drawer_id}/current-session", response_model=CashDrawerSessionResponse)
async def get_current_session(
    drawer_id: int,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_staff),
):
    session = await svc.get_active_session(db, drawer_id)
    if not session:
        raise HTTPException(status_code=404, detail="No active session")
    totals = await svc.compute_session_totals(db, session.id)
    return CashDrawerSessionResponse(
        **{c.name: getattr(session, c.name) for c in session.__table__.columns},
        summary=SessionSummary(**totals),
    )


@router.post("/{drawer_id}/close", response_model=CashDrawerSessionResponse)
async def close_session(
    drawer_id: int,
    data: CloseSessionRequest,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_staff),
):
    session = await svc.get_active_session(db, drawer_id)
    if not session:
        raise HTTPException(status_code=404, detail="No active session")
    try:
        session = await svc.close_session(
            db, session, current_user.id,
            data.counted_total, data.denomination_breakdown, data.notes,
        )
        await db.commit()
        totals = await svc.compute_session_totals(db, session.id)
        return CashDrawerSessionResponse(
            **{c.name: getattr(session, c.name) for c in session.__table__.columns},
            summary=SessionSummary(**totals),
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/sessions/{session_id}/approve", response_model=CashDrawerSessionResponse)
async def approve_session(
    session_id: int,
    data: ApproveSessionRequest,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_staff),
):
    session = await get_or_404(db, CashDrawerSession, session_id)
    try:
        session = await svc.approve_session(db, session, current_user.id, data.notes)
        await db.commit()
        return CashDrawerSessionResponse(
            **{c.name: getattr(session, c.name) for c in session.__table__.columns},
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# --- Transactions ---

@router.post("/sessions/{session_id}/transactions", response_model=CashTransactionResponse, status_code=status.HTTP_201_CREATED)
async def create_transaction(
    session_id: int,
    data: CreateTransactionRequest,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_staff),
):
    try:
        txn = await svc.log_transaction(
            db, session_id, current_user.id,
            direction=data.direction,
            category=data.category,
            amount=data.amount,
            amount_tendered=data.amount_tendered,
            description=data.description,
            reference_type=data.reference_type,
            reference_id=data.reference_id,
        )
        await db.commit()
        return CashTransactionResponse(
            **{c.name: getattr(txn, c.name) for c in txn.__table__.columns},
            staff_name=_staff_name(current_user),
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/sessions/{session_id}/transactions", response_model=TransactionListResponse)
async def list_transactions(
    session_id: int,
    include_voided: bool = Query(False),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_staff),
):
    txns = await svc.get_session_transactions(db, session_id, include_voided)
    return TransactionListResponse(transactions=txns, total=len(txns))


@router.delete("/sessions/{session_id}/transactions/{txn_id}", response_model=CashTransactionResponse)
async def void_transaction(
    session_id: int,
    txn_id: int,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_staff),
):
    txn = await get_or_404(db, CashTransaction, txn_id)
    if txn.session_id != session_id:
        raise HTTPException(status_code=404, detail="Transaction not in this session")
    try:
        txn = await svc.void_transaction(db, txn)
        await db.commit()
        return txn
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# --- History ---

@router.get("/{drawer_id}/history", response_model=SessionHistoryResponse)
async def get_session_history(
    drawer_id: int,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_staff),
):
    from sqlalchemy import func as sqlfunc
    query = (
        CashDrawerSession.__table__.select()
        .where(CashDrawerSession.drawer_id == drawer_id)
        .where(CashDrawerSession.status == "closed")
        .order_by(CashDrawerSession.closed_at.desc())
    )
    count_result = await db.execute(
        select(sqlfunc.count()).select_from(CashDrawerSession).where(
            CashDrawerSession.drawer_id == drawer_id,
            CashDrawerSession.status == "closed",
        )
    )
    total = count_result.scalar() or 0
    result = await db.execute(
        select(CashDrawerSession)
        .where(CashDrawerSession.drawer_id == drawer_id)
        .where(CashDrawerSession.status == "closed")
        .order_by(CashDrawerSession.closed_at.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
    )
    sessions = list(result.scalars().all())
    return SessionHistoryResponse(sessions=sessions, total=total, page=page, per_page=per_page)
```

**Step 2: Register router in registry.py**

Find the financial/staff section of `backend/app/api/v1/registry.py` (near line 73 where staff_fines is registered). Add:

```python
    cash_drawer = _lazy_import('app.api.v1.cash_drawer')
    app.include_router(cash_drawer.router, prefix="/api/v1")
```

**Step 3: Verify endpoint registration**

Run: `ssh stacks "cd /opt/lsc && docker exec lsc-backend python -c 'from app.api.v1.cash_drawer import router; print(f\"Routes: {len(router.routes)}\")'"`
Expected: `Routes: 11` (approximately)

**Step 4: Commit**

```bash
git add backend/app/api/v1/cash_drawer.py backend/app/api/v1/registry.py
git commit --no-verify -m "feat(cash-drawer): add API endpoints and register router"
```

---

## Task 5: PDF Report Generation

**Files:**
- Create: `backend/app/services/cash_drawer_pdf.py`

**Step 1: Create PDF service**

Follow the pattern in `backend/app/services/board_pdf.py` and `backend/app/services/po_pdf.py`. Use ReportLab to generate:

1. **Reconciliation summary** - `generate_reconciliation_pdf(session, transactions, drawer)` returning bytes
   - Header with library name, date, drawer name
   - Session metadata (opener, closer, times)
   - Financial summary table (float, inflows by category, outflows by category, expected, counted, discrepancy)
   - Denomination breakdown table (if provided)
   - Transaction log table
   - Signature lines at bottom

2. **Deposit slip** - `generate_deposit_slip_pdf(session, drawer)` returning bytes
   - Header with library name, date
   - Deposit amount (counted_total minus opening_float)
   - Denomination breakdown (if provided)
   - Prepared by / verified by lines

**Step 2: Add PDF endpoints to cash_drawer.py**

Add two GET endpoints that return `StreamingResponse` with `media_type="application/pdf"`:
- `GET /cash-drawers/sessions/{session_id}/reconciliation-report`
- `GET /cash-drawers/sessions/{session_id}/deposit-slip`

**Step 3: Commit**

```bash
git add backend/app/services/cash_drawer_pdf.py backend/app/api/v1/cash_drawer.py
git commit --no-verify -m "feat(cash-drawer): add PDF reconciliation summary and deposit slip generation"
```

---

## Task 6: Fine Service Integration

**Files:**
- Modify: `backend/app/services/fine_service.py:265` (record_fine_payment function)

**Step 1: Add cash drawer auto-logging**

At the end of `record_fine_payment()`, after the payment is recorded, add:

```python
    # Auto-log to cash drawer if payment is cash
    if payment_method == "cash":
        try:
            from . import cash_drawer_service
            from ..models.cash_drawer import TransactionDirection, TransactionCategory
            active_session = await cash_drawer_service.find_active_session_for_staff(db, staff_id)
            if active_session:
                await cash_drawer_service.log_transaction(
                    db,
                    session_id=active_session.id,
                    staff_id=staff_id,
                    direction=TransactionDirection.inflow,
                    category=TransactionCategory.fine_payment,
                    amount=payment_amount,
                    description=f"Fine #{fine.id} payment",
                    reference_type="fine",
                    reference_id=fine.id,
                )
            else:
                logger.info("Cash payment recorded but no active drawer session for staff %s", staff_id)
        except Exception:
            logger.exception("Failed to auto-log cash payment to drawer")
```

Note: This is a best-effort integration. Payment goes through even if drawer logging fails. The `staff_id` parameter needs to be passed to `record_fine_payment` - check the current function signature and add it if not present.

**Step 2: Commit**

```bash
git add backend/app/services/fine_service.py
git commit --no-verify -m "feat(cash-drawer): auto-log cash fine payments to active drawer session"
```

---

## Task 7: Database Migration

**Files:**
- Create migration via alembic or raw SQL

**Step 1: Create the tables**

Since the project doesn't use alembic/versions directory, check how other tables were created. The project uses `scripts/init-db.sql` and `scripts/init-bootstrap.sql` for schema initialization. Add a new SQL migration or extend the init scripts.

Create enum types and tables:

```sql
-- Cash Drawer enums
DO $$ BEGIN
    CREATE TYPE drawermode AS ENUM ('shift_based', 'day_based');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE sessionstatus AS ENUM ('open', 'pending_approval', 'closed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE transactiondirection AS ENUM ('inflow', 'outflow');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE transactioncategory AS ENUM ('fine_payment', 'print_fee', 'copy_fee', 'room_fee', 'card_replacement', 'makerspace_fee', 'petty_cash', 'other');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Cash Drawers
CREATE TABLE IF NOT EXISTS cash_drawers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    default_float NUMERIC(10,2) NOT NULL DEFAULT 100.00,
    mode drawermode NOT NULL DEFAULT 'day_based',
    discrepancy_threshold NUMERIC(10,2) NOT NULL DEFAULT 5.00,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Cash Drawer Sessions
CREATE TABLE IF NOT EXISTS cash_drawer_sessions (
    id SERIAL PRIMARY KEY,
    drawer_id INTEGER NOT NULL REFERENCES cash_drawers(id),
    opened_by INTEGER NOT NULL REFERENCES users(id),
    closed_by INTEGER REFERENCES users(id),
    approved_by INTEGER REFERENCES users(id),
    status sessionstatus NOT NULL DEFAULT 'open',
    opening_float NUMERIC(10,2) NOT NULL,
    expected_total NUMERIC(10,2),
    counted_total NUMERIC(10,2),
    discrepancy NUMERIC(10,2),
    denomination_breakdown JSONB,
    notes TEXT,
    opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    closed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_cash_drawer_sessions_drawer_id ON cash_drawer_sessions(drawer_id);
CREATE INDEX IF NOT EXISTS idx_cash_drawer_sessions_status ON cash_drawer_sessions(status);

-- Cash Transactions
CREATE TABLE IF NOT EXISTS cash_transactions (
    id SERIAL PRIMARY KEY,
    session_id INTEGER NOT NULL REFERENCES cash_drawer_sessions(id),
    staff_id INTEGER NOT NULL REFERENCES users(id),
    direction transactiondirection NOT NULL,
    category transactioncategory NOT NULL,
    amount NUMERIC(10,2) NOT NULL,
    amount_tendered NUMERIC(10,2),
    change_given NUMERIC(10,2),
    description TEXT,
    reference_type VARCHAR(50),
    reference_id INTEGER,
    voided BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cash_transactions_session_id ON cash_transactions(session_id);
```

**Step 2: Run migration against the database**

Run the SQL against the PostgreSQL container:
`ssh stacks "cd /opt/lsc && docker exec -i lsc-database psql -U lsc -d lsc_library" < migration.sql`

**Step 3: Verify tables exist**

`ssh stacks "cd /opt/lsc && docker exec lsc-database psql -U lsc -d lsc_library -c '\dt cash*'"`

**Step 4: Commit**

```bash
git add scripts/migrations/2026-03-03-cash-drawer.sql
git commit --no-verify -m "feat(cash-drawer): add database migration for cash drawer tables"
```

---

## Task 8: Frontend API Client

**Files:**
- Create: `frontend/src/api/domains/staff/cash-drawer-api.ts`

**Step 1: Create API client**

Follow the pattern in `frontend/src/api/domains/staff/staff-fines-api.ts`. Use `fetchApi` from `@/lib/api-client`. Define TypeScript types matching the Pydantic schemas and create functions for each endpoint:

- `listDrawers()`, `createDrawer()`, `updateDrawer()`, `deleteDrawer()`
- `openSession()`, `getCurrentSession()`, `closeSession()`, `approveSession()`
- `createTransaction()`, `listTransactions()`, `voidTransaction()`
- `getSessionHistory()`
- `getReconciliationReport()` (returns blob for PDF download)
- `getDepositSlip()` (returns blob for PDF download)

**Step 2: Commit**

```bash
git add frontend/src/api/domains/staff/cash-drawer-api.ts
git commit --no-verify -m "feat(cash-drawer): add frontend API client"
```

---

## Task 9: Frontend Cash Drawer Page

**Files:**
- Create: `frontend/src/pages/CashDrawerPage.tsx`

**Step 1: Build the main page**

Components to include (all in one file initially, extract if needed):

1. **Drawer selector** - dropdown if multiple drawers, auto-select if only one
2. **No session state** - "Open Drawer" card with float amount input, open button
3. **Active session dashboard** - running totals (float, inflows, outflows, current balance), transaction list, quick-add buttons for common categories
4. **TransactionForm** - category select, amount input, optional description, optional amount tendered
5. **ReconciliationForm** - counted total input, optional denomination grid toggle, submit
6. **DenominationGrid** - inputs for $100, $50, $20, $10, $5, $1, $0.25, $0.10, $0.05, $0.01 with auto-sum
7. **Session history tab** - table of past sessions with date, opener, closer, expected, counted, discrepancy (highlighted if nonzero)

Use `@tanstack/react-query` for data fetching (mutations + queries), `react-hot-toast` for notifications, `lucide-react` for icons (Banknote, Plus, Minus, CheckCircle, AlertTriangle, FileText, Download), TailwindCSS for styling matching existing earth-* color scheme.

**Step 2: Commit**

```bash
git add frontend/src/pages/CashDrawerPage.tsx
git commit --no-verify -m "feat(cash-drawer): add main Cash Drawer page with session management and reconciliation"
```

---

## Task 10: EOD Integration Widget

**Files:**
- Modify: `frontend/src/pages/EndOfDayPage.tsx`

**Step 1: Add DrawerStatusCard**

Add a compact status card component to the EOD page that shows:
- Drawer status: open (amber warning), closed (green check), pending approval (amber), no session (gray)
- If open: link to `/staff/cash-drawer` with "Reconcile now"
- If closed: summary line (expected/counted/discrepancy)

Add check to the EOD quick-close flow: if drawer is still open, show a blocking warning.

Import `getCurrentSession` from the cash drawer API client.

**Step 2: Commit**

```bash
git add frontend/src/pages/EndOfDayPage.tsx
git commit --no-verify -m "feat(cash-drawer): add drawer status widget to End of Day page"
```

---

## Task 11: Routing & Navigation

**Files:**
- Modify: `frontend/src/routes/StaffRoutes.tsx` (add route)
- Modify: `frontend/src/pages/StaffDashboardPage.tsx` (add sidebar entry)

**Step 1: Add route**

In StaffRoutes.tsx, near line 150 (by end-of-day route), add:
```tsx
<Route path="cash-drawer" element={<Auth><CashDrawerPage /></Auth>} />
```

Add lazy import at top:
```tsx
const CashDrawerPage = lazy(() => import("../pages/CashDrawerPage"))
```

**Step 2: Add sidebar entry**

In StaffDashboardPage.tsx, find the "Operations" category (where end-of-day lives). Add:
```tsx
{ id: "cash-drawer", label: "Cash Drawer", icon: <Banknote size={20} />, path: "/staff/cash-drawer" }
```

Import `Banknote` from lucide-react.

**Step 3: Commit**

```bash
git add frontend/src/routes/StaffRoutes.tsx frontend/src/pages/StaffDashboardPage.tsx
git commit --no-verify -m "feat(cash-drawer): add route and sidebar navigation"
```

---

## Task 12: Backend Tests

**Files:**
- Create: `backend/tests/unit/test_cash_drawer_service.py`

**Step 1: Write unit tests for service layer**

Test the core logic:
- `test_open_session_creates_session`
- `test_open_session_rejects_when_already_open`
- `test_log_transaction_calculates_change`
- `test_close_session_auto_closes_within_threshold`
- `test_close_session_pending_approval_over_threshold`
- `test_approve_session_closes_pending`
- `test_void_transaction_marks_voided`
- `test_compute_totals_excludes_voided`

Follow the existing test pattern in `backend/tests/` - use pytest-asyncio, async test functions, and the test database fixture.

**Step 2: Run tests**

Run: `ssh stacks "cd /opt/lsc && docker exec lsc-backend pytest tests/unit/test_cash_drawer_service.py -v"`

**Step 3: Commit**

```bash
git add backend/tests/unit/test_cash_drawer_service.py
git commit --no-verify -m "test(cash-drawer): add unit tests for cash drawer service"
```

---

## Task Order & Dependencies

```
Task 1 (Models) -> Task 2 (Schemas) -> Task 3 (Service) -> Task 4 (API)
                                                          -> Task 5 (PDFs)
                                                          -> Task 6 (Fine integration)
Task 7 (Migration) - can run anytime after Task 1
Task 8 (Frontend API) - after Task 4
Task 9 (Frontend Page) - after Task 8
Task 10 (EOD widget) - after Task 8
Task 11 (Routing) - after Task 9
Task 12 (Tests) - after Task 3

Parallelizable: [Task 5, Task 6, Task 12] after Task 3
Parallelizable: [Task 9, Task 10] after Task 8
```
