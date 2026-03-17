from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from .core.config import get_settings
from .core.exceptions import APIError
from .core.rate_limit import limiter
from .core.logging import setup_logging, get_logger
from .core.monitoring import setup_sentry
from .services.schedulers.main import init_scheduler
from .middleware.logging_middleware import RequestLoggingMiddleware
from .api.v1 import auth, catalog, releases, events, circulation, staff, cohorts, board, acquisition, inventory, reports, ai_settings
from .api.v1 import reading, reading_programs
from .api.v1 import ai_tools, announcements, community, organization_features
from .api.v1 import library_agents
from .api.v1 import metislib_ebooks, patron_requests, site_search
from .api.v1 import rooms, system_status, panic_alert
from .api.v1 import account_security
# Batch 5: Previously disabled modules (all import clean, all DB tables exist)
from .api.v1 import (
    knowledge_base, learning, learning_paths, learning_lessons,
    learning_certificates, learning_quizzes, learning_gamification,
    reading_lists_public, reading_minutes, makerspace, training,
    lifecycle, monitoring, streaming, sip2, rfid, rfid_simulator,
    manga_cataloging, comic_cataloging, marketing, usage_statistics,
    linked_data, sparql, lcsh, material_cost, rubrics, review_responses,
    compliance, law_enforcement, state_compliance, unified_compliance_audit,
    link_health, meta_tags, favorites, patron_communication, patron_engagement,
    support, work_relationships, intelligent_scheduling,
    overdrive, overdrive_staff, threat_response, series_management,
    postgres_search, notifications,
)
from .api.v1.staff import ebook_curation as staff_ebook_curation
from .api.v1.indie import catalog as indie_catalog, lending as indie_lending, authors as indie_authors
from .api.v1.indie import (
    watermark as indie_watermark, pod as indie_pod, dmca as indie_dmca,
    verification as indie_verification, downloads as indie_downloads,
    accessibility as indie_accessibility,
)
from .api.v1 import (
    acquisition_external, acquisition_po, acquisition_selection, acquisition_vendors, admin, admin_analytics,
    annual_reports, api_status, audiobooks, audit_logs, audit_reversal,
    bibframe_catalog, book_challenges, book_clubs, book_clubs_patron, branches,
    cipa_compliance, content_flags, database_subscriptions, delivery_requests,
    emergency_operations, equipment, financial_reports, genealogy, genealogy_research,
    home_delivery_applications, home_delivery_deliveries, home_delivery_reports, home_delivery_volunteers, households,
    indie_admin_advanced, indie_author_dashboard, indie_discovery, indie_discovery_collections,
    indie_discovery_search, indie_reading_lists, indie_tax_compliance,
    learning_platform, learning_feedback,
    marketing_hub, navigation,
    notification_preferences, onboarding, outreach,
    patron_onboarding, patron_reading_insights, permissions, pto, pto_promotion,
    reading_certificates, reading_leaderboards, reading_prizes,
    roles, social_sharing,
    staff_fines, staff_command_search, patron_segmentation, staff_makerspace, staff_patron_profile_edit,
    staff_positivity, staff_tech_booking, storytime,
    tech_booking, tech_support, unified_search, semantic_search,
    users, volunteers, walk_in_rooms, z3950_cataloging,
    indie_admin_analytics, indie_admin_audit, indie_admin_authors, indie_admin_content,
    indie_admin_financials, indie_admin_settings, indie_procurement, interlibrary_loan, staff_message_board, stats,
    circulation_unified_router,
    attendance, audit, ban_tracker, beta_invites, book_drop,
    ebook_access_cards, end_of_day, focus_time,
    patron_profile, privacy, public_positivity,
    school_reading_partnerships, weeding,
    cash_drawer, card_applications, computers, consortiums,
    end_of_shift, event_marketing, immigrant_services,
    meeting_rooms,
    ollama_admin, operations_audit, patron_account,
    patron_preferences, print_notices, program_planning,
    public_records, purchase_requests, report_exports,
    shelf_reading, shift_swap, signage, sms, staff_analytics,
    staff_lost_damaged, unified_reports, workflows,
)
from .api.v1 import demo
from .api.v1.staff import catalog as staff_catalog
from .api.v1.staff import dashboard as staff_dashboard
from .api.v1.staff import picks as staff_picks
from .api.v1.staff import patron_operations as staff_patron_operations
from .api.v1.staff import safety as staff_safety
from .api.v1.staff import medical_emergency_alerts as staff_medical_alerts
from .api.v1.staff import rooms as staff_rooms

