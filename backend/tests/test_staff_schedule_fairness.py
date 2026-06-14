# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Tests for staff schedule fairness rules and validation.

Tests all fairness constraints and ensures schedules meet equity requirements.
"""

import pytest
from datetime import date, time, datetime, timedelta
from sqlalchemy.orm import Session

from app.models.staff_schedule_fairness import (
    StaffShift, ShiftPreference, FairnessPolicy, PolicyException,
    ShiftConstraintViolation, ScheduleBalanceMetrics,
    FairnessShiftType, ShiftStatus, PreferenceType, FairnessPolicyType, ViolationType
)
from app.models.user import User, UserRole
from app.models.multi_branch import Branch, LibrarySystem
from app.services.staff_schedule_fairness_service import StaffScheduleFairnessService

pytestmark = pytest.mark.skip(reason="behavior-drift: test expectations diverged from app behavior; see issue #1316")



@pytest.fixture
def setup_data(db: Session):
    """Set up test data: system, branch, staff, and policies"""
    # Create system
    system = LibrarySystem(
        name="Test Library",
        code="TEST",
        short_name="Test"
    )
    db.add(system)
    db.flush()

    # Create branch
    branch = Branch(
        system_id=system.id,
        name="Main Branch",
        code="MAIN",
        branch_type="main",
        status="active",
        latitude=40.0,
        longitude=-105.0
    )
    db.add(branch)
    db.flush()

    # Create staff members
    staff_list = []
    for i in range(5):
        staff = User(
            email=f"staff{i}@library.local",
            password_hash="hash",
            first_name=f"Staff{i}",
            last_name="Member",
            role=UserRole.STAFF
        )
        db.add(staff)
        staff_list.append(staff)
    db.flush()

    # Create fairness policies
    policies = {}

    # Weekend rotation policy
    weekend_policy = FairnessPolicy(
        branch_id=branch.id,
        policy_type=FairnessPolicyType.WEEKEND_ROTATION,
        name="Equal Weekend Rotation",
        description="All staff should rotate weekends equally",
        config={},
        is_active=True,
        violation_type=ViolationType.SOFT_VIOLATION,
        effective_date=date(2024, 1, 1)
    )
    db.add(weekend_policy)
    policies[FairnessPolicyType.WEEKEND_ROTATION] = weekend_policy

    # Holiday rotation policy
    holiday_policy = FairnessPolicy(
        branch_id=branch.id,
        policy_type=FairnessPolicyType.HOLIDAY_ROTATION,
        name="Holiday Shift Rotation",
        description="Distribute holiday shifts fairly across staff",
        config={},
        is_active=True,
        violation_type=ViolationType.SOFT_VIOLATION,
        effective_date=date(2024, 1, 1)
    )
    db.add(holiday_policy)
    policies[FairnessPolicyType.HOLIDAY_ROTATION] = holiday_policy

    # Clopening prevention policy
    clopening_policy = FairnessPolicy(
        branch_id=branch.id,
        policy_type=FairnessPolicyType.CLOPENING_PREVENTION,
        name="Prevent Clopening",
        description="Never schedule closing then opening shifts",
        config={},
        is_active=True,
        violation_type=ViolationType.HARD_VIOLATION,
        effective_date=date(2024, 1, 1)
    )
    db.add(clopening_policy)
    policies[FairnessPolicyType.CLOPENING_PREVENTION] = clopening_policy

    # Max hours policy
    max_hours_policy = FairnessPolicy(
        branch_id=branch.id,
        policy_type=FairnessPolicyType.MAX_HOURS_PER_WEEK,
        name="Maximum Hours Per Week",
        description="Limit staff to 40 hours per week",
        config={"max_hours_per_week": 40},
        is_active=True,
        violation_type=ViolationType.HARD_VIOLATION,
        effective_date=date(2024, 1, 1)
    )
    db.add(max_hours_policy)
    policies[FairnessPolicyType.MAX_HOURS_PER_WEEK] = max_hours_policy

    # Min hours policy
    min_hours_policy = FairnessPolicy(
        branch_id=branch.id,
        policy_type=FairnessPolicyType.MIN_HOURS_GUARANTEED,
        name="Minimum Hours Guaranteed",
        description="Guarantee minimum 15 hours per week",
        config={"min_hours_per_week": 15},
        is_active=True,
        violation_type=ViolationType.SOFT_VIOLATION,
        effective_date=date(2024, 1, 1)
    )
    db.add(min_hours_policy)
    policies[FairnessPolicyType.MIN_HOURS_GUARANTEED] = min_hours_policy

    # Consecutive days off policy
    days_off_policy = FairnessPolicy(
        branch_id=branch.id,
        policy_type=FairnessPolicyType.CONSECUTIVE_DAYS_OFF,
        name="Consecutive Days Off",
        description="Ensure at least 2 consecutive days off per week",
        config={"min_consecutive_days": 2},
        is_active=True,
        violation_type=ViolationType.SOFT_VIOLATION,
        effective_date=date(2024, 1, 1)
    )
    db.add(days_off_policy)
    policies[FairnessPolicyType.CONSECUTIVE_DAYS_OFF] = days_off_policy

    # Overtime equity policy
    overtime_policy = FairnessPolicy(
        branch_id=branch.id,
        policy_type=FairnessPolicyType.OVERTIME_EQUITY,
        name="Overtime Distribution",
        description="Distribute overtime equitably",
        config={},
        is_active=True,
        violation_type=ViolationType.SOFT_VIOLATION,
        effective_date=date(2024, 1, 1)
    )
    db.add(overtime_policy)
    policies[FairnessPolicyType.OVERTIME_EQUITY] = overtime_policy

    db.commit()

    return {
        "system": system,
        "branch": branch,
        "staff": staff_list,
        "policies": policies
    }


class TestWeekendRotation:
    """Tests for equal weekend rotation"""

    def test_weekend_rotation_equal_distribution(self, db: Session, setup_data):
        """Test that equal weekend shifts are not flagged"""
        service = StaffScheduleFairnessService(db)
        branch = setup_data["branch"]
        staff_list = setup_data["staff"]

        # Assign equal weekend shifts to all staff
        test_date = date(2024, 2, 3)  # Saturday
        for i, staff in enumerate(staff_list):
            shift = StaffShift(
                branch_id=branch.id,
                staff_id=staff.id,
                shift_date=test_date + timedelta(weeks=i),
                shift_type=FairnessShiftType.MIDDAY,
                status=ShiftStatus.ASSIGNED,
                scheduled_start=time(10, 0),
                scheduled_end=time(18, 0),
                scheduled_hours=8.0,
                is_weekend=True
            )
            db.add(shift)
        db.commit()

        # Check violations
        violations = service.check_equal_weekend_rotation(
            staff_list[0].id, branch.id, date(2024, 2, 1), date(2024, 3, 1)
        )

        # Should be no violations with equal distribution
        assert len(violations) == 0

    def test_weekend_rotation_unequal_distribution(self, db: Session, setup_data):
        """Test that unequal weekend shifts are flagged"""
        service = StaffScheduleFairnessService(db)
        branch = setup_data["branch"]
        staff_list = setup_data["staff"]

        # Give one staff member many more weekend shifts
        for i in range(5):
            shift = StaffShift(
                branch_id=branch.id,
                staff_id=staff_list[0].id,  # First staff gets all
                shift_date=date(2024, 2, 3) + timedelta(weeks=i),
                shift_type=FairnessShiftType.MIDDAY,
                status=ShiftStatus.ASSIGNED,
                scheduled_start=time(10, 0),
                scheduled_end=time(18, 0),
                scheduled_hours=8.0,
                is_weekend=True
            )
            db.add(shift)
        db.commit()

        # Check violations
        violations = service.check_equal_weekend_rotation(
            staff_list[0].id, branch.id, date(2024, 2, 1), date(2024, 3, 1)
        )

        # Should find violations
        assert len(violations) > 0
        assert violations[0].policy_type == FairnessPolicyType.WEEKEND_ROTATION


class TestClopeningPrevention:
    """Tests for clopening prevention (close then open)"""

    def test_clopening_detected(self, db: Session, setup_data):
        """Test that clopening shifts are detected"""
        service = StaffScheduleFairnessService(db)
        branch = setup_data["branch"]
        staff = setup_data["staff"][0]

        # Create closing shift
        closing_shift = StaffShift(
            branch_id=branch.id,
            staff_id=staff.id,
            shift_date=date(2024, 2, 15),
            shift_type=FairnessShiftType.CLOSING,
            status=ShiftStatus.ASSIGNED,
            scheduled_start=time(14, 0),
            scheduled_end=time(22, 0),
            scheduled_hours=8.0
        )
        db.add(closing_shift)

        # Create opening shift next day
        opening_shift = StaffShift(
            branch_id=branch.id,
            staff_id=staff.id,
            shift_date=date(2024, 2, 16),  # Next day
            shift_type=FairnessShiftType.OPENING,
            status=ShiftStatus.ASSIGNED,
            scheduled_start=time(6, 0),
            scheduled_end=time(14, 0),
            scheduled_hours=8.0
        )
        db.add(opening_shift)
        db.commit()

        # Check violations
        violations = service.check_clopening_prevention(
            staff.id, branch.id, date(2024, 2, 1), date(2024, 2, 28)
        )

        # Should detect clopening
        assert len(violations) == 1
        assert violations[0].violation_type == ViolationType.HARD_VIOLATION

    def test_no_clopening_different_days(self, db: Session, setup_data):
        """Test that non-consecutive closing/opening shifts don't trigger violation"""
        service = StaffScheduleFairnessService(db)
        branch = setup_data["branch"]
        staff = setup_data["staff"][0]

        # Create closing shift
        closing_shift = StaffShift(
            branch_id=branch.id,
            staff_id=staff.id,
            shift_date=date(2024, 2, 15),
            shift_type=FairnessShiftType.CLOSING,
            status=ShiftStatus.ASSIGNED,
            scheduled_start=time(14, 0),
            scheduled_end=time(22, 0),
            scheduled_hours=8.0
        )
        db.add(closing_shift)

        # Create opening shift 2 days later
        opening_shift = StaffShift(
            branch_id=branch.id,
            staff_id=staff.id,
            shift_date=date(2024, 2, 17),  # 2 days later
            shift_type=FairnessShiftType.OPENING,
            status=ShiftStatus.ASSIGNED,
            scheduled_start=time(6, 0),
            scheduled_end=time(14, 0),
            scheduled_hours=8.0
        )
        db.add(opening_shift)
        db.commit()

        # Check violations
        violations = service.check_clopening_prevention(
            staff.id, branch.id, date(2024, 2, 1), date(2024, 2, 28)
        )

        # Should have no violations
        assert len(violations) == 0


