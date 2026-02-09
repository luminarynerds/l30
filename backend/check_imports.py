#!/usr/bin/env python3
"""
Script to check for import errors in Python files.
"""
import sys
import importlib.util
import traceback
from pathlib import Path

def check_module_imports(file_path):
    """Try to import a module and catch any import errors."""
    errors = []

    # Convert file path to module name
    file_path = Path(file_path)
    if not file_path.exists():
        return None

    # Read the file and check for import statements
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
    except Exception as e:
        return [{"type": "read_error", "file": str(file_path), "error": str(e)}]

    # Try to compile the module
    try:
        compile(content, str(file_path), 'exec')
    except SyntaxError as e:
        errors.append({
            "type": "syntax_error",
            "file": str(file_path),
            "error": str(e),
            "line": e.lineno
        })
        return errors

    # Try to actually import it
    spec = importlib.util.spec_from_file_location(file_path.stem, file_path)
    if spec and spec.loader:
        try:
            module = importlib.util.module_from_spec(spec)
            sys.modules[spec.name] = module
            spec.loader.exec_module(module)
        except ImportError as e:
            errors.append({
                "type": "import_error",
                "file": str(file_path),
                "error": str(e),
                "traceback": traceback.format_exc()
            })
        except Exception as e:
            errors.append({
                "type": "other_error",
                "file": str(file_path),
                "error": str(e),
                "traceback": traceback.format_exc()
            })

    return errors if errors else None

