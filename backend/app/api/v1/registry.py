"""Router registration registry for API domain groups - MINIMAL BACKEND v0.1

CORE ONLY: auth, catalog, circulation, users, reports, admin

This is a minimal backend focusing on essential library functions.
Non-core modules are disabled but UI code is preserved (disabled in frontend).

OPTIMIZATION: This module uses lazy imports to avoid loading all routers upfront.
This significantly reduces startup time during testing (24s -> ~2-3s).
"""

import importlib
from fastapi import Depends, FastAPI

from .feature_guards import (
    require_acquisition_enabled,
    require_ai_tools_enabled,
    require_board_features_enabled,
    require_events_enabled,
    require_free_ebooks_enabled,
    require_genealogy_enabled,
    require_home_delivery_enabled,
    require_ill_enabled,
    require_indie_platform_enabled,
    require_learning_platform_enabled,
    require_makerspace_enabled,
    require_meeting_rooms_enabled,
    require_outreach_enabled,
    require_processing_queue_enabled,
    require_training_modules_enabled,
)

# Cache for imported modules to avoid re-importing
_router_cache = {}

# Lazy import helper - loads modules only when needed
def _lazy_import(module_path: str):
    """Import a module and cache it."""
    if module_path not in _router_cache:
        _router_cache[module_path] = importlib.import_module(module_path)
    return _router_cache[module_path]


def register_auth_routers(app: FastAPI) -> None:
    """Register authentication and authorization routers."""
    auth = _lazy_import('app.api.v1.auth')
    navigation = _lazy_import('app.api.v1.navigation')
    app.include_router(auth.router, prefix="/api/v1")
    app.include_router(navigation.router, prefix="/api/v1")


def register_catalog_routers(app: FastAPI) -> None:
    """Register catalog and bibliographic data routers."""
    catalog = _lazy_import('app.api.v1.catalog')
    database_subscriptions = _lazy_import('app.api.v1.database_subscriptions')
    app.include_router(catalog.router, prefix="/api/v1")
    app.include_router(database_subscriptions.router, prefix="/api/v1")


def register_circulation_routers(app: FastAPI) -> None:
    """Register circulation and checkout routers."""
    circulation = _lazy_import('app.api.v1.circulation')
    equipment = _lazy_import('app.api.v1.equipment')
    app.include_router(circulation.router, prefix="/api/v1")
    app.include_router(equipment.router, prefix="/api/v1")


def register_admin_routers(app: FastAPI) -> None:
    """Register administrative and security routers."""
    admin = _lazy_import('app.api.v1.admin')
    users = _lazy_import('app.api.v1.users')
    roles = _lazy_import('app.api.v1.roles')
    permissions = _lazy_import('app.api.v1.permissions')
    staff_fines = _lazy_import('app.api.v1.staff_fines')
    cash_drawer = _lazy_import('app.api.v1.cash_drawer')
    ai_settings = _lazy_import('app.api.v1.ai_settings')
    audiobooks = _lazy_import('app.api.v1.audiobooks')
    content_flags = _lazy_import('app.api.v1.content_flags')
    database_subscriptions = _lazy_import('app.api.v1.database_subscriptions')
    cache_dashboard = _lazy_import('app.api.v1.cache_dashboard')
    operations_audit = _lazy_import('app.api.v1.operations_audit')
    migration_wizard = _lazy_import('app.api.v1.migration_wizard')
    import_routes = _lazy_import('app.api.v1.import_routes')
    migration_project = _lazy_import('app.api.v1.migration_project')
    app.include_router(admin.router, prefix="/api/v1")
    app.include_router(users.router, prefix="/api/v1")
    app.include_router(roles.router, prefix="/api/v1")
    app.include_router(permissions.router, prefix="/api/v1")
    app.include_router(staff_fines.router, prefix="/api/v1")
    app.include_router(cash_drawer.router, prefix="/api/v1")
    ollama_admin = _lazy_import('app.api.v1.ollama_admin')
    app.include_router(ai_settings.router, prefix="/api/v1")
    app.include_router(ollama_admin.router, prefix="/api/v1")
    app.include_router(audiobooks.router, prefix="/api/v1")
    app.include_router(content_flags.router, prefix="/api/v1")
    app.include_router(database_subscriptions.router, prefix="/api/v1")
    app.include_router(cache_dashboard.router, prefix="/api/v1")
    app.include_router(operations_audit.router, prefix="/api/v1")
    app.include_router(migration_wizard.router, prefix="/api/v1")
    app.include_router(import_routes.router, prefix="/api/v1")
    app.include_router(migration_project.router, prefix="/api/v1")
    usage_statistics = _lazy_import('app.api.v1.usage_statistics')
    app.include_router(usage_statistics.router, prefix="/api/v1")


def register_household_routers(app: FastAPI) -> None:
    """Register family account and household management routers."""
    households = _lazy_import('app.api.v1.households')
    app.include_router(households.router, prefix="/api/v1")


def register_core_content_routers(app: FastAPI) -> None:
    """Register core content and operational routers."""
    events = _lazy_import('app.api.v1.events')
    reports = _lazy_import('app.api.v1.reports')
    report_exports = _lazy_import('app.api.v1.report_exports')
    api_status = _lazy_import('app.api.v1.api_status')
    health = _lazy_import('app.api.v1.health')
    system_status = _lazy_import('app.api.v1.system_status')
    organization_features = _lazy_import('app.api.v1.organization_features')
    outreach = _lazy_import('app.api.v1.outreach')
    panic_alert = _lazy_import('app.api.v1.panic_alert')
    app.include_router(events.router, prefix="/api/v1", dependencies=[Depends(require_events_enabled)])
    staff_analytics = _lazy_import('app.api.v1.staff_analytics')
    app.include_router(reports.router, prefix="/api/v1")
    app.include_router(staff_analytics.router, prefix="/api/v1")
    app.include_router(report_exports.router, prefix="/api/v1")
    app.include_router(api_status.router, prefix="/api/v1")
    app.include_router(health.router, prefix="/api/v1")
    app.include_router(system_status.router, prefix="/api/v1")
    app.include_router(organization_features.router, prefix="/api/v1")
    app.include_router(outreach.router, prefix="/api/v1", dependencies=[Depends(require_outreach_enabled)])
    app.include_router(panic_alert.router, prefix="/api/v1")