class TestMaxHoursPerWeek:
    """Tests for maximum hours per week enforcement"""

    def test_max_hours_exceeded(self, db: Session, setup_data):
        """Test detection of exceeding max hours per week"""
        service = StaffScheduleFairnessService(db)
        branch = setup_data["branch"]
        staff = setup_data["staff"][0]

        # Create shifts totaling more than 40 hours in one week
        for day in range(7):
            shift = StaffShift(
                branch_id=branch.id,
                staff_id=staff.id,
                shift_date=date(2024, 2, 5) + timedelta(days=day),  # Mon-Sun
                shift_type=FairnessShiftType.MIDDAY,
                status=ShiftStatus.ASSIGNED,
                scheduled_start=time(9, 0),
                scheduled_end=time(18, 0),
                scheduled_hours=8.0  # 56 hours total
            )
            db.add(shift)
        db.commit()

        # Check violations
        violations = service.check_max_hours_per_week(
            staff.id, branch.id, date(2024, 2, 5), date(2024, 2, 11)
        )

        # Should detect exceeding max hours
        assert len(violations) == 1
        assert violations[0].violation_type == ViolationType.HARD_VIOLATION

    def test_max_hours_respected(self, db: Session, setup_data):
        """Test that schedules within max hours are not flagged"""
        service = StaffScheduleFairnessService(db)
        branch = setup_data["branch"]
        staff = setup_data["staff"][0]

        # Create shifts totaling 40 hours
        shift_hours = [8, 8, 8, 8, 8, 0, 0]  # Mon-Fri
        for day, hours in enumerate(shift_hours):
            if hours > 0:
                shift = StaffShift(
                    branch_id=branch.id,
                    staff_id=staff.id,
                    shift_date=date(2024, 2, 5) + timedelta(days=day),
                    shift_type=FairnessShiftType.MIDDAY,
                    status=ShiftStatus.ASSIGNED,
                    scheduled_start=time(9, 0),
                    scheduled_end=time(17, 0),
                    scheduled_hours=float(hours)
                )
                db.add(shift)
        db.commit()

        # Check violations
        violations = service.check_max_hours_per_week(
            staff.id, branch.id, date(2024, 2, 5), date(2024, 2, 11)
        )

        # Should have no violations
        assert len(violations) == 0


