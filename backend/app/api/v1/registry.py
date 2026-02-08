"""Router registration registry for API domain groups.

This module provides a centralized registration of all API routers,
organized by domain group for maintainability and scalability.
"""

from fastapi import FastAPI

from . import (
    acquisition, acquisition_external, acquisition_po, acquisition_selection,
    acquisition_vendors, admin, admin_analytics, ai_settings, ai_tools,
    announcements, annual_reports, api_status, audit_logs, audit_reversal, auth,
    bibframe_catalog, board, board_committees, board_motions,
    board_public_comments, board_reports, book_challenges, book_clubs, branches,
    cannabis_strains, card_applications, catalog, cipa_compliance, circulation,
    cohorts, community, compliance, consortiums, content_flags, database_subscriptions,
    edi, emergency_operations, emergency_routing, end_of_day, end_of_shift,
    equipment, events, faq_chatbot, fair_scheduling, favorites, financial_reports, focus_time,
    genealogy, genealogy_research, gutenberg, homebound_applications, homebound_deliveries,
    homebound_reports, homebound_volunteers, import_routes, indie_admin_advanced, indie_authors,
    indie_author_dashboard, indie_catalog, indie_discovery, indie_ebooks,
    indie_lending, indie_marc, indie_reading_lists, indie_review, indie_royalties,
    indie_stripe_connect, intelligent_scheduling, inventory, joy_capture,
    knowledge_base, lcsh, law_enforcement, learning, learning_certificates,
    learning_gamification, learning_lessons, learning_paths, learning_quizzes,
    legal, library_agents, lifecycle, link_health, linked_data, comic_cataloging, manga_cataloging,
    marketing, material_cost, meta_tags, monitoring, notifications,
    organization_features, outreach, partner_collaboration, patron_boundaries,
<<<<<<< HEAD
    patron_communication, patron_segmentation, permissions, postgres_search, privacy, public_records,
=======
    patron_communication, patron_onboarding, patron_segmentation, permissions, privacy, public_records,
>>>>>>> cd561888 (Add patron onboarding flow with 5-step wizard and homepage personalization)
    publishers, reading, reading_lists_public, reading_minutes, reading_programs,
    releases, reports, review_responses, rfid, roles, rubrics,
    school_reading_partnerships, series_management, semantic_search, shift_swap, signage, sip2,
    social_sharing, sparql, staff, staff_catalog, staff_circulation,
    staff_collection_alerts, staff_dashboard, staff_error_recovery, staff_fines,
    staff_medical_emergency_alerts, staff_outreach, staff_patrons_account,
    staff_picks, staff_reports, staff_rooms, staff_tech_booking, state_compliance,
    storytime, strategic, streaming, support, system_status, task_batching,
    tech_booking, threat_response, training, unified_compliance_audit,
    unified_reports, unified_search, users,
    walk_in_rooms, z3950_cataloging,
    patron_ws,
)


def register_auth_routers(app: FastAPI) -> None:
    """Register authentication and authorization routers."""
    app.include_router(auth.router, prefix="/api/v1")


def register_catalog_routers(app: FastAPI) -> None:
    """Register catalog and bibliographic data routers."""
    app.include_router(catalog.router, prefix="/api/v1")
    app.include_router(bibframe_catalog.router, prefix="/api/v1")
    app.include_router(z3950_cataloging.router, prefix="/api/v1")
    app.include_router(comic_cataloging.router, prefix="/api/v1")
    app.include_router(manga_cataloging.router, prefix="/api/v1")
    app.include_router(linked_data.router, prefix="/api/v1")
    app.include_router(sparql.router, prefix="/api/v1")
    app.include_router(publishers.router, prefix="/api/v1")


def register_circulation_routers(app: FastAPI) -> None:
    """Register circulation and checkout routers."""
    app.include_router(circulation.router, prefix="/api/v1")
    app.include_router(staff_circulation.router, prefix="/api/v1")
    app.include_router(sip2.router, prefix="/api/v1")
    app.include_router(rfid.router, prefix="/api/v1")
    app.include_router(equipment.router, prefix="/api/v1")
    app.include_router(inventory.router, prefix="/api/v1")


def register_board_routers(app: FastAPI) -> None:
    """Register board governance routers."""
    app.include_router(board.router, prefix="/api/v1")
    app.include_router(board_committees.router, prefix="/api/v1")
    app.include_router(board_motions.router, prefix="/api/v1")
    app.include_router(board_public_comments.router, prefix="/api/v1")
    app.include_router(board_reports.router, prefix="/api/v1")


