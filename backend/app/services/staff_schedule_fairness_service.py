"""
Staff schedule fairness rules engine and validation service.

This service implements all fairness rules and constraints for equitable
staff scheduling. Rules include:
- Equal weekend rotation
- Holiday rotation tracking
- Preferred shift distribution
- Overtime distribution equity
- Consecutive days off requirements
- Clopening prevention
- Maximum hours per week
- Minimum hours guaranteed
- Seniority considerations
"""

from datetime import datetime, date, timedelta
from typing import List, Dict, Tuple, Optional
from sqlalchemy.orm import Session
from sqlalchemy import and_, func

from app.models.staff_schedule_fairness import (
    StaffShift, ShiftPreference, FairnessPolicy, PolicyException,
    ShiftConstraintViolation, ScheduleBalanceMetrics,
    FairnessPolicyType, ViolationType, ShiftType, ShiftStatus, PreferenceType
)
from app.models.user import User
from app.models.multi_branch import Branch


class FairnessRuleViolation:
    """Represents a single fairness rule violation"""

    def __init__(
        self,
        policy_id: int,
        policy_type: FairnessPolicyType,
        staff_id: int,
        violation_type: ViolationType,
        description: str,
        affected_date: date,
        affected_shift_id: Optional[int] = None,
        severity_score: float = 1.0,
    ):
        self.policy_id = policy_id
        self.policy_type = policy_type
        self.staff_id = staff_id
        self.violation_type = violation_type
        self.description = description
        self.affected_date = affected_date
        self.affected_shift_id = affected_shift_id
        self.severity_score = severity_score


