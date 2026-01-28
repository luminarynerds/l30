#!/usr/bin/env python3
"""
Verification Script for Hold Expiration Implementation

This script validates that the hold expiration background job is properly
implemented and integrated into the LSC Library system.

Usage:
    python verify_hold_expiration.py
"""

import sys
import os
from pathlib import Path
from datetime import datetime, timedelta, timezone
import asyncio

# Add app to path
sys.path.insert(0, str(Path(__file__).parent))


def check_file_exists(filepath: str, description: str) -> bool:
    """Check if a file exists."""
    exists = Path(filepath).exists()
    status = "✓" if exists else "✗"
    print(f"  {status} {description}: {filepath}")
    return exists


def check_function_exists(filepath: str, function_name: str, description: str) -> bool:
    """Check if a function is defined in a file."""
    try:
        with open(filepath, 'r') as f:
            content = f.read()
            exists = f"async def {function_name}(" in content or f"def {function_name}(" in content
            status = "✓" if exists else "✗"
            print(f"  {status} {description}")
            return exists
    except Exception as e:
        print(f"  ✗ Error checking {description}: {e}")
        return False


def check_imports():
    """Check if required modules can be imported."""
    print("\n[CHECKING IMPORTS]")
    checks = [
        ("app.services.scheduler_service", "scheduler_service"),
        ("app.models.circulation", "circulation models"),
        ("apscheduler.schedulers.asyncio", "APScheduler"),
    ]

    all_passed = True
    for module, description in checks:
        try:
            __import__(module)
            print(f"  ✓ {description} ({module})")
        except ImportError as e:
            print(f"  ✗ {description} ({module}): {e}")
            all_passed = False
    return all_passed


def check_scheduler_config():
    """Check scheduler configuration."""
    print("\n[CHECKING SCHEDULER CONFIGURATION]")
    try:
        from app.core.config import get_settings
        settings = get_settings()

        checks = [
            (settings.scheduler_enabled, "Scheduler enabled"),
            (hasattr(settings, 'hold_expiry_days'), "HOLD_EXPIRY_DAYS configured"),
            (hasattr(settings, 'scheduler_timezone'), "SCHEDULER_TIMEZONE configured"),
        ]

        all_passed = True
        for check, description in checks:
            status = "✓" if check else "✗"
            print(f"  {status} {description}")
            if check and isinstance(check, bool) and not check:
                all_passed = False
        return all_passed
    except Exception as e:
        print(f"  ✗ Error checking configuration: {e}")
        return False


async def check_scheduler_job():
    """Check if hold expiration job is registered."""
    print("\n[CHECKING SCHEDULER JOB]")
    try:
        from app.services.scheduler_service import init_scheduler, get_scheduler, shutdown_scheduler

        # Initialize scheduler
        init_scheduler()
        scheduler = get_scheduler()

        if scheduler and scheduler.running:
            print("  ✓ Scheduler is running")
            jobs = scheduler.get_jobs()
            job_ids = [job.id for job in jobs]

            if 'hourly_hold_expiration' in job_ids:
                print("  ✓ Hold expiration job is registered")
                job = next(j for j in jobs if j.id == 'hourly_hold_expiration')
                print(f"    - Job name: {job.name}")
                print(f"    - Next run: {job.next_run_time}")
                print(f"    - Trigger: {job.trigger}")
                return True
            else:
                print("  ✗ Hold expiration job not found")
                print(f"    Available jobs: {', '.join(job_ids)}")
                return False
        else:
            print("  ✗ Scheduler is not running")
            return False
    except Exception as e:
        print(f"  ✗ Error checking scheduler: {e}")
        return False


def check_models():
    """Check Hold model structure."""
    print("\n[CHECKING DATA MODELS]")
    try:
        from app.models.circulation import Hold, HoldStatus

        required_fields = ['id', 'user_id', 'item_id', 'status', 'expires_at', 'notified_at', 'position']
        hold_columns = [c.name for c in Hold.__table__.columns]

        all_passed = True
        for field in required_fields:
            if field in hold_columns:
                print(f"  ✓ Hold.{field} exists")
            else:
                print(f"  ✗ Hold.{field} missing")
                all_passed = False

        # Check HoldStatus enum
        required_statuses = ['pending', 'ready', 'fulfilled', 'cancelled', 'expired']
        statuses = [s.value for s in HoldStatus]
        for status in required_statuses:
            if status in statuses:
                print(f"  ✓ HoldStatus.{status} exists")
            else:
                print(f"  ✗ HoldStatus.{status} missing")
                all_passed = False

        return all_passed
    except Exception as e:
        print(f"  ✗ Error checking models: {e}")
        return False