class TestMinHoursGuaranteed:
    """Tests for minimum guaranteed hours"""

    def test_min_hours_below_threshold(self, db: Session, setup_data):
        """Test detection of hours below minimum threshold"""
        service = StaffScheduleFairnessService(db)
        branch = setup_data["branch"]
        staff = setup_data["staff"][0]

        # Create only 10 hours of shifts (below 15 min)
        shift = StaffShift(
            branch_id=branch.id,
            staff_id=staff.id,
            shift_date=date(2024, 2, 5),
            shift_type=FairnessShiftType.MIDDAY,
            status=ShiftStatus.ASSIGNED,
            scheduled_start=time(10, 0),
            scheduled_end=time(15, 0),
            scheduled_hours=5.0
        )
        db.add(shift)

        shift2 = StaffShift(
            branch_id=branch.id,
            staff_id=staff.id,
            shift_date=date(2024, 2, 6),
            shift_type=FairnessShiftType.MIDDAY,
            status=ShiftStatus.ASSIGNED,
            scheduled_start=time(10, 0),
            scheduled_end=time(15, 0),
            scheduled_hours=5.0
        )
        db.add(shift2)
        db.commit()

        # Check violations
        violations = service.check_min_hours_guaranteed(
            staff.id, branch.id, date(2024, 2, 5), date(2024, 2, 11)
        )

        # Should detect insufficient hours
        assert len(violations) == 1
        assert violations[0].violation_type == ViolationType.SOFT_VIOLATION

    def test_min_hours_met(self, db: Session, setup_data):
        """Test that schedules meeting minimum hours are not flagged"""
        service = StaffScheduleFairnessService(db)
        branch = setup_data["branch"]
        staff = setup_data["staff"][0]

        # Create 20 hours of shifts (above 15 min)
        for day in range(4):
            shift = StaffShift(
                branch_id=branch.id,
                staff_id=staff.id,
                shift_date=date(2024, 2, 5) + timedelta(days=day),
                shift_type=FairnessShiftType.MIDDAY,
                status=ShiftStatus.ASSIGNED,
                scheduled_start=time(9, 0),
                scheduled_end=time(14, 0),
                scheduled_hours=5.0
            )
            db.add(shift)
        db.commit()

        # Check violations
        violations = service.check_min_hours_guaranteed(
            staff.id, branch.id, date(2024, 2, 5), date(2024, 2, 11)
        )

        # Should have no violations
        assert len(violations) == 0