# --- Batch 4: Previously unregistered top-level modules ---
from .api.v1 import (
    beta_feedback, board_committees, board_meeting_prep, board_motions,
    cache_dashboard, cannabis_strains, collectible_cards, digital_access,
    edi, emergency_routing, fair_scheduling, faq_chatbot,
    feedbooks, found_items, free_ebooks, gutenberg,
    health as health_router_mod, import_routes, indie_content, indie_engagement,
    indie_marc, indie_recommendations, indie_review, indie_royalties,
    indie_stripe_connect, journey_analytics, joy_capture,
    library_documents, librivox,
    literacy_learners, literacy_matching, literacy_outcomes,
    literacy_tutors, manybooks,
    migration_wizard, open_library, partner_collaboration,
    patron_boundaries, patron_claims_returned, patron_ws, perfectionism_antidotes,
    professional_judgment, publishers, scheduler_admin,
    standard_ebooks, strategic_admin, strategic_board,
    strategic_goals, strategic_milestones, strategic_plans,
    task_batching, undo_operations,
)
from .api.v1 import print as print_router_mod

# --- Batch 4: Previously unregistered sub-package modules ---
from .api.v1.board import (
    action_items as board_action_items, attendance as board_attendance,
    committees as board_sub_committees, documents as board_documents,
    meetings as board_meetings, members as board_members,
    minutes as board_minutes, motions as board_sub_motions,
    notices as board_notices, pdf_exports as board_pdf_exports,
    reports as board_reports, voting as board_voting,
)
from .api.v1.indie import (
    analytics as indie_sub_analytics, application as indie_application,
    audiobooks as indie_audiobooks,
    content as indie_sub_content, ebooks as indie_ebooks,
    engagement as indie_sub_engagement, marc as indie_sub_marc,
    recommendations as indie_sub_recommendations, review as indie_sub_review,
    vault as indie_vault,
)
from .api.v1.legal import (
    calculators as legal_calculators, clinics as legal_clinics,
    collections as legal_collections, compliance as legal_compliance,
    courts as legal_courts, documents as legal_documents,
    emergency as legal_emergency, forms as legal_forms,
    glossary as legal_glossary, guides as legal_guides,
    packets as legal_packets, providers as legal_providers,
    reporting as legal_reporting, reviews as legal_reviews,
    wizard as legal_wizard, bankruptcy as legal_bankruptcy,
)
from .api.v1.staff import (
    collection_alerts as staff_collection_alerts, directory as staff_directory,
    error_recovery as staff_error_recovery, knowledge as staff_knowledge,
    outreach as staff_outreach, patrons_account as staff_patrons_account,
    reports as staff_reports, staff_search as staff_staff_search,
    training as staff_training_sub,
)
from .api.v1.staff_lost_damaged import (
    claims_returned as sld_claims_returned, damaged_items as sld_damaged_items,
    item_issues_unified as sld_item_issues_unified, lost_items as sld_lost_items,
    reports as sld_reports,
)
from .api.v1.strategic import (
    analytics as strategic_sub_analytics, attachments as strategic_attachments,
    collaboration as strategic_collaboration, goals as strategic_sub_goals,
    milestones as strategic_sub_milestones, plans as strategic_sub_plans,
    templates as strategic_templates,
)

# Initialize logging and monitoring
setup_logging()
setup_sentry()
logger = get_logger(__name__)

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    description="Little Schitt Creek Library System API",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# Rate limiting
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


async def api_error_handler(request: Request, exc: APIError):
    return JSONResponse(
        status_code=exc.status_code or 500,
        content={"detail": exc.message, "code": exc.code.value if exc.code else None},
    )


app.add_exception_handler(APIError, api_error_handler)