def register_staff_routers(app: FastAPI) -> None:
    """Register staff operations and management routers."""
    app.include_router(staff.router, prefix="/api/v1")
    app.include_router(staff_fines.router, prefix="/api/v1")
    app.include_router(staff_catalog.router, prefix="/api/v1")
    app.include_router(staff_collection_alerts.router, prefix="/api/v1")
    app.include_router(staff_error_recovery.router, prefix="/api/v1")
    app.include_router(staff_medical_emergency_alerts.router, prefix="/api/v1")
    app.include_router(staff_reports.router, prefix="/api/v1")
    app.include_router(staff_dashboard.router, prefix="/api/v1")
    app.include_router(staff_patrons_account.router, prefix="/api/v1")
    app.include_router(staff_picks.router, prefix="/api/v1")
    app.include_router(staff_rooms.router, prefix="/api/v1")
    app.include_router(walk_in_rooms.router, prefix="/api/v1")
    app.include_router(tech_booking.router, prefix="/api/v1")
    app.include_router(staff_tech_booking.router, prefix="/api/v1")
    app.include_router(shift_swap.router, prefix="/api/v1")
    app.include_router(fair_scheduling.router, prefix="/api/v1")
    app.include_router(staff_outreach.router, prefix="/api/v1")
    app.include_router(import_routes.router, prefix="/api/v1")


def register_indie_routers(app: FastAPI) -> None:
    """Register indie author and publisher routers."""
    app.include_router(indie_authors.router, prefix="/api/v1")
    app.include_router(indie_ebooks.router, prefix="/api/v1")
    app.include_router(indie_review.router, prefix="/api/v1")
    app.include_router(indie_catalog.router, prefix="/api/v1")
    app.include_router(indie_lending.router, prefix="/api/v1")
    app.include_router(indie_marc.router, prefix="/api/v1")
    app.include_router(indie_discovery.router, prefix="/api/v1")
    app.include_router(indie_reading_lists.router, prefix="/api/v1")
    app.include_router(indie_royalties.router, prefix="/api/v1")
    app.include_router(indie_stripe_connect.router, prefix="/api/v1")
    app.include_router(indie_author_dashboard.router, prefix="/api/v1")
    app.include_router(indie_admin_advanced.router, prefix="/api/v1")


def register_acquisition_routers(app: FastAPI) -> None:
    """Register acquisition and purchasing routers."""
    app.include_router(acquisition.router, prefix="/api/v1")
    app.include_router(acquisition_vendors.router, prefix="/api/v1")
    app.include_router(acquisition_selection.router, prefix="/api/v1")
    app.include_router(acquisition_po.router, prefix="/api/v1")
    app.include_router(acquisition_external.router, prefix="/api/v1")
    app.include_router(edi.router, prefix="/api/v1")


def register_learning_routers(app: FastAPI) -> None:
    """Register learning and educational routers."""
    app.include_router(learning.router, prefix="/api/v1")
    app.include_router(learning_lessons.router, prefix="/api/v1")
    app.include_router(learning_quizzes.router, prefix="/api/v1")
    app.include_router(learning_certificates.router, prefix="/api/v1")
    app.include_router(learning_gamification.router, prefix="/api/v1")
    app.include_router(learning_paths.router, prefix="/api/v1")
    app.include_router(rubrics.router, prefix="/api/v1")


def register_homebound_routers(app: FastAPI) -> None:
    """Register homebound services routers."""
    app.include_router(homebound_volunteers.router, prefix="/api/v1")
    app.include_router(homebound_deliveries.router, prefix="/api/v1")
    app.include_router(homebound_applications.router, prefix="/api/v1")
    app.include_router(homebound_reports.router, prefix="/api/v1")
    app.include_router(intelligent_scheduling.router, prefix="/api/v1")


def register_compliance_routers(app: FastAPI) -> None:
    """Register compliance and privacy routers."""
    app.include_router(compliance.router, prefix="/api/v1")
    app.include_router(cipa_compliance.router, prefix="/api/v1")
    app.include_router(state_compliance.router, prefix="/api/v1")
    app.include_router(privacy.router, prefix="/api/v1")
    app.include_router(unified_compliance_audit.router, prefix="/api/v1")


def register_community_routers(app: FastAPI) -> None:
    """Register community engagement and reading routers."""
    app.include_router(community.router, prefix="/api/v1")
    app.include_router(book_clubs.router, prefix="/api/v1")
    app.include_router(cohorts.router, prefix="/api/v1")
    app.include_router(reading.router, prefix="/api/v1")
    app.include_router(reading_lists_public.router, prefix="/api/v1")
    app.include_router(reading_minutes.router, prefix="/api/v1")
    app.include_router(reading_programs.router, prefix="/api/v1")
    app.include_router(school_reading_partnerships.router, prefix="/api/v1")
    app.include_router(outreach.router, prefix="/api/v1")
    app.include_router(partner_collaboration.router, prefix="/api/v1")


def register_patron_routers(app: FastAPI) -> None:
    """Register patron management routers."""
    app.include_router(patron_segmentation.router, prefix="/api/v1")
    app.include_router(patron_communication.router, prefix="/api/v1")
    app.include_router(patron_boundaries.router, prefix="/api/v1")
    app.include_router(patron_onboarding.router, prefix="/api/v1")
    app.include_router(patron_onboarding.analytics_router, prefix="/api/v1")


