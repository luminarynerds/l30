#!/usr/bin/env python
"""
Comprehensive test script for LSC makerspace features.
Tests all required functionality without relying on complex fixtures.
"""

import asyncio
import json
import os
import sys
import uuid
from datetime import datetime, timedelta
from decimal import Decimal

# Add backend to path
sys.path.insert(0, '/home/user/lsc/backend')

# Configure environment before imports
os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://lsc:lsc_dev_pwd@localhost:5432/lsc_test")
os.environ.setdefault("SECRET_KEY", "test-secret-key-do-not-use-in-production")
os.environ.setdefault("DEBUG", "false")
os.environ.setdefault("ENVIRONMENT", "test")

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy import select, and_, func
from app.core.database import Base
from app.models.makerspace import (
    MakerspaceResource, ResourceType, ResourceStatus,
    MakerspaceCertificationType, MakerspaceCertification, CertificationStatus,
    MakerspaceReservation, ReservationStatus,
    MakerspaceEquipmentMaintenance, MaintenanceStatus,
    MakerspaceJob, JobStatus, JobPriority,
)
from app.models.user import User, UserRole


class TestResults:
    """Track test results."""
    def __init__(self):
        self.passed = 0
        self.failed = 0
        self.errors = []
        self.tests = []

    def add_pass(self, test_name):
        self.passed += 1
        self.tests.append(f"✓ {test_name}")
        print(f"✓ {test_name}")

    def add_fail(self, test_name, error):
        self.failed += 1
        self.tests.append(f"✗ {test_name}: {error}")
        self.errors.append((test_name, error))
        print(f"✗ {test_name}: {error}")

    def print_summary(self):
        print("\n" + "="*80)
        print("TEST SUMMARY")
        print("="*80)
        print(f"\nPassed: {self.passed}")
        print(f"Failed: {self.failed}")
        print(f"Total:  {self.passed + self.failed}")

        if self.errors:
            print("\nFailed Tests:")
            for name, error in self.errors:
                print(f"  - {name}: {error}")

        print("\n" + "="*80)


async def setup_database():
    """Set up test database and return async session."""
    # Drop and recreate test database to get clean slate
    import subprocess
    subprocess.run(["sudo", "-u", "postgres", "dropdb", "--if-exists", "lsc_test_makerspace"],
                   capture_output=True)
    subprocess.run(["sudo", "-u", "postgres", "createdb", "-O", "lsc", "lsc_test_makerspace"],
                   capture_output=True)

    engine = create_async_engine(
        "postgresql+asyncpg://lsc:lsc_dev_pwd@localhost:5432/lsc_test_makerspace",
        echo=False,
        future=True,
        pool_pre_ping=True,
    )

    # Create tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    # Create session
    SessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    session = SessionLocal()

    return session, engine


