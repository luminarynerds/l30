"""Print-on-Demand order orchestration service."""
import logging
from typing import Optional

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..models.pod_order import PodOrder, PodTitleConfig, PodOrderStatus
from ..models.indie_author import IndieEbook
from .lulu_client import get_lulu_client
from .lulu_errors import LuluError

logger = logging.getLogger(__name__)

# Minimum price multiplier over cost
MIN_PRICE_MULTIPLIER = 1.4


class PodService:
    """Orchestrates print-on-demand orders."""

    async def get_title_config(self, ebook_id: int, db: AsyncSession) -> Optional[PodTitleConfig]:
        result = await db.execute(
            select(PodTitleConfig).where(PodTitleConfig.ebook_id == ebook_id)
        )
        return result.scalar_one_or_none()

    async def create_or_update_config(
        self, ebook_id: int, author_id: int, data: dict, db: AsyncSession
    ) -> PodTitleConfig:
        config = await self.get_title_config(ebook_id, db)
        if config:
            if config.author_id != author_id:
                raise ValueError("Not your ebook")
            for key, val in data.items():
                if hasattr(config, key):
                    setattr(config, key, val)
        else:
            config = PodTitleConfig(
                ebook_id=ebook_id,
                author_id=author_id,
                enabled=True,
                **data,
            )
            db.add(config)
        await db.commit()
        await db.refresh(config)
        return config

    async def create_order(
        self, user_id: int, ebook_id: int, shipping_address: dict, db: AsyncSession
    ) -> PodOrder:
        config = await self.get_title_config(ebook_id, db)
        if not config or not config.enabled:
            raise ValueError("Print-on-demand not available for this title")

        order = PodOrder(
            user_id=user_id,
            ebook_id=ebook_id,
            pod_config_id=config.id,
            list_price=config.list_price,
            shipping_address=shipping_address,
            status=PodOrderStatus.PENDING,
        )
        db.add(order)
        await db.commit()
        await db.refresh(order)
        return order

    async def submit_to_lulu(self, order_id: int, db: AsyncSession) -> PodOrder:
        result = await db.execute(
            select(PodOrder)
            .options(selectinload(PodOrder.pod_config))
            .where(PodOrder.id == order_id)
        )
        order = result.scalar_one_or_none()
        if not order:
            raise ValueError("Order not found")

        client = get_lulu_client()
        try:
            lulu_result = await client.create_print_job(
                line_items=[{
                    "printable_id": order.pod_config.lulu_printable_id,
                    "quantity": 1,
                }],
                shipping_address=order.shipping_address,
            )
            order.lulu_order_id = str(lulu_result.get("id", ""))
            order.print_cost = lulu_result.get("costs", {}).get("total_cost_excl_tax")
            order.status = PodOrderStatus.SUBMITTED
        except LuluError as e:
            order.status = PodOrderStatus.FAILED
            logger.error("Lulu submission failed for order %d: %s", order_id, e)

        await db.commit()
        await db.refresh(order)
        return order

    async def get_user_orders(
        self, user_id: int, db: AsyncSession, page: int = 1, per_page: int = 20
    ) -> tuple[list[PodOrder], int]:
        count_result = await db.execute(
            select(func.count(PodOrder.id)).where(PodOrder.user_id == user_id)
        )
        total = count_result.scalar() or 0

        result = await db.execute(
            select(PodOrder)
            .where(PodOrder.user_id == user_id)
            .order_by(PodOrder.created_at.desc())
            .offset((page - 1) * per_page)
            .limit(per_page)
        )
        return list(result.scalars().all()), total


_service: PodService | None = None


def get_pod_service() -> PodService:
    global _service
    if _service is None:
        _service = PodService()
    return _service