# Request/response logging middleware (add before CORS for proper execution order)
app.add_middleware(RequestLoggingMiddleware)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router, prefix="/api/v1")
app.include_router(account_security.router, prefix="/api/v1")
app.include_router(catalog.router, prefix="/api/v1")
app.include_router(events.router, prefix="/api/v1")
app.include_router(circulation.router, prefix="/api/v1")
app.include_router(staff_catalog.router, prefix="/api/v1")
app.include_router(staff_rooms.router, prefix="/api/v1")
app.include_router(staff.router, prefix="/api/v1")
app.include_router(cohorts.router, prefix="/api/v1")
app.include_router(board.router, prefix="/api/v1")
app.include_router(acquisition.router, prefix="/api/v1")
app.include_router(acquisition.po.router, prefix="/api/v1")
app.include_router(acquisition.selection.router, prefix="/api/v1")
app.include_router(acquisition.external.router, prefix="/api/v1")
app.include_router(acquisition.vendors.router, prefix="/api/v1")
app.include_router(inventory.router, prefix="/api/v1")
app.include_router(reports.router, prefix="/api/v1")
app.include_router(ai_settings.router, prefix="/api/v1")
app.include_router(reading.router, prefix="/api/v1")
app.include_router(reading_programs.router, prefix="/api/v1")
app.include_router(releases.router, prefix="/api/v1")
app.include_router(ai_tools.router, prefix="/api/v1")
app.include_router(library_agents.router, prefix="/api/v1")
app.include_router(announcements.router, prefix="/api/v1")
app.include_router(community.router, prefix="/api/v1")
app.include_router(organization_features.router, prefix="/api/v1")
app.include_router(metislib_ebooks.router, prefix="/api/v1")
app.include_router(patron_requests.router, prefix="/api/v1")
app.include_router(site_search.router, prefix="/api/v1")
app.include_router(rooms.router, prefix="/api/v1")
app.include_router(indie_authors.router, prefix="/api/v1")
app.include_router(indie_catalog.router, prefix="/api/v1")
app.include_router(indie_lending.router, prefix="/api/v1")
app.include_router(indie_watermark.router, prefix="/api/v1")
app.include_router(indie_pod.router, prefix="/api/v1")
app.include_router(indie_dmca.router, prefix="/api/v1")
app.include_router(indie_verification.router, prefix="/api/v1")
app.include_router(indie_downloads.router, prefix="/api/v1")
app.include_router(indie_accessibility.router, prefix="/api/v1")
app.include_router(system_status.router, prefix="/api/v1")
app.include_router(panic_alert.router, prefix="/api/v1")

# Newly registered routers
app.include_router(admin.router, prefix="/api/v1")
app.include_router(admin_analytics.router, prefix="/api/v1")
app.include_router(annual_reports.router, prefix="/api/v1")
app.include_router(api_status.router, prefix="/api/v1")
app.include_router(audiobooks.router, prefix="/api/v1")
app.include_router(audit_logs.router, prefix="/api/v1")
app.include_router(audit_reversal.router, prefix="/api/v1")
app.include_router(bibframe_catalog.router, prefix="/api/v1")
app.include_router(book_challenges.router, prefix="/api/v1")
app.include_router(book_clubs.router, prefix="/api/v1")
app.include_router(book_clubs_patron.router, prefix="/api/v1")
app.include_router(branches.router, prefix="/api/v1")
app.include_router(cipa_compliance.router, prefix="/api/v1")
app.include_router(content_flags.router, prefix="/api/v1")
app.include_router(database_subscriptions.router, prefix="/api/v1")
app.include_router(delivery_requests.router, prefix="/api/v1")
app.include_router(emergency_operations.router, prefix="/api/v1")
app.include_router(equipment.router, prefix="/api/v1")
app.include_router(financial_reports.router, prefix="/api/v1")
app.include_router(genealogy.router, prefix="/api/v1")
app.include_router(genealogy_research.router, prefix="/api/v1")
app.include_router(home_delivery_applications.router, prefix="/api/v1")
app.include_router(home_delivery_deliveries.router, prefix="/api/v1")
app.include_router(home_delivery_reports.router, prefix="/api/v1")
app.include_router(home_delivery_volunteers.router, prefix="/api/v1")
app.include_router(households.router, prefix="/api/v1")
app.include_router(indie_admin_advanced.router, prefix="/api/v1")
app.include_router(indie_author_dashboard.router, prefix="/api/v1")
app.include_router(indie_discovery.router, prefix="/api/v1")
app.include_router(indie_discovery_collections.router, prefix="/api/v1")
app.include_router(indie_discovery_search.router, prefix="/api/v1")
app.include_router(indie_reading_lists.router, prefix="/api/v1")
app.include_router(indie_tax_compliance.router, prefix="/api/v1")
app.include_router(learning_platform.router, prefix="/api/v1")
app.include_router(learning_feedback.router, prefix="/api/v1")
app.include_router(marketing_hub.router, prefix="/api/v1")
app.include_router(navigation.router, prefix="/api/v1")
app.include_router(notification_preferences.router, prefix="/api/v1")
app.include_router(onboarding.router, prefix="/api/v1")
app.include_router(outreach.router, prefix="/api/v1")
app.include_router(patron_onboarding.router, prefix="/api/v1")
app.include_router(patron_reading_insights.router, prefix="/api/v1")
app.include_router(permissions.router, prefix="/api/v1")
app.include_router(pto.router, prefix="/api/v1")
app.include_router(pto_promotion.router, prefix="/api/v1")
app.include_router(reading_certificates.router, prefix="/api/v1")
app.include_router(reading_leaderboards.router, prefix="/api/v1")
app.include_router(reading_prizes.router, prefix="/api/v1")
app.include_router(roles.router, prefix="/api/v1")
app.include_router(social_sharing.router, prefix="/api/v1")
app.include_router(staff_fines.router, prefix="/api/v1")
app.include_router(staff_command_search.router, prefix="/api/v1")
app.include_router(patron_segmentation.router, prefix="/api/v1")
app.include_router(staff_makerspace.router, prefix="/api/v1")
app.include_router(staff_patron_profile_edit.router, prefix="/api/v1")
app.include_router(staff_positivity.router, prefix="/api/v1")
app.include_router(staff_tech_booking.router, prefix="/api/v1")
app.include_router(storytime.router, prefix="/api/v1")
app.include_router(tech_booking.router, prefix="/api/v1")
app.include_router(unified_search.router, prefix="/api/v1")
app.include_router(semantic_search.router, prefix="/api/v1")
app.include_router(users.router, prefix="/api/v1")
app.include_router(volunteers.router, prefix="/api/v1")
app.include_router(walk_in_rooms.router, prefix="/api/v1")
app.include_router(z3950_cataloging.router, prefix="/api/v1")

