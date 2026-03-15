"""
Integration hooks for dashboard cache invalidation.
Called from circulation events to maintain cache consistency.
"""
import logging
from typing import Optional

logger = logging.getLogger(__name__)


async def on_checkout_created(checkout_id: int) -> None:
    """Called when a checkout is created."""
    try:
        from .dashboard_cache import invalidate_on_checkout
        from .services.dashboard_websocket import dashboard_ws_manager

        await invalidate_on_checkout(checkout_id)
        await dashboard_ws_manager.broadcast_update(
            update_type="checkout_created",
            data={"checkout_id": checkout_id},
            category="circulation",
        )
        logger.debug("Dashboard cache invalidated for checkout %s", checkout_id)
    except Exception as e:
        logger.warning("Failed to invalidate dashboard on checkout: %s", e)


async def on_item_returned(checkout_id: int) -> None:
    """Called when an item is returned."""
    try:
        from .dashboard_cache import invalidate_on_return
        from .services.dashboard_websocket import dashboard_ws_manager

        await invalidate_on_return(checkout_id)
        await dashboard_ws_manager.broadcast_update(
            update_type="item_returned",
            data={"checkout_id": checkout_id},
            category="circulation",
        )
        logger.debug("Dashboard cache invalidated for return %s", checkout_id)
    except Exception as e:
        logger.warning("Failed to invalidate dashboard on return: %s", e)


async def on_hold_created(hold_id: int) -> None:
    """Called when a hold is created."""
    try:
        from .dashboard_cache import invalidate_on_hold_event
        from .services.dashboard_websocket import dashboard_ws_manager

        await invalidate_on_hold_event(hold_id)
        await dashboard_ws_manager.broadcast_update(
            update_type="hold_created",
            data={"hold_id": hold_id},
            category="holds",
        )
        logger.debug("Dashboard cache invalidated for hold %s", hold_id)
    except Exception as e:
        logger.warning("Failed to invalidate dashboard on hold: %s", e)


async def on_fine_created(fine_id: int) -> None:
    """Called when a fine is created."""
    try:
        from .dashboard_cache import invalidate_on_fine_event
        from .services.dashboard_websocket import dashboard_ws_manager

        await invalidate_on_fine_event(fine_id)
        await dashboard_ws_manager.broadcast_update(
            update_type="fine_created",
            data={"fine_id": fine_id},
            category="fines",
        )
        logger.debug("Dashboard cache invalidated for fine %s", fine_id)
    except Exception as e:
        logger.warning("Failed to invalidate dashboard on fine: %s", e)
