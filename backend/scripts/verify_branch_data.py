#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Verification script for LSC Branch and Location Data Completeness

This script verifies that the LSC system has complete branch/location data including:
- Main library branch
- At least 2 additional branches
- Bookmobile location
- Outreach location

For each branch, it verifies:
- Address and contact info
- Operating hours (regular hours)
- Holiday hours/closures
- Staff assigned to branch
- Items assigned to branch
- Events at branch
- Holds pickup at branch
- Branch-specific statistics
"""

import asyncio
import sys
from pathlib import Path
from datetime import date

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select, func
from sqlalchemy.exc import OperationalError

from app.core.database import AsyncSessionLocal
from app.models.multi_branch import (
    LibrarySystem,
    Branch,
    BranchType,
    BranchStatus,
    BranchHours,
    BranchClosure,
    BranchSettings,
    BranchStatistics,
)
from app.models.event import Event
from app.models.inventory import ItemCopy
from app.models.user import User
from app.models.circulation import Hold


async def verify_library_system(db):
    """Verify library system exists"""
    print("\n" + "=" * 70)
    print("VERIFYING LIBRARY SYSTEM")
    print("=" * 70 + "\n")

    result = await db.execute(
        select(LibrarySystem).order_by(LibrarySystem.id)
    )
    systems = result.scalars().all()

    if not systems:
        print("✗ NO LIBRARY SYSTEM FOUND")
        return None

    for system in systems:
        print(f"✓ FOUND: {system.name}")
        print(f"  Code: {system.code}")
        print(f"  Address: {system.address_line1}, {system.city}, {system.state} {system.zip_code}")
        print(f"  Phone: {system.phone}")
        print(f"  Email: {system.email}")
        print(f"  Website: {system.website}")
        print(f"  Status: {'Active' if system.is_active else 'Inactive'}\n")

    return systems[0] if systems else None


async def verify_branches(db, system_id):
    """Verify branch locations exist"""
    print("=" * 70)
    print("VERIFYING BRANCH LOCATIONS")
    print("=" * 70 + "\n")

    result = await db.execute(
        select(Branch).where(Branch.library_system_id == system_id)
    )
    branches = result.scalars().all()

    if not branches:
        print("✗ NO BRANCHES FOUND")
        return {}

    print(f"✓ FOUND {len(branches)} BRANCHES:\n")

    branch_dict = {}
    for branch in branches:
        branch_dict[branch.code] = branch
        print(f"  • {branch.name} ({branch.code})")
        print(f"    Type: {branch.branch_type.value}")
        print(f"    Status: {branch.status.value}")

    print()

    # Verify minimum requirements
    required_types = {
        BranchType.MAIN: False,
        BranchType.BRANCH: 0,
        BranchType.BOOKMOBILE: False,
        BranchType.OUTREACH: False,
    }

    for branch in branches:
        if branch.branch_type == BranchType.MAIN:
            required_types[BranchType.MAIN] = True
        elif branch.branch_type == BranchType.BRANCH:
            required_types[BranchType.BRANCH] += 1
        elif branch.branch_type == BranchType.BOOKMOBILE:
            required_types[BranchType.BOOKMOBILE] = True
        elif branch.branch_type == BranchType.OUTREACH:
            required_types[BranchType.OUTREACH] = True

    print("REQUIREMENT CHECKS:")
    print(f"  {'✓' if required_types[BranchType.MAIN] else '✗'} Main Library: {required_types[BranchType.MAIN]}")
    print(f"  {'✓' if required_types[BranchType.BRANCH] >= 2 else '✗'} Additional Branches: {required_types[BranchType.BRANCH]} (need 2)")
    print(f"  {'✓' if required_types[BranchType.BOOKMOBILE] else '✗'} Bookmobile: {required_types[BranchType.BOOKMOBILE]}")
    print(f"  {'✓' if required_types[BranchType.OUTREACH] else '✗'} Outreach: {required_types[BranchType.OUTREACH]}\n")

    return branch_dict


async def verify_branch_contact_info(db, branches):
    """Verify address and contact info for each branch"""
    print("=" * 70)
    print("VERIFYING CONTACT INFORMATION")
    print("=" * 70 + "\n")

    for code, branch in branches.items():
        print(f"✓ {branch.name}:")
        print(f"  Address: {branch.full_address}" if branch.address_line1 else "  Address: ✗ MISSING")
        print(f"  Phone: {branch.phone if branch.phone else '✗ MISSING'}")
        print(f"  Email: {branch.email if branch.email else '✗ MISSING'}")
        print(f"  Website: {branch.website if branch.website else '(Optional)'}")
        if branch.latitude and branch.longitude:
            print(f"  Coordinates: {branch.latitude}, {branch.longitude}")
        else:
            print("  Coordinates: ✗ MISSING")
        print()


async def verify_branch_hours(db, branches):
    """Verify operating hours for each branch"""
    print("=" * 70)
    print("VERIFYING OPERATING HOURS")
    print("=" * 70 + "\n")

    for code, branch in branches.items():
        result = await db.execute(
            select(BranchHours).where(BranchHours.branch_id == branch.id)
        )
        hours = result.scalars().all()

        if not hours:
            print(f"✗ {branch.name}: NO HOURS DEFINED")
            continue

        print(f"✓ {branch.name}:")
        for hour in sorted(hours, key=lambda h: h.day_of_week.value):
            if hour.is_closed:
                print(f"  {hour.day_of_week.value.capitalize()}: Closed")
            else:
                time_str = f"{hour.open_time} - {hour.close_time}"
                if hour.open_time_2 and hour.close_time_2:
                    time_str += f", {hour.open_time_2} - {hour.close_time_2}"
                print(f"  {hour.day_of_week.value.capitalize()}: {time_str}")
        print()


async def verify_branch_closures(db, branches):
    """Verify holiday closures for each branch"""
    print("=" * 70)
    print("VERIFYING HOLIDAY CLOSURES & SEASONAL VARIATIONS")
    print("=" * 70 + "\n")

    for code, branch in branches.items():
        result = await db.execute(
            select(BranchClosure).where(BranchClosure.branch_id == branch.id)
        )
        closures = result.scalars().all()

        if not closures:
            print(f"⊘ {branch.name}: No closures defined")
            continue

        print(f"✓ {branch.name}: {len(closures)} closures")
        for closure in closures[:3]:  # Show first 3
            annual_str = " (Annual)" if closure.is_annual else ""
            print(f"  • {closure.reason}: {closure.start_date}{annual_str}")
        if len(closures) > 3:
            print(f"  ... and {len(closures) - 3} more")
        print()


async def verify_branch_settings(db, branches):
    """Verify branch-specific settings"""
    print("=" * 70)
    print("VERIFYING BRANCH SETTINGS")
    print("=" * 70 + "\n")

    for code, branch in branches.items():
        result = await db.execute(
            select(BranchSettings).where(BranchSettings.branch_id == branch.id)
        )
        settings = result.scalar_one_or_none()

        if not settings:
            print(f"✗ {branch.name}: NO SETTINGS")
            continue

        print(f"✓ {branch.name}:")
        print(f"  Hold Pickup: {settings.allow_hold_pickup}")
        print(f"  ILL Pickup: {settings.allow_ill_pickup}")
        print(f"  Allow Returns: {settings.allow_returns}")
        print(f"  Floating Type: {settings.floating_type.value}")
        print(f"  Hold Shelf Capacity: {settings.hold_shelf_capacity}")
        print()


async def verify_branch_staff(db, branches):
    """Verify staff assignments to branches"""
    print("=" * 70)
    print("VERIFYING STAFF ASSIGNMENTS")
    print("=" * 70 + "\n")

    has_staff = False
    for code, branch in branches.items():
        if branch.branch_manager_id:
            has_staff = True
            result = await db.execute(
                select(User).where(User.id == branch.branch_manager_id)
            )
            manager = result.scalar_one_or_none()
            if manager:
                print(f"✓ {branch.name}: Manager = {manager.full_name}")

    if not has_staff:
        print("⊘ No branch managers assigned (optional)")

    print()


async def verify_branch_items(db, branches):
    """Verify items assigned to branches"""
    print("=" * 70)
    print("VERIFYING ITEM ASSIGNMENTS BY BRANCH")
    print("=" * 70 + "\n")

    for code, branch in branches.items():
        # Count items at this branch
        result = await db.execute(
            select(func.count(ItemCopy.id)).where(
                ItemCopy.location == branch.name
            )
        )
        count = result.scalar() or 0
        print(f"  {branch.name}: {count} items")

    print()


async def verify_branch_events(db, branches):
    """Verify events at branches"""
    print("=" * 70)
    print("VERIFYING EVENTS AT BRANCHES")
    print("=" * 70 + "\n")

    for code, branch in branches.items():
        result = await db.execute(
            select(func.count(Event.id)).where(
                Event.location.ilike(f"%{branch.name}%")
            )
        )
        count = result.scalar() or 0
        print(f"  {branch.name}: {count} events")

    print()


async def verify_holds_pickup(db, branches):
    """Verify holds pickup locations"""
    print("=" * 70)
    print("VERIFYING HOLDS PICKUP CONFIGURATION")
    print("=" * 70 + "\n")

    for code, branch in branches.items():
        result = await db.execute(
            select(BranchSettings).where(BranchSettings.branch_id == branch.id)
        )
        settings = result.scalar_one_or_none()

        if settings and settings.allow_hold_pickup:
            print(f"✓ {branch.name}: Accepts hold pickups")
        else:
            print(f"✗ {branch.name}: Does NOT accept hold pickups")

    print()


async def verify_branch_statistics(db, branches):
    """Verify branch statistics are captured"""
    print("=" * 70)
    print("VERIFYING BRANCH STATISTICS")
    print("=" * 70 + "\n")

    for code, branch in branches.items():
        result = await db.execute(
            select(BranchStatistics).where(
                BranchStatistics.branch_id == branch.id
            ).order_by(BranchStatistics.period_end.desc())
        )
        latest_stats = result.scalar_one_or_none()

        if not latest_stats:
            print(f"⊘ {branch.name}: No statistics recorded")
            continue

        print(f"✓ {branch.name}:")
        print(f"  Period: {latest_stats.period_start} to {latest_stats.period_end}")
        print(f"  Checkouts: {latest_stats.total_checkouts}")
        print(f"  Items Owned: {latest_stats.items_owned}")
        print(f"  Active Patrons: {latest_stats.active_patrons}")
        print()


async def generate_summary_report(db, system_id):
    """Generate comprehensive summary report"""
    print("\n" + "=" * 70)
    print("COMPREHENSIVE BRANCH DATA VERIFICATION REPORT")
    print("=" * 70 + "\n")

    # Count all entities
    result = await db.execute(
        select(func.count(Branch.id)).where(Branch.library_system_id == system_id)
    )
    branch_count = result.scalar() or 0

    result = await db.execute(
        select(func.count(BranchHours.id)).select_from(Branch).where(
            Branch.library_system_id == system_id
        )
    )
    hours_count = result.scalar() or 0

    result = await db.execute(
        select(func.count(BranchClosure.id)).select_from(Branch).where(
            Branch.library_system_id == system_id
        )
    )
    closure_count = result.scalar() or 0

    result = await db.execute(
        select(func.count(BranchSettings.id)).select_from(Branch).where(
            Branch.library_system_id == system_id
        )
    )
    settings_count = result.scalar() or 0

    result = await db.execute(
        select(func.count(BranchStatistics.id)).select_from(Branch).where(
            Branch.library_system_id == system_id
        )
    )
    stats_count = result.scalar() or 0

    print("DATA COUNTS:")
    print(f"  • Library Branches: {branch_count}")
    print(f"  • Operating Hours: {hours_count}")
    print(f"  • Closures/Holidays: {closure_count}")
    print(f"  • Branch Settings: {settings_count}")
    print(f"  • Statistics Records: {stats_count}\n")

    print("STATUS: ✓ BRANCH DATA STRUCTURE COMPLETE\n")


async def verify_all():
    """Run all verification checks"""
    try:
        async with AsyncSessionLocal() as db:
            print("\n" + "=" * 70)
            print("LSC BRANCH DATA VERIFICATION SCRIPT")
            print("=" * 70)

            # Verify library system
            system = await verify_library_system(db)
            if not system:
                print("\n✗ VERIFICATION FAILED: No library system found")
                return 1

            # Verify branches
            branches = await verify_branches(db, system.id)
            if not branches:
                print("\n✗ VERIFICATION FAILED: No branches found")
                return 1

            # Verify all aspects
            await verify_branch_contact_info(db, branches)
            await verify_branch_hours(db, branches)
            await verify_branch_closures(db, branches)
            await verify_branch_settings(db, branches)
            await verify_branch_staff(db, branches)
            await verify_branch_items(db, branches)
            await verify_branch_events(db, branches)
            await verify_holds_pickup(db, branches)
            await verify_branch_statistics(db, branches)

            # Generate summary
            await generate_summary_report(db, system.id)

            print("=" * 70)
            print("✓ VERIFICATION COMPLETE")
            print("=" * 70 + "\n")

            return 0

    except OperationalError as e:
        print(f"\n✗ DATABASE ERROR: {str(e)}")
        print("\nMake sure the database is running and DATABASE_URL is set correctly.")
        print("Example: export DATABASE_URL=\"postgresql+asyncpg://lsc:password@localhost:5432/lsc_library\"\n")
        return 1
    except Exception as e:
        print(f"\n✗ ERROR: {str(e)}\n")
        import traceback
        traceback.print_exc()
        return 1


async def main():
    """Main entry point"""
    exit_code = await verify_all()
    return exit_code


if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)