def register_learning_routers(app: FastAPI) -> None:
    """Register learning and educational content routers."""
    learning = _lazy_import('app.api.v1.learning')
    learning_paths = _lazy_import('app.api.v1.learning_paths')
    learning_lessons = _lazy_import('app.api.v1.learning_lessons')
    learning_certificates = _lazy_import('app.api.v1.learning_certificates')
    learning_gamification = _lazy_import('app.api.v1.learning_gamification')
    learning_quizzes = _lazy_import('app.api.v1.learning_quizzes')
    learning_platform = _lazy_import('app.api.v1.learning_platform')
    learning_feedback = _lazy_import('app.api.v1.learning_feedback')
    reading_programs = _lazy_import('app.api.v1.reading_programs')
    reading_lists_public = _lazy_import('app.api.v1.reading_lists_public')
    _learning_deps = [Depends(require_learning_platform_enabled)]
    app.include_router(learning.router, prefix="/api/v1", dependencies=_learning_deps)
    app.include_router(learning_paths.router, prefix="/api/v1", dependencies=_learning_deps)
    app.include_router(learning_lessons.router, prefix="/api/v1", dependencies=_learning_deps)
    app.include_router(learning_certificates.router, prefix="/api/v1", dependencies=_learning_deps)
    app.include_router(learning_gamification.router, prefix="/api/v1")  # has its own gamification guard
    app.include_router(learning_quizzes.router, prefix="/api/v1", dependencies=_learning_deps)
    app.include_router(learning_platform.router, prefix="/api/v1", dependencies=_learning_deps)
    app.include_router(learning_feedback.router, prefix="/api/v1", dependencies=_learning_deps)
    app.include_router(reading_programs.router, prefix="/api/v1")  # has its own reading_programs guard
    app.include_router(reading_lists_public.router, prefix="/api/v1")


def register_staff_routers(app: FastAPI) -> None:
    """Register staff operations routers."""
    staff = _lazy_import('app.api.v1.staff')
    staff_catalog = _lazy_import('app.api.v1.staff.catalog')
    staff_dashboard = _lazy_import('app.api.v1.staff.dashboard')
    staff_lost_damaged = _lazy_import('app.api.v1.staff_lost_damaged')
    staff_makerspace = _lazy_import('app.api.v1.staff_makerspace')
    staff_tech_booking = _lazy_import('app.api.v1.staff_tech_booking')
    staff_search = _lazy_import('app.api.v1.staff.staff_search')
    staff_positivity = _lazy_import('app.api.v1.staff_positivity')
    staff_rooms = _lazy_import('app.api.v1.staff.rooms')
    # Register specific /staff/* routers BEFORE the catch-all /staff/{staff_id} router
    app.include_router(staff_positivity.router, prefix="/api/v1")
    app.include_router(staff_catalog.router, prefix="/api/v1")
    app.include_router(staff_dashboard.router, prefix="/api/v1")
    app.include_router(staff_lost_damaged.router, prefix="/api/v1")
    app.include_router(staff_makerspace.router, prefix="/api/v1", dependencies=[Depends(require_makerspace_enabled)])
    app.include_router(staff_tech_booking.router, prefix="/api/v1")
    app.include_router(staff_search.router, prefix="/api/v1")
    app.include_router(staff_rooms.router, prefix="/api/v1", dependencies=[Depends(require_meeting_rooms_enabled)])
    app.include_router(staff.router, prefix="/api/v1")


def register_strategic_board_routers(app: FastAPI) -> None:
    """Register strategic planning and board management routers."""
    strategic = _lazy_import('app.api.v1.strategic')
    annual_reports = _lazy_import('app.api.v1.annual_reports')
    audit = _lazy_import('app.api.v1.audit')
    audit_logs = _lazy_import('app.api.v1.audit_logs')
    operations_audit = _lazy_import('app.api.v1.operations_audit')
    cipa_compliance = _lazy_import('app.api.v1.cipa_compliance')
    state_compliance = _lazy_import('app.api.v1.state_compliance')
    unified_compliance_audit = _lazy_import('app.api.v1.unified_compliance_audit')
    board_main = _lazy_import('app.api.v1.board.main')
    financial_reports = _lazy_import('app.api.v1.financial_reports')
    _board_deps = [Depends(require_board_features_enabled)]
    app.include_router(strategic.router, prefix="/api/v1", dependencies=_board_deps)
    app.include_router(annual_reports.router, prefix="/api/v1", dependencies=_board_deps)
    app.include_router(audit.router, prefix="/api/v1")
    app.include_router(audit_logs.router, prefix="/api/v1")
    app.include_router(operations_audit.router, prefix="/api/v1")
    app.include_router(cipa_compliance.router, prefix="/api/v1")
    app.include_router(state_compliance.router, prefix="/api/v1")
    app.include_router(unified_compliance_audit.router, prefix="/api/v1")
    app.include_router(board_main.router, prefix="/api/v1")  # has its own board guard
    app.include_router(financial_reports.router, prefix="/api/v1", dependencies=_board_deps)
    board_meeting_prep = _lazy_import('app.api.v1.board_meeting_prep')
    app.include_router(board_meeting_prep.router, prefix="/api/v1", dependencies=_board_deps)


def register_acquisition_routers(app: FastAPI) -> None:
    """Register acquisition and collection development routers."""
    acquisition_main = _lazy_import('app.api.v1.acquisition.main')
    acquisition_po = _lazy_import('app.api.v1.acquisition.po')
    acquisition_vendors = _lazy_import('app.api.v1.acquisition.vendors')
    acquisition_selection = _lazy_import('app.api.v1.acquisition.selection')
    acquisition_external = _lazy_import('app.api.v1.acquisition.external')
    purchase_requests = _lazy_import('app.api.v1.purchase_requests')
    releases = _lazy_import('app.api.v1.releases')

    _acq_deps = [Depends(require_acquisition_enabled)]
    app.include_router(acquisition_main.router, prefix="/api/v1", dependencies=_acq_deps)
    app.include_router(acquisition_po.router, prefix="/api/v1", dependencies=_acq_deps)
    app.include_router(acquisition_vendors.router, prefix="/api/v1", dependencies=_acq_deps)
    app.include_router(acquisition_selection.router, prefix="/api/v1", dependencies=_acq_deps)
    app.include_router(acquisition_external.router, prefix="/api/v1", dependencies=_acq_deps)
    app.include_router(purchase_requests.router, prefix="/api/v1", dependencies=_acq_deps)
    app.include_router(releases.router, prefix="/api/v1", dependencies=_acq_deps)
    acquisition_templates = _lazy_import('app.api.v1.acquisition.templates')
    app.include_router(acquisition_templates.router, prefix="/api/v1", dependencies=_acq_deps)

    donations = _lazy_import('app.api.v1.donations')
    app.include_router(donations.router, prefix="/api/v1", dependencies=_acq_deps)


