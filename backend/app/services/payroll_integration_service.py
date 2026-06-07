# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later

import csv
import io
import json
import uuid
from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Dict, List, Optional, Tuple
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import and_, func
from app.core.logging import get_logger

from app.models.fair_scheduling import (
    PayrollRecord, PayrollExportBatch, PayrollExportStatus,
    StaffSchedulingProfile, EmploymentType,
)
from app.models.staff_schedule_fairness import (
    StaffShift, FairnessShiftType, ShiftStatus,
)
from app.models.user import User
from app.services.pay_rate_service import PayRateService

logger = get_logger(__name__)


class PayrollIntegrationService:

    def __init__(self, db: AsyncSession):
        self.db = db

    async def generate_payroll_records(
        self,
        branch_id: Optional[int],
        pay_period_start: date,
        pay_period_end: date,
    ) -> List[PayrollRecord]:
        from sqlalchemy import select
        conditions = [
            StaffShift.shift_date >= pay_period_start,
            StaffShift.shift_date <= pay_period_end,
            StaffShift.status.in_([ShiftStatus.COMPLETED, ShiftStatus.CONFIRMED]),
        ]
        if branch_id:
            conditions.append(StaffShift.branch_id == branch_id)
        shifts = (await self.db.execute(
            select(StaffShift).where(and_(*conditions))
            .order_by(StaffShift.staff_id, StaffShift.shift_date)
        )).scalars().all()

        records = []
        # Track weekly hours per staff for overtime calculation
        staff_weekly_hours: Dict[int, Dict[date, float]] = {}

        for shift in shifts:
            sid = shift.staff_id

            # Get or initialize weekly tracking
            week_start = shift.shift_date - timedelta(days=shift.shift_date.weekday())
            if sid not in staff_weekly_hours:
                staff_weekly_hours[sid] = {}
            if week_start not in staff_weekly_hours[sid]:
                staff_weekly_hours[sid][week_start] = 0.0

            # Check for existing record
            existing = (await self.db.execute(
                select(PayrollRecord).where(and_(
                    PayrollRecord.staff_id == sid,
                    PayrollRecord.shift_id == shift.id,
                ))
            )).scalars().first()
            if existing:
                records.append(existing)
                staff_weekly_hours[sid][week_start] += existing.regular_hours + existing.overtime_hours
                continue

            # Get staff profile for rate info
            profile = (await self.db.execute(
                select(StaffSchedulingProfile).where(StaffSchedulingProfile.staff_id == sid)
            )).scalars().first()

            actual_hours = shift.actual_hours if shift.actual_hours is not None else shift.scheduled_hours
            rate = await PayRateService(self.db).get_rate_for_date(sid, shift.shift_date)

            # Calculate hours breakdown
            prior_weekly = staff_weekly_hours[sid][week_start]
            max_regular = 40.0 if (profile and profile.employment_type == EmploymentType.FULL_TIME) else 25.0

            regular_hours = min(actual_hours, max(0, max_regular - prior_weekly))
            overtime_hours = max(0, actual_hours - regular_hours)
            holiday_hours = actual_hours if shift.is_holiday else 0.0
            weekend_diff_hours = actual_hours if shift.is_weekend and not shift.is_holiday else 0.0

            # Evening differential (shifts ending after 6pm)
            evening_diff_hours = 0.0
            if shift.scheduled_end and shift.scheduled_end.hour >= 18:
                evening_diff_hours = actual_hours

            # If holiday, all hours are holiday (not regular/OT)
            if shift.is_holiday:
                holiday_hours = actual_hours
                regular_hours = 0.0
                overtime_hours = 0.0

            if rate is not None:
                D = Decimal
                regular_pay = (D(regular_hours) * rate).quantize(D("0.01"))
                overtime_pay_val = (D(overtime_hours) * rate * D("1.5")).quantize(D("0.01"))
                holiday_pay_val = (D(holiday_hours) * rate * D("1.5")).quantize(D("0.01"))
                weekend_diff_pay = (D(weekend_diff_hours) * rate * D("0.10")).quantize(D("0.01"))
                evening_diff_pay = (D(evening_diff_hours) * rate * D("0.05")).quantize(D("0.01"))
                total_pay = regular_pay + overtime_pay_val + holiday_pay_val + weekend_diff_pay + evening_diff_pay
                no_rate_flag = None
            else:
                regular_pay = overtime_pay_val = holiday_pay_val = None
                weekend_diff_pay = evening_diff_pay = total_pay = None
                no_rate_flag = "No pay rate on file"

            base_disc = (
                f"Scheduled: {shift.scheduled_hours}h, Actual: {shift.actual_hours}h"
                if shift.actual_hours is not None and abs((shift.actual_hours or 0) - (shift.scheduled_hours or 0)) > 0.25
                else (
                    f"Missing clock-out -- defaulted to scheduled {shift.scheduled_hours}h"
                    if shift.actual_hours is None and shift.scheduled_hours is not None
                    else None
                )
            )
            discrepancy_notes = "; ".join(p for p in (base_disc, no_rate_flag) if p) or None

            record = PayrollRecord(
                staff_id=sid,
                shift_id=shift.id,
                pay_period_start=pay_period_start,
                pay_period_end=pay_period_end,
                regular_hours=round(regular_hours, 2),
                overtime_hours=round(overtime_hours, 2),
                holiday_hours=round(holiday_hours, 2),
                weekend_differential_hours=round(weekend_diff_hours, 2),
                evening_differential_hours=round(evening_diff_hours, 2),
                scheduled_hours=shift.scheduled_hours,
                actual_hours=shift.actual_hours,
                hourly_rate_at_pay=rate,
                regular_pay=regular_pay,
                overtime_pay=overtime_pay_val,
                holiday_pay=holiday_pay_val,
                weekend_differential_pay=weekend_diff_pay,
                evening_differential_pay=evening_diff_pay,
                total_pay=total_pay,
                discrepancy_notes=discrepancy_notes,
            )

            self.db.add(record)
            records.append(record)
            staff_weekly_hours[sid][week_start] += actual_hours

        await self.db.commit()
        return records

    async def export_payroll(
        self,
        branch_id: Optional[int],
        pay_period_start: date,
        pay_period_end: date,
        export_format: str = "csv",
        exported_by_id: Optional[int] = None,
    ) -> Tuple[PayrollExportBatch, str]:
        # Generate records if not already done
        records = await self.generate_payroll_records(branch_id, pay_period_start, pay_period_end)

        # Create batch
        batch = PayrollExportBatch(
            batch_id=f"PAY-{uuid.uuid4().hex[:12].upper()}",
            branch_id=branch_id,
            pay_period_start=pay_period_start,
            pay_period_end=pay_period_end,
            total_records=len(records),
            total_regular_hours=sum(r.regular_hours for r in records),
            total_overtime_hours=sum(r.overtime_hours for r in records),
            total_holiday_hours=sum(r.holiday_hours for r in records),
            export_format=export_format,
            exported_by_id=exported_by_id,
        )

        try:
            if export_format == "csv":
                data = self._export_csv(records)
            elif export_format == "json":
                data = self._export_json(records, batch)
            else:
                data = self._export_csv(records)  # Default to CSV

            batch.export_status = PayrollExportStatus.EXPORTED
            batch.exported_at = datetime.now()

            # Mark records as exported
            for record in records:
                record.export_status = PayrollExportStatus.EXPORTED
                record.exported_at = datetime.now()
                record.export_batch_id = batch.batch_id

        except Exception as e:  # noqa: BLE001 -- export job boundary: any failure marks batch as ERROR for retry, must not crash route
            batch.export_status = PayrollExportStatus.ERROR
            batch.error_message = str(e)
            data = ""
            logger.error(f"Payroll export failed: {e}")

        self.db.add(batch)
        await self.db.commit()
        return batch, data

    async def get_payroll_summary(
        self,
        branch_id: Optional[int],
        pay_period_start: date,
        pay_period_end: date,
    ) -> Dict:
        from sqlalchemy import select
        records = (await self.db.execute(
            select(PayrollRecord).where(and_(
                PayrollRecord.pay_period_start == pay_period_start,
                PayrollRecord.pay_period_end == pay_period_end,
            ))
        )).scalars().all()

        # Group by staff
        staff_summary = {}
        for record in records:
            sid = record.staff_id
            if sid not in staff_summary:
                user = (await self.db.execute(
                    select(User).where(User.id == sid)
                )).scalars().first()
                name = f"{user.first_name} {user.last_name}" if user and hasattr(user, 'first_name') else f"#{sid}"
                staff_summary[sid] = {
                    "staff_id": sid,
                    "name": name,
                    "regular_hours": 0,
                    "overtime_hours": 0,
                    "holiday_hours": 0,
                    "weekend_differential_hours": 0,
                    "evening_differential_hours": 0,
                    "total_hours": 0,
                    "shifts_count": 0,
                    "has_discrepancy": False,
                }
            s = staff_summary[sid]
            s["regular_hours"] += record.regular_hours
            s["overtime_hours"] += record.overtime_hours
            s["holiday_hours"] += record.holiday_hours
            s["weekend_differential_hours"] += record.weekend_differential_hours
            s["evening_differential_hours"] += record.evening_differential_hours
            s["total_hours"] += record.regular_hours + record.overtime_hours + record.holiday_hours
            s["shifts_count"] += 1
            if record.discrepancy_notes:
                s["has_discrepancy"] = True

        return {
            "pay_period_start": str(pay_period_start),
            "pay_period_end": str(pay_period_end),
            "total_records": len(records),
            "total_regular_hours": round(sum(r.regular_hours for r in records), 2),
            "total_overtime_hours": round(sum(r.overtime_hours for r in records), 2),
            "total_holiday_hours": round(sum(r.holiday_hours for r in records), 2),
            "staff_details": list(staff_summary.values()),
            "records_with_discrepancy": sum(1 for r in records if r.discrepancy_notes),
            "pending_approval": sum(1 for r in records if not r.is_approved),
        }

    async def approve_payroll(
        self,
        pay_period_start: date,
        pay_period_end: date,
        approved_by_id: int,
        staff_id: Optional[int] = None,
    ) -> int:
        from sqlalchemy import select
        conditions = [
            PayrollRecord.pay_period_start == pay_period_start,
            PayrollRecord.pay_period_end == pay_period_end,
            PayrollRecord.is_approved == False,  # noqa: E712
        ]
        if staff_id:
            conditions.append(PayrollRecord.staff_id == staff_id)
        records = (await self.db.execute(
            select(PayrollRecord).where(and_(*conditions))
        )).scalars().all()
        for record in records:
            record.is_approved = True
            record.approved_by_id = approved_by_id
            record.approved_at = datetime.now()

        await self.db.commit()
        return len(records)

    def _export_csv(self, records: List[PayrollRecord]) -> str:
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow([
            "Staff ID", "Shift ID", "Pay Period Start", "Pay Period End",
            "Regular Hours", "Overtime Hours", "Holiday Hours",
            "Weekend Diff Hours", "Evening Diff Hours",
            "OT Multiplier", "Holiday Multiplier",
            "Weekend Diff Rate", "Evening Diff Rate",
            "Scheduled Hours", "Actual Hours", "Discrepancy Notes",
        ])

        for r in records:
            writer.writerow([
                r.staff_id, r.shift_id, r.pay_period_start, r.pay_period_end,
                r.regular_hours, r.overtime_hours, r.holiday_hours,
                r.weekend_differential_hours, r.evening_differential_hours,
                r.overtime_multiplier, r.holiday_multiplier,
                r.weekend_differential, r.evening_differential,
                r.scheduled_hours, r.actual_hours or "", r.discrepancy_notes or "",
            ])

        return output.getvalue()

    def _export_json(self, records: List[PayrollRecord], batch: PayrollExportBatch) -> str:
        data = {
            "batch_id": batch.batch_id,
            "pay_period_start": str(batch.pay_period_start),
            "pay_period_end": str(batch.pay_period_end),
            "exported_at": datetime.now().isoformat(),
            "records": [
                {
                    "staff_id": r.staff_id,
                    "shift_id": r.shift_id,
                    "regular_hours": r.regular_hours,
                    "overtime_hours": r.overtime_hours,
                    "holiday_hours": r.holiday_hours,
                    "weekend_differential_hours": r.weekend_differential_hours,
                    "evening_differential_hours": r.evening_differential_hours,
                    "overtime_multiplier": r.overtime_multiplier,
                    "holiday_multiplier": r.holiday_multiplier,
                    "weekend_differential": r.weekend_differential,
                    "evening_differential": r.evening_differential,
                    "scheduled_hours": r.scheduled_hours,
                    "actual_hours": r.actual_hours,
                }
                for r in records
            ],
        }
        return json.dumps(data, indent=2, default=str)