# Additional routers (batch 2)
app.include_router(indie_admin_analytics.router, prefix="/api/v1")
app.include_router(indie_admin_audit.router, prefix="/api/v1")
app.include_router(indie_admin_authors.router, prefix="/api/v1")
app.include_router(indie_admin_content.router, prefix="/api/v1")
app.include_router(indie_admin_financials.router, prefix="/api/v1")
app.include_router(indie_admin_settings.router, prefix="/api/v1")
app.include_router(indie_procurement.router, prefix="/api/v1")
app.include_router(interlibrary_loan.router, prefix="/api/v1")
app.include_router(staff_dashboard.router, prefix="/api/v1")
app.include_router(staff_message_board.router, prefix="/api/v1")
app.include_router(stats.router, prefix="/api/v1")
app.include_router(tech_support.router, prefix="/api/v1")

# Additional routers (batch 3)
app.include_router(circulation_unified_router.router, prefix="/api/v1")
app.include_router(attendance.router, prefix="/api/v1")
app.include_router(audit.router, prefix="/api/v1")
app.include_router(ban_tracker.router, prefix="/api/v1")
app.include_router(beta_invites.router, prefix="/api/v1")
app.include_router(book_drop.router, prefix="/api/v1")
app.include_router(card_applications.router, prefix="/api/v1")
app.include_router(cash_drawer.router, prefix="/api/v1")
app.include_router(computers.router, prefix="/api/v1")
app.include_router(consortiums.router, prefix="/api/v1")
app.include_router(ebook_access_cards.router, prefix="/api/v1")
app.include_router(end_of_day.router, prefix="/api/v1")
app.include_router(end_of_shift.router, prefix="/api/v1")
app.include_router(event_marketing.router, prefix="/api/v1")
app.include_router(focus_time.router, prefix="/api/v1")
app.include_router(immigrant_services.router, prefix="/api/v1")
app.include_router(meeting_rooms.router, prefix="/api/v1")
app.include_router(ollama_admin.router, prefix="/api/v1")
app.include_router(operations_audit.router, prefix="/api/v1")
app.include_router(patron_account.router, prefix="/api/v1")
app.include_router(patron_preferences.router, prefix="/api/v1")
app.include_router(patron_profile.router, prefix="/api/v1")
app.include_router(print_notices.router, prefix="/api/v1")
app.include_router(privacy.router, prefix="/api/v1")
app.include_router(program_planning.router, prefix="/api/v1")
app.include_router(public_positivity.router, prefix="/api/v1")
app.include_router(public_records.router, prefix="/api/v1")
app.include_router(purchase_requests.router, prefix="/api/v1")
app.include_router(report_exports.router, prefix="/api/v1")
app.include_router(school_reading_partnerships.router, prefix="/api/v1")
app.include_router(shelf_reading.router, prefix="/api/v1")
app.include_router(shift_swap.router, prefix="/api/v1")
app.include_router(signage.router, prefix="/api/v1")
app.include_router(sms.router, prefix="/api/v1")
app.include_router(staff_analytics.router, prefix="/api/v1")
app.include_router(staff_lost_damaged.router, prefix="/api/v1")
app.include_router(staff_picks.router, prefix="/api/v1")
app.include_router(staff_patron_operations.router, prefix="/api/v1")
app.include_router(staff_safety.router, prefix="/api/v1")
app.include_router(staff_medical_alerts.router, prefix="/api/v1")
app.include_router(unified_reports.router, prefix="/api/v1")
app.include_router(weeding.router, prefix="/api/v1")
app.include_router(workflows.router, prefix="/api/v1")