def main():
    # Files to check
    files_to_check = [
        # API v1 files
        "/opt/lsc/backend/app/api/v1/z3950_cataloging.py",
        "/opt/lsc/backend/app/api/v1/audit_reversal.py",
        "/opt/lsc/backend/app/api/v1/indie_discovery_search.py",
        "/opt/lsc/backend/app/api/v1/homebound_applications.py",
        "/opt/lsc/backend/app/api/v1/learning_paths.py",
        "/opt/lsc/backend/app/api/v1/announcements.py",
        "/opt/lsc/backend/app/api/v1/audit_logs.py",
        "/opt/lsc/backend/app/api/v1/consortiums.py",
        "/opt/lsc/backend/app/api/v1/community.py",
        "/opt/lsc/backend/app/api/v1/staff_dashboard.py",
        "/opt/lsc/backend/app/api/v1/staff/lost_damaged.py",
        "/opt/lsc/backend/app/api/v1/staff/safety.py",
        "/opt/lsc/backend/app/api/v1/staff/dashboard.py",
        "/opt/lsc/backend/app/api/v1/staff/error_recovery.py",
        "/opt/lsc/backend/app/api/v1/staff/outreach.py",
        "/opt/lsc/backend/app/api/v1/staff/collection_alerts.py",
        "/opt/lsc/backend/app/api/v1/staff/reports.py",
        "/opt/lsc/backend/app/api/v1/staff_panic_alerts.py",
        "/opt/lsc/backend/app/api/v1/state_compliance.py",
        "/opt/lsc/backend/app/api/v1/marketing.py",
        "/opt/lsc/backend/app/api/v1/link_health.py",
        "/opt/lsc/backend/app/api/v1/threat_response.py",
        "/opt/lsc/backend/app/api/v1/indie_recommendations.py",
        "/opt/lsc/backend/app/api/v1/law_enforcement.py",
        "/opt/lsc/backend/app/api/v1/indie_catalog.py",
        "/opt/lsc/backend/app/api/v1/legal.py",
        "/opt/lsc/backend/app/api/v1/admin.py",
        "/opt/lsc/backend/app/api/v1/tech_booking.py",
        "/opt/lsc/backend/app/api/v1/board/reports.py",
        "/opt/lsc/backend/app/api/v1/learning_quizzes.py",
        "/opt/lsc/backend/app/api/v1/card_applications.py",
        "/opt/lsc/backend/app/api/v1/intelligent_scheduling.py",
        "/opt/lsc/backend/app/api/v1/acquisition_external.py",
        "/opt/lsc/backend/app/api/v1/patron_engagement.py",
        "/opt/lsc/backend/app/api/v1/admin_analytics.py",
        "/opt/lsc/backend/app/api/v1/reading_lists_public.py",
        "/opt/lsc/backend/app/api/v1/rooms.py",
        "/opt/lsc/backend/app/api/v1/organization_features.py",
        "/opt/lsc/backend/app/api/v1/indie_marc.py",
        "/opt/lsc/backend/app/api/v1/cohorts.py",
        "/opt/lsc/backend/app/api/v1/reading_minutes.py",
        "/opt/lsc/backend/app/api/v1/lcsh.py",
        "/opt/lsc/backend/app/api/v1/panic_alert.py",
        "/opt/lsc/backend/app/api/v1/book_challenges.py",
        "/opt/lsc/backend/app/api/v1/indie/review.py",
        "/opt/lsc/backend/app/api/v1/indie/discovery_search.py",
        "/opt/lsc/backend/app/api/v1/indie/marc.py",
        "/opt/lsc/backend/app/api/v1/indie/lending.py",
        "/opt/lsc/backend/app/api/v1/indie/catalog.py",
        "/opt/lsc/backend/app/api/v1/indie/content.py",
        "/opt/lsc/backend/app/api/v1/public_records.py",
        "/opt/lsc/backend/app/api/v1/homebound_volunteers.py",
        "/opt/lsc/backend/app/api/v1/staff_reports.py",
        "/opt/lsc/backend/app/api/v1/unified_search.py",
        "/opt/lsc/backend/app/api/v1/indie_admin_advanced.py",
        "/opt/lsc/backend/app/api/v1/outreach.py",
        "/opt/lsc/backend/app/api/v1/learning_certificates.py",
        "/opt/lsc/backend/app/api/v1/acquisition/external.py",
        "/opt/lsc/backend/app/api/v1/reports.py",
        "/opt/lsc/backend/app/api/v1/branches.py",
        "/opt/lsc/backend/app/api/v1/rfid_simulator.py",
        "/opt/lsc/backend/app/api/v1/indie_review.py",
        "/opt/lsc/backend/app/api/v1/indie_content.py",
        "/opt/lsc/backend/app/api/v1/learning_lessons.py",
        "/opt/lsc/backend/app/api/v1/indie_lending.py",
        "/opt/lsc/backend/app/api/v1/learning_gamification.py",
        "/opt/lsc/backend/app/api/v1/sparql.py",
        "/opt/lsc/backend/app/api/v1/homebound_reports.py",
        "/opt/lsc/backend/app/api/v1/material_cost.py",
        "/opt/lsc/backend/app/api/v1/annual_reports.py",
        "/opt/lsc/backend/app/api/v1/auth.py",
        "/opt/lsc/backend/app/api/v1/compliance.py",
        "/opt/lsc/backend/app/api/v1/faq_chatbot.py",
        "/opt/lsc/backend/app/api/v1/emergency_routing.py",
        "/opt/lsc/backend/app/api/v1/health.py",
        "/opt/lsc/backend/app/api/v1/found_items.py",
        "/opt/lsc/backend/app/api/v1/indie/recommendations.py",
        "/opt/lsc/backend/app/api/v1/meta_tags.py",
        "/opt/lsc/backend/app/api/v1/joy_capture.py",
        "/opt/lsc/backend/app/api/v1/partner_collaboration.py",
        "/opt/lsc/backend/app/api/v1/print.py",
        "/opt/lsc/backend/app/api/v1/staff_tech_booking.py",
        "/opt/lsc/backend/app/api/v1/signage.py",
        "/opt/lsc/backend/app/api/v1/shift_swap.py",
        "/opt/lsc/backend/app/api/v1/task_batching.py",
        "/opt/lsc/backend/app/api/v1/walk_in_rooms.py",
        "/opt/lsc/backend/app/api/v1/undo_operations.py",
        "/opt/lsc/backend/app/api/v1/cannabis_strains.py",
        "/opt/lsc/backend/app/api/v1/ai_tools.py",
        "/opt/lsc/backend/app/api/v1/gutenberg.py",
        "/opt/lsc/backend/app/api/v1/comic_cataloging.py",
        "/opt/lsc/backend/app/api/v1/manga_cataloging.py",
        "/opt/lsc/backend/app/api/v1/lifecycle.py",
        "/opt/lsc/backend/app/api/v1/knowledge_base.py",
        # Services
        "/opt/lsc/backend/app/services/google_books_fetcher.py",
        "/opt/lsc/backend/app/services/virus_scanner.py",
        "/opt/lsc/backend/app/services/learning_path_service.py",
        "/opt/lsc/backend/app/services/email_templates.py",
        "/opt/lsc/backend/app/services/barcode_service.py",
        "/opt/lsc/backend/app/services/board_service.py",
        "/opt/lsc/backend/app/services/board_pdf.py",
        "/opt/lsc/backend/app/services/branch_service.py",
        "/opt/lsc/backend/app/services/branch_reporting_service.py",
        "/opt/lsc/backend/app/services/checkout_facade_service.py",
        "/opt/lsc/backend/app/services/certificate_monitor_service.py",
        "/opt/lsc/backend/app/services/consortium_service.py",
        "/opt/lsc/backend/app/services/consortium_billing_service.py",
        "/opt/lsc/backend/app/services/data_retention_service.py",
        "/opt/lsc/backend/app/services/cover_service.py",
        "/opt/lsc/backend/app/services/geocoding_service.py",
        "/opt/lsc/backend/app/services/homebound_service.py",
        "/opt/lsc/backend/app/services/lcsh_service.py",
        "/opt/lsc/backend/app/services/law_enforcement_service.py",
        "/opt/lsc/backend/app/services/indie_ebook_service.py",
        "/opt/lsc/backend/app/services/lost_item_workflow_service.py",
        "/opt/lsc/backend/app/services/lost_item_service.py",
        "/opt/lsc/backend/app/services/lost_damaged_reports_service.py",
        "/opt/lsc/backend/app/services/link_health_service.py",
        "/opt/lsc/backend/app/services/monitoring_service.py",
        "/opt/lsc/backend/app/services/meta_tags_service.py",
        "/opt/lsc/backend/app/services/ollama_service.py",
        "/opt/lsc/backend/app/services/new_arrivals_service.py",
        "/opt/lsc/backend/app/services/overdrive_token_service.py",
        "/opt/lsc/backend/app/services/overdrive_service.py",
        "/opt/lsc/backend/app/services/outreach_service.py",
        "/opt/lsc/backend/app/services/reading_achievement_service.py",
        "/opt/lsc/backend/app/services/public_records_service.py",
        "/opt/lsc/backend/app/services/privacy_audit.py",
        "/opt/lsc/backend/app/services/print_notice_pdf.py",
        "/opt/lsc/backend/app/services/print_notice_service.py",
        "/opt/lsc/backend/app/services/po_pdf.py",
        "/opt/lsc/backend/app/services/po_facade_service.py",
        "/opt/lsc/backend/app/services/release_ingestion.py",
        "/opt/lsc/backend/app/services/route_optimization_service.py",
        "/opt/lsc/backend/app/services/room_seed_data.py",
        "/opt/lsc/backend/app/services/sharing_analytics_service.py",
        "/opt/lsc/backend/app/services/schema_org_service.py",
        "/opt/lsc/backend/app/services/sparql_service.py",
        "/opt/lsc/backend/app/services/sms_service.py",
        "/opt/lsc/backend/app/services/sip2_service.py",
        "/opt/lsc/backend/app/services/storage_service.py",
        "/opt/lsc/backend/app/services/statistics_export_service.py",
        "/opt/lsc/backend/app/services/unsubscribe_service.py",
        "/opt/lsc/backend/app/services/transit_service.py",
        "/opt/lsc/backend/app/services/book_challenge_service.py",
        "/opt/lsc/backend/app/services/circulation_service.py",
        "/opt/lsc/backend/app/services/analytics_service.py",
        "/opt/lsc/backend/app/services/account_jobs.py",
        "/opt/lsc/backend/app/services/board_audit_service.py",
        "/opt/lsc/backend/app/services/bibframe_rdf_service.py",
        "/opt/lsc/backend/app/services/call_number_service.py",
        "/opt/lsc/backend/app/services/cannabis_strain_service.py",
        "/opt/lsc/backend/app/services/consortium_invoice_export_service.py",
        "/opt/lsc/backend/app/services/consortium_billing_scheduler.py",
        "/opt/lsc/backend/app/services/collection_alert_service.py",
        "/opt/lsc/backend/app/services/discovery_facade_service.py",
        "/opt/lsc/backend/app/services/field_protection_service.py",
        "/opt/lsc/backend/app/services/fine_jobs.py",
        "/opt/lsc/backend/app/services/hold_jobs.py",
        "/opt/lsc/backend/app/services/indie_royalty_service.py",
        "/opt/lsc/backend/app/services/indie_ebook_borrowing_service.py",
        "/opt/lsc/backend/app/services/http_405_monitoring_service.py",
        "/opt/lsc/backend/app/services/indie_royalty_service_enhanced.py",
        "/opt/lsc/backend/app/services/job_retry_handler.py",
        "/opt/lsc/backend/app/services/legal_service.py",
        "/opt/lsc/backend/app/services/loc_bibframe_service.py",
        "/opt/lsc/backend/app/services/outreach_jobs.py",
        "/opt/lsc/backend/app/services/marc_to_bibframe_service.py",
        "/opt/lsc/backend/app/services/payout_scheduler_service.py",
        "/opt/lsc/backend/app/services/schedule_utils.py",
        "/opt/lsc/backend/app/services/recommendation_service.py",
        "/opt/lsc/backend/app/services/state_compliance_service.py",
        "/opt/lsc/backend/app/services/tax_compliance_service.py",
        "/opt/lsc/backend/app/services/z3950_service.py",
        # Models
        "/opt/lsc/backend/app/models/__init__.py",
    ]

    all_errors = []
    for file_path in files_to_check:
        errors = check_module_imports(file_path)
        if errors:
            all_errors.extend(errors)

    # Print results
    import json
    print(json.dumps(all_errors, indent=2))

if __name__ == "__main__":
    main()
