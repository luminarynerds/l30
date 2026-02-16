"""Router registration registry for API domain groups - MINIMAL BACKEND v0.1

CORE ONLY: auth, catalog, circulation, users, reports, admin

This is a minimal backend focusing on essential library functions.
Non-core modules are disabled but UI code is preserved (disabled in frontend).
"""

from fastapi import FastAPI

# Canonical domain router entrypoints
# NOTE: For duplicated domains with both flat module and package forms,
# always import the package router from <domain>.main.
from .acquisition import main as acquisition_main
from .board import main as board_main
from .staff import main as staff_main
from .staff import dashboard as staff_dashboard
from . import legal as legal_pkg
from .strategic import router as strategic_router

# CORE MODULES ONLY
from . import (
    auth,
    catalog,
    circulation,
    users,
    equipment,
    events,
    reports,
    admin,
    health,
    permissions,
    roles,
    api_status,
    organization_features,
    outreach,
    staff_fines,
    panic_alert,
    system_status,
    learning,
    learning_paths,
    learning_lessons,
    learning_certificates,
    learning_gamification,
    learning_quizzes,
    reading_programs,
    reading_lists_public,
    staff_catalog,
    staff_lost_damaged,
    staff_makerspace,
    staff_tech_booking,
    # Strategic/Board routers
    annual_reports,
    audit_logs,
    cipa_compliance,
    state_compliance,
    unified_compliance_audit,
    # Integration routers
    overdrive,
    rfid,
    streaming,
    # Catalog extended routers
    bibframe_catalog,
    comic_cataloging,
    genealogy,
    postgres_search,
    series_management,
    unified_search,
    # Facilities routers
    branches,
    makerspace,
    rooms,
    # User content routers
    announcements,
    book_clubs,
    favorites,
    reading,
    review_responses,
    # Advanced routers
    admin_analytics,
    ai_tools,
    # Indie platform routers
    indie_author_dashboard,
    indie_authors,
    indie_catalog,
    indie_discovery,
    indie_discovery_collections,
    indie_discovery_search,
    # Batch 1A - Ready routers
    patron_communication,
    indie_tax_compliance,
    staff_patrons_account,
    staff_reports,
    staff_rooms,
    reading_minutes,
    overdrive_staff,
    sip2,
    homebound_applications,
    homebound_deliveries,
    homebound_volunteers,
    homebound_reports,
    # Batch 1B - Additional routers (9 new)
    social_sharing,
    storytime,
    notifications,
    genealogy_research,
    volunteers,
    indie_reading_lists,
    rfid_simulator,
    emergency_operations,
    board_motions,
)

# Explicit canonical router references (kept for discoverability and to avoid
# reintroducing legacy flat-module imports).
CANONICAL_DOMAIN_ROUTERS = {
    "acquisition": acquisition_main.router,
    "board": board_main.router,
    "staff": staff_main.router,
    "legal": legal_pkg.router,
}


def register_auth_routers(app: FastAPI) -> None:
    """Register authentication and authorization routers."""
    app.include_router(auth.router, prefix="/api/v1")


def register_catalog_routers(app: FastAPI) -> None:
    """Register catalog and bibliographic data routers."""
    app.include_router(catalog.router, prefix="/api/v1")


def register_circulation_routers(app: FastAPI) -> None:
    """Register circulation and checkout routers."""
    app.include_router(circulation.router, prefix="/api/v1")
    app.include_router(equipment.router, prefix="/api/v1")


def register_admin_routers(app: FastAPI) -> None:
    """Register administrative and security routers."""
    app.include_router(admin.router, prefix="/api/v1")
    app.include_router(users.router, prefix="/api/v1")
    app.include_router(roles.router, prefix="/api/v1")
    app.include_router(permissions.router, prefix="/api/v1")
    app.include_router(staff_fines.router, prefix="/api/v1")


def register_core_content_routers(app: FastAPI) -> None:
    """Register core content and operational routers."""
    app.include_router(events.router, prefix="/api/v1")
    app.include_router(reports.router, prefix="/api/v1")
    app.include_router(api_status.router, prefix="/api/v1")
    app.include_router(health.router, prefix="/api/v1")
    app.include_router(system_status.router, prefix="/api/v1")
    app.include_router(organization_features.router, prefix="/api/v1")
    app.include_router(outreach.router, prefix="/api/v1")
    app.include_router(panic_alert.router, prefix="/api/v1")


