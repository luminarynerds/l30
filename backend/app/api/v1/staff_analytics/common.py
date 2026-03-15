"""
Staff Analytics API Endpoints

Provides endpoints for the Staff Analytics Dashboard page (/staff/analytics).
Includes circulation trends, popular items, fine analytics, patron statistics,
and collection usage analytics.

All endpoints require STAFF+ role authentication.
"""

import logging
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import and_, case, distinct, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.catalog import CatalogItem
from ....models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ....models.fine import Fine, FinePaymentHistory, FineStatus, PaymentMethod
from ....models.user import PatronStatus, User, UserRole
from ..auth import get_current_user
from ..dependencies import check_staff_access

logger = logging.getLogger(__name__)




def _parse_date(date_str: str) -> date:
    """Parse YYYY-MM-DD string to date."""
    return datetime.strptime(date_str, "%Y-%m-%d").date()


def _to_datetime(d: date) -> datetime:
    """Convert date to timezone-aware datetime at start of day."""
    return datetime.combine(d, datetime.min.time(), tzinfo=timezone.utc)


def _safe_float(val) -> float:
    """Convert Decimal/None to float safely."""
    if val is None:
        return 0.0
    return float(val)


# =============================================================================
