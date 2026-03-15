"""Outreach Program Tracking API module.

Manages school/organization partnerships, visits, deposits,
institutional cards, and bulk checkouts.

Module structure:
- common.py              - Shared helpers and dependencies
- partners.py            - Partner and contact management
- deposits.py            - Deposit collection, refund, application
- visits.py              - Visit scheduling, completion, cancellation
- institutional_cards.py - Institutional card and checkout management
- bulk_operations.py     - Bulk checkout operations
- reporting.py           - Dashboard, statistics, reports
"""

from fastapi import APIRouter

from .partners import router as partners_router
from .deposits import router as deposits_router
from .visits import router as visits_router
from .institutional_cards import router as institutional_cards_router
from .bulk_operations import router as bulk_operations_router
from .reporting import router as reporting_router

router = APIRouter(prefix="/outreach", tags=["outreach"])

router.include_router(partners_router)
router.include_router(deposits_router)
router.include_router(visits_router)
router.include_router(institutional_cards_router)
router.include_router(bulk_operations_router)
router.include_router(reporting_router)

__all__ = ["router"]
