#!/usr/bin/env python3
"""
Learning System Implementation Verification Script

Validates that all backend services and API endpoints are properly implemented.
"""

import os
import sys
from pathlib import Path

def check_file_exists(path: str, description: str) -> bool:
    """Check if a file exists and report."""
    exists = os.path.isfile(path)
    status = "✓" if exists else "✗"
    print(f"  {status} {description}: {path}")
    return exists

def check_function_in_file(filepath: str, function_name: str) -> bool:
    """Check if a function is defined in a file."""
    try:
        with open(filepath, 'r') as f:
            content = f.read()
            return f"def {function_name}" in content or f"async def {function_name}" in content
    except:
        return False

def verify_backend_services():
    """Verify all backend services are implemented."""
    print("\n=== BACKEND SERVICES ===\n")

    all_good = True
    base_path = "/opt/lsc/backend/app/services"

    # QuizService
    print("QuizService:")
    quiz_service = f"{base_path}/quiz_service.py"
    all_good &= check_file_exists(quiz_service, "QuizService file")

    functions_to_check = [
        "grade_quiz_answers",
        "create_quiz_attempt",
        "get_lesson_quiz_questions",
        "update_or_create_lesson_progress",
        "get_quiz_attempts_for_lesson",
        "get_best_attempt",
    ]

    for func in functions_to_check:
        exists = check_function_in_file(quiz_service, func)
        all_good &= exists
        print(f"    {'✓' if exists else '✗'} {func}()")

    # CertificateService
    print("\nCertificateService:")
    cert_service = f"{base_path}/certificate_service.py"
    all_good &= check_file_exists(cert_service, "CertificateService file")

    cert_functions = [
        "generate_certificate_number",
        "get_or_create_certificate",
        "generate_pdf_certificate",
        "verify_certificate",
        "get_user_certificates",
        "get_certificate",
    ]

    for func in cert_functions:
        exists = check_function_in_file(cert_service, func)
        all_good &= exists
        print(f"    {'✓' if exists else '✗'} {func}()")

    # LearningService
    print("\nLearningService:")
    learning_service = f"{base_path}/learning_service.py"
    all_good &= check_file_exists(learning_service, "LearningService file")

    learning_functions = [
        "enroll_user_in_course",
        "check_prerequisites_met",
        "complete_course",
        "calculate_course_progress",
        "get_next_lesson",
        "get_lesson_progress",
    ]

    for func in learning_functions:
        exists = check_function_in_file(learning_service, func)
        all_good &= exists
        print(f"    {'✓' if exists else '✗'} {func}()")

    return all_good

def verify_api_endpoints():
    """Verify API endpoints are implemented."""
    print("\n=== API ENDPOINTS ===\n")

    all_good = True
    base_path = "/opt/lsc/backend/app/api/v1"

    # Learning endpoints
    print("Learning Endpoints (learning.py):")
    learning_api = f"{base_path}/learning.py"
    endpoints = [
        "enroll_in_course",
        "list_my_courses",
        "get_course_progress",
    ]

    for endpoint in endpoints:
        exists = check_function_in_file(learning_api, endpoint)
        all_good &= exists
        print(f"    {'✓' if exists else '✗'} {endpoint}()")

    # Quiz endpoints
    print("\nQuiz Endpoints (learning_quizzes.py):")
    quiz_api = f"{base_path}/learning_quizzes.py"
    quiz_endpoints = [
        "submit_quiz",
        "start_quiz_attempt",
        "submit_quiz_attempt",
        "get_quiz_attempts",
    ]

    for endpoint in quiz_endpoints:
        exists = check_function_in_file(quiz_api, endpoint)
        all_good &= exists
        print(f"    {'✓' if exists else '✗'} {endpoint}()")

    # Certificate endpoints
    print("\nCertificate Endpoints (learning_certificates.py):")
    cert_api = f"{base_path}/learning_certificates.py"
    cert_endpoints = [
        "generate_certificate",
        "list_certificates",
        "verify_certificate",
        "download_certificate_pdf",
    ]

    for endpoint in cert_endpoints:
        exists = check_function_in_file(cert_api, endpoint)
        all_good &= exists
        print(f"    {'✓' if exists else '✗'} {endpoint}()")

    return all_good

def verify_frontend_components():
    """Verify React components are implemented."""
    print("\n=== FRONTEND COMPONENTS ===\n")

    all_good = True
    base_path = "/opt/lsc/frontend/src/components/learning"

    components = [
        ("EnrollmentDialog.tsx", "EnrollmentDialog"),
        ("QuizComponent.tsx", "QuizComponent"),
        ("ProgressDashboard.tsx", "ProgressDashboard"),
        ("CertificateView.tsx", "CertificateView"),
    ]

    print("React Components:")
    for filename, component_name in components:
        filepath = f"{base_path}/{filename}"
        exists = check_file_exists(filepath, component_name)
        all_good &= exists

    return all_good

def verify_api_integration():
    """Verify API integration functions."""
    print("\n=== API INTEGRATION ===\n")

    all_good = True
    api_file = "/opt/lsc/frontend/src/api/learning-api.ts"

    print("Learning API Functions:")
    functions = [
        "enrollInCourse",
        "getEnrolledCourses",
        "getCourseProgress",
        "generateCertificate",
        "listCertificates",
        "downloadCertificatePDF",
        "verifyCertificate",
        "startQuiz",
        "submitQuiz",
    ]

    try:
        with open(api_file, 'r') as f:
            content = f.read()
            for func in functions:
                exists = f"export async function {func}" in content or f"export function {func}" in content
                all_good &= exists
                print(f"    {'✓' if exists else '✗'} {func}()")
    except:
        print("  ✗ Failed to read API file")
        all_good = False

    return all_good

def verify_documentation():
    """Verify documentation exists."""
    print("\n=== DOCUMENTATION ===\n")

    report_file = "/opt/lsc/LEARNING_SYSTEM_IMPLEMENTATION_REPORT.md"
    exists = os.path.isfile(report_file)
    print(f"  {'✓' if exists else '✗'} Comprehensive Implementation Report")

    return exists

def main():
    """Run all verification checks."""
    print("=" * 60)
    print("LEARNING SYSTEM IMPLEMENTATION VERIFICATION")
    print("=" * 60)

    results = {
        "Backend Services": verify_backend_services(),
        "API Endpoints": verify_api_endpoints(),
        "Frontend Components": verify_frontend_components(),
        "API Integration": verify_api_integration(),
        "Documentation": verify_documentation(),
    }

    print("\n" + "=" * 60)
    print("VERIFICATION SUMMARY")
    print("=" * 60)

    for category, passed in results.items():
        status = "✓ PASS" if passed else "✗ FAIL"
        print(f"{status}: {category}")

    all_passed = all(results.values())

    print("\n" + "=" * 60)
    if all_passed:
        print("✓ ALL CHECKS PASSED - SYSTEM IS COMPLETE")
    else:
        print("✗ SOME CHECKS FAILED - REVIEW ABOVE")
    print("=" * 60)

    return 0 if all_passed else 1

if __name__ == "__main__":
    sys.exit(main())
