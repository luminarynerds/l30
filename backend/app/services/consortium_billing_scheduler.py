# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Scheduled background jobs for automated consortium billing.

Handles:
- Automatic billing generation at configurable intervals
- Invoice creation for billing records
- Overdue notification and payment reminders
- Email delivery of invoices to consortium members
"""

import asyncio
import logging
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker

from app.core.config import settings
from app.models.multi_branch import (
    Consortium,
    ConsortiumBilling,
    ConsortiumSettings,
    BillingCycleType,
    BillingStatus,
)
from app.services.consortium_billing_service import ConsortiumBillingService
from app.services.consortium_invoice_export_service import ConsortiumInvoiceExportService


logger = logging.getLogger(__name__)


class ConsortiumBillingScheduler:

    def __init__(self):
        self.scheduler = AsyncIOScheduler()
        self.db_engine = None
        self.async_session_maker = None

    async def initialize(self, db_engine=None, async_session_maker=None):
        self.db_engine = db_engine
        self.async_session_maker = async_session_maker

    async def get_session(self) -> AsyncSession:
        if self.async_session_maker is None:
            from app.core.database import async_session_maker as default_maker
            self.async_session_maker = default_maker
        return self.async_session_maker()

    async def start(self):
        if self.scheduler.running:
            logger.warning("Scheduler is already running")
            return

        # Schedule monthly billing generation
        self.scheduler.add_job(
            self.generate_monthly_billing,
            CronTrigger(day=1, hour=0, minute=0),  # 1st of each month at midnight
            id="generate_monthly_billing",
            name="Generate Monthly Consortium Billing",
            replace_existing=True,
        )

        # Schedule quarterly billing generation
        self.scheduler.add_job(
            self.generate_quarterly_billing,
            CronTrigger(month="1,4,7,10", day=1, hour=0, minute=0),  # 1st of Q months
            id="generate_quarterly_billing",
            name="Generate Quarterly Consortium Billing",
            replace_existing=True,
        )

        # Schedule overdue invoice marking (daily at 1 AM)
        self.scheduler.add_job(
            self.mark_overdue_invoices,
            CronTrigger(hour=1, minute=0),
            id="mark_overdue_invoices",
            name="Mark Overdue Consortium Invoices",
            replace_existing=True,
        )

        # Schedule payment reminders (Fridays at 9 AM for invoices due within 7 days)
        self.scheduler.add_job(
            self.send_payment_reminders,
            CronTrigger(day_of_week=4, hour=9, minute=0),  # Friday 9 AM
            id="send_payment_reminders",
            name="Send Consortium Payment Reminders",
            replace_existing=True,
        )

        self.scheduler.start()
        logger.info("Consortium billing scheduler started")

    async def stop(self):
        if self.scheduler.running:
            self.scheduler.shutdown()
            logger.info("Consortium billing scheduler stopped")

    async def generate_monthly_billing(self):
        try:
            async with await self.get_session() as session:
                logger.info("Starting monthly billing generation")

                # Get all consortiums with monthly billing cycle
                result = await session.execute(
                    select(Consortium).join(
                        ConsortiumSettings
                    ).where(
                        ConsortiumSettings.billing_cycle == BillingCycleType.MONTHLY
                    )
                )
                consortiums = result.scalars().all()

                for consortium in consortiums:
                    await self._generate_and_invoice_for_consortium(
                        session,
                        consortium.id,
                        period_days=30,
                    )

                logger.info(f"Monthly billing generation completed for {len(consortiums)} consortiums")

        except Exception as e:
            logger.error(f"Error in monthly billing generation: {e}", exc_info=True)

    async def generate_quarterly_billing(self):
        try:
            async with await self.get_session() as session:
                logger.info("Starting quarterly billing generation")

                # Get all consortiums with quarterly billing cycle
                result = await session.execute(
                    select(Consortium).join(
                        ConsortiumSettings
                    ).where(
                        ConsortiumSettings.billing_cycle == BillingCycleType.QUARTERLY
                    )
                )
                consortiums = result.scalars().all()

                for consortium in consortiums:
                    await self._generate_and_invoice_for_consortium(
                        session,
                        consortium.id,
                        period_days=90,
                    )

                logger.info(f"Quarterly billing generation completed for {len(consortiums)} consortiums")

        except Exception as e:
            logger.error(f"Error in quarterly billing generation: {e}", exc_info=True)

    async def _generate_and_invoice_for_consortium(
        self,
        session: AsyncSession,
        consortium_id: int,
        period_days: int = 30,
    ):
        try:
            billing_service = ConsortiumBillingService(session)

            # Calculate period
            end_date = date.today()
            start_date = end_date - timedelta(days=period_days)

            # Generate billing
            billing_records = await billing_service.generate_billing_for_period(
                consortium_id,
                start_date,
                end_date,
            )

            if billing_records:
                # Create invoice for all records
                invoice_records = await billing_service.create_invoice(
                    [r.id for r in billing_records],
                    due_days=30,
                )

                logger.info(
                    f"Generated {len(billing_records)} billing records and "
                    f"created invoice {invoice_records[0].invoice_number if invoice_records else 'N/A'} "
                    f"for consortium {consortium_id}"
                )

                # Send invoices to members (optional - requires email configuration)
                if settings.resend_api_key:
                    await self._send_invoices_to_members(
                        session,
                        invoice_records,
                    )
            else:
                logger.info(f"No billing records to generate for consortium {consortium_id}")

        except Exception as e:
            logger.error(
                f"Error generating billing for consortium {consortium_id}: {e}",
                exc_info=True,
            )

    async def mark_overdue_invoices(self):
        try:
            async with await self.get_session() as session:
                billing_service = ConsortiumBillingService(session)

                # Mark overdue for all consortiums
                count = await billing_service.mark_overdue()

                if count > 0:
                    logger.info(f"Marked {count} invoices as overdue")

        except Exception as e:
            logger.error(f"Error marking overdue invoices: {e}", exc_info=True)

    async def send_payment_reminders(self):
        try:
            async with await self.get_session() as session:
                today = date.today()
                due_soon_date = today + timedelta(days=7)

                # Find invoices due within 7 days
                result = await session.execute(
                    select(ConsortiumBilling).where(
                        and_(
                            ConsortiumBilling.status == BillingStatus.INVOICED,
                            ConsortiumBilling.due_date >= today,
                            ConsortiumBilling.due_date <= due_soon_date,
                        )
                    )
                )
                invoices = result.scalars().all()

                if invoices:
                    logger.info(f"Found {len(invoices)} invoices due within 7 days")
                    # Email sending logic would go here
                    # await self._send_reminder_emails(invoices)
                else:
                    logger.info("No invoices due within 7 days")

        except Exception as e:
            logger.error(f"Error sending payment reminders: {e}", exc_info=True)

    async def _send_invoices_to_members(
        self,
        session: AsyncSession,
        invoice_records: list[ConsortiumBilling],
    ):
        try:
            # TODO: implement via app.core.email.send_email() (supports PDF attachments)
            logger.info(
                f"Would send {len(invoice_records)} invoices to consortium members via email"
            )
        except Exception as e:
            logger.error(f"Error sending invoices to members: {e}", exc_info=True)

    def get_scheduler(self):
        return self.scheduler

    def get_job_status(self, job_id: str):
        job = self.scheduler.get_job(job_id)
        if not job:
            return None

        return {
            "id": job.id,
            "name": job.name,
            "next_run_time": job.next_run_time,
            "trigger": str(job.trigger),
        }

    def get_all_jobs(self):
        return [
            {
                "id": job.id,
                "name": job.name,
                "next_run_time": job.next_run_time,
                "trigger": str(job.trigger),
            }
            for job in self.scheduler.get_jobs()
        ]


# Global scheduler instance
_scheduler = None


def get_scheduler() -> ConsortiumBillingScheduler:
    global _scheduler
    if _scheduler is None:
        _scheduler = ConsortiumBillingScheduler()
    return _scheduler
