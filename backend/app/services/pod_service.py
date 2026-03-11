"""Print-on-Demand order orchestration service."""
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional

from fastapi import Depends
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..core.database import get_db
from ..models.pod_order import PodOrder, PodTitleConfig, PodOrderStatus
from ..models.indie_author import IndieEbook
from .lulu_client import get_lulu_client
from .lulu_errors import LuluError

logger = logging.getLogger(__name__)

MIN_PRICE_MULTIPLIER = 1.4


class PodService:
    """Orchestrates print-on-demand orders."""

    def __init__(self, db: AsyncSession):
        self.db = db

    # ---- Author: title configuration ----

    async def configure_title(self, user_id: int, config) -> PodTitleConfig:
        """Create POD config for a title."""
        tc = PodTitleConfig(
            ebook_id=config.ebook_id,
            author_id=user_id,
            enabled=True,
            list_price_cents=config.list_price_cents,
            binding_type=config.binding_type,
            interior_type=config.interior_type,
            trim_size=config.trim_size,
            paper_type=config.paper_type,
            currency=config.currency,
        )
        self.db.add(tc)
        await self.db.commit()
        await self.db.refresh(tc)
        return tc

    async def update_title_config(self, config_id: int, user_id: int, updates) -> Optional[PodTitleConfig]:
        result = await self.db.execute(
            select(PodTitleConfig).where(PodTitleConfig.id == config_id)
        )
        tc = result.scalar_one_or_none()
        if not tc or tc.author_id != user_id:
            return None
        for field, val in updates.model_dump(exclude_unset=True).items():
            setattr(tc, field, val)
        await self.db.commit()
        await self.db.refresh(tc)
        return tc

    async def upload_cover(self, config_id: int, user_id: int, file) -> Optional[str]:
        result = await self.db.execute(
            select(PodTitleConfig).where(PodTitleConfig.id == config_id)
        )
        tc = result.scalar_one_or_none()
        if not tc or tc.author_id != user_id:
            return None
        # Store cover file (local storage for now)
        from ..core.config import get_settings
        import os
        settings = get_settings()
        upload_dir = os.path.join(settings.storage_local_path, "pod_covers")
        os.makedirs(upload_dir, exist_ok=True)
        path = os.path.join(upload_dir, f"{config_id}_{file.filename}")
        content = await file.read()
        with open(path, "wb") as f:
            f.write(content)
        tc.cover_file_url = path
        await self.db.commit()
        return path

    async def get_cost_estimate(self, config_id: int, user_id: int) -> Optional[dict]:
        result = await self.db.execute(
            select(PodTitleConfig).where(PodTitleConfig.id == config_id)
        )
        tc = result.scalar_one_or_none()
        if not tc or tc.author_id != user_id:
            return None
        if not tc.page_count:
            return {"error": "page_count_required"}
        client = get_lulu_client()
        costs = await client.get_print_job_costs(
            page_count=tc.page_count,
            pod_package_id=f"0600X0900BWSTDCW060UW444MNG",  # 6x9 BW paperback
        )
        print_cost_cents = int(float(costs.get("total_cost_excl_tax", 0)) * 100)
        min_price_cents = int(print_cost_cents * MIN_PRICE_MULTIPLIER)
        return {
            "print_cost_cents": print_cost_cents,
            "suggested_price_cents": min_price_cents + 200,  # +$2 suggested margin
            "min_price_cents": min_price_cents,
            "currency": tc.currency,
        }

    async def create_lulu_printable(self, config_id: int, user_id: int) -> Optional[PodTitleConfig]:
        result = await self.db.execute(
            select(PodTitleConfig).where(PodTitleConfig.id == config_id)
        )
        tc = result.scalar_one_or_none()
        if not tc or tc.author_id != user_id:
            return None
        if not tc.cover_file_url:
            raise ValueError("Cover file required before publishing")
        if not tc.page_count:
            raise ValueError("Page count required before publishing")
        client = get_lulu_client()
        # In production this would create a Lulu printable via their API
        # For now, generate a placeholder ID
        tc.lulu_printable_id = f"lulu_{tc.ebook_id}_{tc.id}"
        tc.enabled = True
        await self.db.commit()
        await self.db.refresh(tc)
        return tc

    async def get_author_titles(self, user_id: int) -> list[PodTitleConfig]:
        result = await self.db.execute(
            select(PodTitleConfig).where(PodTitleConfig.author_id == user_id)
            .order_by(PodTitleConfig.created_at.desc())
        )
        return list(result.scalars().all())

    # ---- Patron: browsing & ordering ----

    async def get_pod_availability(self, ebook_id: int) -> Optional[PodTitleConfig]:
        result = await self.db.execute(
            select(PodTitleConfig).where(
                and_(PodTitleConfig.ebook_id == ebook_id, PodTitleConfig.enabled == True)
            )
        )
        return result.scalar_one_or_none()

    async def get_price_and_shipping(self, config_id: int, address: dict) -> Optional[dict]:
        client = get_lulu_client()
        options = await client.get_shipping_options(
            line_items=[{"printable_id": f"lulu_placeholder", "quantity": 1}],
            shipping_address=address,
        )
        if not options:
            return None
        cheapest = options[0] if isinstance(options, list) else options
        return {
            "shipping_cost_cents": int(float(cheapest.get("total_cost_excl_tax", 5.99)) * 100),
            "estimated_days": cheapest.get("estimated_days", 7),
            "currency": "USD",
        }

    async def create_order(self, user_id: int, ebook_id: int, shipping_address: dict) -> Optional[PodOrder]:
        config = await self.get_pod_availability(ebook_id)
        if not config:
            return None
        order = PodOrder(
            user_id=user_id,
            ebook_id=ebook_id,
            pod_config_id=config.id,
            list_price_cents=config.list_price_cents,
            shipping_address=shipping_address,
            status=PodOrderStatus.PENDING,
        )
        self.db.add(order)
        await self.db.commit()
        await self.db.refresh(order)
        return order

    async def get_patron_orders(self, user_id: int) -> list[PodOrder]:
        result = await self.db.execute(
            select(PodOrder).where(PodOrder.user_id == user_id)
            .order_by(PodOrder.created_at.desc())
        )
        return list(result.scalars().all())

    async def get_order(self, order_id: int) -> Optional[PodOrder]:
        result = await self.db.execute(
            select(PodOrder).where(PodOrder.id == order_id)
        )
        return result.scalar_one_or_none()

    # ---- Admin ----

    async def get_all_orders(
        self, status_filter: Optional[PodOrderStatus] = None, limit: int = 50, offset: int = 0
    ) -> list[PodOrder]:
        q = select(PodOrder)
        if status_filter:
            q = q.where(PodOrder.status == status_filter)
        q = q.order_by(PodOrder.created_at.desc()).offset(offset).limit(limit)
        result = await self.db.execute(q)
        return list(result.scalars().all())

    async def get_revenue_report(self, days: int = 30) -> dict:
        cutoff = datetime.now(timezone.utc) - timedelta(days=days)
        result = await self.db.execute(
            select(
                func.count(PodOrder.id),
                func.coalesce(func.sum(PodOrder.list_price_cents), 0),
                func.coalesce(func.sum(PodOrder.author_royalty_cents), 0),
                func.coalesce(func.sum(PodOrder.library_share_cents), 0),
            ).where(PodOrder.created_at >= cutoff)
        )
        row = result.one()
        return {
            "total_orders": row[0],
            "total_revenue_cents": row[1],
            "total_author_royalties_cents": row[2],
            "total_library_share_cents": row[3],
            "period_days": days,
            "currency": "USD",
        }

    # ---- Webhooks ----

    async def handle_lulu_webhook(self, payload: dict) -> None:
        lulu_id = payload.get("id") or payload.get("order_id")
        if not lulu_id:
            return
        result = await self.db.execute(
            select(PodOrder).where(PodOrder.lulu_order_id == str(lulu_id))
        )
        order = result.scalar_one_or_none()
        if not order:
            logger.warning("Lulu webhook for unknown order: %s", lulu_id)
            return
        status_map = {
            "CREATED": PodOrderStatus.SUBMITTED,
            "PRODUCTION_READY": PodOrderStatus.PRINTING,
            "IN_PRODUCTION": PodOrderStatus.PRINTING,
            "SHIPPED": PodOrderStatus.SHIPPED,
            "DELIVERED": PodOrderStatus.DELIVERED,
            "CANCELLED": PodOrderStatus.CANCELLED,
        }
        new_status = status_map.get(payload.get("status"))
        if new_status:
            order.status = new_status
        if payload.get("tracking_id"):
            order.tracking_number = payload["tracking_id"]
        if payload.get("tracking_url"):
            order.tracking_url = payload["tracking_url"]
        if new_status == PodOrderStatus.SHIPPED:
            order.shipped_at = datetime.now(timezone.utc)
        await self.db.commit()

    async def handle_stripe_webhook(self, event: dict) -> None:
        event_type = event.get("type", "")
        if event_type == "payment_intent.succeeded":
            pi_id = event["data"]["object"]["id"]
            result = await self.db.execute(
                select(PodOrder).where(PodOrder.stripe_payment_intent_id == pi_id)
            )
            order = result.scalar_one_or_none()
            if order and order.status == PodOrderStatus.PENDING:
                order.status = PodOrderStatus.SUBMITTED
                # Submit to Lulu
                try:
                    client = get_lulu_client()
                    lulu_result = await client.create_print_job(
                        line_items=[{
                            "printable_id": order.pod_config.lulu_printable_id
                                if order.pod_config else f"lulu_{order.ebook_id}",
                            "quantity": 1,
                        }],
                        shipping_address=order.shipping_address,
                    )
                    order.lulu_order_id = str(lulu_result.get("id", ""))
                except LuluError as e:
                    logger.error("Lulu submission after payment failed: %s", e)
                    order.status = PodOrderStatus.FAILED
                await self.db.commit()


async def get_pod_service(db: AsyncSession = Depends(get_db)):
    """FastAPI dependency that provides PodService with DB session."""
    return PodService(db)
