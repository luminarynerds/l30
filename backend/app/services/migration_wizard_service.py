"""Library migration wizard service.

Handles file upload, analysis, field mapping, dry-run, and execution for
migrating data from other ILS systems (Sirsi, Koha, generic CSV).
"""

import io
import csv as csv_mod
from pathlib import Path
from datetime import datetime, timedelta
from typing import Any, Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.migration_job import MigrationJob, MigrationJobStatus, MigrationSourceSystem
from app.models.user import User


class MigrationWizardService:
    """Service for managing library data migrations."""

    TEMP_DIR = Path("/tmp/lsc_migrations")

    @classmethod
    async def upload(
        cls,
        db: AsyncSession,
        content: bytes,
        filename: str,
        source_system: str,
        user_id: int,
    ) -> MigrationJob:
        """Upload file and create migration job.

        Args:
            db: Database session
            content: File content
            filename: Original filename
            source_system: "sirsi" | "koha" | "csv"
            user_id: ID of uploading user

        Returns:
            Created MigrationJob
        """
        # Save file
        cls.TEMP_DIR.mkdir(parents=True, exist_ok=True)
        file_path = cls.TEMP_DIR / f"migration_{datetime.now().timestamp()}_{filename}"
        file_path.write_bytes(content)

        # Create job
        job = MigrationJob(
            status=MigrationJobStatus.ANALYZING,
            source_system=source_system,
            original_filename=filename,
            file_path=str(file_path),
            file_size_bytes=len(content),
            created_by_id=user_id,
        )
        db.add(job)
        await db.flush()
        job_id = job.id

        # Analyze in background (immediately for now, can be async task later)
        await cls.analyze(db, job)

        await db.commit()
        return job

    @classmethod
    async def analyze(cls, db: AsyncSession, job: MigrationJob) -> MigrationJob:
        """Analyze uploaded file to detect columns and data quality.

        Args:
            db: Database session
            job: MigrationJob to analyze

        Returns:
            Updated MigrationJob with analysis_report
        """
        try:
            content = Path(job.file_path).read_bytes()

            # Parse file and detect system
            if job.source_system == MigrationSourceSystem.SIRSI:
                rows, columns = cls._parse_sirsi_csv(content)
                suggested_mapping = cls._sirsi_field_mapping(columns)
                detected_system = "sirsi"
            elif job.source_system == MigrationSourceSystem.KOHA:
                rows, columns = cls._parse_koha_csv(content)
                suggested_mapping = cls._koha_field_mapping(columns)
                detected_system = "koha"
            else:
                # Generic CSV
                rows, columns = cls._parse_generic_csv(content)
                suggested_mapping = {}
                detected_system = "csv"

            sample_rows = rows[:5] if rows else []
            job.total_rows = len(rows)
            job.analysis_report = {
                "detected_columns": columns,
                "total_rows": len(rows),
                "sample_rows": sample_rows,
                "warnings": [],
                "suggested_mapping": suggested_mapping,
                "source_system_detected": detected_system,
            }
            job.status = MigrationJobStatus.READY

        except Exception as e:
            job.status = MigrationJobStatus.FAILED
            job.error_log = {"analyze_error": str(e)}

        await db.commit()
        return job

    @classmethod
    async def get_job(db: AsyncSession, job_id: int) -> Optional[MigrationJob]:
        """Fetch migration job by ID."""
        result = await db.execute(select(MigrationJob).where(MigrationJob.id == job_id))
        return result.scalar_one_or_none()

    @classmethod
    async def configure(
        cls,
        db: AsyncSession,
        job: MigrationJob,
        field_mapping: dict[str, str],
        options: dict[str, Any],
    ) -> MigrationJob:
        """Save field mapping and options, move to mapping state."""
        job.field_mapping = field_mapping
        job.options = options
        job.status = MigrationJobStatus.MAPPING
        await db.commit()
        return job

    @classmethod
    async def execute_dry_run(
        cls,
        db: AsyncSession,
        job: MigrationJob,
    ) -> MigrationJob:
        """Simulate import without writing to database.

        Returns report of what would be created/updated/skipped.
        """
        job.status = MigrationJobStatus.DRY_RUN

        try:
            content = Path(job.file_path).read_bytes()

            # Parse file with user's mapping
            if job.source_system == MigrationSourceSystem.SIRSI:
                rows, _ = cls._parse_sirsi_csv(content)
            elif job.source_system == MigrationSourceSystem.KOHA:
                rows, _ = cls._parse_koha_csv(content)
            else:
                rows, _ = cls._parse_generic_csv(content)

            # Simulate import
            would_create = 0
            would_update = 0
            would_skip = 0
            sample_records = []
            validation_errors = []

            for i, row in enumerate(rows[:100]):  # Sample first 100
                # Basic validation
                if not row or all(not v for v in row.values()):
                    would_skip += 1
                    continue

                # For demo: assume we'd create new records
                would_create += 1
                if len(sample_records) < 5:
                    sample_records.append(row)

            job.dry_run_report = {
                "would_create": would_create,
                "would_update": would_update,
                "would_skip": would_skip,
                "sample_records": sample_records,
                "warnings": [],
                "validation_errors": validation_errors,
            }

        except Exception as e:
            job.status = MigrationJobStatus.FAILED
            job.error_log = {"dry_run_error": str(e)}

        await db.commit()
        return job

    @classmethod
    async def execute(
        cls,
        db: AsyncSession,
        job: MigrationJob,
    ) -> MigrationJob:
        """Execute actual import with database writes."""
        job.status = MigrationJobStatus.RUNNING
        job.started_at = datetime.utcnow()

        try:
            content = Path(job.file_path).read_bytes()

            # Parse file
            if job.source_system == MigrationSourceSystem.SIRSI:
                rows, _ = cls._parse_sirsi_csv(content)
            elif job.source_system == MigrationSourceSystem.KOHA:
                rows, _ = cls._parse_koha_csv(content)
            else:
                rows, _ = cls._parse_generic_csv(content)

            # Process rows (stub: would actually create records)
            created = 0
            failed = 0
            for i, row in enumerate(rows):
                try:
                    # Stub: actual import logic would go here
                    # For now, just track progress
                    created += 1
                    job.processed_rows = i + 1
                except Exception as e:
                    failed += 1
                    job.failed_rows = failed
                    if not job.error_log:
                        job.error_log = {}
                    job.error_log[f"row_{i}"] = str(e)

            job.status = MigrationJobStatus.COMPLETED
            job.completed_at = datetime.utcnow()
            job.rollback_available_until = datetime.utcnow() + timedelta(hours=24)

        except Exception as e:
            job.status = MigrationJobStatus.FAILED
            job.completed_at = datetime.utcnow()
            if not job.error_log:
                job.error_log = {}
            job.error_log["execute_error"] = str(e)

        await db.commit()
        return job

    @classmethod
    async def rollback(
        cls,
        db: AsyncSession,
        job: MigrationJob,
    ) -> MigrationJob:
        """Undo completed migration (delete imported records)."""
        if job.status != MigrationJobStatus.COMPLETED:
            raise ValueError("Can only rollback completed migrations")

        # Stub: would delete records created by this migration
        job.status = MigrationJobStatus.ROLLED_BACK
        await db.commit()
        return job

    # ── Parsers for different source systems ────────────────────────────────

    @staticmethod
    def _parse_sirsi_csv(content: bytes) -> tuple[list[dict[str, str]], list[str]]:
        """Parse Sirsi/Symphony CSV export."""
        text = content.decode("utf-8", errors="replace")
        reader = csv_mod.DictReader(io.StringIO(text))
        rows = list(reader) if reader.fieldnames else []
        columns = reader.fieldnames or []
        return rows, columns

    @staticmethod
    def _parse_koha_csv(content: bytes) -> tuple[list[dict[str, str]], list[str]]:
        """Parse Koha CSV export."""
        text = content.decode("utf-8", errors="replace")
        reader = csv_mod.DictReader(io.StringIO(text))
        rows = list(reader) if reader.fieldnames else []
        columns = reader.fieldnames or []
        return rows, columns

    @staticmethod
    def _parse_generic_csv(content: bytes) -> tuple[list[dict[str, str]], list[str]]:
        """Parse generic CSV with unknown structure."""
        text = content.decode("utf-8", errors="replace")
        reader = csv_mod.DictReader(io.StringIO(text))
        rows = list(reader) if reader.fieldnames else []
        columns = reader.fieldnames or []
        return rows, columns

    @staticmethod
    def _sirsi_field_mapping(columns: list[str]) -> dict[str, str]:
        """Suggest LSC field mapping for Sirsi columns."""
        mapping = {}
        sirsi_to_lsc = {
            "PATRON_ID": "barcode",
            "PATRON_NAME": "full_name",
            "PATRON_EMAIL": "email",
            "PATRON_PHONE": "phone",
            "PATRON_TYPE": "patron_type",
            "ITEM_ID": "barcode",
            "ITEM_TITLE": "title",
            "ITEM_AUTHOR": "author",
            "ITEM_ISBN": "isbn",
            "ITEM_TYPE": "item_type",
            "CHECKOUT_DATE": "checked_out_at",
            "DUE_DATE": "due_date",
        }
        for col in columns:
            for sirsi_col, lsc_field in sirsi_to_lsc.items():
                if sirsi_col.lower() in col.lower():
                    mapping[col] = lsc_field
                    break
        return mapping

    @staticmethod
    def _koha_field_mapping(columns: list[str]) -> dict[str, str]:
        """Suggest LSC field mapping for Koha columns."""
        mapping = {}
        koha_to_lsc = {
            "borrowernumber": "barcode",
            "surname": "last_name",
            "firstname": "first_name",
            "email": "email",
            "phone": "phone",
            "categorycode": "patron_type",
            "biblionumber": "catalog_id",
            "title": "title",
            "author": "author",
            "isbn": "isbn",
            "itemtype": "item_type",
            "issuedate": "checked_out_at",
            "date_due": "due_date",
        }
        for col in columns:
            for koha_col, lsc_field in koha_to_lsc.items():
                if koha_col.lower() == col.lower():
                    mapping[col] = lsc_field
                    break
        return mapping