# Demo sandbox
app.include_router(demo.router, prefix="/api/v1")

# --- Batch 4: Previously unregistered top-level routers ---
app.include_router(beta_feedback.router, prefix="/api/v1")
app.include_router(board_committees.router, prefix="/api/v1")
app.include_router(board_meeting_prep.router, prefix="/api/v1")
app.include_router(board_motions.router, prefix="/api/v1")
app.include_router(cache_dashboard.router, prefix="/api/v1")
app.include_router(cannabis_strains.router, prefix="/api/v1")
app.include_router(collectible_cards.router, prefix="/api/v1")
app.include_router(digital_access.router, prefix="/api/v1")
app.include_router(edi.router, prefix="/api/v1")
app.include_router(emergency_routing.router, prefix="/api/v1")
app.include_router(fair_scheduling.router, prefix="/api/v1")
app.include_router(faq_chatbot.router, prefix="/api/v1")
app.include_router(feedbooks.router, prefix="/api/v1")
app.include_router(found_items.router, prefix="/api/v1")
app.include_router(free_ebooks.router, prefix="/api/v1")
app.include_router(gutenberg.router, prefix="/api/v1")
app.include_router(health_router_mod.router, prefix="/api/v1")
app.include_router(import_routes.router, prefix="/api/v1")
app.include_router(indie_content.router, prefix="/api/v1")
app.include_router(indie_stripe_connect.router, prefix="/api/v1")
app.include_router(indie_engagement.router, prefix="/api/v1")
app.include_router(indie_marc.router, prefix="/api/v1")
app.include_router(indie_recommendations.router, prefix="/api/v1")
app.include_router(indie_review.router, prefix="/api/v1")
app.include_router(indie_royalties.router, prefix="/api/v1")
app.include_router(journey_analytics.router, prefix="/api/v1")
app.include_router(joy_capture.router, prefix="/api/v1")
app.include_router(library_documents.router, prefix="/api/v1")
app.include_router(librivox.router, prefix="/api/v1")
app.include_router(literacy_learners.router, prefix="/api/v1")
app.include_router(literacy_matching.router, prefix="/api/v1")
app.include_router(literacy_outcomes.router, prefix="/api/v1")
app.include_router(literacy_tutors.router, prefix="/api/v1")
app.include_router(manybooks.router, prefix="/api/v1")
app.include_router(migration_wizard.router, prefix="/api/v1")
app.include_router(open_library.router, prefix="/api/v1")
app.include_router(partner_collaboration.router, prefix="/api/v1")
app.include_router(patron_boundaries.router, prefix="/api/v1")
app.include_router(patron_claims_returned.router, prefix="/api/v1")
app.include_router(patron_ws.router, prefix="/api/v1")
app.include_router(perfectionism_antidotes.router, prefix="/api/v1")
app.include_router(print_router_mod.router, prefix="/api/v1")
app.include_router(professional_judgment.router, prefix="/api/v1")
app.include_router(publishers.router, prefix="/api/v1")
app.include_router(scheduler_admin.router, prefix="/api/v1")
# staff_panic_alerts skipped — needs PanicAlertAcknowledge + other missing schemas
app.include_router(standard_ebooks.router, prefix="/api/v1")
app.include_router(strategic_admin.router, prefix="/api/v1")
app.include_router(strategic_board.router, prefix="/api/v1")
app.include_router(strategic_goals.router, prefix="/api/v1")
app.include_router(strategic_milestones.router, prefix="/api/v1")
app.include_router(strategic_plans.router, prefix="/api/v1")
app.include_router(task_batching.router, prefix="/api/v1")
app.include_router(undo_operations.router, prefix="/api/v1")

