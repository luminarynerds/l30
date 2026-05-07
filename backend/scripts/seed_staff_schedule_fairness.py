# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed data for staff scheduling fairness policies and sample schedules.

Creates:
- Fairness policies for a branch
- Sample staff shifts
- Staff preferences
- Policy exceptions
- Schedule metrics
"""

import asyncio
import sys
from pathlib import Path
from datetime import date, time, datetime, timedelta

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.models.staff_schedule_fairness import (
    StaffShift, ShiftPreference, FairnessPolicy, PolicyException,
    ShiftConstraintViolation, ScheduleBalanceMetrics,
    ShiftType, ShiftStatus, PreferenceType, FairnessPolicyType, ViolationType
)
from app.models.user import User
from app.models.multi_branch import Branch


async def create_fairness_policies(db: AsyncSession, branch: Branch) -> dict:
    """Create all fairness policies for a branch"""
    policies = {}

    # 1. Weekend Rotation Policy
    weekend_policy = FairnessPolicy(
        branch_id=branch.id,
        policy_type=FairnessPolicyType.WEEKEND_ROTATION,
        name="Equal Weekend Rotation",
        description="All staff members must have equal opportunity to work or be off on weekends. "
                    "Fair distribution ensures no one is stuck with all weekend work.",
        config={
            "max_weekend_difference": 1,
            "preferred_rotation_period": "quarterly"
        },
        is_active=True,
        violation_type=ViolationType.SOFT_VIOLATION,
        effective_date=date(2024, 1, 1)
    )
    db.add(weekend_policy)
    policies[FairnessPolicyType.WEEKEND_ROTATION] = weekend_policy

    # 2. Holiday Rotation Policy
    holiday_policy = FairnessPolicy(
        branch_id=branch.id,
        policy_type=FairnessPolicyType.HOLIDAY_ROTATION,
        name="Holiday Shift Rotation",
        description="Holiday shifts should be distributed fairly among staff. "
                    "Senior staff may get preference, but all staff should work some holidays.",
        config={
            "max_holiday_difference": 2,
            "holiday_premium_pay": True,
            "rotation_fairness": "quarterly"
        },
        is_active=True,
        violation_type=ViolationType.SOFT_VIOLATION,
        effective_date=date(2024, 1, 1)
    )
    db.add(holiday_policy)
    policies[FairnessPolicyType.HOLIDAY_ROTATION] = holiday_policy

    # 3. Shift Distribution Policy
    shift_policy = FairnessPolicy(
        branch_id=branch.id,
        policy_type=FairnessPolicyType.SHIFT_DISTRIBUTION,
        name="Preferred Shift Distribution",
        description="Staff preferences should be respected when possible. "
                    "Library should honor staff time preferences within operational constraints.",
        config={
            "honor_preference_minimum_percentage": 80,
            "unavailable_override_requires_exception": True
        },
        is_active=True,
        violation_type=ViolationType.SOFT_VIOLATION,
        effective_date=date(2024, 1, 1)
    )
    db.add(shift_policy)
    policies[FairnessPolicyType.SHIFT_DISTRIBUTION] = shift_policy

    # 4. Overtime Equity Policy
    overtime_policy = FairnessPolicy(
        branch_id=branch.id,
        policy_type=FairnessPolicyType.OVERTIME_EQUITY,
        name="Fair Overtime Distribution",
        description="Overtime should be distributed equitably. No staff member should bear "
                    "disproportionate overtime burden. Senior staff may get preference.",
        config={
            "max_overtime_hours_per_month": 20,
            "max_staff_variance": 1.5,
            "overtime_first_offer_order": "seniority"
        },
        is_active=True,
        violation_type=ViolationType.SOFT_VIOLATION,
        effective_date=date(2024, 1, 1)
    )
    db.add(overtime_policy)
    policies[FairnessPolicyType.OVERTIME_EQUITY] = overtime_policy

    # 5. Consecutive Days Off Policy
    days_off_policy = FairnessPolicy(
        branch_id=branch.id,
        policy_type=FairnessPolicyType.CONSECUTIVE_DAYS_OFF,
        name="Consecutive Days Off Requirement",
        description="Staff must have at least 2 consecutive days off per week to prevent burnout "
                    "and ensure adequate rest.",
        config={
            "min_consecutive_days_off": 2,
            "days_off_definition": "consecutive_calendar_days"
        },
        is_active=True,
        violation_type=ViolationType.SOFT_VIOLATION,
        effective_date=date(2024, 1, 1)
    )
    db.add(days_off_policy)
    policies[FairnessPolicyType.CONSECUTIVE_DAYS_OFF] = days_off_policy

    # 6. Clopening Prevention Policy
    clopening_policy = FairnessPolicy(
        branch_id=branch.id,
        policy_type=FairnessPolicyType.CLOPENING_PREVENTION,
        name="Clopening Prevention",
        description="Never schedule a staff member to close one day and open the next day. "
                    "This is a HARD constraint - it creates excessive fatigue and is unfair.",
        config={
            "min_hours_between_closing_and_opening": 10
        },
        is_active=True,
        violation_type=ViolationType.HARD_VIOLATION,
        effective_date=date(2024, 1, 1)
    )
    db.add(clopening_policy)
    policies[FairnessPolicyType.CLOPENING_PREVENTION] = clopening_policy

    # 7. Maximum Hours Policy
    max_hours_policy = FairnessPolicy(
        branch_id=branch.id,
        policy_type=FairnessPolicyType.MAX_HOURS_PER_WEEK,
        name="Maximum Hours Per Week",
        description="No staff member should work more than 40 hours per week (or agreed maximum). "
                    "This protects staff from overwork and ensures compliance with labor laws.",
        config={
            "max_hours_per_week_full_time": 40,
            "max_hours_per_week_part_time": 25,
            "week_definition": "monday_to_sunday"
        },
        is_active=True,
        violation_type=ViolationType.HARD_VIOLATION,
        effective_date=date(2024, 1, 1)
    )
    db.add(max_hours_policy)
    policies[FairnessPolicyType.MAX_HOURS_PER_WEEK] = max_hours_policy

    # 8. Minimum Hours Guaranteed Policy
    min_hours_policy = FairnessPolicy(
        branch_id=branch.id,
        policy_type=FairnessPolicyType.MIN_HOURS_GUARANTEED,
        name="Minimum Hours Guaranteed",
        description="Staff must be guaranteed minimum hours per week for financial stability. "
                    "This ensures staff can plan their finances and reduces uncertainty.",
        config={
            "min_hours_per_week_full_time": 35,
            "min_hours_per_week_part_time": 15,
            "week_definition": "monday_to_sunday"
        },
        is_active=True,
        violation_type=ViolationType.SOFT_VIOLATION,
        effective_date=date(2024, 1, 1)
    )
    db.add(min_hours_policy)
    policies[FairnessPolicyType.MIN_HOURS_GUARANTEED] = min_hours_policy

    # 9. Seniority Consideration Policy
    seniority_policy = FairnessPolicy(
        branch_id=branch.id,
        policy_type=FairnessPolicyType.SENIORITY_CONSIDERATION,
        name="Seniority Consideration",
        description="Senior staff should receive preference for desirable shifts, schedules, "
                    "and days off. This rewards loyalty and improves retention.",
        config={
            "seniority_benefits": [
                "first_choice_shifts",
                "preferred_days_off",
                "holiday_preference"
            ],
            "seniority_threshold_months": 12
        },
        is_active=True,
        violation_type=ViolationType.SOFT_VIOLATION,
        effective_date=date(2024, 1, 1)
    )
    db.add(seniority_policy)
    policies[FairnessPolicyType.SENIORITY_CONSIDERATION] = seniority_policy

    await db.commit()
    return policies


async def create_sample_shifts(db: AsyncSession, branch: Branch, staff_list: list) -> None:
    """Create sample shift assignments for a 4-week period"""
    _ = date(2024, 2, 1)
    end_date = date(2024, 2, 28)

    # Staff assignment pattern for fairness
    # Each staff member gets a variety of shifts throughout the month
    shift_patterns = [
        # Week 1
        [
            (date(2024, 2, 5), ShiftType.OPENING, time(6, 0), time(14, 0), False),   # Mon
            (date(2024, 2, 6), ShiftType.MIDDAY, time(10, 0), time(18, 0), False),   # Tue
            (date(2024, 2, 7), ShiftType.CLOSING, time(14, 0), time(22, 0), False),  # Wed
            (date(2024, 2, 9), ShiftType.MIDDAY, time(10, 0), time(18, 0), False),   # Fri
            (date(2024, 2, 10), ShiftType.OPENING, time(8, 0), time(16, 0), True),   # Sat
        ],
        [
            (date(2024, 2, 5), ShiftType.MIDDAY, time(10, 0), time(18, 0), False),   # Mon
            (date(2024, 2, 7), ShiftType.OPENING, time(6, 0), time(14, 0), False),   # Wed
            (date(2024, 2, 8), ShiftType.CLOSING, time(14, 0), time(22, 0), False),  # Thu
            (date(2024, 2, 10), ShiftType.MIDDAY, time(10, 0), time(18, 0), True),   # Sat
            (date(2024, 2, 11), ShiftType.MIDDAY, time(10, 0), time(18, 0), True),   # Sun
        ],
        [
            (date(2024, 2, 6), ShiftType.CLOSING, time(14, 0), time(22, 0), False),  # Tue
            (date(2024, 2, 8), ShiftType.MIDDAY, time(10, 0), time(18, 0), False),   # Thu
            (date(2024, 2, 9), ShiftType.OPENING, time(6, 0), time(14, 0), False),   # Fri
            (date(2024, 2, 11), ShiftType.OPENING, time(6, 0), time(14, 0), True),   # Sun
        ],
    ]

    staff_idx = 0
    for pattern in shift_patterns:
        staff = staff_list[staff_idx % len(staff_list)]
        for week in range(4):
            for shift_date, shift_type, start, end, is_weekend in pattern:
                actual_date = shift_date + timedelta(weeks=week)
                if actual_date <= end_date:
                    hours = (end.hour + end.minute / 60) - (start.hour + start.minute / 60)
                    shift = StaffShift(
                        branch_id=branch.id,
                        staff_id=staff.id,
                        shift_date=actual_date,
                        shift_type=shift_type,
                        status=ShiftStatus.ASSIGNED,
                        scheduled_start=start,
                        scheduled_end=end,
                        scheduled_hours=hours,
                        is_weekend=is_weekend,
                        is_holiday=False
                    )
                    db.add(shift)
        staff_idx += 1

    await db.commit()


async def create_shift_preferences(db: AsyncSession, staff_list: list, branch: Branch) -> None:
    """Create staff shift preferences"""
    preferences_data = [
        (0, "monday", ShiftType.OPENING, PreferenceType.PREFERRED),
        (0, "friday", ShiftType.CLOSING, PreferenceType.UNAVAILABLE),
        (1, "wednesday", None, PreferenceType.UNAVAILABLE),
        (1, "saturday", ShiftType.MIDDAY, PreferenceType.PREFERRED),
        (2, "sunday", None, PreferenceType.UNAVAILABLE),
        (2, "monday", ShiftType.MIDDAY, PreferenceType.PREFERRED),
    ]

    for staff_idx, day_name, shift_type, pref_type in preferences_data:
        if staff_idx < len(staff_list):
            pref = ShiftPreference(
                staff_id=staff_list[staff_idx].id,
                branch_id=branch.id,
                day_of_week=day_name,
                shift_type=shift_type,
                preference_type=pref_type,
                effective_date=date(2024, 1, 1),
                reason=f"Staff {staff_idx} preference"
            )
            db.add(pref)

    await db.commit()


async def seed_fairness_data():
    """Main seed function"""
    async with AsyncSessionLocal() as db:
        try:
            # Find main branch
            from app.models.multi_branch import LibrarySystem
            result = await db.execute(select(LibrarySystem))
            system = result.scalar_one_or_none()
            if not system:
                print("No library system found. Run seed_branches.py first.")
                return

            result = await db.execute(select(Branch))
            branch = result.scalar_one_or_none()
            if not branch:
                print("No branches found. Run seed_branches.py first.")
                return

            # Find or create staff members for scheduling
            from app.models.user import UserRole
            result = await db.execute(select(User).where(User.role == UserRole.STAFF).limit(5))
            staff_list = list(result.scalars().all())

            if not staff_list:
                # Create demo staff if needed
                staff_names = [
                    ("Marlene", "Chen"),
                    ("Stevie", "Williams"),
                    ("Patty", "Anderson"),
                    ("Thel", "Martinez"),
                    ("Jasmine", "Johnson"),
                ]

                for i, (first, last) in enumerate(staff_names):
                    staff = User(
                        email=f"{first.lower()}.{last.lower()}@library.local",
                        password_hash="$2b$12$placeholder",  # Placeholder hash
                        first_name=first,
                        last_name=last,
                        role=UserRole.STAFF
                    )
                    db.add(staff)
                await db.commit()
                result = await db.execute(select(User).where(User.role == UserRole.STAFF))
                staff_list = list(result.scalars().all())

            print(f"Creating fairness policies for {branch.name}...")
            policies = await create_fairness_policies(db, branch)
            print(f"✓ Created {len(policies)} fairness policies")

            print("Creating sample shift assignments...")
            await create_sample_shifts(db, branch, staff_list)
            print("✓ Created sample shifts")

            print("Creating staff preferences...")
            await create_shift_preferences(db, staff_list, branch)
            print("✓ Created shift preferences")

            print("\n✓ Staff schedule fairness seed data created successfully!")
            print(f"  - {len(policies)} policies")
            print(f"  - {len(staff_list)} staff members")
            print("  - Sample schedules for February 2024")

        except Exception as e:
            print(f"Error seeding fairness data: {e}")
            await db.rollback()
            raise


if __name__ == "__main__":
    asyncio.run(seed_fairness_data())
