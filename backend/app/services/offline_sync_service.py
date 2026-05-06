"""Offline sync service -- route preparation, departure, return, batch sync."""

import secrets
from typing import List, Optional

from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.offline_sync import OfflineSyncSession, ProcessedOfflineOp
from ..models.user import User, UserRole, PatronStatus
from ..models.catalog import CatalogItem, ItemStatus
from ..schemas.offline_sync import (
    CachedPatron, CachedItem, PrepareRouteResponse,
    SyncOperation, SyncOperationResult,
)
from app.core.datetime_utils import utc_now


class OfflineSyncService:
    """Service for bookmobile offline sync lifecycle."""

    @staticmethod
    async def prepare_route(db: AsyncSession, branch_id: int) -> PrepareRouteResponse:
        """Build the patron + item cache payload for a branch."""

        # CatalogItem has no branch FK -- fetch available/checked_out items globally.
        # For a real bookmobile deployment, filter by location or a future branch_id column.
        items_result = await db.execute(
            select(CatalogItem).where(
                CatalogItem.status.in_([ItemStatus.available, ItemStatus.checked_out])
            )
        )
        items_rows = items_result.scalars().all()

        cached_items = [
            CachedItem(
                barcode=item.barcode or f"ITEM-{item.id}",
                id=item.id,
                title=item.title or "Unknown",
                author=item.author or "",
                status=item.status.value if hasattr(item.status, "value") else str(item.status),
                branch_id=branch_id,  # no FK on CatalogItem; echo back requested branch
                call_number=item.call_number,
                media_type=item.item_type.value if item.item_type and hasattr(item.item_type, "value") else str(item.item_type or "book"),
            )
            for item in items_rows
        ]

        # All active patrons (small library: <5000)
        patrons_result = await db.execute(
            select(User).where(
                and_(
                    User.role == UserRole.PATRON,
                    User.patron_status == PatronStatus.ACTIVE,
                )
            ).limit(5000)
        )
        patron_rows = patrons_result.scalars().all()

        cached_patrons = [
            CachedPatron(
                barcode=patron.library_card or f"P-{patron.id}",
                id=patron.id,
                name=f"{patron.first_name or ''} {patron.last_name or ''}".strip() or "Unknown",
                photo_url=None,
                status=patron.patron_status.value if hasattr(patron.patron_status, "value") else str(patron.patron_status),
                checkout_count=0,  # no cached count column; server-side count not pre-computed
                checkout_limit=50,
                card_expiry=patron.card_expires_at.isoformat() if patron.card_expires_at else None,
            )
            for patron in patron_rows
        ]

        return PrepareRouteResponse(
            patrons=cached_patrons,
            items=cached_items,
            patron_count=len(cached_patrons),
            item_count=len(cached_items),
            generated_at=utc_now(),
        )

    @staticmethod
    async def depart(
        db: AsyncSession,
        branch_id: int,
        staff_id: int,
        items_cached: int,
        patrons_cached: int,
    ) -> OfflineSyncSession:
        """Create departure session and generate offline token."""

        offline_token = secrets.token_urlsafe(48)

        session = OfflineSyncSession(
            branch_id=branch_id,
            staff_id=staff_id,
            status="departed",
            departed_at=utc_now(),
            items_cached=items_cached,
            patrons_cached=patrons_cached,
            offline_session_token=offline_token,
        )
        db.add(session)
        await db.commit()
        await db.refresh(session)
        return session

    @staticmethod
    async def mark_returned(db: AsyncSession, session_id: int) -> OfflineSyncSession:
        """Mark session as returned."""
        result = await db.execute(
            select(OfflineSyncSession).where(OfflineSyncSession.id == session_id)
        )
        session = result.scalar_one()
        session.status = "returned"
        session.returned_at = utc_now()
        await db.commit()
        await db.refresh(session)
        return session

    @staticmethod
    async def sync_operations(
        db: AsyncSession,
        session_id: int,
        operations: List[SyncOperation],
    ) -> List[SyncOperationResult]:
        """Process queued offline operations with idempotency."""

        results: List[SyncOperationResult] = []

        for op in operations:
            # Idempotency check
            existing_result = await db.execute(
                select(ProcessedOfflineOp).where(
                    ProcessedOfflineOp.client_op_id == op.client_op_id
                )
            )
            existing_row = existing_result.scalar_one_or_none()
            if existing_row:
                results.append(SyncOperationResult(
                    client_op_id=op.client_op_id,
                    status=existing_row.result_status,
                    detail=existing_row.result_detail,
                ))
                continue

            op_status = "synced"
            op_detail = None

            try:
                if op.type == "checkout":
                    # TODO: call CirculationService.checkout when it exposes a barcode-based
                    # static/class method. CirculationService currently uses instance methods
                    # tied to a full request context (loan period, hold queue, etc.).
                    raise NotImplementedError(
                        f"Offline checkout sync not yet wired to CirculationService (item={op.item_barcode})"
                    )
                elif op.type == "checkin":
                    # TODO: same -- wire to CirculationService.checkin_by_barcode when available
                    raise NotImplementedError(
                        f"Offline checkin sync not yet wired to CirculationService (item={op.item_barcode})"
                    )
                elif op.type == "renew":
                    # TODO: wire to CirculationService.renew_by_barcode when available
                    raise NotImplementedError(
                        f"Offline renew sync not yet wired to CirculationService (item={op.item_barcode})"
                    )
            except Exception as e:
                error_msg = str(e)
                if "conflict" in error_msg.lower() or "already" in error_msg.lower():
                    op_status = "conflict"
                else:
                    op_status = "failed"
                op_detail = error_msg[:500]

            processed = ProcessedOfflineOp(
                client_op_id=op.client_op_id,
                session_id=session_id,
                result_status=op_status,
                result_detail=op_detail,
            )
            db.add(processed)
            results.append(SyncOperationResult(
                client_op_id=op.client_op_id,
                status=op_status,
                detail=op_detail,
            ))

        # Update session stats
        session_result = await db.execute(
            select(OfflineSyncSession).where(OfflineSyncSession.id == session_id)
        )
        session = session_result.scalar_one()
        session.operations_queued = len(operations)
        session.operations_synced = sum(1 for r in results if r.status == "synced")
        session.operations_conflicted = sum(1 for r in results if r.status == "conflict")
        session.status = "synced"
        session.synced_at = utc_now()

        await db.commit()
        return results

    @staticmethod
    async def validate_offline_token(
        db: AsyncSession, offline_token: str
    ) -> Optional[OfflineSyncSession]:
        """Validate an offline session token. Returns session if valid and active."""
        result = await db.execute(
            select(OfflineSyncSession).where(
                and_(
                    OfflineSyncSession.offline_session_token == offline_token,
                    OfflineSyncSession.status.in_(["departed", "returned"]),
                )
            )
        )
        return result.scalar_one_or_none()