def register_admin_routers(app: FastAPI) -> None:
    """Register administrative and security routers."""
    app.include_router(admin.router, prefix="/api/v1")
    app.include_router(admin_analytics.router, prefix="/api/v1")
    app.include_router(users.router, prefix="/api/v1")
    app.include_router(roles.router, prefix="/api/v1")
    app.include_router(permissions.router, prefix="/api/v1")
    app.include_router(audit_logs.router, prefix="/api/v1")
    app.include_router(audit_reversal.router, prefix="/api/v1")
    app.include_router(content_flags.router, prefix="/api/v1")
    app.include_router(law_enforcement.router, prefix="/api/v1")
    app.include_router(threat_response.router, prefix="/api/v1")
    app.include_router(public_records.router, prefix="/api/v1")


def register_realtime_routers(app: FastAPI) -> None:
    """Register real-time WebSocket routers."""
    app.include_router(patron_ws.router, prefix="/api/v1")


def register_integrations_routers(app: FastAPI) -> None:
    """Register external integrations routers."""
    app.include_router(notifications.router, prefix="/api/v1")
    app.include_router(streaming.router, prefix="/api/v1")
    app.include_router(gutenberg.router, prefix="/api/v1")
    app.include_router(database_subscriptions.router, prefix="/api/v1")


def register_strategic_routers(app: FastAPI) -> None:
    """Register strategic initiatives and AI routers."""
    app.include_router(strategic.router, prefix="/api/v1")
    app.include_router(library_agents.router, prefix="/api/v1")
    app.include_router(ai_settings.router, prefix="/api/v1")
    app.include_router(ai_tools.router, prefix="/api/v1")
    app.include_router(knowledge_base.router, prefix="/api/v1")
    app.include_router(faq_chatbot.router, prefix="/api/v1")
    app.include_router(meta_tags.router, prefix="/api/v1")
    app.include_router(monitoring.router, prefix="/api/v1")


def register_facilities_routers(app: FastAPI) -> None:
    """Register facilities management routers."""
    app.include_router(branches.router, prefix="/api/v1")
    app.include_router(consortiums.router, prefix="/api/v1")
    app.include_router(focus_time.router, prefix="/api/v1")
    app.include_router(joy_capture.router, prefix="/api/v1")
    app.include_router(task_batching.router, prefix="/api/v1")


def register_content_routers(app: FastAPI) -> None:
    """Register content and collections routers."""
    app.include_router(announcements.router, prefix="/api/v1")
    app.include_router(annual_reports.router, prefix="/api/v1")
    app.include_router(api_status.router, prefix="/api/v1")
    app.include_router(book_challenges.router, prefix="/api/v1")
    app.include_router(book_challenges.resources_router, prefix="/api/v1")
    app.include_router(cannabis_strains.router, prefix="/api/v1")
    app.include_router(card_applications.router, prefix="/api/v1")
    app.include_router(end_of_day.router, prefix="/api/v1")
    app.include_router(end_of_shift.router, prefix="/api/v1")
    app.include_router(events.router, prefix="/api/v1")
    app.include_router(emergency_operations.router, prefix="/api/v1")
    app.include_router(emergency_routing.router)
    app.include_router(favorites.router, prefix="/api/v1")
    app.include_router(financial_reports.router, prefix="/api/v1")
    app.include_router(genealogy.router, prefix="/api/v1")
    app.include_router(genealogy_research.router, prefix="/api/v1")
    app.include_router(lcsh.router, prefix="/api/v1")
    app.include_router(legal.router, prefix="/api/v1")
    app.include_router(lifecycle.router, prefix="/api/v1")
    app.include_router(link_health.router, prefix="/api/v1")
    app.include_router(marketing.router, prefix="/api/v1")
    app.include_router(material_cost.router, prefix="/api/v1")
    app.include_router(organization_features.router, prefix="/api/v1")
    app.include_router(releases.router, prefix="/api/v1")
    app.include_router(reports.router, prefix="/api/v1")
    app.include_router(review_responses.router, prefix="/api/v1")
    app.include_router(series_management.router, prefix="/api/v1")
    app.include_router(postgres_search.router, prefix="/api/v1")
    app.include_router(semantic_search.router, prefix="/api/v1")
    app.include_router(signage.router, prefix="/api/v1")
    app.include_router(social_sharing.router, prefix="/api")
    app.include_router(storytime.router, prefix="/api/v1")
    app.include_router(support.router, prefix="/api/v1")
    app.include_router(system_status.router, prefix="/api/v1")
    app.include_router(training.router, prefix="/api/v1")
    app.include_router(unified_reports.router, prefix="/api/v1")
    app.include_router(unified_search.router, prefix="/api/v1")


def register_all_routers(app: FastAPI) -> None:
    """Register all API routers grouped by domain.

    This function organizes router registration into logical domain groups,
    making it easy to enable/disable features by domain and improving
    maintainability of the router registry.
    """
    register_auth_routers(app)
    register_realtime_routers(app)
    register_catalog_routers(app)
    register_circulation_routers(app)
    register_board_routers(app)
    register_staff_routers(app)
    register_indie_routers(app)
    register_acquisition_routers(app)
    register_learning_routers(app)
    register_homebound_routers(app)
    register_compliance_routers(app)
    register_community_routers(app)
    register_patron_routers(app)
    register_admin_routers(app)
    register_integrations_routers(app)
    register_strategic_routers(app)
    register_facilities_routers(app)
    register_content_routers(app)
