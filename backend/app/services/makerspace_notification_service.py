"""
Makerspace Notification Service

Handles creation, queuing, and sending of makerspace-specific notifications.
Supports notifications for:
- Reservation confirmations and reminders
- Job status updates (submitted, approved, ready for pickup)
- Waitlist notifications
- Workshop registrations and reminders
- Certification expiration warnings
"""

import logging
from datetime import datetime, timedelta, timezone
from typing import Literal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..core.config import get_settings
from ..core.email import send_email, COLORS
from ..models.makerspace import (
    MakerspaceReservation, MakerspaceJob, MakerspaceWaitlist,
    MakerspaceWorkshop, WorkshopRegistration, MakerspaceCertification,
    MakerspaceResource,
    ReservationStatus, JobStatus, CertificationStatus,
)
from ..models.makerspace import WaitlistStatus, WorkshopStatus, RegistrationStatus
from ..models.user import User

settings = get_settings()
logger = logging.getLogger(__name__)


MakerspaceNotificationType = Literal[
    # Reservations
    "reservation_created",
    "reservation_confirmed",
    "reservation_reminder",
    "reservation_cancelled",
    "reservation_checked_in",

    # Jobs
    "job_submitted",
    "job_approved",
    "job_rejected",
    "job_in_progress",
    "job_completed",
    "job_ready_pickup",
    "job_failed",

    # Waitlist
    "waitlist_joined",
    "waitlist_slot_available",
    "waitlist_expired",

    # Workshops
    "workshop_registered",
    "workshop_waitlisted",
    "workshop_confirmed",
    "workshop_reminder",
    "workshop_cancelled",

    # Certifications
    "certification_expiring",
    "certification_expired",
    "certification_completed"
]