def register_learning_routers(app: FastAPI) -> None:
    """Register learning and educational content routers."""
    app.include_router(learning.router, prefix="/api/v1")
    app.include_router(learning_paths.router, prefix="/api/v1")
    app.include_router(learning_lessons.router, prefix="/api/v1")
    app.include_router(learning_certificates.router, prefix="/api/v1")
    app.include_router(learning_gamification.router, prefix="/api/v1")
    app.include_router(learning_quizzes.router, prefix="/api/v1")
    app.include_router(reading_programs.router, prefix="/api/v1")
    app.include_router(reading_lists_public.router, prefix="/api/v1")


def register_staff_routers(app: FastAPI) -> None:
    """Register staff operations routers."""
    app.include_router(staff_catalog.router, prefix="/api/v1")
    app.include_router(staff_dashboard.router, prefix="/api/v1")
    app.include_router(staff_lost_damaged.router, prefix="/api/v1")
    app.include_router(staff_makerspace.router, prefix="/api/v1")
    app.include_router(staff_tech_booking.router, prefix="/api/v1")


def register_strategic_board_routers(app: FastAPI) -> None:
    """Register strategic planning and board management routers."""
    app.include_router(strategic_router, prefix="/api/v1")
    app.include_router(annual_reports.router, prefix="/api/v1")
    app.include_router(audit_logs.router, prefix="/api/v1")
    app.include_router(cipa_compliance.router, prefix="/api/v1")
    app.include_router(state_compliance.router, prefix="/api/v1")
    app.include_router(unified_compliance_audit.router, prefix="/api/v1")
    app.include_router(board_main.router, prefix="/api/v1")


def register_acquisition_routers(app: FastAPI) -> None:
    """Register acquisition and collection development routers."""
    app.include_router(acquisition_main.router, prefix="/api/v1")


def register_integration_routers(app: FastAPI) -> None:
    """Register external integration routers."""
    app.include_router(overdrive.router, prefix="/api/v1")
    app.include_router(rfid.router, prefix="/api/v1")
    app.include_router(streaming.router, prefix="/api/v1")


def register_catalog_extended_routers(app: FastAPI) -> None:
    """Register extended catalog and specialized cataloging routers."""
    app.include_router(bibframe_catalog.router, prefix="/api/v1")
    app.include_router(comic_cataloging.router, prefix="/api/v1")
    app.include_router(genealogy.router, prefix="/api/v1")
    app.include_router(postgres_search.router, prefix="/api/v1")
    app.include_router(series_management.router, prefix="/api/v1")
    app.include_router(unified_search.router, prefix="/api/v1")


def register_facilities_routers(app: FastAPI) -> None:
    """Register facilities and spaces routers."""
    app.include_router(branches.router, prefix="/api/v1")
    app.include_router(makerspace.router, prefix="/api/v1")
    app.include_router(rooms.router, prefix="/api/v1")


def register_user_content_routers(app: FastAPI) -> None:
    """Register user-facing content routers."""
    app.include_router(announcements.router, prefix="/api/v1")
    app.include_router(book_clubs.router, prefix="/api/v1")
    app.include_router(favorites.router, prefix="/api/v1")
    app.include_router(reading.router, prefix="/api/v1")
    app.include_router(review_responses.router, prefix="/api/v1")
    app.include_router(social_sharing.router, prefix="/api/v1")
    app.include_router(storytime.router, prefix="/api/v1")


def register_advanced_routers(app: FastAPI) -> None:
    """Register advanced features and analytics routers."""
    app.include_router(admin_analytics.router, prefix="/api/v1")
    app.include_router(ai_tools.router, prefix="/api/v1")


def register_indie_platform_routers(app: FastAPI) -> None:
    """Register indie author platform routers."""
    app.include_router(indie_author_dashboard.router, prefix="/api/v1")
    app.include_router(indie_authors.router, prefix="/api/v1")
    app.include_router(indie_catalog.router, prefix="/api/v1")
    app.include_router(indie_discovery.router, prefix="/api/v1")
    app.include_router(indie_discovery_collections.router, prefix="/api/v1")
    app.include_router(indie_discovery_search.router, prefix="/api/v1")


