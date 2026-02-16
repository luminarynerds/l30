#!/usr/bin/env python3
"""
Annual Report Compliance Test Suite
Tests all required checks per ANNUAL_REPORT_COMPLIANCE_FIX.md
"""

import sys
import os
from pathlib import Path

# Add backend to path
backend_path = Path("/opt/lsc/backend")
sys.path.insert(0, str(backend_path))

def test_models_exist():
    """Test 1: Verify models are created"""
    print("\n" + "="*70)
    print("TEST 1: VERIFY MODELS EXIST")
    print("="*70)

    try:
        from app.models.program import Program, ProgramRegistration, ProgramAudience, ProgramType, ProgramStatus, RegistrationStatus
        print("✓ Program model imported successfully")
        print("✓ ProgramRegistration model imported successfully")
        print("✓ All required enums imported successfully")

        # Check model fields
        program_fields = [col.name for col in Program.__table__.columns]
        required_fields = [
            'id', 'title', 'program_type', 'audience', 'program_date',
            'start_time', 'end_time', 'branch_id', 'is_virtual',
            'max_capacity', 'registration_required', 'actual_attendance',
            'status', 'facilitator_id', 'registered_count', 'attended_count',
            'attendance_by_age_group', 'attendance_demographics', 'created_by_id'
        ]

        missing = [f for f in required_fields if f not in program_fields]
        if missing:
            print(f"✗ Missing fields in Program model: {missing}")
            return False
        print(f"✓ Program has all {len(required_fields)} required fields")

        # Check ProgramRegistration fields
        reg_fields = [col.name for col in ProgramRegistration.__table__.columns]
        reg_required = [
            'id', 'program_id', 'patron_id', 'status', 'registered_at',
            'attended', 'attended_at', 'checked_in_by_id', 'age_group',
            'resident_status', 'demographics_data', 'cancelled_at', 'cancellation_reason'
        ]

        missing_reg = [f for f in reg_required if f not in reg_fields]
        if missing_reg:
            print(f"✗ Missing fields in ProgramRegistration model: {missing_reg}")
            return False
        print(f"✓ ProgramRegistration has all {len(reg_required)} required fields")

        return True

    except ImportError as e:
        print(f"✗ Failed to import models: {e}")
        return False


def test_service_imports():
    """Test 2: Verify service imports models"""
    print("\n" + "="*70)
    print("TEST 2: VERIFY SERVICE IMPORTS")
    print("="*70)

    try:
        from app.services.annual_report_service import AnnualReportService
        print("✓ AnnualReportService imported successfully")

        # Check that Program and ProgramRegistration are imported in service
        service_file = Path("/opt/lsc/backend/app/services/annual_report_service.py")
        content = service_file.read_text()

        if "from ..models.program import Program, ProgramRegistration, ProgramAudience" in content:
            print("✓ Program and ProgramRegistration properly imported in service")
        else:
            print("✗ Program and ProgramRegistration NOT properly imported in service")
            return False

        if "from ..models.end_of_day import EODSession" in content:
            print("✓ EODSession properly imported in service")
        else:
            print("✗ EODSession NOT properly imported in service")
            return False

        return True

    except ImportError as e:
        print(f"✗ Failed to import service: {e}")
        return False


def test_annual_report_fields():
    """Test 3: Verify AnnualReport model has program fields"""
    print("\n" + "="*70)
    print("TEST 3: VERIFY ANNUAL REPORT HAS PROGRAM FIELDS")
    print("="*70)

    try:
        from app.models.annual_report import AnnualReport

        required_program_fields = [
            'total_programs_offered',
            'total_program_attendance',
            'avg_attendance_per_program',
            'childrens_programs_count',
            'childrens_program_attendance',
            'young_adult_programs_count',
            'young_adult_program_attendance',
            'adult_programs_count',
            'adult_program_attendance',
            'programs_by_audience',
            'program_attendance_by_audience',
        ]

        report_fields = [col.name for col in AnnualReport.__table__.columns]
        missing = [f for f in required_program_fields if f not in report_fields]

        if missing:
            print(f"✗ Missing program fields in AnnualReport: {missing}")
            return False

        print(f"✓ AnnualReport has all {len(required_program_fields)} required program fields")
        return True

    except ImportError as e:
        print(f"✗ Failed to import AnnualReport: {e}")
        return False


def test_service_method():
    """Test 4: Verify _get_program_data method exists and is callable"""
    print("\n" + "="*70)
    print("TEST 4: VERIFY SERVICE _get_program_data METHOD")
    print("="*70)

    try:
        from app.services.annual_report_service import AnnualReportService
        import inspect

        if not hasattr(AnnualReportService, '_get_program_data'):
            print("✗ _get_program_data method not found in AnnualReportService")
            return False

        method = getattr(AnnualReportService, '_get_program_data')
        if not callable(method):
            print("✗ _get_program_data is not callable")
            return False

        print("✓ _get_program_data method exists and is callable")

        # Check the method signature
        sig = inspect.signature(method)
        params = list(sig.parameters.keys())
        if 'start_date' in params and 'end_date' in params:
            print("✓ _get_program_data has required parameters (start_date, end_date)")
        else:
            print(f"✗ _get_program_data has unexpected parameters: {params}")
            return False

        return True

    except Exception as e:
        print(f"✗ Error checking service method: {e}")
        return False