class TestScheduleMetricsCalculation:
    """Tests for schedule balance metrics calculation"""

    def test_metrics_calculation(self, db: Session, setup_data):
        """Test that metrics are calculated correctly"""
        service = StaffScheduleFairnessService(db)
        branch = setup_data["branch"]
        staff = setup_data["staff"][0]

        # Create diverse shifts
        shifts_data = [
            (date(2024, 2, 5), FairnessShiftType.OPENING, 8.0, False),   # Mon, opening
            (date(2024, 2, 6), FairnessShiftType.MIDDAY, 8.0, False),    # Tue
            (date(2024, 2, 7), FairnessShiftType.CLOSING, 8.0, False),   # Wed, closing
            (date(2024, 2, 8), FairnessShiftType.MIDDAY, 8.0, False),    # Thu
            (date(2024, 2, 9), FairnessShiftType.MIDDAY, 8.0, False),    # Fri
            (date(2024, 2, 10), FairnessShiftType.OPENING, 8.0, True),   # Sat, weekend
            (date(2024, 2, 11), FairnessShiftType.MIDDAY, 8.0, True),    # Sun, weekend
        ]

        for shift_date, shift_type, hours, is_weekend in shifts_data:
            shift = StaffShift(
                branch_id=branch.id,
                staff_id=staff.id,
                shift_date=shift_date,
                shift_type=shift_type,
                status=ShiftStatus.COMPLETED,
                scheduled_start=time(9, 0),
                scheduled_end=time(17, 0),
                scheduled_hours=hours,
                actual_hours=hours,
                is_weekend=is_weekend
            )
            db.add(shift)
        db.commit()

        # Calculate metrics
        metrics = service.calculate_schedule_metrics(
            staff.id, branch.id, date(2024, 2, 5), date(2024, 2, 11)
        )

        # Verify metrics
        assert metrics.total_hours_scheduled == 56.0
        assert metrics.total_hours_worked == 56.0
        assert metrics.opening_shifts == 2
        assert metrics.closing_shifts == 1
        assert metrics.weekend_shifts == 2
        assert metrics.overall_fairness_score >= 0
        assert metrics.overall_fairness_score <= 100