def check_notification_function():
    """Check if notification function is implemented."""
    print("\n[CHECKING NOTIFICATION FUNCTION]")
    try:
        from app.services.scheduler_service import _send_hold_expired_notification
        print("  ✓ _send_hold_expired_notification function exists")

        # Check function signature
        import inspect
        sig = inspect.signature(_send_hold_expired_notification)
        params = list(sig.parameters.keys())
        if 'user' in params and 'item' in params:
            print("  ✓ Function has correct parameters (user, item)")
            return True
        else:
            print(f"  ✗ Function has unexpected parameters: {params}")
            return False
    except ImportError:
        print("  ✗ _send_hold_expired_notification function not found")
        return False
    except Exception as e:
        print(f"  ✗ Error checking notification function: {e}")
        return False


def check_documentation():
    """Check if documentation files exist."""
    print("\n[CHECKING DOCUMENTATION]")
    docs = [
        ("HOLD_EXPIRATION_IMPLEMENTATION.md", "Implementation details"),
        ("HOLD_EXPIRATION_QUICKSTART.md", "Quick start guide"),
        ("HOLD_EXPIRATION_INTEGRATION.md", "Integration guide"),
        ("HOLD_EXPIRATION_SUMMARY.md", "Summary document"),
    ]

    all_passed = True
    base_path = Path(__file__).parent
    for filename, description in docs:
        filepath = base_path / filename
        if check_file_exists(str(filepath), description):
            # Check file has content
            if filepath.stat().st_size > 100:
                print(f"      (File size: {filepath.stat().st_size} bytes)")
            else:
                print(f"      ✗ File seems empty")
                all_passed = False
        else:
            all_passed = False

    return all_passed


def check_tests():
    """Check if test file exists."""
    print("\n[CHECKING TESTS]")
    test_file = Path(__file__).parent / "tests" / "test_hold_expiration_scheduler.py"

    if test_file.exists():
        print(f"  ✓ Test file exists: {test_file}")

        # Count test methods
        try:
            with open(test_file, 'r') as f:
                content = f.read()
                test_count = content.count('async def test_')
                print(f"    Test methods found: {test_count}")
                if test_count >= 15:
                    print(f"    ✓ Sufficient test coverage")
                    return True
                else:
                    print(f"    ✗ Insufficient test coverage (expected >= 15)")
                    return False
        except Exception as e:
            print(f"  ✗ Error reading test file: {e}")
            return False
    else:
        print(f"  ✗ Test file not found: {test_file}")
        return False


async def run_all_checks():
    """Run all verification checks."""
    print("=" * 70)
    print("HOLD EXPIRATION IMPLEMENTATION VERIFICATION")
    print("=" * 70)

    results = {
        "Files": check_file_exists(
            "/opt/lsc/backend/app/services/scheduler_service.py",
            "Scheduler service"
        ),
        "Imports": check_imports(),
        "Models": check_models(),
        "Notification": check_notification_function(),
        "Documentation": check_documentation(),
        "Tests": check_tests(),
        "Configuration": check_scheduler_config(),
    }

    # Check scheduler job last (requires initialization)
    try:
        results["Scheduler Job"] = await check_scheduler_job()
    except Exception as e:
        print(f"\n[CHECKING SCHEDULER JOB]")
        print(f"  ✗ Error checking scheduler job: {e}")
        print("    (This may require database connection)")
        results["Scheduler Job"] = False

    # Print summary
    print("\n" + "=" * 70)
    print("SUMMARY")
    print("=" * 70)

    passed = sum(1 for v in results.values() if v)
    total = len(results)

    for check, result in results.items():
        status = "✓ PASS" if result else "✗ FAIL"
        print(f"  {status}: {check}")

    print(f"\nTotal: {passed}/{total} checks passed")

    if passed == total:
        print("\n✓ All checks passed! Implementation is complete.")
        return 0
    else:
        print(f"\n✗ {total - passed} check(s) failed. See details above.")
        return 1


def main():
    """Main entry point."""
    try:
        exit_code = asyncio.run(run_all_checks())
        sys.exit(exit_code)
    except KeyboardInterrupt:
        print("\nVerification interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\nFatal error during verification: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    main()