def test_migration_file():
    """Test 5: Verify migration file exists and is properly configured"""
    print("\n" + "="*70)
    print("TEST 5: VERIFY MIGRATION FILE")
    print("="*70)

    try:
        migration_file = Path("/opt/lsc/backend/alembic/versions/004_create_program_tables.py")

        if not migration_file.exists():
            print("✗ Migration file not found: 004_create_program_tables.py")
            return False

        print("✓ Migration file exists")

        content = migration_file.read_text()

        required_tables = ['programs', 'program_registrations']
        for table in required_tables:
            if f"'{table}'" in content:
                print(f"✓ Migration creates '{table}' table")
            else:
                print(f"✗ Migration doesn't create '{table}' table")
                return False

        # Check for enum types
        enum_types = ['program_type_enum', 'program_audience_enum', 'program_status_enum', 'registration_status_enum']
        for enum_type in enum_types:
            if enum_type in content:
                print(f"✓ Migration defines '{enum_type}'")
            else:
                print(f"✗ Migration missing '{enum_type}'")
                return False

        # Check downgrade capability
        if 'def downgrade()' in content:
            print("✓ Migration has downgrade function")
        else:
            print("✗ Migration missing downgrade function")
            return False

        return True

    except Exception as e:
        print(f"✗ Error checking migration file: {e}")
        return False


def test_api_endpoints():
    """Test 6: Verify API endpoints include program data"""
    print("\n" + "="*70)
    print("TEST 6: VERIFY API ENDPOINTS")
    print("="*70)

    try:
        api_file = Path("/opt/lsc/backend/app/api/v1/annual_reports.py")

        if not api_file.exists():
            print("✗ API endpoint file not found: annual_reports.py")
            return False

        print("✓ API endpoint file exists")

        content = api_file.read_text()

        # Check for key endpoints
        endpoints = [
            ('/generate', 'generate_annual_report'),
            ('/{report_id}', 'get_annual_report'),
            ('/validate', 'validate_annual_report'),
            ('/export/excel', 'export_annual_report_excel'),
        ]

        for endpoint, func in endpoints:
            if func in content:
                print(f"✓ Endpoint '{endpoint}' ({func}) exists")
            else:
                print(f"✗ Endpoint '{endpoint}' ({func}) NOT found")
                return False

        # Check for program data in get endpoint
        if 'total_programs_offered' in content:
            print("✓ API returns total_programs_offered")
        else:
            print("✗ API missing total_programs_offered")
            return False

        return True

    except Exception as e:
        print(f"✗ Error checking API endpoints: {e}")
        return False


def test_compliance_requirements():
    """Test 7: Verify compliance document requirements"""
    print("\n" + "="*70)
    print("TEST 7: VERIFY COMPLIANCE REQUIREMENTS")
    print("="*70)

    try:
        compliance_file = Path("/opt/lsc/ANNUAL_REPORT_COMPLIANCE_FIX.md")

        if not compliance_file.exists():
            print("✗ Compliance documentation file not found")
            return False

        print("✓ Compliance documentation exists")

        content = compliance_file.read_text()

        # Verify checklist items
        checklist_items = [
            "Create `programs` table with:",
            "Create `program_registrations` table with:",
            "Import new Program and ProgramRegistration models",
            "Implement `_get_program_data()` using new models",
        ]

        all_found = True
        for item in checklist_items:
            if item in content:
                print(f"✓ Requirement documented: '{item}'")
            else:
                print(f"✗ Requirement NOT documented: '{item}'")
                all_found = False

        return all_found

    except Exception as e:
        print(f"✗ Error checking compliance: {e}")
        return False


def main():
    """Run all compliance tests"""
    print("\n" + "="*70)
    print("ANNUAL REPORT COMPLIANCE VERIFICATION")
    print("="*70)

    tests = [
        ("Models Exist", test_models_exist),
        ("Service Imports", test_service_imports),
        ("Annual Report Fields", test_annual_report_fields),
        ("Service Method", test_service_method),
        ("Migration File", test_migration_file),
        ("API Endpoints", test_api_endpoints),
        ("Compliance Requirements", test_compliance_requirements),
    ]

    results = {}
    for test_name, test_func in tests:
        try:
            results[test_name] = test_func()
        except Exception as e:
            print(f"\n✗ EXCEPTION in {test_name}: {e}")
            import traceback
            traceback.print_exc()
            results[test_name] = False

    # Summary
    print("\n" + "="*70)
    print("COMPLIANCE TEST SUMMARY")
    print("="*70)

    passed = sum(1 for v in results.values() if v)
    total = len(results)

    for test_name, passed_test in results.items():
        status = "PASS" if passed_test else "FAIL"
        symbol = "✓" if passed_test else "✗"
        print(f"{symbol} {test_name}: {status}")

    print(f"\nTotal: {passed}/{total} tests passed")

    if passed == total:
        print("\n" + "="*70)
        print("ALL COMPLIANCE CHECKS PASSED!")
        print("="*70)
        return 0
    else:
        print("\n" + "="*70)
        print(f"COMPLIANCE ISSUES DETECTED: {total - passed} test(s) failed")
        print("="*70)
        return 1


if __name__ == "__main__":
    sys.exit(main())
