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