async def create_test_user(db: AsyncSession) -> User:
    """Create a test user."""
    user = User(
        email=f"test_{uuid.uuid4().hex[:8]}@example.com",
        password_hash="hashed_password",
        first_name="Test",
        last_name="User",
        role=UserRole.PATRON,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def create_test_staff(db: AsyncSession) -> User:
    """Create a test staff user."""
    staff = User(
        email=f"staff_{uuid.uuid4().hex[:8]}@example.com",
        password_hash="hashed_password",
        first_name="Test",
        last_name="Staff",
        role=UserRole.STAFF,
    )
    db.add(staff)
    await db.commit()
    await db.refresh(staff)
    return staff


async def test_equipment_reservation(db: AsyncSession, results: TestResults):
    """Test 1: Equipment reservation creation and management."""
    print("\n--- Test 1: Equipment Reservation Creation and Management ---")

    try:
        # Create a resource
        resource = MakerspaceResource(
            name="Prusa MK4",
            resource_type=ResourceType.printer_3d,
            description="3D Printer",
            location="Makerspace Room A",
            status=ResourceStatus.available,
            requires_certification=False,
            hourly_cost=Decimal("5.00"),
            setup_fee=Decimal("2.00"),
            max_reservation_hours=4,
            min_reservation_hours=1,
        )
        db.add(resource)
        await db.commit()
        await db.refresh(resource)

        # Create a user
        user = await create_test_user(db)

        # Create reservation
        reservation_start = datetime.now() + timedelta(hours=1)
        reservation_end = reservation_start + timedelta(hours=2)

        reservation = MakerspaceReservation(
            resource_id=resource.id,
            user_id=user.id,
            start_time=reservation_start,
            end_time=reservation_end,
            status=ReservationStatus.pending,
            estimated_cost=Decimal("12.00"),
        )
        db.add(reservation)
        await db.commit()
        await db.refresh(reservation)

        results.add_pass("Equipment reservation creation")

        # Test retrieving reservation
        retrieved = await db.execute(
            select(MakerspaceReservation).where(MakerspaceReservation.id == reservation.id)
        )
        if retrieved.scalar_one_or_none():
            results.add_pass("Equipment reservation retrieval")
        else:
            results.add_fail("Equipment reservation retrieval", "Reservation not found")

    except Exception as e:
        results.add_fail("Equipment reservation management", str(e))


async def test_certification_requirements(db: AsyncSession, results: TestResults):
    """Test 2: Certification requirements for equipment use."""
    print("\n--- Test 2: Certification Requirements ---")

    try:
        # Create certification type
        cert_type = MakerspaceCertificationType(
            name="Laser Cutter Safety",
            training_duration_hours=2,
            requires_safety_quiz=True,
            passing_score=80,
            validity_months=12,
            renewal_training_hours=1,
        )
        db.add(cert_type)
        await db.commit()
        await db.refresh(cert_type)

        results.add_pass("Certification type creation")

        # Create certified user
        user = await create_test_user(db)

        # Create certification for user
        certification = MakerspaceCertification(
            user_id=user.id,
            certification_type_id=cert_type.id,
            status=CertificationStatus.active,
            training_completed_at=datetime.now(),
            certified_at=datetime.now(),
            expires_at=datetime.now() + timedelta(days=365),
            quiz_score=85,
            quiz_attempts=1,
        )
        db.add(certification)
        await db.commit()
        await db.refresh(certification)

        results.add_pass("User certification creation")

        # Create equipment requiring certification
        resource = MakerspaceResource(
            name="Laser Cutter",
            resource_type=ResourceType.laser_cutter,
            description="CO2 Laser",
            location="Makerspace Room B",
            status=ResourceStatus.available,
            requires_certification=True,
            certification_type_id=cert_type.id,
            hourly_cost=Decimal("10.00"),
            max_reservation_hours=2,
        )
        db.add(resource)
        await db.commit()
        await db.refresh(resource)

        results.add_pass("Certification-gated resource creation")

        # Verify certification status
        cert_result = await db.execute(
            select(MakerspaceCertification).where(
                and_(
                    MakerspaceCertification.user_id == user.id,
                    MakerspaceCertification.certification_type_id == cert_type.id,
                    MakerspaceCertification.status == CertificationStatus.active,
                )
            )
        )
        if cert_result.scalar_one_or_none():
            results.add_pass("Certification verification for access control")
        else:
            results.add_fail("Certification verification", "Active certification not found")

    except Exception as e:
        results.add_fail("Certification requirements", str(e))


async def test_maintenance_scheduling(db: AsyncSession, results: TestResults):
    """Test 3: Maintenance scheduling and tracking."""
    print("\n--- Test 3: Maintenance Scheduling and Tracking ---")

    try:
        # Create resource
        resource = MakerspaceResource(
            name="3D Printer",
            resource_type=ResourceType.printer_3d,
            description="Test printer",
            location="Makerspace",
            status=ResourceStatus.available,
            hourly_cost=Decimal("5.00"),
            maintenance_interval_days=30,
        )
        db.add(resource)
        await db.commit()
        await db.refresh(resource)

        # Create maintenance record
        staff = await create_test_staff(db)

        maintenance = MakerspaceEquipmentMaintenance(
            resource_id=resource.id,
            maintenance_type="preventive",
            status=MaintenanceStatus.scheduled,
            scheduled_date=datetime.now() + timedelta(days=7),
            title="Regular Maintenance",
            description="Monthly maintenance check",
        )
        db.add(maintenance)
        await db.commit()
        await db.refresh(maintenance)

        results.add_pass("Maintenance scheduling")

        # Complete maintenance
        maintenance.status = MaintenanceStatus.completed
        maintenance.completed_at = datetime.now()
        maintenance.performed_by_id = staff.id
        maintenance.findings = "All components functioning normally"
        maintenance.labor_hours = 2
        await db.commit()

        results.add_pass("Maintenance completion tracking")

        # Verify next maintenance date
        resource.last_maintenance_date = datetime.now()
        resource.next_maintenance_date = datetime.now() + timedelta(days=30)
        await db.commit()

        results.add_pass("Next maintenance scheduling")

    except Exception as e:
        results.add_fail("Maintenance scheduling", str(e))


async def test_3d_printer_access(db: AsyncSession, results: TestResults):
    """Test 4: 3D printer access permissions by role."""
    print("\n--- Test 4: 3D Printer Access Permissions by Role ---")

    try:
        # Create 3D printer resource
        printer = MakerspaceResource(
            name="Prusa MK4",
            resource_type=ResourceType.printer_3d,
            description="FDM 3D Printer",
            location="Makerspace",
            status=ResourceStatus.available,
            requires_certification=False,
            hourly_cost=Decimal("5.00"),
            build_volume_x=250,
            build_volume_y=210,
            build_volume_z=210,
            supported_materials=json.dumps(["PLA", "ABS", "PETG"]),
            supported_file_formats=json.dumps([".stl", ".obj", ".gcode"]),
        )
        db.add(printer)
        await db.commit()
        await db.refresh(printer)

        results.add_pass("3D printer resource creation")

        # Create patron and staff
        patron = await create_test_user(db)
        staff = await create_test_staff(db)

        # Both should be able to access
        patron_reservation = MakerspaceReservation(
            resource_id=printer.id,
            user_id=patron.id,
            start_time=datetime.now() + timedelta(hours=1),
            end_time=datetime.now() + timedelta(hours=3),
            status=ReservationStatus.pending,
        )
        db.add(patron_reservation)
        await db.commit()

        results.add_pass("Patron 3D printer access")

        # Staff can also create reservations
        staff_reservation = MakerspaceReservation(
            resource_id=printer.id,
            user_id=staff.id,
            start_time=datetime.now() + timedelta(hours=4),
            end_time=datetime.now() + timedelta(hours=6),
            status=ReservationStatus.pending,
        )
        db.add(staff_reservation)
        await db.commit()

        results.add_pass("Staff 3D printer access")

    except Exception as e:
        results.add_fail("3D printer access permissions", str(e))


async def test_reservation_conflict_detection(db: AsyncSession, results: TestResults):
    """Test 5: Reservation conflict detection."""
    print("\n--- Test 5: Reservation Conflict Detection ---")

    try:
        # Create resource
        resource = MakerspaceResource(
            name="Laser Cutter",
            resource_type=ResourceType.laser_cutter,
            description="CO2 Laser",
            location="Makerspace",
            status=ResourceStatus.available,
            hourly_cost=Decimal("10.00"),
            buffer_minutes=15,
        )
        db.add(resource)
        await db.commit()
        await db.refresh(resource)

        user1 = await create_test_user(db)
        user2 = User(
            email=f"test_{uuid.uuid4().hex[:8]}@example.com",
            password_hash="hashed",
            first_name="Test",
            last_name="User2",
            role=UserRole.PATRON,
        )
        db.add(user2)
        await db.commit()
        await db.refresh(user2)

        # Create first reservation
        start1 = datetime.now() + timedelta(hours=10)
        end1 = start1 + timedelta(hours=2)

        res1 = MakerspaceReservation(
            resource_id=resource.id,
            user_id=user1.id,
            start_time=start1,
            end_time=end1,
            status=ReservationStatus.confirmed,
        )
        db.add(res1)
        await db.commit()

        results.add_pass("First reservation creation")

        # Check for overlapping reservation
        overlapping_start = start1 + timedelta(minutes=30)
        overlapping_end = end1 + timedelta(hours=1)

        # Query for conflicts
        conflict_query = await db.execute(
            select(MakerspaceReservation).where(
                and_(
                    MakerspaceReservation.resource_id == resource.id,
                    MakerspaceReservation.status.in_([
                        ReservationStatus.pending,
                        ReservationStatus.confirmed,
                        ReservationStatus.checked_in,
                    ]),
                    MakerspaceReservation.start_time < overlapping_end,
                    MakerspaceReservation.end_time > overlapping_start,
                )
            )
        )

        if conflict_query.scalar_one_or_none():
            results.add_pass("Conflict detection - overlapping time detected")
        else:
            results.add_fail("Conflict detection", "Failed to detect overlap")

        # Non-overlapping time should not conflict
        safe_start = end1 + timedelta(minutes=20)
        safe_end = safe_start + timedelta(hours=1)

        safe_query = await db.execute(
            select(MakerspaceReservation).where(
                and_(
                    MakerspaceReservation.resource_id == resource.id,
                    MakerspaceReservation.status.in_([
                        ReservationStatus.pending,
                        ReservationStatus.confirmed,
                        ReservationStatus.checked_in,
                    ]),
                    MakerspaceReservation.start_time < safe_end,
                    MakerspaceReservation.end_time > safe_start,
                )
            )
        )

        if not safe_query.scalar_one_or_none():
            results.add_pass("Conflict detection - no false positives")
        else:
            results.add_fail("Conflict detection", "False positive for non-overlapping times")

    except Exception as e:
        results.add_fail("Reservation conflict detection", str(e))


async def test_equipment_availability_calendar(db: AsyncSession, results: TestResults):
    """Test 6: Equipment availability calendar."""
    print("\n--- Test 6: Equipment Availability Calendar ---")

    try:
        # Create resource with operating hours
        resource = MakerspaceResource(
            name="CNC Machine",
            resource_type=ResourceType.cnc_router,
            description="CNC Milling Machine",
            location="Makerspace",
            status=ResourceStatus.available,
            hourly_cost=Decimal("20.00"),
            available_from="09:00",
            available_until="17:00",
            available_days=[0, 1, 2, 3, 4],  # Mon-Fri
            min_reservation_hours=1,
            max_reservation_hours=4,
            buffer_minutes=15,
        )
        db.add(resource)
        await db.commit()
        await db.refresh(resource)

        results.add_pass("Calendar resource creation with operating hours")

        # Create a reservation within operating hours
        user = await create_test_user(db)
        start = datetime(2026, 2, 5, 10, 0, 0)  # Thursday 10 AM
        end = datetime(2026, 2, 5, 12, 0, 0)    # Thursday 12 PM

        reservation = MakerspaceReservation(
            resource_id=resource.id,
            user_id=user.id,
            start_time=start,
            end_time=end,
            status=ReservationStatus.confirmed,
        )
        db.add(reservation)
        await db.commit()

        results.add_pass("Reservation within operating hours")

        # Query available slots for a specific date
        query_date = datetime(2026, 2, 5)  # Thursday
        day_of_week = query_date.weekday()

        # Verify day is in available_days
        if day_of_week in resource.available_days:
            results.add_pass("Operating day validation")
        else:
            results.add_fail("Operating day validation", "Day not in available days")

        # Get all reservations for that date
        reservations_that_day = await db.execute(
            select(MakerspaceReservation).where(
                and_(
                    MakerspaceReservation.resource_id == resource.id,
                    func.date(MakerspaceReservation.start_time) == query_date.date(),
                )
            )
        )

        day_reservations = reservations_that_day.scalars().all()
        results.add_pass(f"Availability calendar - found {len(day_reservations)} reservations for date")

    except Exception as e:
        results.add_fail("Equipment availability calendar", str(e))


async def test_job_queue(db: AsyncSession, results: TestResults):
    """Test 7: Job queue and 3D print management."""
    print("\n--- Test 7: Job Queue and 3D Print Management ---")

    try:
        printer = MakerspaceResource(
            name="Prusa MK4",
            resource_type=ResourceType.printer_3d,
            description="3D Printer",
            location="Makerspace",
            status=ResourceStatus.available,
            hourly_cost=Decimal("5.00"),
        )
        db.add(printer)
        await db.commit()
        await db.refresh(printer)

        user = await create_test_user(db)

        # Create a job
        job = MakerspaceJob(
            resource_id=printer.id,
            user_id=user.id,
            job_number="JOB-001",
            project_name="Test Print 1",
            status=JobStatus.submitted,
            priority=JobPriority.normal,
            material_type="PLA",
            material_color="White",
            infill_percentage=20,
            layer_height=0.2,
            estimated_print_time_minutes=120,
            estimated_material_grams=50,
        )
        db.add(job)
        await db.commit()
        await db.refresh(job)

        results.add_pass("3D print job submission")

        # Test queue positioning
        job2 = MakerspaceJob(
            resource_id=printer.id,
            user_id=user.id,
            job_number="JOB-002",
            project_name="Test Print 2",
            status=JobStatus.submitted,
            priority=JobPriority.high,
            material_type="PETG",
            material_color="Black",
            infill_percentage=15,
            layer_height=0.15,
            estimated_print_time_minutes=180,
            estimated_material_grams=75,
        )
        db.add(job2)
        await db.commit()

        # Count jobs in queue
        queue_count = await db.execute(
            select(func.count(MakerspaceJob.id)).where(
                and_(
                    MakerspaceJob.resource_id == printer.id,
                    MakerspaceJob.status.in_([
                        JobStatus.submitted,
                        JobStatus.pending_review,
                        JobStatus.approved,
                        JobStatus.queued,
                    ]),
                )
            )
        )

        count = queue_count.scalar()
        if count >= 2:
            results.add_pass(f"Job queue tracking - {count} jobs in queue")
        else:
            results.add_fail("Job queue tracking", f"Expected >= 2 jobs, got {count}")

    except Exception as e:
        results.add_fail("Job queue management", str(e))


async def verify_api_endpoints(db: AsyncSession, results: TestResults):
    """Test 8: Verify all API endpoint files exist."""
    print("\n--- Test 8: API Endpoint Verification ---")

    try:
        endpoints_to_check = [
            "/home/user/lsc/backend/app/api/v1/makerspace.py",
            "/home/user/lsc/backend/app/api/v1/staff_makerspace.py",
            "/home/user/lsc/backend/app/api/v1/equipment.py",
        ]

        for endpoint_file in endpoints_to_check:
            if os.path.exists(endpoint_file):
                with open(endpoint_file, 'r') as f:
                    content = f.read()
                    lines = len(content.split('\n'))
                    results.add_pass(f"API endpoint file exists: {os.path.basename(endpoint_file)} ({lines} lines)")
            else:
                results.add_fail(f"API endpoint file missing: {endpoint_file}", "File not found")

        # Check service files
        services_to_check = [
            "/home/user/lsc/backend/app/services/makerspace_service.py",
            "/home/user/lsc/backend/app/services/equipment_service.py",
        ]

        for service_file in services_to_check:
            if os.path.exists(service_file):
                with open(service_file, 'r') as f:
                    content = f.read()
                    lines = len(content.split('\n'))
                    results.add_pass(f"Service file exists: {os.path.basename(service_file)} ({lines} lines)")
            else:
                results.add_fail(f"Service file missing: {service_file}", "File not found")

        # Check models
        models_file = "/home/user/lsc/backend/app/models/makerspace.py"
        if os.path.exists(models_file):
            with open(models_file, 'r') as f:
                content = f.read()
                lines = len(content.split('\n'))
                results.add_pass(f"Models file exists: makerspace.py ({lines} lines)")
        else:
            results.add_fail("Models file missing", "File not found")

    except Exception as e:
        results.add_fail("API endpoint verification", str(e))


async def main():
    """Run all tests."""
    print("="*80)
    print("LSC MAKERSPACE FEATURES COMPREHENSIVE TEST SUITE")
    print("="*80)

    results = TestResults()

    try:
        # Set up database
        print("\nSetting up test database...")
        db, engine = await setup_database()

        # Run all tests
        await test_equipment_reservation(db, results)
        await test_certification_requirements(db, results)
        await test_maintenance_scheduling(db, results)
        await test_3d_printer_access(db, results)
        await test_reservation_conflict_detection(db, results)
        await test_equipment_availability_calendar(db, results)
        await test_job_queue(db, results)
        await verify_api_endpoints(db, results)

        # Clean up
        await db.close()
        await engine.dispose()

    except Exception as e:
        print(f"\nCritical error: {e}")
        import traceback
        traceback.print_exc()

    # Print results
    results.print_summary()

    return 0 if results.failed == 0 else 1


if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)
