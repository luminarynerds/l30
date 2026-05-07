# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Security Integration Service

Orchestrates integration with building security systems:
- Camera recording and live feeds
- Door lock/unlock control
- Alarm system activation
- Emergency lighting
- PA system announcements
- HVAC emergency controls
- Visitor management lockout
"""

import logging
import asyncio
from datetime import datetime, timezone
from typing import Dict, List, Optional, Any

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.panic_alert import PanicAlert, AlertType
from ..models.security_integration import (
    SecuritySystem, SystemType, IntegrationStatus,
    CameraSystem, CameraRecording,
    DoorLock, DoorLockEvent,
    AlarmSystemIntegration,
    EmergencyLight,
    PASystem,
    HVACControl,
    VisitorManagement,
    SecuritySystemLog,
    SecurityIntegrationLog,
)

logger = logging.getLogger(__name__)


class SecurityIntegrationService:
    """Service for managing building security system integrations."""

    def __init__(self, db: AsyncSession):
        self.db = db

    # =====================================================================
    # CAMERA SYSTEM INTEGRATION
    # =====================================================================

    async def activate_camera_recording(
        self,
        panic_alert: PanicAlert,
        camera_ids: Optional[List[int]] = None,
    ) -> List[SecurityIntegrationLog]:
        """Activate camera recording on panic alert."""
        logs = []

        # Get cameras to activate
        if camera_ids:
            result = await self.db.execute(
                select(CameraSystem).where(CameraSystem.id.in_(camera_ids))
            )
            cameras = result.scalars().all()
        else:
            # Get all cameras with auto_record enabled
            result = await self.db.execute(
                select(CameraSystem).where(CameraSystem.auto_record_on_alert == True)
            )
            cameras = result.scalars().all()

        for camera in cameras:
            log = await self._activate_camera(panic_alert, camera)
            logs.append(log)

        return logs

    async def _activate_camera(
        self,
        panic_alert: PanicAlert,
        camera: CameraSystem,
    ) -> SecurityIntegrationLog:
        """Activate a single camera."""
        try:
            # Create recording record
            recording = CameraRecording(
                camera_system_id=camera.id,
                recording_id=f"REC-{panic_alert.alert_number}",
                panic_alert_id=panic_alert.id,
                started_at=datetime.now(timezone.utc),
            )
            self.db.add(recording)
            await self.db.flush()

            # Call camera API to start recording
            await self._call_camera_api(camera, "start_recording", recording.recording_id)

            # Log success
            log = SecurityIntegrationLog(
                panic_alert_id=panic_alert.id,
                security_system_id=camera.security_system_id,
                action_type="activate_camera_recording",
                status="success",
                response_data={"recording_id": recording.recording_id, "camera_id": camera.camera_id},
            )
            self.db.add(log)

            logger.info(f"Camera {camera.camera_id} recording activated for alert {panic_alert.alert_number}")
            return log

        except Exception as e:
            logger.error(f"Failed to activate camera {camera.camera_id}: {str(e)}")
            log = SecurityIntegrationLog(
                panic_alert_id=panic_alert.id,
                security_system_id=camera.security_system_id,
                action_type="activate_camera_recording",
                status="failed",
                error_message=str(e),
                retry_count=0,
            )
            self.db.add(log)
            return log

    async def get_camera_feeds(self, alert_id: int) -> List[Dict[str, Any]]:
        """Get active camera feeds for an alert."""
        result = await self.db.execute(
            select(CameraRecording)
            .where(CameraRecording.panic_alert_id == alert_id)
            .order_by(CameraRecording.started_at.desc())
        )
        recordings = result.scalars().all()

        feeds = []
        for recording in recordings:
            feed = {
                "recording_id": recording.recording_id,
                "camera_id": recording.camera_system.camera_id,
                "camera_name": recording.camera_system.camera_name,
                "stream_url": recording.camera_system.stream_url,
                "started_at": recording.started_at.isoformat(),
            }
            feeds.append(feed)

        return feeds

    # =====================================================================
    # DOOR LOCK CONTROL
    # =====================================================================

    async def activate_door_control(
        self,
        panic_alert: PanicAlert,
        lock_ids: Optional[List[int]] = None,
    ) -> List[SecurityIntegrationLog]:
        """Activate door lock/unlock control on panic alert."""
        logs = []

        # Get doors to control
        if lock_ids:
            result = await self.db.execute(
                select(DoorLock).where(DoorLock.id.in_(lock_ids))
            )
            doors = result.scalars().all()
        else:
            # Get all doors with control enabled
            result = await self.db.execute(
                select(DoorLock).where(
                    and_(
                        DoorLock.can_control_remotely == True,
                        DoorLock.lock_on_alert == True,
                    )
                )
            )
            doors = result.scalars().all()

        for door in doors:
            log = await self._control_door(panic_alert, door)
            logs.append(log)

        return logs

    async def _control_door(
        self,
        panic_alert: PanicAlert,
        door: DoorLock,
    ) -> SecurityIntegrationLog:
        """Control a single door lock."""
        try:
            # Determine action (lock by default)
            action = "unlock" if door.unlock_on_alert else "lock"

            # Call door lock API
            await self._call_door_lock_api(door, action)

            # Record door lock event
            event = DoorLockEvent(
                door_lock_id=door.id,
                event_type=action,
                action_reason="panic_alert",
                panic_alert_id=panic_alert.id,
                succeeded=True,
            )
            self.db.add(event)
            await self.db.flush()

            # Update door state
            door.is_locked = (action == "lock")
            door.last_state_change = datetime.now(timezone.utc)

            # Log success
            log = SecurityIntegrationLog(
                panic_alert_id=panic_alert.id,
                security_system_id=door.security_system_id,
                action_type=f"{action}_door",
                status="success",
                response_data={"door_id": door.lock_id, "action": action},
            )
            self.db.add(log)

            logger.info(f"Door {door.lock_id} {action}ed for alert {panic_alert.alert_number}")
            return log

        except Exception as e:
            logger.error(f"Failed to {action} door {door.lock_id}: {str(e)}")
            log = SecurityIntegrationLog(
                panic_alert_id=panic_alert.id,
                security_system_id=door.security_system_id,
                action_type=f"{action}_door",
                status="failed",
                error_message=str(e),
            )
            self.db.add(log)
            return log

    # =====================================================================
    # ALARM SYSTEM INTEGRATION
    # =====================================================================

    async def activate_alarm_system(
        self,
        panic_alert: PanicAlert,
    ) -> Optional[SecurityIntegrationLog]:
        """Activate building alarm system."""
        try:
            # Get alarm system integration
            result = await self.db.execute(
                select(AlarmSystemIntegration).limit(1)
            )
            alarm = result.scalar_one_or_none()

            if not alarm or not alarm.auto_arm_on_alert:
                return None

            # Get associated security system
            security_system = alarm.security_system

            # Call alarm API to arm
            await self._call_alarm_api(alarm, "arm")

            # Log success
            log = SecurityIntegrationLog(
                panic_alert_id=panic_alert.id,
                security_system_id=security_system.id,
                action_type="arm_alarm_system",
                status="success",
                response_data={"account_id": alarm.account_id},
            )
            self.db.add(log)

            logger.info(f"Alarm system armed for alert {panic_alert.alert_number}")
            return log

        except Exception as e:
            logger.error(f"Failed to activate alarm system: {str(e)}")
            log = SecurityIntegrationLog(
                panic_alert_id=panic_alert.id,
                action_type="arm_alarm_system",
                status="failed",
                error_message=str(e),
            )
            self.db.add(log)
            return log

    # =====================================================================
    # EMERGENCY LIGHTING CONTROL
    # =====================================================================

    async def activate_emergency_lighting(
        self,
        panic_alert: PanicAlert,
    ) -> List[SecurityIntegrationLog]:
        """Activate emergency lighting."""
        logs = []

        # Get all emergency lights with auto-activate enabled
        result = await self.db.execute(
            select(EmergencyLight)
        )
        lights = result.scalars().all()

        for light in lights:
            log = await self._activate_light(panic_alert, light)
            logs.append(log)

        return logs

    async def _activate_light(
        self,
        panic_alert: PanicAlert,
        light: EmergencyLight,
    ) -> SecurityIntegrationLog:
        """Activate a single emergency light."""
        try:
            # Call light API
            await self._call_light_api(light, "activate")

            light.is_on = True
            light.brightness_percent = 100

            log = SecurityIntegrationLog(
                panic_alert_id=panic_alert.id,
                security_system_id=light.security_system_id,
                action_type="activate_emergency_lighting",
                status="success",
                response_data={"light_id": light.light_id},
            )
            self.db.add(log)

            logger.info(f"Emergency light {light.light_id} activated")
            return log

        except Exception as e:
            logger.error(f"Failed to activate light {light.light_id}: {str(e)}")
            log = SecurityIntegrationLog(
                panic_alert_id=panic_alert.id,
                security_system_id=light.security_system_id,
                action_type="activate_emergency_lighting",
                status="failed",
                error_message=str(e),
            )
            self.db.add(log)
            return log

    # =====================================================================
    # PA SYSTEM INTEGRATION
    # =====================================================================

    async def broadcast_emergency_announcement(
        self,
        panic_alert: PanicAlert,
        message: str,
    ) -> Optional[SecurityIntegrationLog]:
        """Broadcast emergency announcement via PA system."""
        try:
            # Get PA system
            result = await self.db.execute(
                select(PASystem).limit(1)
            )
            pa_system = result.scalar_one_or_none()

            if not pa_system or not pa_system.auto_broadcast_on_alert:
                return None

            # Call PA API
            await self._call_pa_api(pa_system, "broadcast", message)

            log = SecurityIntegrationLog(
                panic_alert_id=panic_alert.id,
                security_system_id=pa_system.security_system_id,
                action_type="broadcast_announcement",
                status="success",
                response_data={"message": message, "zones": pa_system.broadcast_zones},
            )
            self.db.add(log)

            logger.info(f"Emergency announcement broadcast for alert {panic_alert.alert_number}")
            return log

        except Exception as e:
            logger.error(f"Failed to broadcast announcement: {str(e)}")
            log = SecurityIntegrationLog(
                panic_alert_id=panic_alert.id,
                action_type="broadcast_announcement",
                status="failed",
                error_message=str(e),
            )
            self.db.add(log)
            return log

    # =====================================================================
    # HVAC EMERGENCY CONTROL
    # =====================================================================

    async def activate_hvac_emergency_controls(
        self,
        panic_alert: PanicAlert,
    ) -> Optional[SecurityIntegrationLog]:
        """Activate HVAC emergency controls (smoke extraction, dampers, etc.)."""
        try:
            # Get HVAC system
            result = await self.db.execute(
                select(HVACControl).limit(1)
            )
            hvac = result.scalar_one_or_none()

            if not hvac:
                return None

            # Determine action based on alert type
            actions = []

            if panic_alert.alert_type == AlertType.FIRE_ALARM:
                if hvac.activate_smoke_extraction_on_alert:
                    actions.append("activate_smoke_extraction")
                if hvac.close_intake_dampers_on_alert:
                    actions.append("close_intake_dampers")

            elif panic_alert.alert_type == AlertType.ENVIRONMENTAL_HAZARD:
                if hvac.emergency_temperature_override:
                    actions.append("emergency_temperature_override")

            if not actions:
                return None

            # Call HVAC API
            await self._call_hvac_api(hvac, actions)

            log = SecurityIntegrationLog(
                panic_alert_id=panic_alert.id,
                security_system_id=hvac.security_system_id,
                action_type="activate_hvac_emergency_controls",
                status="success",
                response_data={"actions": actions},
            )
            self.db.add(log)

            logger.info(f"HVAC emergency controls activated: {actions}")
            return log

        except Exception as e:
            logger.error(f"Failed to activate HVAC controls: {str(e)}")
            log = SecurityIntegrationLog(
                panic_alert_id=panic_alert.id,
                action_type="activate_hvac_emergency_controls",
                status="failed",
                error_message=str(e),
            )
            self.db.add(log)
            return log

    # =====================================================================
    # VISITOR MANAGEMENT LOCKOUT
    # =====================================================================

    async def lockout_visitor_management(
        self,
        panic_alert: PanicAlert,
    ) -> Optional[SecurityIntegrationLog]:
        """Lockout new visitor check-ins."""
        try:
            # Get visitor management system
            result = await self.db.execute(
                select(VisitorManagement).limit(1)
            )
            visitor_mgmt = result.scalar_one_or_none()

            if not visitor_mgmt or not visitor_mgmt.lockout_on_alert:
                return None

            # Call visitor management API
            await self._call_visitor_management_api(visitor_mgmt, "lockout")

            log = SecurityIntegrationLog(
                panic_alert_id=panic_alert.id,
                security_system_id=visitor_mgmt.security_system_id,
                action_type="lockout_visitor_management",
                status="success",
                response_data={"lockout_duration_minutes": visitor_mgmt.lockout_duration_minutes},
            )
            self.db.add(log)

            logger.info(f"Visitor management locked out for {visitor_mgmt.lockout_duration_minutes} minutes")
            return log

        except Exception as e:
            logger.error(f"Failed to lockout visitor management: {str(e)}")
            log = SecurityIntegrationLog(
                panic_alert_id=panic_alert.id,
                action_type="lockout_visitor_management",
                status="failed",
                error_message=str(e),
            )
            self.db.add(log)
            return log

    # =====================================================================
    # UNIFIED PANIC RESPONSE
    # =====================================================================

    async def execute_unified_panic_response(
        self,
        panic_alert: PanicAlert,
    ) -> Dict[str, List[SecurityIntegrationLog]]:
        """Execute comprehensive panic response across all building systems."""
        logger.info(f"Executing unified panic response for alert {panic_alert.alert_number}")

        # Execute actions once and cache results to avoid double await
        alarm_result = await self.activate_alarm_system(panic_alert)
        hvac_result = await self.activate_hvac_emergency_controls(panic_alert)
        visitor_mgmt_result = await self.lockout_visitor_management(panic_alert)

        response_logs = {
            "cameras": await self.activate_camera_recording(panic_alert),
            "doors": await self.activate_door_control(panic_alert),
            "alarm": [alarm_result] if alarm_result else [],
            "lighting": await self.activate_emergency_lighting(panic_alert),
            "hvac": [hvac_result] if hvac_result else [],
            "visitor_management": [visitor_mgmt_result] if visitor_mgmt_result else [],
        }

        # Log success summary
        total_actions = sum(len(logs) for logs in response_logs.values())
        successful = sum(1 for logs in response_logs.values() for log in logs if log.status == "success")

        logger.info(f"Panic response complete: {successful}/{total_actions} actions successful")
        return response_logs

    # =====================================================================
    # API MOCK METHODS
    # =====================================================================

    async def _call_camera_api(self, camera: CameraSystem, action: str, recording_id: str) -> bool:
        """Mock camera API call."""
        # In production, this would call the actual camera API
        logger.debug(f"[MOCK] Camera API: {camera.camera_id} - {action} - {recording_id}")
        await asyncio.sleep(0.1)  # Simulate API call
        return True

    async def _call_door_lock_api(self, door: DoorLock, action: str) -> bool:
        """Mock door lock API call."""
        logger.debug(f"[MOCK] Door Lock API: {door.lock_id} - {action}")
        await asyncio.sleep(0.1)  # Simulate API call
        return True

    async def _call_alarm_api(self, alarm: AlarmSystemIntegration, action: str) -> bool:
        """Mock alarm system API call."""
        logger.debug(f"[MOCK] Alarm API: {alarm.account_id} - {action}")
        await asyncio.sleep(0.1)  # Simulate API call
        return True

    async def _call_light_api(self, light: EmergencyLight, action: str) -> bool:
        """Mock emergency light API call."""
        logger.debug(f"[MOCK] Light API: {light.light_id} - {action}")
        await asyncio.sleep(0.1)  # Simulate API call
        return True

    async def _call_pa_api(self, pa_system: PASystem, action: str, message: str = "") -> bool:
        """Mock PA system API call."""
        logger.debug(f"[MOCK] PA API: {pa_system.system_id} - {action} - {message}")
        await asyncio.sleep(0.1)  # Simulate API call
        return True

    async def _call_hvac_api(self, hvac: HVACControl, actions: List[str]) -> bool:
        """Mock HVAC API call."""
        logger.debug(f"[MOCK] HVAC API: {hvac.system_id} - {actions}")
        await asyncio.sleep(0.1)  # Simulate API call
        return True

    async def _call_visitor_management_api(self, visitor_mgmt: VisitorManagement, action: str) -> bool:
        """Mock visitor management API call."""
        logger.debug(f"[MOCK] Visitor Management API: {visitor_mgmt.system_id} - {action}")
        await asyncio.sleep(0.1)  # Simulate API call
        return True