# --- Batch 4: Previously unregistered sub-package routers ---
# Board
app.include_router(board_action_items.router, prefix="/api/v1")
app.include_router(board_attendance.router, prefix="/api/v1")
app.include_router(board_sub_committees.router, prefix="/api/v1")
app.include_router(board_documents.router, prefix="/api/v1")
app.include_router(board_meetings.router, prefix="/api/v1")
app.include_router(board_members.router, prefix="/api/v1")
app.include_router(board_minutes.router, prefix="/api/v1")
app.include_router(board_sub_motions.router, prefix="/api/v1")
app.include_router(board_notices.router, prefix="/api/v1")
app.include_router(board_pdf_exports.router, prefix="/api/v1")
app.include_router(board_reports.router, prefix="/api/v1")
app.include_router(board_voting.router, prefix="/api/v1")
# Indie
app.include_router(indie_application.router, prefix="/api/v1")
app.include_router(indie_sub_analytics.router, prefix="/api/v1")
app.include_router(indie_audiobooks.router, prefix="/api/v1")
app.include_router(indie_sub_content.router, prefix="/api/v1")
app.include_router(indie_ebooks.router, prefix="/api/v1")
app.include_router(indie_sub_engagement.router, prefix="/api/v1")
app.include_router(indie_sub_marc.router, prefix="/api/v1")
app.include_router(indie_sub_recommendations.router, prefix="/api/v1")
app.include_router(indie_sub_review.router, prefix="/api/v1")
app.include_router(indie_vault.router, prefix="/api/v1")
# Legal
app.include_router(legal_calculators.router, prefix="/api/v1")
app.include_router(legal_clinics.router, prefix="/api/v1")
app.include_router(legal_collections.router, prefix="/api/v1")
app.include_router(legal_compliance.router, prefix="/api/v1")
app.include_router(legal_courts.router, prefix="/api/v1")
app.include_router(legal_documents.router, prefix="/api/v1")
app.include_router(legal_emergency.router, prefix="/api/v1")
app.include_router(legal_forms.router, prefix="/api/v1")
app.include_router(legal_glossary.router, prefix="/api/v1")
app.include_router(legal_guides.router, prefix="/api/v1")
app.include_router(legal_packets.router, prefix="/api/v1")
app.include_router(legal_providers.router, prefix="/api/v1")
app.include_router(legal_reporting.router, prefix="/api/v1")
app.include_router(legal_reviews.router, prefix="/api/v1")
app.include_router(legal_wizard.router, prefix="/api/v1")
app.include_router(legal_bankruptcy.router, prefix="/api/v1")
# Staff
app.include_router(staff_collection_alerts.router, prefix="/api/v1")
app.include_router(staff_directory.router, prefix="/api/v1")
app.include_router(staff_error_recovery.router, prefix="/api/v1")
app.include_router(staff_knowledge.router, prefix="/api/v1")
app.include_router(staff_outreach.router, prefix="/api/v1")
app.include_router(staff_patrons_account.router, prefix="/api/v1")
app.include_router(staff_reports.router, prefix="/api/v1")
app.include_router(staff_staff_search.router, prefix="/api/v1")
app.include_router(staff_training_sub.router, prefix="/api/v1")
# Staff Lost/Damaged
app.include_router(sld_claims_returned.router, prefix="/api/v1")
app.include_router(sld_damaged_items.router, prefix="/api/v1")
app.include_router(sld_item_issues_unified.router, prefix="/api/v1")
app.include_router(sld_lost_items.router, prefix="/api/v1")
app.include_router(sld_reports.router, prefix="/api/v1")
# Strategic
app.include_router(strategic_sub_analytics.router, prefix="/api/v1")
app.include_router(strategic_attachments.router, prefix="/api/v1")
app.include_router(strategic_collaboration.router, prefix="/api/v1")
app.include_router(strategic_sub_goals.router, prefix="/api/v1")
app.include_router(strategic_sub_milestones.router, prefix="/api/v1")
app.include_router(strategic_sub_plans.router, prefix="/api/v1")
app.include_router(strategic_templates.router, prefix="/api/v1")

