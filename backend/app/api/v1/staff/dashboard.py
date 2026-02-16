"""
Library Operations Dashboard API endpoints for staff.
Real-time circulation metrics, overdue management, and operational alerts.
"""
from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
import json
import logging

from app.core.database import get_db
from app.api.v1.dependencies import require_staff
from app.models.user import User
from app.services.dashboard_service import DashboardMetricsService
from app.services.dashboard_websocket import dashboard_ws_manager
from app.schemas.dashboard import (
    DashboardMetricsResponse,
    CirculationSnapshot,
    OverdueItemsResponse,
    PopularItemsResponse,
    ThemeVelocityResponse,
    HoldQueueStatus,
    SystemAlertsResponse,
    CollectionHealthResponse,
    QuickActionRequest,
    QuickActionResponse,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/staff/dashboard", tags=["dashboard"])


@router.get("/metrics", response_model=DashboardMetricsResponse)
async def get_dashboard_metrics(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> DashboardMetricsResponse:
    """Get complete dashboard metrics snapshot."""
    try:
        service = DashboardMetricsService(db)
        metrics = await service.get_complete_metrics()
        return metrics
    except Exception as e:
        logger.error(f"Error fetching dashboard metrics: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch dashboard metrics")


@router.get("/circulation", response_model=CirculationSnapshot)
async def get_circulation_snapshot(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> CirculationSnapshot:
    """Get current circulation snapshot (active/returned/overdue counts)."""
    try:
        service = DashboardMetricsService(db)
        snapshot = await service.get_circulation_snapshot()
        return snapshot
    except Exception as e:
        logger.error(f"Error fetching circulation snapshot: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch circulation data")


@router.get("/overdue", response_model=OverdueItemsResponse)
async def get_overdue_items(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> OverdueItemsResponse:
    """Get paginated overdue items with patron details."""
    try:
        service = DashboardMetricsService(db)
        items = await service.get_overdue_items(skip=skip, limit=limit)
        return items
    except Exception as e:
        logger.error(f"Error fetching overdue items: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch overdue items")


@router.get("/holds-queue", response_model=HoldQueueStatus)
async def get_holds_queue_status(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> HoldQueueStatus:
    """Get hold queue analytics and status."""
    try:
        service = DashboardMetricsService(db)
        queue = await service.get_holds_queue_status()
        return queue
    except Exception as e:
        logger.error(f"Error fetching holds queue: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch holds queue")


@router.get("/popular-items", response_model=PopularItemsResponse)
async def get_popular_items(
    days: int = Query(90, ge=1, le=365),
    limit: int = Query(20, ge=1, le=100),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> PopularItemsResponse:
    """Get most popular items by checkout count."""
    try:
        service = DashboardMetricsService(db)
        items = await service.get_popular_items(days=days, limit=limit)
        return items
    except Exception as e:
        logger.error(f"Error fetching popular items: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch popular items")


@router.get("/theme-velocity", response_model=ThemeVelocityResponse)
async def get_theme_velocity(
    days: int = Query(90, ge=1, le=365),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> ThemeVelocityResponse:
    """Get circulation velocity metrics by theme/genre."""
    try:
        service = DashboardMetricsService(db)
        velocity = await service.get_theme_velocity(days=days)
        return velocity
    except Exception as e:
        logger.error(f"Error fetching theme velocity: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch theme velocity")


@router.get("/collection-health", response_model=CollectionHealthResponse)
async def get_collection_health(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> CollectionHealthResponse:
    """Get overall collection health score (0-100) with component breakdown."""
    try:
        service = DashboardMetricsService(db)
        health = await service.calculate_collection_health()
        return health
    except Exception as e:
        logger.error(f"Error calculating collection health: {e}")
        raise HTTPException(status_code=500, detail="Failed to calculate collection health")


@router.get("/alerts", response_model=SystemAlertsResponse)
async def get_system_alerts(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> SystemAlertsResponse:
    """Get operational alerts sorted by severity."""
    try:
        service = DashboardMetricsService(db)
        alerts = await service.get_system_alerts()
        return alerts
    except Exception as e:
        logger.error(f"Error fetching alerts: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch alerts")


@router.post("/quick-actions", response_model=QuickActionResponse)
async def execute_quick_action(
    action: QuickActionRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
) -> QuickActionResponse:
    """Execute quick dashboard actions (mark returned, send notice, waive fine)."""
    try:
        service = DashboardMetricsService(db)
        result = await service.execute_quick_action(action, staff_user.id)

        # Broadcast WebSocket update to all connected clients
        if result.success:
            await dashboard_ws_manager.broadcast_update(
                update_type=action.action_type,
                data={"action": action.action_type, "target_id": action.target_id},
                category="action"
            )

        return result
    except Exception as e:
        logger.error(f"Error executing quick action: {e}")
        raise HTTPException(status_code=500, detail="Failed to execute action")


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, db: AsyncSession = Depends(get_db)):
    """WebSocket endpoint for real-time dashboard updates."""
    connection_id = await dashboard_ws_manager.connect(websocket)

    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)

            # Handle ping/pong for connection keep-alive
            if message.get("type") == "ping":
                await websocket.send_json({"type": "pong"})
                continue

            # Log received messages for debugging
            logger.debug(f"WebSocket message: {message}")

    except WebSocketDisconnect:
        await dashboard_ws_manager.disconnect(connection_id)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        await dashboard_ws_manager.disconnect(connection_id)