def register_processing_queue_routers(app: FastAPI) -> None:
    """Register processing queue router."""
    processing = _lazy_import('app.api.v1.processing')
    app.include_router(
        processing.router,
        prefix="/api/v1",
        dependencies=[Depends(require_processing_queue_enabled)],
    )


def register_integration_routers(app: FastAPI) -> None:
    """Register external integration routers."""
    overdrive = _lazy_import('app.api.v1.overdrive')
    rfid = _lazy_import('app.api.v1.rfid')
    streaming = _lazy_import('app.api.v1.streaming')
    app.include_router(overdrive.router, prefix="/api/v1")
    app.include_router(rfid.router, prefix="/api/v1")
    app.include_router(streaming.router, prefix="/api/v1")


def register_catalog_extended_routers(app: FastAPI) -> None:
    """Register extended catalog and specialized cataloging routers."""
    bibframe_catalog = _lazy_import('app.api.v1.bibframe_catalog')
    comic_cataloging = _lazy_import('app.api.v1.comic_cataloging')
    genealogy = _lazy_import('app.api.v1.genealogy')
    postgres_search = _lazy_import('app.api.v1.postgres_search')
    site_search = _lazy_import('app.api.v1.site_search')
    series_management = _lazy_import('app.api.v1.series_management')
    unified_search = _lazy_import('app.api.v1.unified_search')
    z3950_cataloging = _lazy_import('app.api.v1.z3950_cataloging')
    app.include_router(bibframe_catalog.router, prefix="/api/v1")
    app.include_router(comic_cataloging.router, prefix="/api/v1")
    app.include_router(genealogy.router, prefix="/api/v1", dependencies=[Depends(require_genealogy_enabled)])
    app.include_router(postgres_search.router, prefix="/api/v1")
    app.include_router(site_search.router, prefix="/api/v1")
    app.include_router(series_management.router, prefix="/api/v1")
    app.include_router(unified_search.router, prefix="/api/v1")
    app.include_router(z3950_cataloging.router, prefix="/api/v1")
    federated_search = _lazy_import('app.api.v1.federated_search')
    app.include_router(federated_search.router, prefix="/api/v1")
    try:
        semantic_search = _lazy_import('app.api.v1.semantic_search')
        app.include_router(semantic_search.router, prefix="/api/v1")
    except (ImportError, ModuleNotFoundError):
        pass  # pgvector not installed, semantic search disabled
    library_documents = _lazy_import('app.api.v1.library_documents')
    app.include_router(library_documents.router, prefix="/api/v1")


def register_tech_booking_routers(app: FastAPI) -> None:
    """Register technology assistance booking routers (patron-facing)."""
    tech_booking = _lazy_import('app.api.v1.tech_booking')
    app.include_router(tech_booking.router, prefix="/api/v1")


def register_facilities_routers(app: FastAPI) -> None:
    """Register facilities and spaces routers."""
    branches = _lazy_import('app.api.v1.branches')
    makerspace = _lazy_import('app.api.v1.makerspace')
    rooms = _lazy_import('app.api.v1.rooms')
    walk_in_rooms = _lazy_import('app.api.v1.walk_in_rooms')
    app.include_router(branches.router, prefix="/api/v1")
    app.include_router(makerspace.router, prefix="/api/v1", dependencies=[Depends(require_makerspace_enabled)])
    app.include_router(rooms.router, prefix="/api/v1", dependencies=[Depends(require_meeting_rooms_enabled)])
    app.include_router(walk_in_rooms.router, prefix="/api/v1", dependencies=[Depends(require_meeting_rooms_enabled)])


def register_computer_management_routers(app: FastAPI) -> None:
    """Register public computer management routers."""
    computers = _lazy_import('app.api.v1.computers')
    app.include_router(computers.router, prefix="/api/v1")


def register_user_content_routers(app: FastAPI) -> None:
    """Register user-facing content routers."""
    announcements = _lazy_import('app.api.v1.announcements')
    book_clubs = _lazy_import('app.api.v1.book_clubs')
    favorites = _lazy_import('app.api.v1.favorites')
    reading = _lazy_import('app.api.v1.reading')
    review_responses = _lazy_import('app.api.v1.review_responses')
    social_sharing = _lazy_import('app.api.v1.social_sharing')
    storytime = _lazy_import('app.api.v1.storytime')
    app.include_router(announcements.router, prefix="/api/v1")
    app.include_router(book_clubs.router, prefix="/api/v1")
    app.include_router(favorites.router, prefix="/api/v1")
    app.include_router(reading.router, prefix="/api/v1")
    app.include_router(review_responses.router, prefix="/api/v1")
    app.include_router(social_sharing.router, prefix="/api/v1")
    app.include_router(storytime.router, prefix="/api/v1")
    book_clubs_patron = _lazy_import('app.api.v1.book_clubs_patron')
    app.include_router(book_clubs_patron.router, prefix="/api/v1")


def register_advanced_routers(app: FastAPI) -> None:
    """Register advanced features and analytics routers."""
    admin_analytics = _lazy_import('app.api.v1.admin_analytics')
    ai_tools = _lazy_import('app.api.v1.ai_tools')
    app.include_router(admin_analytics.router, prefix="/api/v1")
    app.include_router(ai_tools.router, prefix="/api/v1", dependencies=[Depends(require_ai_tools_enabled)])