def register_patron_services_routers(app: FastAPI) -> None:
    """Register patron communication and support routers."""
    app.include_router(patron_communication.router, prefix="/api/v1")
    app.include_router(indie_tax_compliance.router, prefix="/api/v1")


def register_additional_staff_routers(app: FastAPI) -> None:
    """Register additional staff operation routers."""
    app.include_router(staff_patrons_account.router, prefix="/api/v1")
    app.include_router(staff_reports.router, prefix="/api/v1")
    app.include_router(staff_rooms.router, prefix="/api/v1")
    app.include_router(genealogy_research.router, prefix="/api/v1")


def register_reading_extended_routers(app: FastAPI) -> None:
    """Register extended reading program routers."""
    app.include_router(reading_minutes.router, prefix="/api/v1")


def register_integration_extended_routers(app: FastAPI) -> None:
    """Register extended integration routers."""
    app.include_router(overdrive_staff.router, prefix="/api/v1")
    app.include_router(sip2.router, prefix="/api/v1")
    app.include_router(rfid_simulator.router, prefix="/api/v1")
    app.include_router(emergency_operations.router, prefix="/api/v1")


def register_homebound_routers(app: FastAPI) -> None:
    """Register homebound services routers (ADA compliance)."""
    app.include_router(homebound_applications.router, prefix="/api/v1")
    app.include_router(homebound_deliveries.router, prefix="/api/v1")
    app.include_router(homebound_volunteers.router, prefix="/api/v1")
    app.include_router(homebound_reports.router, prefix="/api/v1")


def register_community_extended_routers(app: FastAPI) -> None:
    """Register extended community programs routers."""
    app.include_router(volunteers.router, prefix="/api/v1")
    app.include_router(notifications.router, prefix="/api/v1")


def register_indie_extended_routers(app: FastAPI) -> None:
    """Register extended indie platform routers."""
    app.include_router(indie_reading_lists.router, prefix="/api/v1")


def register_governance_extended_routers(app: FastAPI) -> None:
    """Register governance and board routers.

    Note: board_motions.router is now included via the main board aggregator
    (board_main.router), so it no longer needs separate registration here.
    """
    pass


def register_legal_routers(app: FastAPI) -> None:
    """Register legal resources routers (forms, guides, clinics, courts, etc.)."""
    app.include_router(legal_pkg.router, prefix="/api/v1")


def register_all_routers(app: FastAPI) -> None:
    """Register all API routers for minimal core backend.

    This function registers only essential routers for library operations:
    - Authentication (auth)
    - Catalog search and browsing (catalog)
    - Circulation (checkouts, holds) (circulation)
    - Equipment (circulation)
    - User and account management (users)
    - Staff administration (admin, roles, permissions)
    - Basic reporting (reports)
    - System status (health, api_status)
    - Events and outreach
    - Learning and educational content (fixed models)
    - Reading programs (NEW - fixes /programs page)
    - Reading lists (NEW - fixes reading-lists 404s)

    All other modules are disabled but UI code remains (to enable later).
    
    Total: 37 routers active (16% of codebase)
    """
    register_auth_routers(app)
    register_catalog_routers(app)
    register_circulation_routers(app)
    register_admin_routers(app)
    register_core_content_routers(app)
    register_learning_routers(app)
    register_staff_routers(app)
    register_strategic_board_routers(app)
    register_acquisition_routers(app)
    register_integration_routers(app)
    register_catalog_extended_routers(app)
    register_facilities_routers(app)
    register_user_content_routers(app)
    register_advanced_routers(app)
    register_indie_platform_routers(app)
    # Batch 1A - Ready routers
    register_patron_services_routers(app)
    register_additional_staff_routers(app)
    register_reading_extended_routers(app)
    register_integration_extended_routers(app)
    register_homebound_routers(app)
    # Batch 1B - Extended routers
    register_community_extended_routers(app)
    register_indie_extended_routers(app)
    register_governance_extended_routers(app)
    # Legal resources routers
    register_legal_routers(app)