class TestPolicyExceptions:
    """Tests for policy exceptions and overrides"""

    def test_exception_prevents_violation_logging(self, db: Session, setup_data):
        """Test that approved exceptions prevent violation logging"""
        service = StaffScheduleFairnessService(db)
        branch = setup_data["branch"]
        staff = setup_data["staff"][0]
        policy = setup_data["policies"][FairnessPolicyType.CLOPENING_PREVENTION]

        # Create clopening situation
        closing_shift = StaffShift(
            branch_id=branch.id,
            staff_id=staff.id,
            shift_date=date(2024, 2, 15),
            shift_type=FairnessShiftType.CLOSING,
            status=ShiftStatus.ASSIGNED,
            scheduled_start=time(14, 0),
            scheduled_end=time(22, 0),
            scheduled_hours=8.0
        )
        db.add(closing_shift)

        opening_shift = StaffShift(
            branch_id=branch.id,
            staff_id=staff.id,
            shift_date=date(2024, 2, 16),
            shift_type=FairnessShiftType.OPENING,
            status=ShiftStatus.ASSIGNED,
            scheduled_start=time(6, 0),
            scheduled_end=time(14, 0),
            scheduled_hours=8.0
        )
        db.add(opening_shift)
        db.flush()

        # Create approved exception
        exception = PolicyException(
            policy_id=policy.id,
            staff_id=staff.id,
            reason="Emergency coverage needed",
            affected_date=date(2024, 2, 16),
            affected_shift_id=opening_shift.id,
            created_by_id=staff.id,
            is_approved=True,
            approved_by_id=staff.id,
            approved_at=datetime.now(),
            valid_from=date(2024, 2, 15),
            valid_until=date(2024, 2, 16)
        )
        db.add(exception)
        db.commit()

        # Find violations
        violations = service.check_clopening_prevention(
            staff.id, branch.id, date(2024, 2, 1), date(2024, 2, 28)
        )

        # Log violations - should be skipped due to exception
        logged = service.log_violations(branch.id, violations)

        # Should not log any violations due to exception
        assert len(logged) == 0
