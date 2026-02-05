"""
Emergency Notification Service

Handles:
- Police/911 dispatch notifications
- Security company alerts
- Building staff notifications
- All-occupant emergency broadcasts
"""

import logging
import asyncio
from datetime import datetime, timezone
from typing import Dict, List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.panic_alert import (
    PanicAlert, AlertType, AlertSeverity,
    EmergencyNotification, EmergencyNotificationType,
    EmergencyNotificationStatus
)
from ..models.user import User, UserRole

logger = logging.getLogger(__name__)


class EmergencyNotificationService:
    """Service for sending emergency notifications."""

    def __init__(self, db: AsyncSession):
        self.db = db

    # =====================================================================
    # POLICE/911 DISPATCH
    # =====================================================================

    async def notify_police_911(
        self,
        panic_alert: PanicAlert,
        emergency_type: str = "security_emergency",
        location_details: Optional[str] = None,
    ) -> Optional[EmergencyNotification]:
        """Notify police/911 dispatch of emergency."""
        try:
            notification = EmergencyNotification(
                panic_alert_id=panic_alert.id,
                notification_type=EmergencyNotificationType.POLICE_911,
                status=EmergencyNotificationStatus.QUEUED,
                recipient_name="911 Dispatch",
                recipient_phone="911",
                message=self._generate_911_message(panic_alert, emergency_type, location_details),
            )

            self.db.add(notification)
            await self.db.flush()

            # Call 911 dispatch API
            await self._call_911_api(panic_alert, notification, emergency_type, location_details)

            notification.status = EmergencyNotificationStatus.SENT
            notification.sent_at = datetime.now(timezone.utc)

            logger.warning(f"911 dispatch notified for alert {panic_alert.alert_number}")
            return notification

        except Exception as e:
            logger.error(f"Failed to notify 911: {str(e)}")
            if notification:
                notification.status = EmergencyNotificationStatus.FAILED
            return None

    def _generate_911_message(
        self,
        panic_alert: PanicAlert,
        emergency_type: str,
        location_details: Optional[str],
    ) -> str:
        """Generate 911 dispatch message."""
        alert_type_map = {
            AlertType.PANIC_BUTTON: "Panic Button Activated",
            AlertType.ACTIVE_SHOOTER: "Active Shooter Report",
            AlertType.BOMB_THREAT: "Bomb Threat",
            AlertType.FIRE_ALARM: "Fire Alarm",
            AlertType.MEDICAL_EMERGENCY: "Medical Emergency",
            AlertType.SECURITY_THREAT: "Security Threat",
        }

        alert_description = alert_type_map.get(panic_alert.alert_type, "Emergency Alert")

        message = f"""
        EMERGENCY DISPATCH NOTIFICATION
        ================================
        Alert Number: {panic_alert.alert_number}
        Type: {alert_description}
        Severity: {panic_alert.severity.value.upper()}
        Time: {panic_alert.triggered_at.isoformat()}
        Location: {panic_alert.location or 'Unknown'}
        {"Details: " + location_details if location_details else ""}
        Description: {panic_alert.description or "No description provided"}

        IMMEDIATE RESPONSE REQUIRED
        """
        return message.strip()

    # =====================================================================
    # SECURITY COMPANY NOTIFICATION
    # =====================================================================

    async def notify_security_company(
        self,
        panic_alert: PanicAlert,
        company_name: str = "Building Security Company",
        phone: Optional[str] = None,
    ) -> Optional[EmergencyNotification]:
        """Notify security company of emergency."""
        try:
            if not phone:
                phone = await self._get_security_company_phone()

            notification = EmergencyNotification(
                panic_alert_id=panic_alert.id,
                notification_type=EmergencyNotificationType.SECURITY_COMPANY,
                status=EmergencyNotificationStatus.QUEUED,
                recipient_name=company_name,
                recipient_phone=phone,
                message=self._generate_security_company_message(panic_alert),
            )

            self.db.add(notification)
            await self.db.flush()

            # Call security company notification API
            await self._call_security_company_api(panic_alert, notification, phone)

            notification.status = EmergencyNotificationStatus.SENT
            notification.sent_at = datetime.now(timezone.utc)

            logger.info(f"Security company {company_name} notified for alert {panic_alert.alert_number}")
            return notification

        except Exception as e:
            logger.error(f"Failed to notify security company: {str(e)}")
            if notification:
                notification.status = EmergencyNotificationStatus.FAILED
            return None

    def _generate_security_company_message(self, panic_alert: PanicAlert) -> str:
        """Generate security company notification message."""
        message = f"""
        SECURITY ALERT NOTIFICATION
        ============================
        Alert Number: {panic_alert.alert_number}
        Type: {panic_alert.alert_type.value}
        Severity: {panic_alert.severity.value.upper()}
        Time Triggered: {panic_alert.triggered_at.isoformat()}
        Location: {panic_alert.location or "Building"}

        Description:
        {panic_alert.description or "No description provided"}

        Affected Areas: {", ".join(panic_alert.affected_areas) if panic_alert.affected_areas else "Full Building"}

        Please dispatch immediate response.
        Reference: {panic_alert.alert_number}
        """
        return message.strip()

    # =====================================================================
    # BUILDING STAFF NOTIFICATION
    # =====================================================================

    async def notify_building_staff(
        self,
        panic_alert: PanicAlert,
    ) -> List[EmergencyNotification]:
        """Notify building staff members."""
        notifications = []

        try:
            # Get all staff members
            result = await self.db.execute(
                select(User).where(
                    User.role.in_([UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN])
                )
            )
            staff = result.scalars().all()

            for staff_member in staff:
                notification = EmergencyNotification(
                    panic_alert_id=panic_alert.id,
                    notification_type=EmergencyNotificationType.BUILDING_STAFF,
                    status=EmergencyNotificationStatus.QUEUED,
                    recipient_name=staff_member.name,
                    recipient_email=staff_member.email,
                    message=self._generate_staff_message(panic_alert),
                )

                self.db.add(notification)
                notifications.append(notification)

                # Send notification via email
                await self._send_staff_email(staff_member.email, panic_alert, notification)

                notification.status = EmergencyNotificationStatus.SENT
                notification.sent_at = datetime.now(timezone.utc)

            await self.db.flush()

            logger.info(f"Notified {len(notifications)} staff members for alert {panic_alert.alert_number}")
            return notifications

        except Exception as e:
            logger.error(f"Failed to notify building staff: {str(e)}")
            return notifications

    def _generate_staff_message(self, panic_alert: PanicAlert) -> str:
        """Generate staff notification message."""
        instructions = {
            AlertType.ACTIVE_SHOOTER: """
            ACTIVE SHOOTER PROTOCOL:
            1. Evacuate if safe to do so
            2. If trapped, barricade yourself
            3. Silence phones, remain quiet
            4. Wait for emergency personnel instructions
            """,
            AlertType.BOMB_THREAT: """
            BOMB THREAT PROTOCOL:
            1. Evacuate building immediately
            2. Use designated evacuation routes
            3. Assembly point: [SPECIFY LOCATION]
            4. Do not return until all-clear given
            """,
            AlertType.FIRE_ALARM: """
            FIRE EMERGENCY PROTOCOL:
            1. Evacuate immediately using nearest exit
            2. Close doors behind you
            3. Proceed to assembly area
            4. Do not use elevators
            """,
            AlertType.MEDICAL_EMERGENCY: """
            MEDICAL EMERGENCY PROTOCOL:
            1. Medical personnel are responding
            2. Clear pathways for paramedics
            3. Do not move injured persons
            4. Provide information to first responders
            """,
        }

        protocol = instructions.get(panic_alert.alert_type, "Follow emergency procedures")

        message = f"""
        BUILDING EMERGENCY ALERT
        ========================
        Alert Number: {panic_alert.alert_number}
        Type: {panic_alert.alert_type.value.replace('_', ' ').title()}
        Time: {panic_alert.triggered_at.isoformat()}
        Location: {panic_alert.location or "Building"}

        {protocol}

        This is an automated emergency notification.
        Follow building emergency procedures.

        For more information, check building PA system and emergency alerts.
        """
        return message.strip()

    # =====================================================================
    # ALL-OCCUPANT BROADCAST
    # =====================================================================

    async def broadcast_to_all_occupants(
        self,
        panic_alert: PanicAlert,
    ) -> Optional[EmergencyNotification]:
        """Broadcast emergency message to all building occupants."""
        try:
            notification = EmergencyNotification(
                panic_alert_id=panic_alert.id,
                notification_type=EmergencyNotificationType.ALL_OCCUPANTS,
                status=EmergencyNotificationStatus.QUEUED,
                message=self._generate_occupant_message(panic_alert),
            )

            self.db.add(notification)
            await self.db.flush()

            # This would trigger PA system and digital signage
            await self._broadcast_occupant_alert(panic_alert, notification)

            notification.status = EmergencyNotificationStatus.SENT
            notification.sent_at = datetime.now(timezone.utc)

            logger.info(f"Emergency broadcast sent to all occupants")
            return notification

        except Exception as e:
            logger.error(f"Failed to broadcast to occupants: {str(e)}")
            return None

    def _generate_occupant_message(self, panic_alert: PanicAlert) -> str:
        """Generate occupant-facing emergency message."""
        messages = {
            AlertType.FIRE_ALARM: "FIRE ALARM: Evacuate building immediately using nearest exit",
            AlertType.ACTIVE_SHOOTER: "SECURITY ALERT: Evacuate if safe, otherwise shelter in place",
            AlertType.BOMB_THREAT: "BOMB THREAT: Evacuate building immediately to designated assembly point",
            AlertType.MEDICAL_EMERGENCY: "MEDICAL EMERGENCY: Emergency services are responding",
            AlertType.LOCKDOWN: "LOCKDOWN: Secure area, do not open doors for anyone",
        }

        message = messages.get(panic_alert.alert_type, "BUILDING EMERGENCY: Follow emergency procedures")
        return message

    # =====================================================================
    # FIRE DEPARTMENT NOTIFICATION
    # =====================================================================

    async def notify_fire_department(
        self,
        panic_alert: PanicAlert,
    ) -> Optional[EmergencyNotification]:
        """Notify fire department for fire-related emergencies."""
        if panic_alert.alert_type != AlertType.FIRE_ALARM:
            return None

        try:
            notification = EmergencyNotification(
                panic_alert_id=panic_alert.id,
                notification_type=EmergencyNotificationType.FIRE_DEPARTMENT,
                status=EmergencyNotificationStatus.QUEUED,
                recipient_name="Fire Department",
                message=self._generate_fire_department_message(panic_alert),
            )

            self.db.add(notification)
            await self.db.flush()

            # Call fire department API
            await self._call_fire_department_api(panic_alert, notification)

            notification.status = EmergencyNotificationStatus.SENT
            notification.sent_at = datetime.now(timezone.utc)

            logger.warning(f"Fire department notified for alert {panic_alert.alert_number}")
            return notification

        except Exception as e:
            logger.error(f"Failed to notify fire department: {str(e)}")
            return None

    def _generate_fire_department_message(self, panic_alert: PanicAlert) -> str:
        """Generate fire department notification message."""
        message = f"""
        FIRE EMERGENCY NOTIFICATION
        ===========================
        Alert Number: {panic_alert.alert_number}
        Location: {panic_alert.location or "Building"}
        Time: {panic_alert.triggered_at.isoformat()}

        Fire alarm activated. Building evacuation in progress.

        Please dispatch fire response units immediately.
        """
        return message.strip()

    # =====================================================================
    # MEDICAL SERVICES NOTIFICATION
    # =====================================================================

    async def notify_medical_services(
        self,
        panic_alert: PanicAlert,
    ) -> Optional[EmergencyNotification]:
        """Notify medical/EMS services."""
        if panic_alert.alert_type != AlertType.MEDICAL_EMERGENCY:
            return None

        try:
            notification = EmergencyNotification(
                panic_alert_id=panic_alert.id,
                notification_type=EmergencyNotificationType.MEDICAL_SERVICES,
                status=EmergencyNotificationStatus.QUEUED,
                recipient_name="EMS/Medical Services",
                message=self._generate_medical_message(panic_alert),
            )

            self.db.add(notification)
            await self.db.flush()

            # Call medical services API
            await self._call_medical_services_api(panic_alert, notification)

            notification.status = EmergencyNotificationStatus.SENT
            notification.sent_at = datetime.now(timezone.utc)

            logger.warning(f"Medical services notified for alert {panic_alert.alert_number}")
            return notification

        except Exception as e:
            logger.error(f"Failed to notify medical services: {str(e)}")
            return None

    def _generate_medical_message(self, panic_alert: PanicAlert) -> str:
        """Generate medical services notification."""
        message = f"""
        MEDICAL EMERGENCY NOTIFICATION
        ==============================
        Alert Number: {panic_alert.alert_number}
        Location: {panic_alert.location}
        Time: {panic_alert.triggered_at.isoformat()}

        Details: {panic_alert.description or "Medical emergency reported"}

        Please dispatch EMS immediately.
        """
        return message.strip()

    # =====================================================================
    # SEND ALL CRITICAL NOTIFICATIONS
    # =====================================================================

    async def send_all_critical_notifications(
        self,
        panic_alert: PanicAlert,
    ) -> Dict[str, Optional[EmergencyNotification]]:
        """Send all critical emergency notifications."""
        logger.warning(f"Sending all critical notifications for alert {panic_alert.alert_number}")

        notifications = {
            "police_911": await self.notify_police_911(panic_alert),
            "security_company": await self.notify_security_company(panic_alert),
            "building_staff": await self.notify_building_staff(panic_alert),
            "occupants": await self.broadcast_to_all_occupants(panic_alert),
            "fire_department": await self.notify_fire_department(panic_alert),
            "medical_services": await self.notify_medical_services(panic_alert),
        }

        await self.db.commit()
        return notifications

    # =====================================================================
    # MOCK API CALLS
    # =====================================================================

    async def _call_911_api(
        self,
        panic_alert: PanicAlert,
        notification: EmergencyNotification,
        emergency_type: str,
        location_details: Optional[str],
    ) -> bool:
        """Mock 911 dispatch API call."""
        logger.debug(f"[MOCK] 911 API: {emergency_type} at {panic_alert.location}")
        await asyncio.sleep(0.1)
        return True

    async def _call_security_company_api(
        self,
        panic_alert: PanicAlert,
        notification: EmergencyNotification,
        phone: str,
    ) -> bool:
        """Mock security company API call."""
        logger.debug(f"[MOCK] Security Company API: Call to {phone}")
        await asyncio.sleep(0.1)
        return True

    async def _send_staff_email(
        self,
        email: str,
        panic_alert: PanicAlert,
        notification: EmergencyNotification,
    ) -> bool:
        """Mock staff email notification."""
        logger.debug(f"[MOCK] Email to {email}: {notification.message[:50]}...")
        await asyncio.sleep(0.1)
        return True

    async def _broadcast_occupant_alert(
        self,
        panic_alert: PanicAlert,
        notification: EmergencyNotification,
    ) -> bool:
        """Mock occupant broadcast (PA system, digital signage)."""
        logger.debug(f"[MOCK] Occupant Broadcast: {notification.message}")
        await asyncio.sleep(0.1)
        return True

    async def _call_fire_department_api(
        self,
        panic_alert: PanicAlert,
        notification: EmergencyNotification,
    ) -> bool:
        """Mock fire department API call."""
        logger.debug(f"[MOCK] Fire Department API: {panic_alert.location}")
        await asyncio.sleep(0.1)
        return True

    async def _call_medical_services_api(
        self,
        panic_alert: PanicAlert,
        notification: EmergencyNotification,
    ) -> bool:
        """Mock medical services API call."""
        logger.debug(f"[MOCK] Medical Services API: {panic_alert.location}")
        await asyncio.sleep(0.1)
        return True

    async def _get_security_company_phone(self) -> str:
        """Get security company phone number from config."""
        # In production, this would load from database or config
        return "+1-555-SEC-COMPANY"