class MakerspaceNotificationService:
    """Service for sending makerspace-related notifications to users."""

    # =========================================================================
    # Reservation Notifications
    # =========================================================================

    @staticmethod
    async def notify_reservation_created(
        db: AsyncSession,
        reservation: MakerspaceReservation
    ) -> bool:
        """Send confirmation when a reservation is created."""
        if not reservation.user:
            result = await db.execute(
                select(User).where(User.id == reservation.user_id)
            )
            user = result.scalar_one_or_none()
        else:
            user = reservation.user

        if not user or not user.email:
            return False

        if not reservation.resource:
            result = await db.execute(
                select(MakerspaceResource).where(MakerspaceResource.id == reservation.resource_id)
            )
            reservation.resource = result.scalar_one_or_none()

        resource_name = reservation.resource.name if reservation.resource else "Equipment"
        start_time = reservation.start_time.strftime("%A, %B %d, %Y at %I:%M %p")
        end_time = reservation.end_time.strftime("%I:%M %p")
        user_name = user.full_name or user.first_name or user.username

        subject = f"Makerspace Reservation Confirmation - {resource_name}"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: {COLORS['heading']};">Your Makerspace Reservation is Confirmed!</h2>
            <p>Hi {user_name},</p>
            <p>Your reservation has been successfully created:</p>

            <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="color: {COLORS['heading']}; margin-top: 0;">{resource_name}</h3>
                <table style="width: 100%; margin-top: 15px;">
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Date & Time:</td>
                        <td style="padding: 10px 0; color: {COLORS['body']};">{start_time} - {end_time}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Status:</td>
                        <td style="padding: 10px 0; color: {COLORS['body']};">{reservation.status.value.replace('_', ' ').title()}</td>
                    </tr>
                    {'<tr><td style="padding: 10px 0; font-weight: bold; color: ' + COLORS["heading"] + ';">Estimated Cost:</td><td style="padding: 10px 0; color: ' + COLORS["body"] + ';">$' + str(reservation.estimated_cost) + '</td></tr>' if reservation.estimated_cost else ''}
                </table>
            </div>

            <p style="color: {COLORS['body']};">
                Please arrive on time. If you need to cancel, please do so at least 24 hours in advance.
            </p>

            <p style="text-align: center; margin: 30px 0;">
                <a href="{settings.frontend_url}/makerspace/my-reservations"
                   style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                          text-decoration: none; border-radius: 5px; display: inline-block;">
                    View My Reservations
                </a>
            </p>

            <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
            <p style="color: {COLORS['text_light']}; font-size: 12px;">
                {settings.app_name} Makerspace<br>
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        """

        return await send_email(user.email, subject, html)

    @staticmethod
    async def notify_reservation_reminder(
        db: AsyncSession,
        reservation: MakerspaceReservation
    ) -> bool:
        """Send a reminder 24 hours before the reservation."""
        if not reservation.user:
            result = await db.execute(
                select(User).where(User.id == reservation.user_id)
            )
            user = result.scalar_one_or_none()
        else:
            user = reservation.user

        if not user or not user.email:
            return False

        if not reservation.resource:
            result = await db.execute(
                select(MakerspaceResource).where(MakerspaceResource.id == reservation.resource_id)
            )
            reservation.resource = result.scalar_one_or_none()

        resource_name = reservation.resource.name if reservation.resource else "Equipment"
        start_time = reservation.start_time.strftime("%A, %B %d, %Y at %I:%M %p")
        user_name = user.full_name or user.first_name or user.username

        subject = f"Reminder: Makerspace Reservation Tomorrow - {resource_name}"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: {COLORS['heading']};">Reminder: Your Reservation is Tomorrow!</h2>
            <p>Hi {user_name},</p>
            <p>This is a friendly reminder that you have a makerspace reservation:</p>

            <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="color: {COLORS['heading']}; margin-top: 0;">{resource_name}</h3>
                <p style="color: {COLORS['body']}; margin: 10px 0;"><strong>Date & Time:</strong> {start_time}</p>
            </div>

            <p style="color: {COLORS['body']};">
                Please remember to bring any required materials. See you there!
            </p>

            <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
            <p style="color: {COLORS['text_light']}; font-size: 12px;">
                {settings.app_name} Makerspace<br>
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        """

        success = await send_email(user.email, subject, html)

        if success:
            reservation.reminder_sent_at = datetime.now(timezone.utc)
            await db.commit()

        return success

    # =========================================================================
    # Job Notifications
    # =========================================================================

    @staticmethod
    async def notify_job_submitted(db: AsyncSession, job: MakerspaceJob) -> bool:
        """Notify user their job has been submitted."""
        email = job.contact_email
        if not email and job.user_id:
            result = await db.execute(select(User).where(User.id == job.user_id))
            user = result.scalar_one_or_none()
            email = user.email if user else None

        if not email:
            return False

        user_name = "Valued Maker"
        if job.user:
            user_name = job.user.full_name or job.user.first_name or job.user.username

        subject = f"Job Submitted: {job.job_number}"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: {COLORS['heading']};">Your Job Has Been Submitted</h2>
            <p>Hi {user_name},</p>
            <p>Your print job has been submitted and is awaiting staff review.</p>

            <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <table style="width: 100%;">
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Job Number:</td>
                        <td style="padding: 10px 0; color: {COLORS['body']}; font-weight: bold;">{job.job_number}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Project:</td>
                        <td style="padding: 10px 0; color: {COLORS['body']};">{job.project_name}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Status:</td>
                        <td style="padding: 10px 0; color: #E89B44;">Pending Review</td>
                    </tr>
                </table>
            </div>

            <p style="color: {COLORS['body']};">
                You'll receive another notification once your job has been reviewed.
            </p>

            <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
            <p style="color: {COLORS['text_light']}; font-size: 12px;">
                {settings.app_name} Makerspace<br>
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        """

        return await send_email(email, subject, html)

    @staticmethod
    async def notify_job_approved(db: AsyncSession, job: MakerspaceJob) -> bool:
        """Notify user their job has been approved."""
        email = job.contact_email
        if not email and job.user_id:
            result = await db.execute(select(User).where(User.id == job.user_id))
            user = result.scalar_one_or_none()
            email = user.email if user else None

        if not email:
            return False

        user_name = "Valued Maker"
        if job.user:
            user_name = job.user.full_name or job.user.first_name or job.user.username

        subject = f"Job Approved: {job.job_number}"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #27AE60;">Your Job Has Been Approved!</h2>
            <p>Hi {user_name},</p>
            <p>Great news! Your print job has been approved and added to the queue.</p>

            <div style="background-color: #E8F5E9; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #27AE60;">
                <table style="width: 100%;">
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Job Number:</td>
                        <td style="padding: 10px 0; color: {COLORS['body']}; font-weight: bold;">{job.job_number}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Queue Position:</td>
                        <td style="padding: 10px 0; color: {COLORS['body']};">#{job.queue_position or 'N/A'}</td>
                    </tr>
                    {'<tr><td style="padding: 10px 0; font-weight: bold; color: ' + COLORS["heading"] + ';">Est. Print Time:</td><td style="padding: 10px 0; color: ' + COLORS["body"] + ';">' + str(job.estimated_print_time_minutes) + ' minutes</td></tr>' if job.estimated_print_time_minutes else ''}
                    {'<tr><td style="padding: 10px 0; font-weight: bold; color: ' + COLORS["heading"] + ';">Est. Cost:</td><td style="padding: 10px 0; color: ' + COLORS["body"] + ';">$' + str(job.estimated_cost) + '</td></tr>' if job.estimated_cost else ''}
                </table>
            </div>

            <p style="color: {COLORS['body']};">
                We'll notify you when your print starts and when it's ready for pickup.
            </p>

            <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
            <p style="color: {COLORS['text_light']}; font-size: 12px;">
                {settings.app_name} Makerspace<br>
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        """

        return await send_email(email, subject, html)

    @staticmethod
    async def notify_job_rejected(db: AsyncSession, job: MakerspaceJob) -> bool:
        """Notify user their job has been rejected."""
        email = job.contact_email
        if not email and job.user_id:
            result = await db.execute(select(User).where(User.id == job.user_id))
            user = result.scalar_one_or_none()
            email = user.email if user else None

        if not email:
            return False

        user_name = "Valued Maker"
        if job.user:
            user_name = job.user.full_name or job.user.first_name or job.user.username

        subject = f"Job Review Update: {job.job_number}"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #C0392B;">Job Review Update</h2>
            <p>Hi {user_name},</p>
            <p>Unfortunately, your print job could not be approved at this time.</p>

            <div style="background-color: #FFE6E6; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #C0392B;">
                <table style="width: 100%;">
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Job Number:</td>
                        <td style="padding: 10px 0; color: {COLORS['body']};">{job.job_number}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Reason:</td>
                        <td style="padding: 10px 0; color: #C0392B;">{job.rejection_reason or 'Please contact staff for details.'}</td>
                    </tr>
                </table>
            </div>

            <p style="color: {COLORS['body']};">
                Please review the feedback and feel free to resubmit a corrected file, or contact our makerspace staff for assistance.
            </p>

            <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
            <p style="color: {COLORS['text_light']}; font-size: 12px;">
                {settings.app_name} Makerspace<br>
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        """

        return await send_email(email, subject, html)

    @staticmethod
    async def notify_job_ready_pickup(db: AsyncSession, job: MakerspaceJob) -> bool:
        """Notify user their job is ready for pickup."""
        email = job.contact_email
        if not email and job.user_id:
            result = await db.execute(select(User).where(User.id == job.user_id))
            user = result.scalar_one_or_none()
            email = user.email if user else None

        if not email:
            return False

        user_name = "Valued Maker"
        if job.user:
            user_name = job.user.full_name or job.user.first_name or job.user.username

        subject = f"Ready for Pickup: {job.job_number}"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #27AE60;">Your Print is Ready for Pickup!</h2>
            <p>Hi {user_name},</p>
            <p>Your print job is ready and waiting for you at the Makerspace desk!</p>

            <div style="background-color: #E8F5E9; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #27AE60;">
                <table style="width: 100%;">
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Job Number:</td>
                        <td style="padding: 10px 0; color: {COLORS['body']}; font-weight: bold;">{job.job_number}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Project:</td>
                        <td style="padding: 10px 0; color: {COLORS['body']};">{job.project_name}</td>
                    </tr>
                    {'<tr><td style="padding: 10px 0; font-weight: bold; color: ' + COLORS["heading"] + ';">Final Cost:</td><td style="padding: 10px 0; color: ' + COLORS["body"] + '; font-weight: bold;">$' + str(job.actual_cost) + '</td></tr>' if job.actual_cost else ''}
                </table>
            </div>

            <p style="color: {COLORS['body']};">
                Please pick up within 7 days. After this time, unclaimed prints may be disposed of.
            </p>

            <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
            <p style="color: {COLORS['text_light']}; font-size: 12px;">
                {settings.app_name} Makerspace<br>
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        """

        success = await send_email(email, subject, html)

        if success:
            job.pickup_notified_at = datetime.now(timezone.utc)
            await db.commit()

        return success

    # =========================================================================
    # Waitlist Notifications
    # =========================================================================

    @staticmethod
    async def notify_waitlist_joined(
        db: AsyncSession,
        waitlist_entry: MakerspaceWaitlist
    ) -> bool:
        """Notify user they've been added to the waitlist."""
        if not waitlist_entry.user:
            result = await db.execute(
                select(User).where(User.id == waitlist_entry.user_id)
            )
            user = result.scalar_one_or_none()
        else:
            user = waitlist_entry.user

        if not user or not user.email:
            return False

        if not waitlist_entry.resource:
            result = await db.execute(
                select(MakerspaceResource).where(MakerspaceResource.id == waitlist_entry.resource_id)
            )
            waitlist_entry.resource = result.scalar_one_or_none()

        resource_name = waitlist_entry.resource.name if waitlist_entry.resource else "Equipment"
        user_name = user.full_name or user.first_name or user.username

        subject = f"Waitlist Confirmation - {resource_name}"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: {COLORS['heading']};">You've Been Added to the Waitlist</h2>
            <p>Hi {user_name},</p>
            <p>You've been added to the waitlist for <strong>{resource_name}</strong>.</p>

            <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <table style="width: 100%;">
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Preferred Date:</td>
                        <td style="padding: 10px 0; color: {COLORS['body']};">{waitlist_entry.preferred_date.strftime('%A, %B %d, %Y')}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Position:</td>
                        <td style="padding: 10px 0; color: {COLORS['body']};">#{waitlist_entry.position or 'Pending'}</td>
                    </tr>
                </table>
            </div>

            <p style="color: {COLORS['body']};">
                We'll notify you as soon as a slot becomes available!
            </p>

            <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
            <p style="color: {COLORS['text_light']}; font-size: 12px;">
                {settings.app_name} Makerspace<br>
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        """

        return await send_email(user.email, subject, html)

    @staticmethod
    async def notify_waitlist_slot_available(
        db: AsyncSession,
        waitlist_entry: MakerspaceWaitlist,
        expires_in_hours: int = 24
    ) -> bool:
        """Notify user that a slot is available."""
        if not waitlist_entry.user:
            result = await db.execute(
                select(User).where(User.id == waitlist_entry.user_id)
            )
            user = result.scalar_one_or_none()
        else:
            user = waitlist_entry.user

        if not user or not user.email:
            return False

        if not waitlist_entry.resource:
            result = await db.execute(
                select(MakerspaceResource).where(MakerspaceResource.id == waitlist_entry.resource_id)
            )
            waitlist_entry.resource = result.scalar_one_or_none()

        resource_name = waitlist_entry.resource.name if waitlist_entry.resource else "Equipment"
        user_name = user.full_name or user.first_name or user.username
        expires_at = datetime.now(timezone.utc) + timedelta(hours=expires_in_hours)

        subject = f"A Slot is Available! - {resource_name}"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #27AE60;">Great News - A Slot is Available!</h2>
            <p>Hi {user_name},</p>
            <p>A slot has opened up for <strong>{resource_name}</strong> on your preferred date!</p>

            <div style="background-color: #E8F5E9; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #27AE60;">
                <p style="font-size: 16px; margin: 10px 0;"><strong>Action Required:</strong> Please book within {expires_in_hours} hours to secure your spot.</p>
                <p style="color: #C0392B;">This offer expires at {expires_at.strftime('%I:%M %p on %B %d, %Y')}.</p>
            </div>

            <p style="text-align: center; margin: 30px 0;">
                <a href="{settings.frontend_url}/makerspace/resources/{waitlist_entry.resource_id}"
                   style="background-color: #27AE60; color: white; padding: 12px 30px;
                          text-decoration: none; border-radius: 5px; display: inline-block;">
                    Book Now
                </a>
            </p>

            <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
            <p style="color: {COLORS['text_light']}; font-size: 12px;">
                {settings.app_name} Makerspace<br>
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        """

        success = await send_email(user.email, subject, html)

        if success:
            waitlist_entry.status = WaitlistStatus.notified
            waitlist_entry.notified_at = datetime.now(timezone.utc)
            waitlist_entry.notification_expires_at = expires_at
            await db.commit()

        return success

    # =========================================================================
    # Workshop Notifications
    # =========================================================================

    @staticmethod
    async def notify_workshop_registration(
        db: AsyncSession,
        registration: WorkshopRegistration,
        is_waitlisted: bool = False
    ) -> bool:
        """Notify user of workshop registration."""
        if not registration.user:
            result = await db.execute(
                select(User).where(User.id == registration.user_id)
            )
            user = result.scalar_one_or_none()
        else:
            user = registration.user

        if not registration.workshop:
            result = await db.execute(
                select(MakerspaceWorkshop).where(MakerspaceWorkshop.id == registration.workshop_id)
            )
            workshop = result.scalar_one_or_none()
        else:
            workshop = registration.workshop

        if not user or not user.email or not workshop:
            return False

        user_name = user.full_name or user.first_name or user.username

        if is_waitlisted:
            subject = f"Waitlisted: {workshop.title}"
            html = f"""
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: {COLORS['heading']};">You've Been Added to the Waitlist</h2>
                <p>Hi {user_name},</p>
                <p>The workshop <strong>{workshop.title}</strong> is currently full, but you've been added to the waitlist.</p>

                <div style="background-color: #FFF9F0; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #E89B44;">
                    <p><strong>Waitlist Position:</strong> #{registration.waitlist_position}</p>
                    <table style="width: 100%; margin-top: 15px;">
                        <tr>
                            <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Date:</td>
                            <td style="padding: 10px 0; color: {COLORS['body']};">{workshop.start_time.strftime('%A, %B %d, %Y')}</td>
                        </tr>
                        <tr>
                            <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Time:</td>
                            <td style="padding: 10px 0; color: {COLORS['body']};">{workshop.start_time.strftime('%I:%M %p')} - {workshop.end_time.strftime('%I:%M %p')}</td>
                        </tr>
                        <tr>
                            <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Location:</td>
                            <td style="padding: 10px 0; color: {COLORS['body']};">{workshop.location or 'TBD'}</td>
                        </tr>
                    </table>
                </div>

                <p style="color: {COLORS['body']};">
                    We'll notify you if a spot becomes available.
                </p>

                <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
                <p style="color: {COLORS['text_light']}; font-size: 12px;">
                    {settings.app_name} Makerspace<br>
                    This is an automated notification. Please do not reply to this email.
                </p>
            </div>
            """
        else:
            subject = f"Registration Confirmed: {workshop.title}"
            html = f"""
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #27AE60;">Workshop Registration Confirmed!</h2>
                <p>Hi {user_name},</p>
                <p>You're registered for <strong>{workshop.title}</strong>!</p>

                <div style="background-color: #E8F5E9; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #27AE60;">
                    <table style="width: 100%;">
                        <tr>
                            <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Date:</td>
                            <td style="padding: 10px 0; color: {COLORS['body']};">{workshop.start_time.strftime('%A, %B %d, %Y')}</td>
                        </tr>
                        <tr>
                            <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Time:</td>
                            <td style="padding: 10px 0; color: {COLORS['body']};">{workshop.start_time.strftime('%I:%M %p')} - {workshop.end_time.strftime('%I:%M %p')}</td>
                        </tr>
                        <tr>
                            <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Location:</td>
                            <td style="padding: 10px 0; color: {COLORS['body']};">{workshop.location or 'TBD'}</td>
                        </tr>
                        {'<tr><td style="padding: 10px 0; font-weight: bold; color: ' + COLORS["heading"] + ';">Virtual Link:</td><td style="padding: 10px 0; color: ' + COLORS["body"] + ';"><a href="' + workshop.virtual_meeting_url + '">Join Online</a></td></tr>' if workshop.is_virtual and workshop.virtual_meeting_url else ''}
                    </table>
                </div>

                {'<p style="color: ' + COLORS["body"] + ';"><strong>Required Materials:</strong> ' + workshop.required_materials + '</p>' if workshop.required_materials else ''}

                <p style="color: {COLORS['body']};">
                    We look forward to seeing you!
                </p>

                <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
                <p style="color: {COLORS['text_light']}; font-size: 12px;">
                    {settings.app_name} Makerspace<br>
                    This is an automated notification. Please do not reply to this email.
                </p>
            </div>
            """

        success = await send_email(user.email, subject, html)

        if success:
            registration.confirmation_sent_at = datetime.now(timezone.utc)
            await db.commit()

        return success

    @staticmethod
    async def notify_workshop_reminder(
        db: AsyncSession,
        registration: WorkshopRegistration
    ) -> bool:
        """Send workshop reminder 24 hours before."""
        if not registration.user:
            result = await db.execute(
                select(User).where(User.id == registration.user_id)
            )
            user = result.scalar_one_or_none()
        else:
            user = registration.user

        if not registration.workshop:
            result = await db.execute(
                select(MakerspaceWorkshop).where(MakerspaceWorkshop.id == registration.workshop_id)
            )
            workshop = result.scalar_one_or_none()
        else:
            workshop = registration.workshop

        if not user or not user.email or not workshop:
            return False

        user_name = user.full_name or user.first_name or user.username

        subject = f"Reminder: {workshop.title} is Tomorrow!"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: {COLORS['heading']};">Workshop Reminder</h2>
            <p>Hi {user_name},</p>
            <p>This is a reminder that <strong>{workshop.title}</strong> is tomorrow!</p>

            <div style="background-color: #F0EDE8; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <table style="width: 100%;">
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Date:</td>
                        <td style="padding: 10px 0; color: {COLORS['body']};">{workshop.start_time.strftime('%A, %B %d, %Y')}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Time:</td>
                        <td style="padding: 10px 0; color: {COLORS['body']};">{workshop.start_time.strftime('%I:%M %p')} - {workshop.end_time.strftime('%I:%M %p')}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px 0; font-weight: bold; color: {COLORS['heading']};">Location:</td>
                        <td style="padding: 10px 0; color: {COLORS['body']};">{workshop.location or 'TBD'}</td>
                    </tr>
                </table>
            </div>

            {('<p style="color: ' + COLORS["body"] + ';"><strong>Do not forget to bring:</strong> ' + workshop.required_materials + '</p>') if workshop.required_materials else ''}

            <p style="color: {COLORS['body']};">See you there!</p>

            <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
            <p style="color: {COLORS['text_light']}; font-size: 12px;">
                {settings.app_name} Makerspace<br>
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        """

        success = await send_email(user.email, subject, html)

        if success:
            registration.reminder_sent_at = datetime.now(timezone.utc)
            await db.commit()

        return success

    # =========================================================================
    # Certification Notifications
    # =========================================================================

    @staticmethod
    async def notify_certification_expiring(
        db: AsyncSession,
        certification: MakerspaceCertification,
        days_until_expiry: int
    ) -> bool:
        """Notify user their certification is expiring soon."""
        if not certification.user:
            result = await db.execute(
                select(User).where(User.id == certification.user_id)
            )
            user = result.scalar_one_or_none()
        else:
            user = certification.user

        if not user or not user.email:
            return False

        cert_type_name = (
            certification.certification_type.name
            if certification.certification_type
            else "Equipment"
        )
        user_name = user.full_name or user.first_name or user.username

        subject = f"Certification Expiring Soon: {cert_type_name}"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #E89B44;">Your Certification is Expiring</h2>
            <p>Hi {user_name},</p>
            <p>Your <strong>{cert_type_name}</strong> certification expires in <strong>{days_until_expiry} days</strong>.</p>

            <div style="background-color: #FFF9F0; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #E89B44;">
                <p><strong>Expiration Date:</strong> {certification.expires_at.strftime('%B %d, %Y') if certification.expires_at else 'N/A'}</p>
            </div>

            <p style="color: {COLORS['body']};">
                To continue using this equipment, please complete the renewal process before the expiration date.
            </p>

            <p style="text-align: center; margin: 30px 0;">
                <a href="{settings.frontend_url}/makerspace/certifications"
                   style="background-color: {COLORS['button']}; color: white; padding: 12px 30px;
                          text-decoration: none; border-radius: 5px; display: inline-block;">
                    Renew Now
                </a>
            </p>

            <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
            <p style="color: {COLORS['text_light']}; font-size: 12px;">
                {settings.app_name} Makerspace<br>
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        """

        return await send_email(user.email, subject, html)

    @staticmethod
    async def notify_certification_completed(
        db: AsyncSession,
        certification: MakerspaceCertification
    ) -> bool:
        """Notify user their certification is complete."""
        if not certification.user:
            result = await db.execute(
                select(User).where(User.id == certification.user_id)
            )
            user = result.scalar_one_or_none()
        else:
            user = certification.user

        if not user or not user.email:
            return False

        cert_type_name = (
            certification.certification_type.name
            if certification.certification_type
            else "Equipment"
        )
        user_name = user.full_name or user.first_name or user.username

        subject = f"Congratulations! Certification Complete: {cert_type_name}"
        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #27AE60;">Certification Completed!</h2>
            <p>Hi {user_name},</p>
            <p>Congratulations! You've successfully completed your <strong>{cert_type_name}</strong> certification!</p>

            <div style="background-color: #E8F5E9; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #27AE60;">
                <p>You can now book and use this equipment in the Makerspace.</p>
                {'<p><strong>Valid Until:</strong> ' + certification.expires_at.strftime("%B %d, %Y") + '</p>' if certification.expires_at else ''}
            </div>

            <p style="text-align: center; margin: 30px 0;">
                <a href="{settings.frontend_url}/makerspace"
                   style="background-color: #27AE60; color: white; padding: 12px 30px;
                          text-decoration: none; border-radius: 5px; display: inline-block;">
                    Start Making!
                </a>
            </p>

            <p style="color: {COLORS['body']};">Happy making!</p>

            <hr style="border: none; border-top: 1px solid {COLORS['divider']}; margin: 30px 0;">
            <p style="color: {COLORS['text_light']}; font-size: 12px;">
                {settings.app_name} Makerspace<br>
                This is an automated notification. Please do not reply to this email.
            </p>
        </div>
        """

        return await send_email(user.email, subject, html)

    # =========================================================================
    # Batch Notification Jobs (for scheduled tasks)
    # =========================================================================

    @staticmethod
    async def send_reservation_reminders(db: AsyncSession) -> int:
        """Send reminders for reservations happening tomorrow. Returns count sent."""
        tomorrow_start = datetime.now(timezone.utc).replace(
            hour=0, minute=0, second=0, microsecond=0
        ) + timedelta(days=1)
        tomorrow_end = tomorrow_start + timedelta(days=1)

        result = await db.execute(
            select(MakerspaceReservation)
            .options(
                selectinload(MakerspaceReservation.user),
                selectinload(MakerspaceReservation.resource)
            )
            .where(MakerspaceReservation.status.in_([
                ReservationStatus.pending,
                ReservationStatus.confirmed
            ]))
            .where(MakerspaceReservation.start_time >= tomorrow_start)
            .where(MakerspaceReservation.start_time < tomorrow_end)
            .where(MakerspaceReservation.reminder_sent_at.is_(None))
        )
        reservations = result.scalars().all()

        count = 0
        for reservation in reservations:
            if await MakerspaceNotificationService.notify_reservation_reminder(db, reservation):
                count += 1

        logger.info(f"Sent {count} makerspace reservation reminders")
        return count

    @staticmethod
    async def send_workshop_reminders(db: AsyncSession) -> int:
        """Send reminders for workshops happening tomorrow. Returns count sent."""
        tomorrow_start = datetime.now(timezone.utc).replace(
            hour=0, minute=0, second=0, microsecond=0
        ) + timedelta(days=1)
        tomorrow_end = tomorrow_start + timedelta(days=1)

        # Get workshops happening tomorrow
        workshops_result = await db.execute(
            select(MakerspaceWorkshop)
            .where(MakerspaceWorkshop.status == WorkshopStatus.published)
            .where(MakerspaceWorkshop.start_time >= tomorrow_start)
            .where(MakerspaceWorkshop.start_time < tomorrow_end)
        )
        workshops = workshops_result.scalars().all()

        count = 0
        for workshop in workshops:
            # Get registrations for this workshop
            reg_result = await db.execute(
                select(WorkshopRegistration)
                .options(selectinload(WorkshopRegistration.user))
                .where(WorkshopRegistration.workshop_id == workshop.id)
                .where(WorkshopRegistration.status.in_([
                    RegistrationStatus.registered,
                    RegistrationStatus.confirmed
                ]))
                .where(WorkshopRegistration.reminder_sent_at.is_(None))
            )
            registrations = reg_result.scalars().all()

            for registration in registrations:
                registration.workshop = workshop
                if await MakerspaceNotificationService.notify_workshop_reminder(db, registration):
                    count += 1

        logger.info(f"Sent {count} workshop reminders")
        return count

    @staticmethod
    async def send_certification_expiry_warnings(
        db: AsyncSession,
        days_before: int = 30
    ) -> int:
        """Send warnings for certifications expiring soon. Returns count sent."""
        warning_date = datetime.now(timezone.utc) + timedelta(days=days_before)

        result = await db.execute(
            select(MakerspaceCertification)
            .options(
                selectinload(MakerspaceCertification.user),
                selectinload(MakerspaceCertification.certification_type)
            )
            .where(MakerspaceCertification.status == CertificationStatus.active)
            .where(MakerspaceCertification.expires_at.isnot(None))
            .where(MakerspaceCertification.expires_at <= warning_date)
            .where(MakerspaceCertification.expires_at > datetime.now(timezone.utc))
        )
        certifications = result.scalars().all()

        count = 0
        for cert in certifications:
            days_until = (cert.expires_at - datetime.now(timezone.utc)).days
            if await MakerspaceNotificationService.notify_certification_expiring(db, cert, days_until):
                count += 1

        logger.info(f"Sent {count} certification expiry warnings")
        return count

    @staticmethod
    async def process_expired_waitlist_entries(db: AsyncSession) -> int:
        """Mark expired waitlist notifications and notify next in line. Returns count processed."""
        now = datetime.now(timezone.utc)

        result = await db.execute(
            select(MakerspaceWaitlist)
            .options(selectinload(MakerspaceWaitlist.resource))
            .where(MakerspaceWaitlist.status == WaitlistStatus.notified)
            .where(MakerspaceWaitlist.notification_expires_at < now)
        )
        expired_entries = result.scalars().all()

        count = 0
        for entry in expired_entries:
            entry.status = WaitlistStatus.expired
            count += 1

            # Find next person in line for the same resource and date
            next_result = await db.execute(
                select(MakerspaceWaitlist)
                .options(
                    selectinload(MakerspaceWaitlist.user),
                    selectinload(MakerspaceWaitlist.resource)
                )
                .where(MakerspaceWaitlist.resource_id == entry.resource_id)
                .where(MakerspaceWaitlist.preferred_date == entry.preferred_date)
                .where(MakerspaceWaitlist.status == WaitlistStatus.waiting)
                .order_by(MakerspaceWaitlist.position)
                .limit(1)
            )
            next_entry = next_result.scalar_one_or_none()

            if next_entry:
                await MakerspaceNotificationService.notify_waitlist_slot_available(db, next_entry)

        await db.commit()
        logger.info(f"Processed {count} expired waitlist entries")
        return count


# Singleton instance
makerspace_notification_service = MakerspaceNotificationService()
