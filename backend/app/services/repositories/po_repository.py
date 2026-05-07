# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Purchase Order Repository - Data access layer for PO operations

Handles all database queries related to:
- Purchase orders (CRUD, filtering, counting)
- Purchase order items
- Fund validation and updates
- PO status transitions
"""

from decimal import Decimal
from typing import Optional, List, Tuple

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...models.acquisition import Fund, FundStatus, PurchaseOrder, PurchaseOrderItem, PurchaseOrderStatus
from ...models.catalog import CatalogItem
from ...models.inventory import AcquisitionSource, ItemCondition, ItemCopy


class PORepository:
    """Repository for Purchase Order data access operations."""

    @staticmethod
    async def get_purchase_order_by_id(
        db: AsyncSession,
        po_id: int,
        with_items: bool = False,
        with_relationships: bool = False,
    ) -> Optional[PurchaseOrder]:
        """
        Get a purchase order by ID.

        Args:
            db: Database session
            po_id: Purchase order ID
            with_items: If True, load items relationship
            with_relationships: If True, load vendor, fund, created_by, approved_by

        Returns:
            PurchaseOrder or None
        """
        options = []
        if with_items:
            options.append(selectinload(PurchaseOrder.items))
        if with_relationships:
            options.extend([
                selectinload(PurchaseOrder.vendor),
                selectinload(PurchaseOrder.fund),
                selectinload(PurchaseOrder.created_by),
                selectinload(PurchaseOrder.approved_by),
            ])

        query = select(PurchaseOrder).where(PurchaseOrder.id == po_id)
        if options:
            query = query.options(*options)

        result = await db.execute(query)
        return result.scalar_one_or_none()

    @staticmethod
    async def list_purchase_orders(
        db: AsyncSession,
        status: Optional[PurchaseOrderStatus] = None,
        vendor_id: Optional[int] = None,
        fund_id: Optional[int] = None,
        page: int = 1,
        per_page: int = 20,
    ) -> Tuple[List[PurchaseOrder], int]:
        """
        List purchase orders with filters and pagination.

        Args:
            db: Database session
            status: Filter by PO status
            vendor_id: Filter by vendor ID
            fund_id: Filter by fund ID
            page: Page number (1-indexed)
            per_page: Items per page

        Returns:
            Tuple of (purchase_orders, total_count)
        """
        query = select(PurchaseOrder).options(
            selectinload(PurchaseOrder.vendor),
            selectinload(PurchaseOrder.fund),
            selectinload(PurchaseOrder.items),
        )
        count_query = select(func.count(PurchaseOrder.id))

        filters = []
        if status:
            filters.append(PurchaseOrder.status == status)
        if vendor_id:
            filters.append(PurchaseOrder.vendor_id == vendor_id)
        if fund_id:
            filters.append(PurchaseOrder.fund_id == fund_id)

        if filters:
            from sqlalchemy import and_
            combined_filter = and_(*filters)
            query = query.where(combined_filter)
            count_query = count_query.where(combined_filter)

        total_result = await db.execute(count_query)
        total = total_result.scalar() or 0

        offset = (page - 1) * per_page
        query = query.offset(offset).limit(per_page).order_by(PurchaseOrder.created_at.desc())

        result = await db.execute(query)
        orders = result.scalars().all()

        return orders, total

    @staticmethod
    async def get_fund_by_id(db: AsyncSession, fund_id: int) -> Optional[Fund]:
        """Get fund by ID."""
        result = await db.execute(select(Fund).where(Fund.id == fund_id))
        return result.scalar_one_or_none()

    @staticmethod
    async def get_po_count(db: AsyncSession) -> int:
        """Get total count of purchase orders."""
        result = await db.execute(select(func.count(PurchaseOrder.id)))
        return result.scalar() or 0

    @staticmethod
    async def get_po_item_by_id(
        db: AsyncSession,
        item_id: int,
        po_id: int,
    ) -> Optional[PurchaseOrderItem]:
        """Get a specific PO item."""
        result = await db.execute(
            select(PurchaseOrderItem).where(
                PurchaseOrderItem.id == item_id,
                PurchaseOrderItem.purchase_order_id == po_id,
            )
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def get_po_items_by_po_id(
        db: AsyncSession,
        po_id: int,
    ) -> List[PurchaseOrderItem]:
        """Get all items for a purchase order."""
        result = await db.execute(
            select(PurchaseOrderItem).where(PurchaseOrderItem.purchase_order_id == po_id)
        )
        return result.scalars().all()

    @staticmethod
    async def get_catalog_item_by_id(db: AsyncSession, item_id: int) -> Optional[CatalogItem]:
        """Get catalog item by ID."""
        result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
        return result.scalar_one_or_none()

    @staticmethod
    async def get_item_copy_count_for_catalog(
        db: AsyncSession,
        catalog_item_id: int,
    ) -> int:
        """Get count of item copies for a catalog item."""
        result = await db.execute(
            select(func.count(ItemCopy.id)).where(ItemCopy.catalog_item_id == catalog_item_id)
        )
        return result.scalar() or 0

    @staticmethod
    async def create_catalog_item(
        db: AsyncSession,
        title: str,
        author: Optional[str] = None,
        isbn: Optional[str] = None,
    ) -> CatalogItem:
        """
        Create a new catalog item.

        Args:
            db: Database session
            title: Book title
            author: Book author
            isbn: ISBN

        Returns:
            Created CatalogItem
        """
        item = CatalogItem(
            title=title,
            author=author,
            isbn=isbn,
        )
        db.add(item)
        await db.flush()
        return item

    @staticmethod
    async def create_item_copy(
        db: AsyncSession,
        catalog_item_id: int,
        barcode: str,
        copy_number: int,
        condition: ItemCondition,
        acquisition_source: AcquisitionSource,
        purchase_order_item_id: Optional[int] = None,
        replacement_cost: Optional[Decimal] = None,
    ) -> ItemCopy:
        """
        Create a new item copy.

        Args:
            db: Database session
            catalog_item_id: Parent catalog item ID
            barcode: Unique barcode
            copy_number: Copy number
            condition: Item condition
            acquisition_source: Source of acquisition
            purchase_order_item_id: Related PO item ID
            replacement_cost: Replacement cost

        Returns:
            Created ItemCopy
        """
        item_copy = ItemCopy(
            catalog_item_id=catalog_item_id,
            barcode=barcode,
            copy_number=copy_number,
            condition=condition,
            acquisition_source=acquisition_source,
            purchase_order_item_id=purchase_order_item_id,
            replacement_cost=replacement_cost,
        )
        db.add(item_copy)
        await db.flush()
        return item_copy