def register_indie_platform_routers(app: FastAPI) -> None:
    """Register indie author platform routers."""
    indie_author_dashboard = _lazy_import('app.api.v1.indie_author_dashboard')
    indie_authors = _lazy_import('app.api.v1.indie_authors')
    indie_catalog = _lazy_import('app.api.v1.indie.catalog')
    indie_discovery = _lazy_import('app.api.v1.indie_discovery')
    indie_discovery_collections = _lazy_import('app.api.v1.indie_discovery_collections')
    indie_discovery_search = _lazy_import('app.api.v1.indie_discovery_search')
    indie_analytics = _lazy_import('app.api.v1.indie.analytics')
    indie_lending = _lazy_import('app.api.v1.indie.lending')
    indie_ebooks = _lazy_import('app.api.v1.indie.ebooks')
    indie_audiobooks = _lazy_import('app.api.v1.indie.audiobooks')
    _indie_deps = [Depends(require_indie_platform_enabled)]
    app.include_router(indie_author_dashboard.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_authors.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_catalog.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_discovery.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_discovery_collections.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_discovery_search.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_analytics.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_lending.router, prefix="/api/v1", dependencies=_indie_deps)
    # Ebook/audiobook wrappers - no extra guard since they delegate to lending
    app.include_router(indie_ebooks.router, prefix="/api/v1")
    app.include_router(indie_audiobooks.router, prefix="/api/v1")
    ebook_access_cards = _lazy_import('app.api.v1.ebook_access_cards')
    app.include_router(ebook_access_cards.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(ebook_access_cards.admin_router, prefix="/api/v1", dependencies=_indie_deps)


def register_patron_services_routers(app: FastAPI) -> None:
    """Register patron communication and support routers."""
    patron_communication = _lazy_import('app.api.v1.patron_communication')
    patron_onboarding = _lazy_import('app.api.v1.patron_onboarding')
    indie_tax_compliance = _lazy_import('app.api.v1.indie_tax_compliance')
    app.include_router(patron_communication.router, prefix="/api/v1")
    app.include_router(patron_onboarding.router, prefix="/api/v1")
    app.include_router(patron_onboarding.analytics_router, prefix="/api/v1")
    app.include_router(indie_tax_compliance.router, prefix="/api/v1", dependencies=[Depends(require_indie_platform_enabled)])
    notification_preferences = _lazy_import('app.api.v1.notification_preferences')
    app.include_router(notification_preferences.router, prefix="/api/v1")
    patron_reading_insights = _lazy_import('app.api.v1.patron_reading_insights')
    app.include_router(patron_reading_insights.router, prefix="/api/v1")
    meeting_rooms = _lazy_import('app.api.v1.meeting_rooms')
    _room_deps = [Depends(require_meeting_rooms_enabled)]
    app.include_router(meeting_rooms.router, prefix="/api/v1", dependencies=_room_deps)
    app.include_router(meeting_rooms.staff_router, prefix="/api/v1", dependencies=_room_deps)


def register_patron_account_routers(app: FastAPI) -> None:
    """Register patron account and billing routers."""
    patron_account = _lazy_import('app.api.v1.patron_account')
    patron_profile = _lazy_import('app.api.v1.patron_profile')
    patron_preferences = _lazy_import('app.api.v1.patron_preferences')
    app.include_router(patron_account.router, prefix="/api/v1")
    app.include_router(patron_account.staff_router, prefix="/api/v1")
    app.include_router(patron_profile.router, prefix="/api/v1")
    app.include_router(patron_preferences.router, prefix="/api/v1")


def register_additional_staff_routers(app: FastAPI) -> None:
    """Register additional staff operation routers."""
    staff_patrons_account = _lazy_import('app.api.v1.staff.patrons_account')
    staff_patron_profile_edit = _lazy_import('app.api.v1.staff_patron_profile_edit')
    staff_reports = _lazy_import('app.api.v1.staff.reports')
    staff_rooms = _lazy_import('app.api.v1.staff.rooms')
    staff_training = _lazy_import('app.api.v1.staff.training')
    genealogy_research = _lazy_import('app.api.v1.genealogy_research')
    focus_time = _lazy_import('app.api.v1.focus_time')
    onboarding = _lazy_import('app.api.v1.onboarding')
    app.include_router(staff_patrons_account.router, prefix="/api/v1")
    app.include_router(staff_patron_profile_edit.router, prefix="/api/v1")
    app.include_router(staff_reports.router, prefix="/api/v1")
    app.include_router(staff_rooms.router, prefix="/api/v1", dependencies=[Depends(require_meeting_rooms_enabled)])
    app.include_router(staff_training.router, prefix="/api/v1", dependencies=[Depends(require_training_modules_enabled)])
    app.include_router(genealogy_research.router, prefix="/api/v1", dependencies=[Depends(require_genealogy_enabled)])
    app.include_router(focus_time.router, prefix="/api/v1")
    app.include_router(onboarding.router, prefix="/api/v1")
    staff_command_search = _lazy_import('app.api.v1.staff_command_search')
    app.include_router(staff_command_search.router, prefix="/api/v1")


def register_reading_extended_routers(app: FastAPI) -> None:
    """Register extended reading program routers."""
    reading_minutes = _lazy_import('app.api.v1.reading_minutes')
    reading_prizes = _lazy_import('app.api.v1.reading_prizes')
    reading_certificates = _lazy_import('app.api.v1.reading_certificates')
    reading_leaderboards = _lazy_import('app.api.v1.reading_leaderboards')
    school_reading_partnerships = _lazy_import('app.api.v1.school_reading_partnerships')
    app.include_router(reading_minutes.router, prefix="/api/v1")
    app.include_router(reading_prizes.router, prefix="/api/v1")
    app.include_router(reading_certificates.router, prefix="/api/v1")
    app.include_router(reading_leaderboards.router, prefix="/api/v1")
    app.include_router(school_reading_partnerships.router, prefix="/api/v1")


def register_integration_extended_routers(app: FastAPI) -> None:
    """Register extended integration routers."""
    overdrive_staff = _lazy_import('app.api.v1.overdrive_staff')
    sip2 = _lazy_import('app.api.v1.sip2')
    rfid_simulator = _lazy_import('app.api.v1.rfid_simulator')
    emergency_operations = _lazy_import('app.api.v1.emergency_operations')
    app.include_router(overdrive_staff.router, prefix="/api/v1")
    app.include_router(sip2.router, prefix="/api/v1")
    app.include_router(rfid_simulator.router, prefix="/api/v1")
    app.include_router(emergency_operations.router, prefix="/api/v1")


def register_home_delivery_routers(app: FastAPI) -> None:
    """Register home delivery services routers (ADA compliance)."""
    home_delivery_applications = _lazy_import('app.api.v1.home_delivery_applications')
    home_delivery_deliveries = _lazy_import('app.api.v1.home_delivery_deliveries')
    home_delivery_volunteers = _lazy_import('app.api.v1.home_delivery_volunteers')
    home_delivery_reports = _lazy_import('app.api.v1.home_delivery_reports')
    delivery_requests = _lazy_import('app.api.v1.delivery_requests')
    _hd_deps = [Depends(require_home_delivery_enabled)]
    app.include_router(home_delivery_applications.router, prefix="/api/v1", dependencies=_hd_deps)
    app.include_router(home_delivery_deliveries.router, prefix="/api/v1", dependencies=_hd_deps)
    app.include_router(home_delivery_volunteers.router, prefix="/api/v1", dependencies=_hd_deps)
    app.include_router(home_delivery_reports.router, prefix="/api/v1", dependencies=_hd_deps)
    app.include_router(delivery_requests.router, prefix="/api/v1", dependencies=_hd_deps)


def register_community_extended_routers(app: FastAPI) -> None:
    """Register extended community programs routers."""
    volunteers = _lazy_import('app.api.v1.volunteers')
    notifications = _lazy_import('app.api.v1.notifications')
    app.include_router(volunteers.router, prefix="/api/v1")
    app.include_router(notifications.router, prefix="/api/v1")


def register_indie_extended_routers(app: FastAPI) -> None:
    """Register extended indie platform routers."""
    indie_reading_lists = _lazy_import('app.api.v1.indie_reading_lists')
    indie_review = _lazy_import('app.api.v1.indie_review')
    indie_marc = _lazy_import('app.api.v1.indie_marc')
    indie_preorder = _lazy_import('app.api.v1.indie_preorder')
    _indie_deps = [Depends(require_indie_platform_enabled)]
    app.include_router(indie_reading_lists.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_review.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_marc.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_preorder.router, prefix="/api/v1", dependencies=_indie_deps)


def register_indie_admin_routers(app: FastAPI) -> None:
    """Register indie admin management routers."""
    indie_admin_settings = _lazy_import('app.api.v1.indie_admin_settings')
    indie_admin_authors = _lazy_import('app.api.v1.indie_admin_authors')
    indie_admin_content = _lazy_import('app.api.v1.indie_admin_content')
    indie_admin_financials = _lazy_import('app.api.v1.indie_admin_financials')
    indie_admin_analytics = _lazy_import('app.api.v1.indie_admin_analytics')
    indie_admin_advanced = _lazy_import('app.api.v1.indie_admin_advanced')
    indie_stripe_connect = _lazy_import('app.api.v1.indie_stripe_connect')
    indie_admin_audit = _lazy_import("app.api.v1.indie_admin_audit")
    indie_vault = _lazy_import('app.api.v1.indie.vault')
    indie_procurement = _lazy_import('app.api.v1.indie_procurement')
    _indie_deps = [Depends(require_indie_platform_enabled)]
    app.include_router(indie_admin_settings.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_admin_authors.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_admin_content.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_admin_financials.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_admin_analytics.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_admin_advanced.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_stripe_connect.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_admin_audit.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_vault.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(indie_procurement.router, prefix="/api/v1", dependencies=_indie_deps)
    digital_access = _lazy_import('app.api.v1.digital_access')
    collectible_cards = _lazy_import('app.api.v1.collectible_cards')
    app.include_router(digital_access.router, prefix="/api/v1", dependencies=_indie_deps)
    app.include_router(collectible_cards.router, prefix="/api/v1", dependencies=_indie_deps)


def register_governance_extended_routers(app: FastAPI) -> None:
    """Register governance and board routers.

    Note: board_motions.router is now included via the main board aggregator
    (board_main.router), so it no longer needs separate registration here.
    """
    pass


def register_legal_routers(app: FastAPI) -> None:
    """Register legal resources routers (forms, guides, clinics, courts, etc.)."""
    legal_pkg = _lazy_import('app.api.v1.legal')
    app.include_router(legal_pkg.router, prefix="/api/v1")


def register_ai_routers(app: FastAPI) -> None:
    """Register AI agents and related routers."""
    library_agents = _lazy_import('app.api.v1.library_agents')
    app.include_router(library_agents.router, prefix="/api/v1", dependencies=[Depends(require_ai_tools_enabled)])


def register_book_challenge_routers(app: FastAPI) -> None:
    """Register book challenge and intellectual freedom routers."""
    book_challenges = _lazy_import('app.api.v1.book_challenges')
    app.include_router(book_challenges.router, prefix="/api/v1")
    app.include_router(book_challenges.resources_router, prefix="/api/v1")


def register_wellness_routers(app: FastAPI) -> None:
    """Register wellness and personal growth routers."""
    perfectionism_antidotes = _lazy_import('app.api.v1.perfectionism_antidotes')
    app.include_router(perfectionism_antidotes.router, prefix="/api/v1")


def register_pto_routers(app: FastAPI) -> None:
    """Register PTO and time off promotion routers."""
    pto = _lazy_import('app.api.v1.pto')
    pto_promotion = _lazy_import('app.api.v1.pto_promotion')
    app.include_router(pto.router, prefix="/api/v1")
    app.include_router(pto_promotion.router, prefix="/api/v1")


def register_shift_swap_routers(app: FastAPI) -> None:
    """Register shift swap board routers."""
    shift_swap = _lazy_import('app.api.v1.shift_swap')
    app.include_router(shift_swap.router, prefix="/api/v1")


def register_undo_routers(app: FastAPI) -> None:
    """Register undo operations, regret recovery timelines, and version history routers."""
    undo_operations = _lazy_import('app.api.v1.undo_operations')
    app.include_router(undo_operations.router)


def register_privacy_routers(app: FastAPI) -> None:
    """Register privacy and data subject rights routers (GDPR, CCPA, consent, export, deletion)."""
    privacy = _lazy_import('app.api.v1.privacy')
    app.include_router(privacy.router, prefix="/api/v1")


def register_marketing_hub_routers(app: FastAPI) -> None:
    """Register Marketing Hub routers for AI-powered content generation."""
    marketing_hub = _lazy_import('app.api.v1.marketing_hub')
    app.include_router(marketing_hub.router, prefix="/api/v1", dependencies=[Depends(require_ai_tools_enabled)])


def register_attendance_routers(app: FastAPI) -> None:
    """Register attendance tracking routers for event/program check-in."""
    attendance = _lazy_import('app.api.v1.attendance')
    app.include_router(attendance.router, prefix="/api/v1", dependencies=[Depends(require_events_enabled)])


def register_ill_routers(app: FastAPI) -> None:
    """Register Interlibrary Loan routers."""
    interlibrary_loan = _lazy_import('app.api.v1.interlibrary_loan')
    app.include_router(interlibrary_loan.router, prefix="/api/v1", dependencies=[Depends(require_ill_enabled)])
def register_program_planning_routers(app: FastAPI) -> None:
    """Register Program Planning Tools routers for templates, budgets, supplies, and evaluations."""
    program_planning = _lazy_import('app.api.v1.program_planning')
    app.include_router(program_planning.router, prefix="/api/v1")
def register_weeding_routers(app: FastAPI) -> None:
    """Register smart weeding recommendation routers."""
    weeding = _lazy_import('app.api.v1.weeding')
    app.include_router(weeding.router, prefix="/api/v1")
def register_inventory_routers(app: FastAPI) -> None:
    """Register inventory management routers (copies, audits, sections)."""
    inventory = _lazy_import('app.api.v1.inventory')
    app.include_router(inventory.router, prefix="/api/v1")


def register_patron_segmentation_routers(app: FastAPI) -> None:
    """Register patron segmentation routers (tags, groups, bulk operations)."""
    patron_segmentation = _lazy_import('app.api.v1.patron_segmentation')
    app.include_router(patron_segmentation.router, prefix="/api/v1")


def register_shelf_reading_routers(app: FastAPI) -> None:
    """Register shelf reading routers for shelf order verification."""
    shelf_reading = _lazy_import('app.api.v1.shelf_reading')
    app.include_router(shelf_reading.router, prefix="/api/v1")


def register_event_marketing_routers(app: FastAPI) -> None:
    """Register Event Marketing Automation routers for multi-channel distribution."""
    event_marketing = _lazy_import('app.api.v1.event_marketing')
    app.include_router(event_marketing.router, prefix="/api/v1", dependencies=[Depends(require_events_enabled)])


def register_circulation_operations_routers(app: FastAPI) -> None:
    """Register circulation operations routers (book drops, card apps, claims, EOD/EOS, print notices)."""
    book_drop = _lazy_import('app.api.v1.book_drop')
    card_applications = _lazy_import('app.api.v1.card_applications')
    patron_claims_returned = _lazy_import('app.api.v1.patron_claims_returned')
    end_of_day = _lazy_import('app.api.v1.end_of_day')
    end_of_shift = _lazy_import('app.api.v1.end_of_shift')
    print_notices = _lazy_import('app.api.v1.print_notices')
    app.include_router(book_drop.router, prefix="/api/v1")
    app.include_router(card_applications.router, prefix="/api/v1")
    app.include_router(patron_claims_returned.router, prefix="/api/v1")
    app.include_router(end_of_day.router, prefix="/api/v1")
    app.include_router(end_of_shift.router, prefix="/api/v1")
    app.include_router(print_notices.router, prefix="/api/v1")


def register_patron_extended_routers(app: FastAPI) -> None:
    """Register extended patron services routers (SMS, engagement)."""
    sms = _lazy_import('app.api.v1.sms')
    patron_engagement = _lazy_import('app.api.v1.patron_engagement')
    app.include_router(sms.router, prefix="/api/v1")
    app.include_router(patron_engagement.router, prefix="/api/v1")


def register_cataloging_metadata_routers(app: FastAPI) -> None:
    """Register cataloging and metadata routers (linked data, SPARQL, Gutenberg, LCSH, manga)."""
    linked_data = _lazy_import('app.api.v1.linked_data')
    sparql = _lazy_import('app.api.v1.sparql')
    gutenberg = _lazy_import('app.api.v1.gutenberg')
    lcsh = _lazy_import('app.api.v1.lcsh')
    manga_cataloging = _lazy_import('app.api.v1.manga_cataloging')
    app.include_router(linked_data.router, prefix="/api/v1")
    app.include_router(sparql.router, prefix="/api/v1")
    app.include_router(gutenberg.router, prefix="/api/v1", dependencies=[Depends(require_free_ebooks_enabled)])
    app.include_router(lcsh.router, prefix="/api/v1")
    app.include_router(manga_cataloging.router, prefix="/api/v1")


def register_free_ebooks_routers(app: FastAPI) -> None:
    """Register free ebooks catalog routers (Open Library, Standard Ebooks, LibriVox, Feedbooks, ManyBooks)."""
    open_library = _lazy_import('app.api.v1.open_library')
    standard_ebooks = _lazy_import('app.api.v1.standard_ebooks')
    librivox = _lazy_import('app.api.v1.librivox')
    feedbooks = _lazy_import('app.api.v1.feedbooks')
    manybooks = _lazy_import('app.api.v1.manybooks')
    free_ebooks = _lazy_import('app.api.v1.free_ebooks')
    _ebook_deps = [Depends(require_free_ebooks_enabled)]
    app.include_router(open_library.router, prefix="/api/v1", dependencies=_ebook_deps)
    app.include_router(standard_ebooks.router, prefix="/api/v1", dependencies=_ebook_deps)
    app.include_router(librivox.router, prefix="/api/v1", dependencies=_ebook_deps)
    app.include_router(feedbooks.router, prefix="/api/v1", dependencies=_ebook_deps)
    app.include_router(manybooks.router, prefix="/api/v1", dependencies=_ebook_deps)
    app.include_router(free_ebooks.router, prefix="/api/v1", dependencies=_ebook_deps)
    # MetisLib shared ebook catalog
    metislib_ebooks = _lazy_import('app.api.v1.metislib_ebooks')
    app.include_router(metislib_ebooks.router, prefix="/api/v1")


def register_compliance_security_routers(app: FastAPI) -> None:
    """Register compliance and security routers (compliance, law enforcement, monitoring, threats)."""
    compliance = _lazy_import('app.api.v1.compliance')
    law_enforcement = _lazy_import('app.api.v1.law_enforcement')
    monitoring = _lazy_import('app.api.v1.monitoring')
    threat_response = _lazy_import('app.api.v1.threat_response')
    app.include_router(compliance.router, prefix="/api/v1")
    app.include_router(law_enforcement.router, prefix="/api/v1")
    app.include_router(monitoring.router, prefix="/api/v1")
    app.include_router(threat_response.router, prefix="/api/v1")


def register_operations_tools_routers(app: FastAPI) -> None:
    """Register operational tools routers (workflows, knowledge base, support, lifecycle, training, costs, rubrics)."""
    workflows = _lazy_import('app.api.v1.workflows')
    knowledge_base = _lazy_import('app.api.v1.knowledge_base')
    support = _lazy_import('app.api.v1.support')
    lifecycle = _lazy_import('app.api.v1.lifecycle')
    training = _lazy_import('app.api.v1.training')
    material_cost = _lazy_import('app.api.v1.material_cost')
    rubrics = _lazy_import('app.api.v1.rubrics')
    app.include_router(workflows.router, prefix="/api/v1")
    app.include_router(knowledge_base.router, prefix="/api/v1")
    app.include_router(support.router, prefix="/api/v1")
    app.include_router(lifecycle.router, prefix="/api/v1")
    app.include_router(training.router, prefix="/api/v1")
    app.include_router(material_cost.router, prefix="/api/v1")
    app.include_router(rubrics.router, prefix="/api/v1")


def register_community_outreach_routers(app: FastAPI) -> None:
    """Register community outreach and analytics routers."""
    community = _lazy_import('app.api.v1.community')
    consortiums = _lazy_import('app.api.v1.consortiums')
    edi = _lazy_import('app.api.v1.edi')
    marketing = _lazy_import('app.api.v1.marketing')
    signage = _lazy_import('app.api.v1.signage')
    unified_reports = _lazy_import('app.api.v1.unified_reports')
    journey_analytics = _lazy_import('app.api.v1.journey_analytics')
    fair_scheduling = _lazy_import('app.api.v1.fair_scheduling')
    _outreach_deps = [Depends(require_outreach_enabled)]
    app.include_router(community.router, prefix="/api/v1")  # has its own community_features guard
    app.include_router(consortiums.router, prefix="/api/v1", dependencies=_outreach_deps)
    app.include_router(edi.router, prefix="/api/v1", dependencies=_outreach_deps)
    app.include_router(marketing.router, prefix="/api/v1", dependencies=_outreach_deps)
    app.include_router(signage.router, prefix="/api/v1", dependencies=_outreach_deps)
    app.include_router(unified_reports.router, prefix="/api/v1")
    app.include_router(journey_analytics.router, prefix="/api/v1", dependencies=_outreach_deps)
    app.include_router(fair_scheduling.router, prefix="/api/v1", dependencies=_outreach_deps)


def register_staff_extended_routers(app: FastAPI) -> None:
    """Register staff sub-routers not covered by staff/main.py aggregator."""
    staff_collection_alerts = _lazy_import('app.api.v1.staff.collection_alerts')
    staff_ebook_curation = _lazy_import('app.api.v1.staff.ebook_curation')
    staff_medical_emergency = _lazy_import('app.api.v1.staff.medical_emergency_alerts')
    staff_message_board = _lazy_import('app.api.v1.staff_message_board')
    app.include_router(staff_collection_alerts.router, prefix="/api/v1")
    app.include_router(staff_ebook_curation.router, prefix="/api/v1")
    app.include_router(staff_medical_emergency.router, prefix="/api/v1")
    app.include_router(staff_message_board.router, prefix="/api/v1")



def register_print_management_routers(app: FastAPI) -> None:
    """Register print management routers."""
    printing = _lazy_import('app.api.v1.print')
    app.include_router(printing.router, prefix="/api/v1")


def register_ban_tracker_routers(app: FastAPI) -> None:
    """Register Book Ban Tracker & Advocacy Hub routers."""
    ban_tracker = _lazy_import('app.api.v1.ban_tracker')
    app.include_router(ban_tracker.router, prefix="/api/v1")
    app.include_router(ban_tracker.advocacy_router, prefix="/api/v1")


def register_stats_routers(app: FastAPI) -> None:
    """Register public stats routers (community pulse, etc.)."""
    stats = _lazy_import('app.api.v1.stats')
    app.include_router(stats.router, prefix="/api/v1")


def register_all_routers(app: FastAPI) -> None:
    """Register all API routers.

    OPTIMIZATION: All routers are imported lazily when register_all_routers()
    is called, not when this module is imported. This reduces import time
    significantly.
    """
    register_auth_routers(app)
    register_stats_routers(app)
    register_catalog_routers(app)
    register_circulation_routers(app)
    register_admin_routers(app)
    register_household_routers(app)
    register_core_content_routers(app)
    register_learning_routers(app)
    register_staff_routers(app)
    register_tech_booking_routers(app)
    register_strategic_board_routers(app)
    register_acquisition_routers(app)
    register_processing_queue_routers(app)
    register_integration_routers(app)
    register_catalog_extended_routers(app)
    register_facilities_routers(app)
    register_user_content_routers(app)
    register_advanced_routers(app)
    register_indie_platform_routers(app)
    # Batch 1A - Ready routers
    register_patron_services_routers(app)
    # Patron Account & Billing
    register_patron_account_routers(app)
    register_additional_staff_routers(app)
    register_reading_extended_routers(app)
    register_integration_extended_routers(app)
    register_home_delivery_routers(app)
    register_computer_management_routers(app)
    # Batch 1B - Extended routers
    register_community_extended_routers(app)
    register_indie_extended_routers(app)
    register_indie_admin_routers(app)
    register_governance_extended_routers(app)
    # Legal resources routers
    register_legal_routers(app)
    # AI and agent routers
    register_ai_routers(app)
    # Book challenges and intellectual freedom
    register_book_challenge_routers(app)
    # Wellness and personal growth
    register_wellness_routers(app)
    # PTO and time off promotion
    register_pto_routers(app)
    # Marketing Hub - AI content generation
    register_marketing_hub_routers(app)
    # Attendance Tracking - digital check-in replacing paper sign-in
    register_attendance_routers(app)
    # Interlibrary Loan
    register_ill_routers(app)
    # Event Marketing Automation - multi-channel distribution
    register_event_marketing_routers(app)
    # Program Planning Tools
    register_program_planning_routers(app)
    # Smart weeding recommendations
    register_weeding_routers(app)
    # Patron segmentation - tags, groups, bulk operations
    register_patron_segmentation_routers(app)
    # Shelf reading - shelf order verification
    register_shelf_reading_routers(app)
    # Inventory management - copies, audits, sections
    register_inventory_routers(app)
    # Shift Swap Board - staff shift trading
    register_shift_swap_routers(app)
    # Privacy and data subject rights (GDPR, CCPA, consent, export, deletion)
    register_privacy_routers(app)
    # Undo operations, regret recovery timelines, and version history
    register_undo_routers(app)
    # Public positivity submissions (patron-facing, no auth)
    public_positivity = _lazy_import('app.api.v1.public_positivity')
    app.include_router(public_positivity.router, prefix="/api/v1")
    # Circulation operations - book drops, card apps, claims, EOD/EOS, print notices
    register_circulation_operations_routers(app)
    # Extended patron services - SMS, segmentation, engagement
    register_patron_extended_routers(app)
    # Cataloging & metadata - linked data, SPARQL, Gutenberg, LCSH, manga
    register_cataloging_metadata_routers(app)
    # Free ebooks catalog - Open Library, Standard Ebooks, LibriVox, Feedbooks, ManyBooks
    register_free_ebooks_routers(app)
    # Compliance & security - compliance, law enforcement, monitoring, threats
    register_compliance_security_routers(app)
    # Operational tools - workflows, knowledge base, support, lifecycle, training, costs, rubrics
    register_operations_tools_routers(app)
    # Community outreach & analytics - community, consortiums, EDI, marketing, signage, reports, scheduling
    register_community_outreach_routers(app)
    # Staff sub-routers - collection alerts, medical emergency alerts
    register_staff_extended_routers(app)
    # Print management - print jobs, printers, release stations, quotas
    register_print_management_routers(app)
    # Ban Tracker & Advocacy Hub
    register_ban_tracker_routers(app)

    # Cannabis education resource
    cannabis_strains = _lazy_import('app.api.v1.cannabis_strains')
    app.include_router(cannabis_strains.router, prefix="/api/v1")

    # Beta launch - invites and feedback
    beta_invites = _lazy_import("app.api.v1.beta_invites")
    app.include_router(beta_invites.router, prefix="/api/v1")
    beta_feedback = _lazy_import("app.api.v1.beta_feedback")
    app.include_router(beta_feedback.router, prefix="/api/v1")

    # =========================================================================
    # Previously unregistered routers (added 2026-03-15)
    # =========================================================================

    # Account security (2FA, device management)
    account_security = _lazy_import("app.api.v1.account_security")
    app.include_router(account_security.router, prefix="/api/v1")

    # Audit reversal
    audit_reversal = _lazy_import("app.api.v1.audit_reversal")
    app.include_router(audit_reversal.router, prefix="/api/v1")

    # Public records
    public_records = _lazy_import("app.api.v1.public_records")
    app.include_router(public_records.router, prefix="/api/v1")

    # Link health monitoring
    link_health = _lazy_import("app.api.v1.link_health")
    app.include_router(link_health.router, prefix="/api/v1")

    # Meta tags / SEO
    meta_tags = _lazy_import("app.api.v1.meta_tags")
    app.include_router(meta_tags.router, prefix="/api/v1")

    # FAQ chatbot
    faq_chatbot = _lazy_import("app.api.v1.faq_chatbot")
    app.include_router(faq_chatbot.router, prefix="/api/v1")

    # Literacy programs
    literacy_learners = _lazy_import("app.api.v1.literacy_learners")
    app.include_router(literacy_learners.router, prefix="/api/v1")
    literacy_tutors = _lazy_import("app.api.v1.literacy_tutors")
    app.include_router(literacy_tutors.router, prefix="/api/v1")
    literacy_matching = _lazy_import("app.api.v1.literacy_matching")
    app.include_router(literacy_matching.router, prefix="/api/v1")
    literacy_outcomes = _lazy_import("app.api.v1.literacy_outcomes")
    app.include_router(literacy_outcomes.router, prefix="/api/v1")

    # Immigrant services
    immigrant_services = _lazy_import("app.api.v1.immigrant_services")
    app.include_router(immigrant_services.router, prefix="/api/v1")

    # Patron requests
    patron_requests = _lazy_import("app.api.v1.patron_requests")
    app.include_router(patron_requests.router, prefix="/api/v1")

    # Tech support
    tech_support = _lazy_import("app.api.v1.tech_support")
    app.include_router(tech_support.router, prefix="/api/v1")

    # Partner collaboration
    partner_collaboration = _lazy_import("app.api.v1.partner_collaboration")
    app.include_router(partner_collaboration.router, prefix="/api/v1")

    # Scheduler admin
    scheduler_admin = _lazy_import("app.api.v1.scheduler_admin")
    app.include_router(scheduler_admin.router, prefix="/api/v1")

    # Work relationships
    work_relationships = _lazy_import("app.api.v1.work_relationships")
    app.include_router(work_relationships.router, prefix="/api/v1")

    # Intelligent scheduling
    intelligent_scheduling = _lazy_import("app.api.v1.intelligent_scheduling")
    app.include_router(intelligent_scheduling.router, prefix="/api/v1")

    # Demo routes
    demo = _lazy_import("app.api.v1.demo")
    app.include_router(demo.router, prefix="/api/v1")

    # Professional judgment
    professional_judgment = _lazy_import("app.api.v1.professional_judgment")
    app.include_router(professional_judgment.router, prefix="/api/v1")
