"""
RFID Reader Simulator for Testing.

Simulates RFID reader hardware for development and testing purposes.
Provides endpoints to simulate tag reads, security alerts, and reader status changes.
"""

import asyncio
import logging
import random
import secrets
import string
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.rfid import (
    RFIDReader, RFIDReaderStatus, RFIDReaderType, RFIDProtocol,
    RFIDTag, RFIDSession, RFIDSessionType,
)
from ..models.inventory import ItemCopy
from .rfid_websocket import (
    rfid_ws_manager,
    create_scan_event,
    create_security_alert_event,
    create_reader_status_event,
)
from . import rfid_service

logger = logging.getLogger(__name__)


def utc_now() -> datetime:
    """Get current UTC time as timezone-aware datetime."""
    return datetime.now(timezone.utc)


def generate_tag_id() -> str:
    """Generate a random RFID tag ID (24 hex characters)."""
    return secrets.token_hex(12).upper()


def generate_signal_strength() -> float:
    """Generate a realistic signal strength value (-70 to -20 dBm)."""
    return round(random.uniform(-70, -20), 1)


class RFIDSimulator:
    """
    Simulates RFID reader behavior for testing without physical hardware.

    Features:
    - Simulate individual tag reads
    - Simulate batch scans (stack of items)
    - Simulate security gate triggers
    - Simulate reader status changes (online/offline/error)
    - Auto-scan mode for continuous simulation
    """

    def __init__(self):
        self._auto_scan_tasks: dict[int, asyncio.Task] = {}
        self._running = False

    async def create_simulated_reader(
        self,
        db: AsyncSession,
        name: str = "Test Reader",
        reader_type: RFIDReaderType = RFIDReaderType.CIRCULATION_STATION,
        location: str = "Test Location",
    ) -> RFIDReader:
        """Create a simulated reader for testing."""
        serial_number = f"SIM-{secrets.token_hex(6).upper()}"

        reader = RFIDReader(
            name=name,
            serial_number=serial_number,
            location=location,
            reader_type=reader_type,
            protocol=RFIDProtocol.REST_API,
            status=RFIDReaderStatus.ONLINE,
            config_metadata={
                "simulated": True,
                "created_at": utc_now().isoformat(),
            },
        )
        db.add(reader)
        await db.flush()

        logger.info(f"Created simulated reader: {reader.name} (ID: {reader.id})")
        return reader

    async def simulate_tag_read(
        self,
        db: AsyncSession,
        session_id: int,
        tag_id: Optional[str] = None,
        signal_strength: Optional[float] = None,
        found_at_location: Optional[str] = None,
    ) -> dict:
        """
        Simulate a single tag being read.

        Args:
            session_id: Active RFID session to record scan in
            tag_id: Specific tag ID to simulate (generates random if None)
            signal_strength: Signal strength in dBm (randomizes if None)
            found_at_location: Location where tag was found
        """
        if not tag_id:
            tag_id = generate_tag_id()
        if signal_strength is None:
            signal_strength = generate_signal_strength()

        # Get session to find target location
        session_result = await db.execute(
            select(RFIDSession).where(RFIDSession.id == session_id)
        )
        session = session_result.scalar_one_or_none()
        if not session:
            raise ValueError(f"Session {session_id} not found")

        if not found_at_location and session.target_location:
            found_at_location = session.target_location

        # Record the scan
        scan = await rfid_service.record_scan(
            db=db,
            session_id=session_id,
            tag_id=tag_id,
            signal_strength=signal_strength,
            antenna_id=1,
            found_at_location=found_at_location,
        )

        # Broadcast via WebSocket
        event = create_scan_event(
            session_id=session_id,
            tag_id=tag_id,
            item_barcode=scan.item_barcode,
            item_title=scan.item_title,
            is_registered=scan.rfid_tag_id is not None,
            is_misplaced=scan.is_misplaced or False,
            expected_location=scan.expected_location,
            found_at_location=found_at_location,
            signal_strength=signal_strength,
        )
        await rfid_ws_manager.broadcast_scan(event)

        return {
            "scan_id": scan.id,
            "tag_id": tag_id,
            "item_barcode": scan.item_barcode,
            "item_title": scan.item_title,
            "is_registered": scan.rfid_tag_id is not None,
            "signal_strength": signal_strength,
        }

    async def simulate_batch_read(
        self,
        db: AsyncSession,
        session_id: int,
        count: int = 5,
        include_registered: bool = True,
        include_unregistered: bool = True,
        delay_ms: int = 200,
    ) -> list[dict]:
        """
        Simulate multiple tags being read (stack of items on reader pad).

        Args:
            session_id: Active RFID session
            count: Number of tags to simulate
            include_registered: Include tags that exist in database
            include_unregistered: Include random unregistered tags
            delay_ms: Delay between reads in milliseconds
        """
        results = []
        tags_to_read = []

        if include_registered:
            # Get some registered tags
            tag_result = await db.execute(
                select(RFIDTag)
                .where(RFIDTag.is_active == True)
                .limit(count)
            )
            registered_tags = tag_result.scalars().all()
            tags_to_read.extend([tag.tag_id for tag in registered_tags])

        if include_unregistered and len(tags_to_read) < count:
            # Generate random tags to fill the rest
            remaining = count - len(tags_to_read)
            for _ in range(remaining):
                tags_to_read.append(generate_tag_id())

        # Shuffle and limit
        random.shuffle(tags_to_read)
        tags_to_read = tags_to_read[:count]

        for tag_id in tags_to_read:
            result = await self.simulate_tag_read(db, session_id, tag_id=tag_id)
            results.append(result)

            if delay_ms > 0:
                await asyncio.sleep(delay_ms / 1000)

        return results

    async def simulate_security_alert(
        self,
        db: AsyncSession,
        reader_id: int,
        tag_id: Optional[str] = None,
        use_registered_tag: bool = True,
    ) -> dict:
        """
        Simulate a security gate alert (item passing through with security bit on).

        Args:
            reader_id: Security gate reader ID
            tag_id: Specific tag to trigger alert for
            use_registered_tag: If True and tag_id is None, use a random registered tag
        """
        if not tag_id and use_registered_tag:
            # Get a random registered tag with security bit enabled
            tag_result = await db.execute(
                select(RFIDTag)
                .where(RFIDTag.is_active == True, RFIDTag.security_bit == True)
                .limit(10)
            )
            tags = tag_result.scalars().all()
            if tags:
                tag_id = random.choice(tags).tag_id

        if not tag_id:
            tag_id = generate_tag_id()

        # Create security alert
        alert = await rfid_service.handle_security_alert(
            db=db,
            reader_id=reader_id,
            tag_id=tag_id,
            signal_strength=generate_signal_strength(),
        )

        # Get reader for broadcast
        reader = await rfid_service.get_reader(db, reader_id)

        # Broadcast via WebSocket
        event = create_security_alert_event(
            alert_id=alert.id,
            reader_id=reader_id,
            alert_type=alert.alert_type.value,
            reader_name=reader.name,
            reader_location=reader.location,
            tag_id=tag_id,
            item_barcode=alert.item_barcode,
            item_title=alert.item_title,
        )
        await rfid_ws_manager.broadcast_security_alert(event)

        logger.info(f"Simulated security alert: {alert.alert_type.value} at {reader.name}")

        return {
            "alert_id": alert.id,
            "alert_type": alert.alert_type.value,
            "tag_id": tag_id,
            "item_barcode": alert.item_barcode,
            "item_title": alert.item_title,
        }

    async def simulate_reader_status_change(
        self,
        db: AsyncSession,
        reader_id: int,
        status: RFIDReaderStatus,
        error_message: Optional[str] = None,
    ) -> dict:
        """
        Simulate a reader status change (online, offline, error).

        Args:
            reader_id: Reader to update
            status: New status
            error_message: Optional error message for error status
        """
        reader = await rfid_service.update_reader_heartbeat(
            db=db,
            reader_id=reader_id,
            status=status,
            error=error_message,
        )

        # Broadcast via WebSocket
        event = create_reader_status_event(
            reader_id=reader_id,
            reader_name=reader.name,
            status=status.value,
            last_error=error_message,
        )
        await rfid_ws_manager.broadcast_reader_status(event)

        logger.info(f"Reader {reader.name} status changed to {status.value}")

        return {
            "reader_id": reader_id,
            "reader_name": reader.name,
            "status": status.value,
            "last_error": error_message,
        }

    async def start_auto_scan(
        self,
        db: AsyncSession,
        session_id: int,
        interval_ms: int = 1000,
        include_registered: bool = True,
        include_unregistered: bool = False,
    ):
        """
        Start automatic continuous scanning simulation.

        Args:
            session_id: Session to record scans in
            interval_ms: Time between scans in milliseconds
            include_registered: Include registered tags
            include_unregistered: Include random unregistered tags
        """
        if session_id in self._auto_scan_tasks:
            raise ValueError(f"Auto-scan already running for session {session_id}")

        async def _auto_scan_loop():
            try:
                while True:
                    tag_id = None
                    if include_registered:
                        # Try to get a registered tag
                        tag_result = await db.execute(
                            select(RFIDTag)
                            .where(RFIDTag.is_active == True)
                            .limit(50)
                        )
                        tags = tag_result.scalars().all()
                        if tags:
                            tag_id = random.choice(tags).tag_id

                    if not tag_id and include_unregistered:
                        tag_id = generate_tag_id()

                    if tag_id:
                        await self.simulate_tag_read(db, session_id, tag_id=tag_id)

                    await asyncio.sleep(interval_ms / 1000)
            except asyncio.CancelledError:
                logger.info(f"Auto-scan stopped for session {session_id}")
            except Exception as e:
                logger.error(f"Auto-scan error for session {session_id}: {e}")

        task = asyncio.create_task(_auto_scan_loop())
        self._auto_scan_tasks[session_id] = task
        logger.info(f"Started auto-scan for session {session_id}")

    async def stop_auto_scan(self, session_id: int):
        """Stop automatic scanning for a session."""
        if session_id in self._auto_scan_tasks:
            self._auto_scan_tasks[session_id].cancel()
            try:
                await self._auto_scan_tasks[session_id]
            except asyncio.CancelledError:
                pass
            del self._auto_scan_tasks[session_id]
            logger.info(f"Stopped auto-scan for session {session_id}")

    async def stop_all_auto_scans(self):
        """Stop all automatic scanning tasks."""
        for session_id in list(self._auto_scan_tasks.keys()):
            await self.stop_auto_scan(session_id)

    async def create_test_tags(
        self,
        db: AsyncSession,
        reader_id: int,
        user_id: int,
        count: int = 10,
    ) -> list[RFIDTag]:
        """
        Create test RFID tags linked to existing items in the database.

        Args:
            reader_id: Reader that "programmed" the tags
            user_id: User who "programmed" the tags
            count: Number of tags to create
        """
        from ..models.user import User

        # Get user
        user_result = await db.execute(select(User).where(User.id == user_id))
        user = user_result.scalar_one_or_none()
        if not user:
            raise ValueError(f"User {user_id} not found")

        # Get items without RFID tags
        subquery = select(RFIDTag.item_barcode).where(RFIDTag.is_active == True)
        items_result = await db.execute(
            select(ItemCopy)
            .where(~ItemCopy.barcode.in_(subquery))
            .limit(count)
        )
        items = items_result.scalars().all()

        created_tags = []
        for item in items:
            result = await rfid_service.program_tag(
                db=db,
                item_barcode=item.barcode,
                reader_id=reader_id,
                user=user,
                tag_type="ISO 15693 (Simulated)",
            )
            created_tags.append(result["tag"])

        logger.info(f"Created {len(created_tags)} test RFID tags")
        return created_tags

    def get_auto_scan_status(self) -> dict:
        """Get status of all auto-scan tasks."""
        return {
            "active_sessions": list(self._auto_scan_tasks.keys()),
            "count": len(self._auto_scan_tasks),
        }


# Global simulator instance
rfid_simulator = RFIDSimulator()