class StaffScheduleFairnessService:
    """Main service for schedule fairness validation and enforcement"""

    def __init__(self, db: Session):
        self.db = db

    # =========================================================================
    # FAIRNESS RULE IMPLEMENTATIONS
    # =========================================================================

    def check_equal_weekend_rotation(
        self, staff_id: int, branch_id: int, period_start: date, period_end: date
    ) -> List[FairnessRuleViolation]:
        """
        Ensure equal weekend rotation: staff should have comparable weekend shifts.

        Tracks weekend shift distribution and flags when distribution is inequitable.
        """
        violations = []

        # Get all staff at this branch
        all_staff = self.db.query(User).filter(
            User.role.in_(["STAFF"])
        ).all()

        if not all_staff:
            return violations

        # Count weekend shifts per staff member using a single GROUP BY query
        # instead of N+1 individual COUNT queries (was 1+N queries, now 1 query)
        weekend_results = self.db.query(
            StaffShift.staff_id,
            func.count(StaffShift.id).label("count"),
        ).filter(
            and_(
                StaffShift.branch_id == branch_id,
                StaffShift.shift_date >= period_start,
                StaffShift.shift_date <= period_end,
                StaffShift.is_weekend == True,
                StaffShift.status != ShiftStatus.CANCELLED,
            )
        ).group_by(StaffShift.staff_id).all()

        weekend_counts = {row.staff_id: row.count for row in weekend_results}
        # Ensure all staff are represented (even those with 0 weekend shifts)
        for staff in all_staff:
            if staff.id not in weekend_counts:
                weekend_counts[staff.id] = 0

        # Check if distribution is fair (within 1 shift difference)
        if weekend_counts:
            avg = sum(weekend_counts.values()) / len(weekend_counts)
            for staff_id_check, count in weekend_counts.items():
                if abs(count - avg) > 1:
                    policy = self.db.query(FairnessPolicy).filter(
                        FairnessPolicy.policy_type == FairnessPolicyType.WEEKEND_ROTATION,
                        FairnessPolicy.branch_id == branch_id,
                    ).first()

                    if policy:
                        violations.append(
                            FairnessRuleViolation(
                                policy_id=policy.id,
                                policy_type=FairnessPolicyType.WEEKEND_ROTATION,
                                staff_id=staff_id_check,
                                violation_type=ViolationType.SOFT_VIOLATION,
                                description=f"Staff has {count} weekend shifts vs team avg of {avg:.1f}",
                                affected_date=period_end,
                                severity_score=abs(count - avg),
                            )
                        )

        return violations

    def check_holiday_rotation(
        self, staff_id: int, branch_id: int, period_start: date, period_end: date
    ) -> List[FairnessRuleViolation]:
        """
        Ensure fair holiday shift distribution: track which staff work holidays.

        Holiday shifts are desirable/undesirable and should be rotated fairly.
        """
        violations = []

        # Get all staff
        all_staff = self.db.query(User).filter(
            User.role.in_(["STAFF"])
        ).all()

        if not all_staff:
            return violations

        # Count holiday shifts per staff using a single GROUP BY query
        # instead of N+1 individual COUNT queries (was 1+N queries, now 1 query)
        holiday_results = self.db.query(
            StaffShift.staff_id,
            func.count(StaffShift.id).label("count"),
        ).filter(
            and_(
                StaffShift.branch_id == branch_id,
                StaffShift.shift_date >= period_start,
                StaffShift.shift_date <= period_end,
                StaffShift.is_holiday == True,
                StaffShift.status != ShiftStatus.CANCELLED,
            )
        ).group_by(StaffShift.staff_id).all()

        holiday_counts = {row.staff_id: row.count for row in holiday_results}
        # Ensure all staff are represented (even those with 0 holiday shifts)
        for staff in all_staff:
            if staff.id not in holiday_counts:
                holiday_counts[staff.id] = 0

        # Check equity (within 1 shift)
        if holiday_counts:
            avg = sum(holiday_counts.values()) / len(holiday_counts)
            for staff_id_check, count in holiday_counts.items():
                if abs(count - avg) > 1:
                    policy = self.db.query(FairnessPolicy).filter(
                        FairnessPolicy.policy_type == FairnessPolicyType.HOLIDAY_ROTATION,
                        FairnessPolicy.branch_id == branch_id,
                    ).first()

                    if policy:
                        violations.append(
                            FairnessRuleViolation(
                                policy_id=policy.id,
                                policy_type=FairnessPolicyType.HOLIDAY_ROTATION,
                                staff_id=staff_id_check,
                                violation_type=ViolationType.SOFT_VIOLATION,
                                description=f"Staff has {count} holiday shifts vs team avg of {avg:.1f}",
                                affected_date=period_end,
                                severity_score=abs(count - avg),
                            )
                        )

        return violations

    def check_preferred_shift_distribution(
        self, staff_id: int, branch_id: int, period_start: date, period_end: date
    ) -> List[FairnessRuleViolation]:
        """
        Respect staff preferences in shift distribution.

        Check if staff get reasonable distribution of preferred vs unavailable shifts.
        """
        violations = []

        # Get staff preferences
        preferences = self.db.query(ShiftPreference).filter(
            and_(
                ShiftPreference.staff_id == staff_id,
                ShiftPreference.effective_date <= period_end,
                ShiftPreference.end_date.isnull() | (ShiftPreference.end_date >= period_start),
            )
        ).all()

        if not preferences:
            return violations

        # Get assigned shifts
        shifts = self.db.query(StaffShift).filter(
            and_(
                StaffShift.staff_id == staff_id,
                StaffShift.branch_id == branch_id,
                StaffShift.shift_date >= period_start,
                StaffShift.shift_date <= period_end,
                StaffShift.status != ShiftStatus.CANCELLED,
            )
        ).all()

        # Check if assignments match preferences
        preferred_count = 0
        acceptable_count = 0
        unavailable_count = 0

        for shift in shifts:
            # Check against preferences
            matches_preference = False
            for pref in preferences:
                if pref.preference_type == PreferenceType.UNAVAILABLE:
                    if self._shift_matches_preference(shift, pref):
                        unavailable_count += 1
                        matches_preference = True
                elif pref.preference_type == PreferenceType.PREFERRED:
                    if self._shift_matches_preference(shift, pref):
                        preferred_count += 1
                        matches_preference = True
                elif pref.preference_type == PreferenceType.ACCEPTABLE:
                    if self._shift_matches_preference(shift, pref):
                        acceptable_count += 1
                        matches_preference = True

            # Flag unavailable shifts that were assigned
            if unavailable_count > 0:
                policy = self.db.query(FairnessPolicy).filter(
                    FairnessPolicy.policy_type == FairnessPolicyType.SHIFT_DISTRIBUTION,
                    FairnessPolicy.branch_id == branch_id,
                ).first()

                if policy:
                    violations.append(
                        FairnessRuleViolation(
                            policy_id=policy.id,
                            policy_type=FairnessPolicyType.SHIFT_DISTRIBUTION,
                            staff_id=staff_id,
                            violation_type=ViolationType.SOFT_VIOLATION,
                            description=f"Staff assigned {unavailable_count} unavailable shifts",
                            affected_date=shift.shift_date,
                            affected_shift_id=shift.id,
                            severity_score=unavailable_count * 2,
                        )
                    )

        return violations

    def check_overtime_equity(
        self, staff_id: int, branch_id: int, period_start: date, period_end: date
    ) -> List[FairnessRuleViolation]:
        """
        Ensure fair overtime distribution: no staff member overloaded with overtime.

        Calculates overtime and flags when distribution is inequitable.
        """
        violations = []

        # Get all staff
        all_staff = self.db.query(User).filter(
            User.role.in_(["STAFF"])
        ).all()

        if not all_staff:
            return violations

        # Calculate overtime hours per staff
        overtime_hours = {}
        for staff in all_staff:
            hours = self.db.query(func.sum(StaffShift.scheduled_hours)).filter(
                and_(
                    StaffShift.staff_id == staff.id,
                    StaffShift.branch_id == branch_id,
                    StaffShift.shift_date >= period_start,
                    StaffShift.shift_date <= period_end,
                    StaffShift.is_overtime == True,
                    StaffShift.status != ShiftStatus.CANCELLED,
                )
            ).scalar()
            overtime_hours[staff.id] = hours or 0.0

        # Check equity (standard dev should be low)
        if overtime_hours:
            avg_overtime = sum(overtime_hours.values()) / len(overtime_hours)
            max_overtime = max(overtime_hours.values())

            if avg_overtime > 0 and max_overtime > avg_overtime * 1.5:
                policy = self.db.query(FairnessPolicy).filter(
                    FairnessPolicy.policy_type == FairnessPolicyType.OVERTIME_EQUITY,
                    FairnessPolicy.branch_id == branch_id,
                ).first()

                if policy:
                    for staff_id_check, ot_hours in overtime_hours.items():
                        if ot_hours > avg_overtime * 1.5:
                            violations.append(
                                FairnessRuleViolation(
                                    policy_id=policy.id,
                                    policy_type=FairnessPolicyType.OVERTIME_EQUITY,
                                    staff_id=staff_id_check,
                                    violation_type=ViolationType.SOFT_VIOLATION,
                                    description=f"Staff has {ot_hours:.1f} OT hours vs avg {avg_overtime:.1f}",
                                    affected_date=period_end,
                                    severity_score=ot_hours - avg_overtime,
                                )
                            )

        return violations

    def check_consecutive_days_off(
        self, staff_id: int, branch_id: int, period_start: date, period_end: date
    ) -> List[FairnessRuleViolation]:
        """
        Ensure staff get minimum consecutive days off (no burnout).

        Checks for at least 2 consecutive days off per week.
        """
        violations = []

        policy = self.db.query(FairnessPolicy).filter(
            FairnessPolicy.policy_type == FairnessPolicyType.CONSECUTIVE_DAYS_OFF,
            FairnessPolicy.branch_id == branch_id,
        ).first()

        if not policy:
            return violations

        min_consecutive = policy.config.get("min_consecutive_days", 2)

        # Get all shifts for staff
        shifts = self.db.query(StaffShift).filter(
            and_(
                StaffShift.staff_id == staff_id,
                StaffShift.branch_id == branch_id,
                StaffShift.shift_date >= period_start,
                StaffShift.shift_date <= period_end,
                StaffShift.status != ShiftStatus.CANCELLED,
            )
        ).order_by(StaffShift.shift_date).all()

        if not shifts:
            return violations

        work_dates = {shift.shift_date for shift in shifts}
        current_date = period_start

        while current_date <= period_end:
            if current_date not in work_dates:
                # Count consecutive days off
                consecutive_off = 0
                check_date = current_date
                while check_date <= period_end and check_date not in work_dates:
                    consecutive_off += 1
                    check_date += timedelta(days=1)

                if consecutive_off < min_consecutive and consecutive_off > 0:
                    violations.append(
                        FairnessRuleViolation(
                            policy_id=policy.id,
                            policy_type=FairnessPolicyType.CONSECUTIVE_DAYS_OFF,
                            staff_id=staff_id,
                            violation_type=ViolationType.SOFT_VIOLATION,
                            description=f"Only {consecutive_off} consecutive days off (min: {min_consecutive})",
                            affected_date=current_date,
                            severity_score=min_consecutive - consecutive_off,
                        )
                    )

                current_date = check_date
            else:
                current_date += timedelta(days=1)

        return violations

    def check_clopening_prevention(
        self, staff_id: int, branch_id: int, period_start: date, period_end: date
    ) -> List[FairnessRuleViolation]:
        """
        Prevent clopening (closing then opening next day): major fatigue issue.

        Hard constraint: should never happen.
        """
        violations = []

        policy = self.db.query(FairnessPolicy).filter(
            FairnessPolicy.policy_type == FairnessPolicyType.CLOPENING_PREVENTION,
            FairnessPolicy.branch_id == branch_id,
        ).first()

        if not policy:
            return violations

        # Get all closing shifts
        closing_shifts = self.db.query(StaffShift).filter(
            and_(
                StaffShift.staff_id == staff_id,
                StaffShift.branch_id == branch_id,
                StaffShift.shift_date >= period_start,
                StaffShift.shift_date < period_end,
                StaffShift.shift_type == ShiftType.CLOSING,
                StaffShift.status != ShiftStatus.CANCELLED,
            )
        ).all()

        for close_shift in closing_shifts:
            next_day = close_shift.shift_date + timedelta(days=1)

            # Check if staff has opening shift next day
            opening_next = self.db.query(StaffShift).filter(
                and_(
                    StaffShift.staff_id == staff_id,
                    StaffShift.branch_id == branch_id,
                    StaffShift.shift_date == next_day,
                    StaffShift.shift_type == ShiftType.OPENING,
                    StaffShift.status != ShiftStatus.CANCELLED,
                )
            ).first()

            if opening_next:
                violations.append(
                    FairnessRuleViolation(
                        policy_id=policy.id,
                        policy_type=FairnessPolicyType.CLOPENING_PREVENTION,
                        staff_id=staff_id,
                        violation_type=ViolationType.HARD_VIOLATION,
                        description=f"Clopening: closing {close_shift.shift_date}, opening {next_day}",
                        affected_date=next_day,
                        affected_shift_id=opening_next.id,
                        severity_score=10.0,  # High severity
                    )
                )

        return violations

    def check_max_hours_per_week(
        self, staff_id: int, branch_id: int, period_start: date, period_end: date
    ) -> List[FairnessRuleViolation]:
        """
        Enforce maximum hours per week: prevent overwork and ensure rest.

        Typical limit: 40 hours/week for full-time, 25 for part-time.
        """
        violations = []

        policy = self.db.query(FairnessPolicy).filter(
            FairnessPolicy.policy_type == FairnessPolicyType.MAX_HOURS_PER_WEEK,
            FairnessPolicy.branch_id == branch_id,
        ).first()

        if not policy:
            return violations

        max_hours = policy.config.get("max_hours_per_week", 40)

        # Group shifts by week
        current_date = period_start
        while current_date < period_end:
            week_start = current_date
            week_end = week_start + timedelta(days=6)

            total_hours = self.db.query(func.sum(StaffShift.scheduled_hours)).filter(
                and_(
                    StaffShift.staff_id == staff_id,
                    StaffShift.branch_id == branch_id,
                    StaffShift.shift_date >= week_start,
                    StaffShift.shift_date <= week_end,
                    StaffShift.status != ShiftStatus.CANCELLED,
                )
            ).scalar()

            total_hours = total_hours or 0.0

            if total_hours > max_hours:
                violations.append(
                    FairnessRuleViolation(
                        policy_id=policy.id,
                        policy_type=FairnessPolicyType.MAX_HOURS_PER_WEEK,
                        staff_id=staff_id,
                        violation_type=ViolationType.HARD_VIOLATION,
                        description=f"Week of {week_start}: {total_hours:.1f} hours (max: {max_hours})",
                        affected_date=week_end,
                        severity_score=total_hours - max_hours,
                    )
                )

            current_date = week_end + timedelta(days=1)

        return violations

    def check_min_hours_guaranteed(
        self, staff_id: int, branch_id: int, period_start: date, period_end: date
    ) -> List[FairnessRuleViolation]:
        """
        Ensure minimum guaranteed hours: staff deserve predictable income.

        Typical minimum: 15 hours/week for part-time, 35 for full-time.
        """
        violations = []

        policy = self.db.query(FairnessPolicy).filter(
            FairnessPolicy.policy_type == FairnessPolicyType.MIN_HOURS_GUARANTEED,
            FairnessPolicy.branch_id == branch_id,
        ).first()

        if not policy:
            return violations

        min_hours = policy.config.get("min_hours_per_week", 15)

        # Group shifts by week
        current_date = period_start
        while current_date < period_end:
            week_start = current_date
            week_end = week_start + timedelta(days=6)

            total_hours = self.db.query(func.sum(StaffShift.scheduled_hours)).filter(
                and_(
                    StaffShift.staff_id == staff_id,
                    StaffShift.branch_id == branch_id,
                    StaffShift.shift_date >= week_start,
                    StaffShift.shift_date <= week_end,
                    StaffShift.status != ShiftStatus.CANCELLED,
                )
            ).scalar()

            total_hours = total_hours or 0.0

            if total_hours < min_hours and total_hours > 0:  # Allow 0 for unpaid leave
                violations.append(
                    FairnessRuleViolation(
                        policy_id=policy.id,
                        policy_type=FairnessPolicyType.MIN_HOURS_GUARANTEED,
                        staff_id=staff_id,
                        violation_type=ViolationType.SOFT_VIOLATION,
                        description=f"Week of {week_start}: {total_hours:.1f} hours (min: {min_hours})",
                        affected_date=week_end,
                        severity_score=min_hours - total_hours,
                    )
                )

            current_date = week_end + timedelta(days=1)

        return violations

    def check_seniority_consideration(
        self, staff_id: int, branch_id: int, period_start: date, period_end: date
    ) -> List[FairnessRuleViolation]:
        """
        Respect seniority in shift allocation: senior staff get preference.

        Senior staff should get first choice of desirable shifts.
        """
        violations = []

        policy = self.db.query(FairnessPolicy).filter(
            FairnessPolicy.policy_type == FairnessPolicyType.SENIORITY_CONSIDERATION,
            FairnessPolicy.branch_id == branch_id,
        ).first()

        if not policy:
            return violations

        # This would require a seniority field on User model
        # For now, we can implement via hire_date if available
        # This is a soft constraint - inform rather than block

        return violations

    # =========================================================================
    # UTILITY METHODS
    # =========================================================================

    def _shift_matches_preference(
        self, shift: StaffShift, pref: ShiftPreference
    ) -> bool:
        """Check if a shift matches a preference"""
        # Check shift type
        if pref.shift_type and shift.shift_type != pref.shift_type:
            return False

        # Check time range
        if pref.preferred_start_time:
            if shift.scheduled_start < pref.preferred_start_time:
                return False
        if pref.preferred_end_time:
            if shift.scheduled_end > pref.preferred_end_time:
                return False

        return True

    def validate_schedule(
        self, staff_id: int, branch_id: int, period_start: date, period_end: date
    ) -> List[FairnessRuleViolation]:
        """
        Run all fairness checks on a schedule.

        Returns list of violations found.
        """
        all_violations = []

        # Run all fairness checks
        all_violations.extend(
            self.check_equal_weekend_rotation(staff_id, branch_id, period_start, period_end)
        )
        all_violations.extend(
            self.check_holiday_rotation(staff_id, branch_id, period_start, period_end)
        )
        all_violations.extend(
            self.check_preferred_shift_distribution(staff_id, branch_id, period_start, period_end)
        )
        all_violations.extend(
            self.check_overtime_equity(staff_id, branch_id, period_start, period_end)
        )
        all_violations.extend(
            self.check_consecutive_days_off(staff_id, branch_id, period_start, period_end)
        )
        all_violations.extend(
            self.check_clopening_prevention(staff_id, branch_id, period_start, period_end)
        )
        all_violations.extend(
            self.check_max_hours_per_week(staff_id, branch_id, period_start, period_end)
        )
        all_violations.extend(
            self.check_min_hours_guaranteed(staff_id, branch_id, period_start, period_end)
        )
        all_violations.extend(
            self.check_seniority_consideration(staff_id, branch_id, period_start, period_end)
        )

        return all_violations

    def log_violations(
        self, branch_id: int, violations: List[FairnessRuleViolation]
    ) -> List[ShiftConstraintViolation]:
        """
        Log fairness violations to database for tracking and audit.

        Returns the created violation records.
        """
        created = []

        for violation in violations:
            # Check if exception exists for this violation
            exception = self.db.query(PolicyException).filter(
                and_(
                    PolicyException.policy_id == violation.policy_id,
                    PolicyException.staff_id == violation.staff_id,
                    PolicyException.valid_from <= violation.affected_date,
                    PolicyException.valid_until >= violation.affected_date,
                    PolicyException.is_approved == True,
                )
            ).first()

            # Skip if exception is approved
            if exception:
                continue

            # Create violation record
            record = ShiftConstraintViolation(
                branch_id=branch_id,
                staff_id=violation.staff_id,
                policy_id=violation.policy_id,
                violation_type=violation.violation_type,
                description=violation.description,
                affected_shift_id=violation.affected_shift_id,
                affected_date=violation.affected_date,
                severity_score=violation.severity_score,
            )

            self.db.add(record)
            created.append(record)

        self.db.commit()
        return created

    def calculate_schedule_metrics(
        self, staff_id: int, branch_id: Optional[int], period_start: date, period_end: date
    ) -> ScheduleBalanceMetrics:
        """
        Calculate fairness metrics for a staff member in a period.

        Updates ScheduleBalanceMetrics with current balance data.
        """
        # Query all shifts in period
        query = StaffShift.__table__.select().where(
            and_(
                StaffShift.staff_id == staff_id,
                StaffShift.shift_date >= period_start,
                StaffShift.shift_date <= period_end,
                StaffShift.status != ShiftStatus.CANCELLED,
            )
        )

        if branch_id:
            query = query.where(StaffShift.branch_id == branch_id)

        shifts = self.db.query(StaffShift).filter(
            and_(
                StaffShift.staff_id == staff_id,
                StaffShift.shift_date >= period_start,
                StaffShift.shift_date <= period_end,
                StaffShift.status != ShiftStatus.CANCELLED,
            )
        )

        if branch_id:
            shifts = shifts.filter(StaffShift.branch_id == branch_id)

        shifts = shifts.all()

        # Calculate metrics
        total_scheduled = sum(s.scheduled_hours for s in shifts)
        total_worked = sum(s.actual_hours or 0 for s in shifts)
        overtime_hours = sum(s.scheduled_hours for s in shifts if s.is_overtime)

        # Count shift types
        opening_count = sum(1 for s in shifts if s.shift_type == ShiftType.OPENING)
        closing_count = sum(1 for s in shifts if s.shift_type == ShiftType.CLOSING)
        midday_count = sum(1 for s in shifts if s.shift_type == ShiftType.MIDDAY)
        evening_count = sum(1 for s in shifts if s.shift_type == ShiftType.EVENING)

        weekend_count = sum(1 for s in shifts if s.is_weekend)
        holiday_count = sum(1 for s in shifts if s.is_holiday)

        # Calculate consecutive metrics
        work_dates = sorted({s.shift_date for s in shifts})
        max_consecutive = 0
        min_consecutive = float("inf")

        if work_dates:
            consecutive = 1
            for i in range(1, len(work_dates)):
                if work_dates[i] - work_dates[i - 1] == timedelta(days=1):
                    consecutive += 1
                else:
                    max_consecutive = max(max_consecutive, consecutive)
                    consecutive = 1
            max_consecutive = max(max_consecutive, consecutive)

            # Calculate min consecutive days off
            all_dates = [period_start + timedelta(days=x) for x in range((period_end - period_start).days + 1)]
            off_dates = [d for d in all_dates if d not in work_dates]
            if off_dates:
                consecutive_off = 1
                for i in range(1, len(off_dates)):
                    if off_dates[i] - off_dates[i - 1] == timedelta(days=1):
                        consecutive_off += 1
                    else:
                        min_consecutive = min(min_consecutive, consecutive_off)
                        consecutive_off = 1
                min_consecutive = min(min_consecutive, consecutive_off)

        if min_consecutive == float("inf"):
            min_consecutive = 0

        # Count clopening violations
        clopening_count = 0
        for i in range(len(shifts) - 1):
            if shifts[i].shift_type == ShiftType.CLOSING:
                if shifts[i + 1].shift_date - shifts[i].shift_date == timedelta(days=1):
                    if shifts[i + 1].shift_type == ShiftType.OPENING:
                        clopening_count += 1

        # Calculate fairness scores (0-100)
        all_staff_hours = self.db.query(func.avg(StaffShift.scheduled_hours)).filter(
            and_(
                StaffShift.shift_date >= period_start,
                StaffShift.shift_date <= period_end,
                StaffShift.status != ShiftStatus.CANCELLED,
            )
        )
        if branch_id:
            all_staff_hours = all_staff_hours.filter(StaffShift.branch_id == branch_id)

        avg_hours = all_staff_hours.scalar() or 0

        hours_fairness = 100 - min(abs(total_scheduled - avg_hours) / max(avg_hours, 1) * 10, 100)
        shift_type_fairness = 100 - (
            abs(opening_count - closing_count) / max(opening_count + closing_count, 1) * 20
        )
        weekend_fairness = 100 - min(abs(weekend_count - (len(shifts) / 4)) / max((len(shifts) / 4), 1) * 10, 100)
        holiday_fairness = 100 - min(abs(holiday_count - (len(shifts) / 10)) / max((len(shifts) / 10), 1) * 10, 100)

        overall_fairness = (
            hours_fairness * 0.3
            + shift_type_fairness * 0.25
            + weekend_fairness * 0.25
            + holiday_fairness * 0.2
        )

        hours_vs_avg = total_scheduled - avg_hours

        # Find or create metrics record
        metrics = self.db.query(ScheduleBalanceMetrics).filter(
            and_(
                ScheduleBalanceMetrics.staff_id == staff_id,
                ScheduleBalanceMetrics.period_start == period_start,
                ScheduleBalanceMetrics.period_end == period_end,
                ScheduleBalanceMetrics.branch_id == branch_id,
            )
        ).first()

        if not metrics:
            metrics = ScheduleBalanceMetrics(
                staff_id=staff_id,
                branch_id=branch_id,
                period_start=period_start,
                period_end=period_end,
            )

        # Update metrics
        metrics.total_hours_scheduled = total_scheduled
        metrics.total_hours_worked = total_worked
        metrics.total_overtime_hours = overtime_hours
        metrics.opening_shifts = opening_count
        metrics.closing_shifts = closing_count
        metrics.midday_shifts = midday_count
        metrics.evening_shifts = evening_count
        metrics.weekend_shifts = weekend_count
        metrics.holiday_shifts = holiday_count
        metrics.max_consecutive_days_worked = max_consecutive
        metrics.min_consecutive_days_off = int(min_consecutive)
        metrics.clopening_count = clopening_count
        metrics.hours_fairness_score = max(0, hours_fairness)
        metrics.shift_type_fairness_score = max(0, shift_type_fairness)
        metrics.weekend_fairness_score = max(0, weekend_fairness)
        metrics.holiday_fairness_score = max(0, holiday_fairness)
        metrics.overall_fairness_score = max(0, overall_fairness)
        metrics.hours_vs_average = hours_vs_avg
        metrics.calculated_at = datetime.now()

        self.db.add(metrics)
        self.db.commit()

        return metrics
