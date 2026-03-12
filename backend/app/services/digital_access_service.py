"""
Digital Access Card Service

Handles the business logic for purchasing digital access cards,
approving orders, issuing cards, and revenue tracking.

Revenue model: $20 fixed price
  - Stripe fee: 3.5% ($0.70)
  - Author share: 50% of net ($9.65)
  - Library share: 50% of net ($9.65)
"""

import logging
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..models.digital_access import (
    DigitalAccessOrder, DigitalAccessCard, IndieEbookCopyLimit,
    OrderStatus, CardStatus
)
from ..models.indie_author import IndieEbook, EbookSubmissionStatus
from ..utils.order_number import generate_order_number

logger = logging.getLogger(__name__)

# Pricing constants
CARD_PRICE = 20.00
STRIPE_FEE_RATE = 0.035  # 3.5%
STRIPE_FEE = round(CARD_PRICE * STRIPE_FEE_RATE, 2)  # $0.70
NET_AMOUNT = CARD_PRICE - STRIPE_FEE  # $19.30
AUTHOR_SHARE = round(NET_AMOUNT / 2, 2)  # $9.65
LIBRARY_SHARE = round(NET_AMOUNT / 2, 2)  # $9.65


class DigitalAccessService:
    """Service for managing digital access card orders and cards."""

    async def create_order(
        self,
        db: AsyncSession,
        user_id: int,
        ebook_id: int
    ) -> DigitalAccessOrder:
        """
        Create a new digital access order for an ebook.

        Validates that the ebook exists, is approved, and the user
        does not already have an active card for it.
        """
        # Verify the ebook exists and is approved
        result = await db.execute(
            select(IndieEbook).where(IndieEbook.id == ebook_id)
        )
        ebook = result.scalar_one_or_none()
        if not ebook:
            raise ValueError("Ebook not found")
        if ebook.submission_status != EbookSubmissionStatus.APPROVED:
            raise ValueError("Ebook is not available for purchase")

        # Check if user already has an active card for this ebook
        existing_card = await db.execute(
            select(DigitalAccessCard).where(
                DigitalAccessCard.user_id == user_id,
                DigitalAccessCard.ebook_id == ebook_id,
                DigitalAccessCard.status == CardStatus.ACTIVE
            )
        )
        if existing_card.scalar_one_or_none():
            raise ValueError("You already have an active access card for this ebook")

        # Generate order number
        order_number = generate_order_number()

        # Create the order
        order = DigitalAccessOrder(
            order_number=order_number,
            user_id=user_id,
            ebook_id=ebook_id,
            amount=CARD_PRICE,
            currency="USD",
            status=OrderStatus.PENDING,
            stripe_fee=STRIPE_FEE,
            author_share=AUTHOR_SHARE,
            library_share=LIBRARY_SHARE,
        )

        db.add(order)
        await db.commit()
        await db.refresh(order)

        logger.info(
            f"Created digital access order {order_number} "
            f"for user {user_id}, ebook {ebook_id}"
        )

        return order

    async def approve_order(
        self,
        db: AsyncSession,
        order_id: int,
        approved_by_id: int
    ) -> DigitalAccessOrder:
        """
        Approve an order and issue a digital access card.

        Transitions order from PENDING to COMPLETED and creates
        a DigitalAccessCard linked to the order.
        """
        # Fetch the order
        result = await db.execute(
            select(DigitalAccessOrder)
            .options(selectinload(DigitalAccessOrder.card))
            .where(DigitalAccessOrder.id == order_id)
        )
        order = result.scalar_one_or_none()
        if not order:
            raise ValueError("Order not found")
        if order.status != OrderStatus.PENDING:
            raise ValueError(
                f"Order cannot be approved: current status is '{order.status.value}'"
            )

        # Update order status
        now = datetime.now(timezone.utc)
        order.status = OrderStatus.COMPLETED
        order.approved_by_id = approved_by_id
        order.approved_at = now

        # Generate card number: CARD-YYYYMMDD-XXXX (reuse date-hex from order number)
        # Order number format: DAC-YYYYMMDD-XXXX -> take everything after "DAC-"
        card_number = f"CARD-{order.order_number[4:]}"

        # Create the digital access card
        card = DigitalAccessCard(
            card_number=card_number,
            order_id=order.id,
            user_id=order.user_id,
            ebook_id=order.ebook_id,
            status=CardStatus.ACTIVE,
        )

        db.add(card)
        await db.commit()

        # Refresh with card relationship loaded
        result = await db.execute(
            select(DigitalAccessOrder)
            .options(selectinload(DigitalAccessOrder.card))
            .where(DigitalAccessOrder.id == order_id)
        )
        order = result.scalar_one_or_none()

        logger.info(
            f"Approved order {order.order_number}, "
            f"issued card {card_number} to user {order.user_id}"
        )

        return order

    async def get_user_orders(
        self,
        db: AsyncSession,
        user_id: int,
        page: int = 1,
        page_size: int = 20
    ) -> tuple[list[DigitalAccessOrder], int]:
        """
        Get paginated orders for a specific user.

        Returns a tuple of (orders, total_count).
        """
        # Count total
        count_result = await db.execute(
            select(func.count(DigitalAccessOrder.id)).where(
                DigitalAccessOrder.user_id == user_id
            )
        )
        total = count_result.scalar() or 0

        # Fetch page
        offset = (page - 1) * page_size
        result = await db.execute(
            select(DigitalAccessOrder)
            .options(selectinload(DigitalAccessOrder.card))
            .where(DigitalAccessOrder.user_id == user_id)
            .order_by(DigitalAccessOrder.created_at.desc())
            .offset(offset)
            .limit(page_size)
        )
        orders = result.scalars().all()

        return list(orders), total

    async def get_order_detail(
        self,
        db: AsyncSession,
        order_id: int,
        user_id: int
    ) -> Optional[DigitalAccessOrder]:
        """
        Get a single order by ID, verifying it belongs to the user.

        Returns None if order not found or does not belong to user.
        """
        result = await db.execute(
            select(DigitalAccessOrder)
            .options(
                selectinload(DigitalAccessOrder.card),
                selectinload(DigitalAccessOrder.ebook),
            )
            .where(
                DigitalAccessOrder.id == order_id,
                DigitalAccessOrder.user_id == user_id,
            )
        )
        return result.scalar_one_or_none()

    async def get_user_cards(
        self,
        db: AsyncSession,
        user_id: int,
        page: int = 1,
        page_size: int = 20
    ) -> tuple[list[DigitalAccessCard], int]:
        """
        Get paginated active cards for a specific user.

        Returns a tuple of (cards, total_count).
        """
        # Count total active cards
        count_result = await db.execute(
            select(func.count(DigitalAccessCard.id)).where(
                DigitalAccessCard.user_id == user_id,
                DigitalAccessCard.status == CardStatus.ACTIVE
            )
        )
        total = count_result.scalar() or 0

        # Fetch page
        offset = (page - 1) * page_size
        result = await db.execute(
            select(DigitalAccessCard)
            .options(
                selectinload(DigitalAccessCard.ebook),
                selectinload(DigitalAccessCard.order),
                selectinload(DigitalAccessCard.user)
            )
            .where(
                DigitalAccessCard.user_id == user_id,
                DigitalAccessCard.status == CardStatus.ACTIVE
            )
            .order_by(DigitalAccessCard.issued_at.desc())
            .offset(offset)
            .limit(page_size)
        )
        cards = result.scalars().all()

        return list(cards), total

    async def get_card_detail(
        self,
        db: AsyncSession,
        card_id: int,
        user_id: int
    ) -> Optional[DigitalAccessCard]:
        """
        Get a single card by ID, verifying it belongs to the user.

        Returns None if card not found or does not belong to user.
        """
        result = await db.execute(
            select(DigitalAccessCard)
            .options(
                selectinload(DigitalAccessCard.ebook),
                selectinload(DigitalAccessCard.order),
            )
            .where(
                DigitalAccessCard.id == card_id,
                DigitalAccessCard.user_id == user_id,
            )
        )
        return result.scalar_one_or_none()

    async def get_all_orders(
        self,
        db: AsyncSession,
        page: int = 1,
        page_size: int = 20,
        status_filter: Optional[str] = None
    ) -> tuple[list[DigitalAccessOrder], int]:
        """
        Get all orders (admin view) with optional status filter.

        Returns a tuple of (orders, total_count).
        """
        # Build base filter
        conditions = []
        if status_filter:
            try:
                status_enum = OrderStatus(status_filter)
                conditions.append(DigitalAccessOrder.status == status_enum)
            except ValueError:
                raise ValueError(f"Invalid status filter: '{status_filter}'")

        # Count total
        count_query = select(func.count(DigitalAccessOrder.id))
        if conditions:
            count_query = count_query.where(*conditions)
        count_result = await db.execute(count_query)
        total = count_result.scalar() or 0

        # Fetch page
        offset = (page - 1) * page_size
        query = (
            select(DigitalAccessOrder)
            .options(
                selectinload(DigitalAccessOrder.user),
                selectinload(DigitalAccessOrder.ebook),
                selectinload(DigitalAccessOrder.card),
            )
            .order_by(DigitalAccessOrder.created_at.desc())
            .offset(offset)
            .limit(page_size)
        )
        if conditions:
            query = query.where(*conditions)

        result = await db.execute(query)
        orders = result.scalars().all()

        return list(orders), total

    async def get_revenue_summary(self, db: AsyncSession) -> dict:
        """
        Aggregate revenue data from completed orders.

        Returns a summary dict with totals for revenue, fees, and shares,
        plus order counts by status.
        """
        # Aggregate completed orders
        completed_result = await db.execute(
            select(
                func.count(DigitalAccessOrder.id).label("completed_count"),
                func.coalesce(func.sum(DigitalAccessOrder.amount), 0.0).label("total_revenue"),
                func.coalesce(func.sum(DigitalAccessOrder.stripe_fee), 0.0).label("stripe_fees"),
                func.coalesce(func.sum(DigitalAccessOrder.author_share), 0.0).label("author_total"),
                func.coalesce(func.sum(DigitalAccessOrder.library_share), 0.0).label("library_total"),
            ).where(DigitalAccessOrder.status == OrderStatus.COMPLETED)
        )
        row = completed_result.one()

        # Count pending orders
        pending_result = await db.execute(
            select(func.count(DigitalAccessOrder.id)).where(
                DigitalAccessOrder.status == OrderStatus.PENDING
            )
        )
        pending_count = pending_result.scalar() or 0

        return {
            "total_revenue": float(row.total_revenue),
            "stripe_fees": float(row.stripe_fees),
            "author_total": float(row.author_total),
            "library_total": float(row.library_total),
            "completed_count": row.completed_count,
            "pending_count": pending_count,
            "currency": "USD",
        }


# Singleton instance
_digital_access_service: Optional[DigitalAccessService] = None


def get_digital_access_service() -> DigitalAccessService:
    """Get or create the singleton DigitalAccessService instance."""
    global _digital_access_service
    if _digital_access_service is None:
        _digital_access_service = DigitalAccessService()
    return _digital_access_service