# --- Batch 5: Previously disabled modules ---
app.include_router(knowledge_base.router, prefix="/api/v1")
app.include_router(learning.router, prefix="/api/v1")
app.include_router(learning_paths.router, prefix="/api/v1")
app.include_router(learning_lessons.router, prefix="/api/v1")
app.include_router(learning_certificates.router, prefix="/api/v1")
app.include_router(learning_quizzes.router, prefix="/api/v1")
app.include_router(learning_gamification.router, prefix="/api/v1")
app.include_router(reading_lists_public.router, prefix="/api/v1")
app.include_router(reading_minutes.router, prefix="/api/v1")
app.include_router(makerspace.router, prefix="/api/v1")
app.include_router(training.router, prefix="/api/v1")
app.include_router(lifecycle.router, prefix="/api/v1")
app.include_router(monitoring.router, prefix="/api/v1")
app.include_router(streaming.router, prefix="/api/v1")
app.include_router(sip2.router, prefix="/api/v1")
app.include_router(rfid.router, prefix="/api/v1")
app.include_router(rfid_simulator.router, prefix="/api/v1")
app.include_router(manga_cataloging.router, prefix="/api/v1")
app.include_router(comic_cataloging.router, prefix="/api/v1")
app.include_router(marketing.router, prefix="/api/v1")
app.include_router(usage_statistics.router, prefix="/api/v1")
app.include_router(linked_data.router, prefix="/api/v1")
app.include_router(sparql.router, prefix="/api/v1")
app.include_router(lcsh.router, prefix="/api/v1")
app.include_router(material_cost.router, prefix="/api/v1")
app.include_router(rubrics.router, prefix="/api/v1")
app.include_router(review_responses.router, prefix="/api/v1")
app.include_router(compliance.router, prefix="/api/v1")
app.include_router(law_enforcement.router, prefix="/api/v1")
app.include_router(state_compliance.router, prefix="/api/v1")
app.include_router(unified_compliance_audit.router, prefix="/api/v1")
app.include_router(link_health.router, prefix="/api/v1")
app.include_router(meta_tags.router, prefix="/api/v1")
app.include_router(favorites.router, prefix="/api/v1")
app.include_router(patron_communication.router, prefix="/api/v1")
app.include_router(patron_engagement.router, prefix="/api/v1")
app.include_router(support.router, prefix="/api/v1")
app.include_router(work_relationships.router, prefix="/api/v1")
app.include_router(intelligent_scheduling.router, prefix="/api/v1")
app.include_router(overdrive.router, prefix="/api/v1")
app.include_router(overdrive_staff.router, prefix="/api/v1")
app.include_router(threat_response.router, prefix="/api/v1")
app.include_router(series_management.router, prefix="/api/v1")
app.include_router(postgres_search.router, prefix="/api/v1")
app.include_router(notifications.router, prefix="/api/v1")
app.include_router(staff_ebook_curation.router, prefix="/api/v1")
# Secondary routers from already-registered modules
app.include_router(book_challenges.resources_router, prefix="/api/v1")
app.include_router(ban_tracker.advocacy_router, prefix="/api/v1")
app.include_router(patron_onboarding.analytics_router, prefix="/api/v1")
app.include_router(meeting_rooms.staff_router, prefix="/api/v1")
app.include_router(patron_account.staff_router, prefix="/api/v1")
app.include_router(ebook_access_cards.admin_router, prefix="/api/v1")


@app.on_event("startup")
async def startup_event():
    """Log application startup."""
    logger.info("L30 Library API starting up", extra={
        "version": settings.app_version,
        "environment": settings.environment,
        "debug": settings.debug,
    })
    try:
        init_scheduler()
    except Exception as e:
        logger.error(f"Failed to start scheduler: {e}")


@app.on_event("shutdown")
async def shutdown_event():
    """Log application shutdown."""
    logger.info("L30 Library API shutting down")


@app.get("/health")
async def health_check():
    """Basic health check endpoint (no logging)."""
    return {"status": "healthy", "service": "l30-library"}


@app.get("/api/v1/health")
async def api_health():
    """Detailed API health check endpoint."""
    return {"status": "ok", "version": settings.app_version, "environment": settings.environment}
