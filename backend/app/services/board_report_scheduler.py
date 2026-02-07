"""Board Report Scheduler Service

Handles automated scheduling and execution of board report generation using APScheduler.
"""

import asyncio
import logging
from datetime import datetime, timedelta, timezone
from typing import Optional

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

from ..core.config import get_settings
from ..models.board.report import ReportSchedule, BoardReport
from .board_report_service import BoardReportService
from .board_report_email_service import BoardReportEmailService
from .unified_scheduler import ScheduleType, get_scheduling_service

logger = logging.getLogger(__name__)
settings = get_settings()


class BoardReportScheduler:
    """Manages automated board report generation schedules."""

    def __init__(self):
        self.scheduler: Optional[AsyncIOScheduler] = None
        self.engine = None
        self.async_session_maker = None

    async def init(self):
        """Initialize scheduler and database connection."""
        try:
            # Create async engine
            self.engine = create_async_engine(settings.DATABASE_URL, echo=False)
            self.async_session_maker = sessionmaker(
                self.engine, class_=AsyncSession, expire_on_commit=False
            )

            # Create scheduler
            self.scheduler = AsyncIOScheduler()
            logger.info("Board Report Scheduler initialized")

            # Load existing schedules
            await self._load_schedules()

            # Start scheduler
            if not self.scheduler.running:
                self.scheduler.start()
                logger.info("Board Report Scheduler started")

        except Exception as e:
            logger.error(f"Failed to initialize scheduler: {e}", exc_info=True)
            raise

    async def shutdown(self):
        """Shutdown scheduler and database connection."""
        try:
            if self.scheduler and self.scheduler.running:
                self.scheduler.shutdown(wait=False)
                logger.info("Board Report Scheduler stopped")

            if self.engine:
                await self.engine.dispose()
                logger.info("Database connection closed")

        except Exception as e:
            logger.error(f"Error during scheduler shutdown: {e}", exc_info=True)

    async def _load_schedules(self):
        """Load active schedules from database and register with scheduler."""
        try:
            async with self.async_session_maker() as db:
                query = select(ReportSchedule).where(ReportSchedule.is_active == True)
                result = await db.execute(query)
                schedules = result.scalars().all()

                for schedule in schedules:
                    await self._register_schedule(db, schedule)

                logger.info(f"Loaded {len(schedules)} active report schedules")

        except Exception as e:
            logger.error(f"Failed to load schedules: {e}", exc_info=True)

    async def _register_schedule(self, db: AsyncSession, schedule: ReportSchedule):
        """Register a schedule with the scheduler."""
        try:
            job_id = f"board_report_{schedule.id}"

            # Remove existing job if present
            try:
                self.scheduler.remove_job(job_id)
            except Exception:
                pass

            # Build cron trigger based on frequency
            if schedule.frequency == "monthly":
                day = schedule.day_of_month or 1
                hour, minute = self._parse_time(schedule.time_of_day)
                trigger = CronTrigger(day=day, hour=hour, minute=minute)

            elif schedule.frequency == "quarterly":
                day = schedule.day_of_month or 1
                hour, minute = self._parse_time(schedule.time_of_day)
                # Run on the 1st, 4th, 7th, and 10th months
                trigger = CronTrigger(month="1-12/3", day=day, hour=hour, minute=minute)

            elif schedule.frequency == "annually":
                hour, minute = self._parse_time(schedule.time_of_day)
                trigger = CronTrigger(month=1, day=1, hour=hour, minute=minute)

            else:
                logger.warning(f"Unknown frequency: {schedule.frequency}")
                return

            # Calculate next run time
            next_run = trigger.get_next_fire_time(None, datetime.now(timezone.utc))
            schedule.next_run_at = next_run

            # Add job to scheduler
            self.scheduler.add_job(
                self._execute_report_generation,
                trigger=trigger,
                id=job_id,
                args=(schedule.id,),
                name=f"Board Report: {schedule.name}",
                replace_existing=True,
            )

            await db.commit()
            logger.info(f"Registered schedule {schedule.id}: {schedule.name} (next run: {next_run})")

        except Exception as e:
            logger.error(f"Failed to register schedule {schedule.id}: {e}", exc_info=True)

    async def _execute_report_generation(self, schedule_id: int):
        """Execute board report generation for a schedule."""
        try:
            async with self.async_session_maker() as db:
                # Fetch schedule
                query = select(ReportSchedule).where(ReportSchedule.id == schedule_id)
                result = await db.execute(query)
                schedule = result.scalars().first()

                if not schedule:
                    logger.warning(f"Schedule {schedule_id} not found")
                    return

                logger.info(f"Executing scheduled report generation: {schedule.name}")

                try:
                    # Calculate report period
                    end_date = datetime.now(timezone.utc)
                    if schedule.frequency == "monthly":
                        start_date = end_date.replace(day=1)
                    elif schedule.frequency == "quarterly":
                        quarter_start_month = ((end_date.month - 1) // 3) * 3 + 1
                        start_date = end_date.replace(month=quarter_start_month, day=1)
                    else:  # annually
                        start_date = end_date.replace(month=1, day=1)

                    # Generate report
                    service = BoardReportService(db)
                    report_data = await service.generate_board_report(
                        start_date=start_date,
                        end_date=end_date,
                        template_id=schedule.template_id,
                        comparison_enabled=schedule.include_comparison,
                    )

                    # Get narrative prompts
                    prompts = await service.get_narrative_prompts(report_data)
                    report_data["narrative_prompts"] = prompts

                    # Save report
                    db_report = await service.save_report_to_db(
                        report_data=report_data,
                        template_id=schedule.template_id,
                        recipient_emails=schedule.recipient_emails,
                    )

                    # Generate export files
                    if schedule.report_format in ["powerpoint", "both"]:
                        from .board_report_generator import BoardReportGenerator
                        template = await service.get_template_by_id(schedule.template_id) if schedule.template_id else None
                        template_config = template.branding if template and template.branding else {}
                        generator = BoardReportGenerator(template_config)
                        db_report.file_powerpoint = generator.generate_powerpoint(
                            report_data=report_data,
                            title="Board Report",
                            organization="Library System",
                        )

                    if schedule.report_format in ["pdf", "both"]:
                        from .board_report_generator import BoardReportGenerator
                        template = await service.get_template_by_id(schedule.template_id) if schedule.template_id else None
                        template_config = template.branding if template and template.branding else {}
                        generator = BoardReportGenerator(template_config)
                        db_report.file_pdf = generator.generate_pdf(
                            report_data=report_data,
                            title="Board Report",
                            organization="Library System",
                        )

                    db_report.format_generated = schedule.report_format
                    db_report.generated_at = datetime.now(timezone.utc)
                    db_report.status = "generated"

                    # Send emails if configured
                    if schedule.recipient_emails:
                        success, error = await BoardReportEmailService.send_report_to_recipients(
                            db=db,
                            report=db_report,
                            recipient_emails=schedule.recipient_emails,
                            include_attachments=True,
                        )
                        if not success:
                            logger.warning(f"Failed to send report emails: {error}")

                    await db.commit()

                    # Update schedule
                    schedule.last_run_at = datetime.now(timezone.utc)
                    schedule.last_status = "success"
                    schedule.last_error = None

                    # Calculate next run
                    job = self.scheduler.get_job(f"board_report_{schedule.id}")
                    if job:
                        next_run = job.trigger.get_next_fire_time(job.next_run_time, datetime.now(timezone.utc))
                        schedule.next_run_at = next_run

                    await db.commit()

                    logger.info(f"Successfully generated scheduled report: {schedule.name}")

                except Exception as e:
                    logger.error(f"Error generating report for schedule {schedule_id}: {e}", exc_info=True)
                    schedule.last_run_at = datetime.now(timezone.utc)
                    schedule.last_status = "failed"
                    schedule.last_error = str(e)
                    await db.commit()

        except Exception as e:
            logger.error(f"Error in scheduled report execution: {e}", exc_info=True)

    @staticmethod
    def _parse_time(time_str: Optional[str]) -> tuple[int, int]:
        """Parse time string HH:MM to hours and minutes."""
        if not time_str:
            return 9, 0  # Default to 9:00 AM
        try:
            parts = time_str.split(":")
            return int(parts[0]), int(parts[1])
        except (ValueError, IndexError):
            logger.warning(f"Invalid time format: {time_str}, using default 09:00")
            return 9, 0

    async def add_schedule(self, db: AsyncSession, schedule: ReportSchedule):
        """Add a new schedule to the scheduler."""
        await self._register_schedule(db, schedule)

    async def update_schedule(self, db: AsyncSession, schedule: ReportSchedule):
        """Update an existing schedule."""
        await self._register_schedule(db, schedule)

    async def remove_schedule(self, schedule_id: int):
        """Remove a schedule from the scheduler."""
        try:
            job_id = f"board_report_{schedule_id}"
            self.scheduler.remove_job(job_id)
            logger.info(f"Removed schedule {schedule_id} from scheduler")
        except Exception as e:
            logger.warning(f"Schedule {schedule_id} not found in scheduler: {e}")

    def register_with_unified_scheduler(self) -> None:
        """Register board report scheduler instance with unified scheduler.

        This allows the unified scheduler to manage and monitor board report
        generation jobs alongside other scheduled jobs in the system.
        """
        unified_scheduler = get_scheduling_service()
        if unified_scheduler and self.scheduler:
            try:
                unified_scheduler.scheduler = self.scheduler
                logger.info("Registered board report scheduler with unified scheduler")
            except Exception as e:
                logger.warning(f"Failed to register with unified scheduler: {e}")


# Global scheduler instance
_board_report_scheduler: Optional[BoardReportScheduler] = None


def get_board_report_scheduler() -> BoardReportScheduler:
    """Get the global board report scheduler instance."""
    global _board_report_scheduler
    if _board_report_scheduler is None:
        _board_report_scheduler = BoardReportScheduler()
    return _board_report_scheduler
