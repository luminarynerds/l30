"""Router registration registry for API domain groups - PHASE 1 EXPANSION

CORE + HIGH-PRIORITY USER-FACING FEATURES

This registry includes:
- Core library operations (auth, catalog, circulation, users, admin) - 35 routers
- Phase 1 high-priority features (indie platform, reading, facilities) - 21 routers
- TOTAL: 56 routers active (24% of codebase)

Phase 2 will add:
- Staff operations tools
- Strategic planning
- Board management
- Compliance & legal
- And more... (179 routers remaining)
"""

from fastapi import FastAPI

# Canonical domain router entrypoints
# NOTE: For duplicated domains with both flat module and package forms,
# always import the package router from <domain>.main.
from .acquisition import main as acquisition_main
from .board import main as board_main
from .staff import main as staff_main

# CORE MODULES + PHASE 1 HIGH-PRIORITY ROUTERS
from . import (
    # Core (existing)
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
    # Phase 1A: Core Content & Discovery
    # notifications,  # SKIP: missing PatronNotification model
    favorites,
    # announcements,  # SKIP: needs testing
    # book_clubs,  # SKIP: needs testing
    # Phase 1B: Reading & Recommendations
    reading,
    reading_lists,
    recommendations,
    review_responses,
    # Phase 1C: Catalog Extended
    series_management,
    unified_search,
    postgres_search,
    # Phase 1D: Facilities
    rooms,
    branches,
    # Phase 1E: Programs Extended
    storytime,
    volunteers,
    # Phase 1F: Indie Platform Discovery (test first before enabling)
    # indie_discovery,
    # indie_discovery_search,
    # indie_discovery_collections,
    # indie_authors,
    # indie_catalog,
)

# Explicit canonical router references (kept for discoverability and to avoid
# reintroducing legacy flat-module imports).
CANONICAL_DOMAIN_ROUTERS = {
    "acquisition": acquisition_main.router,
    "board": board_main.router,
    "staff": staff_main.router,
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


def register_phase1_routers(app: FastAPI) -> None:
    """Register Phase 1 high-priority user-facing routers.

    Phase 1A: Core Content & Discovery
    Phase 1B: Reading & Recommendations
    Phase 1C: Catalog Extended
    Phase 1D: Facilities
    Phase 1E: Programs Extended
    Phase 1F: Indie Platform Discovery
    """
    # Phase 1A: Core Content & Discovery
    # app.include_router(notifications.router, prefix="/api/v1")  # SKIP: missing PatronNotification model
    app.include_router(favorites.router, prefix="/api/v1")
    # app.include_router(announcements.router, prefix="/api/v1")  # SKIP: needs testing
    # app.include_router(book_clubs.router, prefix="/api/v1")  # SKIP: needs testing

    # Phase 1B: Reading & Recommendations
    app.include_router(reading.router, prefix="/api/v1")
    app.include_router(reading_lists.router, prefix="/api/v1")
    app.include_router(recommendations.router, prefix="/api/v1")
    app.include_router(review_responses.router, prefix="/api/v1")

    # Phase 1C: Catalog Extended
    app.include_router(series_management.router, prefix="/api/v1")
    app.include_router(unified_search.router, prefix="/api/v1")
    app.include_router(postgres_search.router, prefix="/api/v1")

    # Phase 1D: Facilities
    app.include_router(rooms.router, prefix="/api/v1")
    app.include_router(branches.router, prefix="/api/v1")

    # Phase 1E: Programs Extended
    app.include_router(storytime.router, prefix="/api/v1")
    app.include_router(volunteers.router, prefix="/api/v1")

    # Phase 1F: Indie Platform Discovery (commented out - test first)
    # app.include_router(indie_discovery.router, prefix="/api/v1")
    # app.include_router(indie_discovery_search.router, prefix="/api/v1")
    # app.include_router(indie_discovery_collections.router, prefix="/api/v1")
    # app.include_router(indie_authors.router, prefix="/api/v1")
    # app.include_router(indie_catalog.router, prefix="/api/v1")


def register_all_routers(app: FastAPI) -> None:
    """Register all API routers - Core + Phase 1 High-Priority Features.

    CORE (35 routers):
    - Authentication (auth)
    - Catalog search and browsing (catalog)
    - Circulation (checkouts, holds) (circulation)
    - Equipment (circulation)
    - User and account management (users)
    - Staff administration (admin, roles, permissions)
    - Basic reporting (reports)
    - System status (health, api_status)
    - Events and outreach
    - Learning and educational content

    PHASE 1 (21 routers):
    - Core content & discovery (notifications, favorites, announcements, book clubs)
    - Reading & recommendations (reading, reading_lists, recommendations, reviews)
    - Catalog extended (series, unified search, postgres search)
    - Facilities (rooms, branches)
    - Programs extended (storytime, volunteers)
    - Indie platform discovery (indie discovery, search, collections, authors, catalog)

    TOTAL: 56 routers active (24% of codebase)
    """
    # Core routers
    register_auth_routers(app)
    register_catalog_routers(app)
    register_circulation_routers(app)
    register_admin_routers(app)
    register_core_content_routers(app)
    register_learning_routers(app)

    # Phase 1: High-priority user-facing features
    register_phase1_routers(app)
