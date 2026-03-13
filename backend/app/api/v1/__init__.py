# API v1 router exports

# Contributor note:
# Keep domain routers canonicalized through package entrypoints (e.g.
# `app.api.v1.<domain>.main`) and avoid reintroducing duplicated flat
# siblings like `app.api.v1.<domain>.py`.

# Consolidated domain packages
from . import (
    acquisition,
    board,
    indie,
    staff,
)

# Acquisition sub-modules
from .acquisition import external as acquisition_external
from .acquisition import po as acquisition_po
from .acquisition import selection as acquisition_selection
from .acquisition import vendors as acquisition_vendors

# Board sub-modules
from .board import action_items as board_action_items
from .board import committees as board_committees
from .board import members as board_members
from .board import motions as board_motions
from .board import notices as board_notices
from .board import pdf_exports as board_pdf_exports
from .board import reports as board_reports
from .board import votes as board_votes
from .board import voting as board_voting

# Indie modules
from .indie import analytics as indie_analytics
from .indie import audiobooks as indie_audiobooks
from .indie import authors as indie_authors
from .indie import catalog as indie_catalog
from .indie import content as indie_content
from .indie import discovery as indie_discovery
from .indie import discovery_collections as indie_discovery_collections
from .indie import discovery_search as indie_discovery_search
from .indie import ebooks as indie_ebooks
from .indie import engagement as indie_engagement
from .indie import lending as indie_lending
from .indie import marc as indie_marc
from .indie import reading_lists as indie_reading_lists
from .indie import recommendations as indie_recommendations
from .indie import review as indie_review

# Staff modules
from .staff import catalog as staff_catalog
from .staff import collection_alerts as staff_collection_alerts
from .staff import ebook_curation as staff_ebook_curation
# from .staff import dashboard as staff_dashboard  # DISABLED: module not found
from .staff import error_recovery as staff_error_recovery
from .staff import knowledge as staff_knowledge
from .staff import outreach as staff_outreach
from .staff import patrons_account as staff_patrons_account
from .staff import reports as staff_reports
from .staff import rooms as staff_rooms

# Other modules (non-consolidated, kept as individual files)
from . import (
    admin,
    admin_analytics,
    cache_dashboard,
    ai_settings,
    ai_tools,
    ollama_admin,
    announcements,
    annual_reports,
    api_status,
    audit_logs,
    audit_reversal,
    operations_audit,
    auth,
    undo_operations,
    bibframe_catalog,
    book_challenges,
    book_drop,
    branches,
    cannabis_strains,
    card_applications,
    catalog,
    cipa_compliance,
    circulation,
    cohorts,
    # compliance,  # DISABLED: broken import cycle
    community,
    consortiums,
    content_flags,
    database_subscriptions,
    delivery_requests,
    edi,
    emergency_operations,
    end_of_day,
    equipment,
    events,
    immigrant_services,
    journey_analytics,
    # favorites,  # DISABLED for v0.1: depends on ReadingList model
    financial_reports,
    genealogy,
    free_ebooks,
    feedbooks,
    gutenberg,
    health,
    home_delivery_applications,
    home_delivery_deliveries,
    home_delivery_reports,
    home_delivery_volunteers,
    indie_analytics,
    indie_audiobooks,
    indie_authors,
    indie_catalog,
    indie_content,
    indie_discovery,
    indie_discovery_collections,
    indie_discovery_search,
    indie_ebooks,
    indie_engagement,
    indie_lending,
    indie_marc,
    indie_reading_lists,
    indie_recommendations,
    indie_review,
    inventory,
    librivox,
    manybooks,
    weeding,
    # intelligent_scheduling,  # DISABLED: optional
    # knowledge_base,  # DISABLED: optional
    # law_enforcement,  # DISABLED: references UserRole.DIRECTOR which doesn't exist yet
    # lcsh,  # DISABLED: optional
    # learning,  # DISABLED: missing ExternalResource model
    # learning_certificates,  # DISABLED: learning module disabled
    # learning_gamification,  # DISABLED: learning module disabled
    # learning_lessons,  # DISABLED: learning module disabled
    # learning_paths,  # DISABLED: learning module disabled
    # learning_quizzes,  # DISABLED: learning module disabled
    legal,  # ENABLED: refactored into legal/ package
    # library_agents,  # DISABLED: optional
    # lifecycle,  # DISABLED: optional
    # link_health,  # DISABLED: references non-existent ExternalResource model
    # linked_data,  # DISABLED: optional
    # comic_cataloging,  # DISABLED: optional
    # manga_cataloging,  # DISABLED: optional
    # makerspace,  # DISABLED: missing model dependencies
    # marketing,  # DISABLED: optional
    # material_cost,  # DISABLED: optional
    # meta_tags,  # DISABLED: optional
    # monitoring,  # DISABLED: references non-existent ReviewModerationStatus
    # notifications,  # DISABLED: missing PatronNotification model
    open_library,
    organization_features,
    outreach,
    # overdrive,  # DISABLED: Contract cancelled - kept for libraries that opt in
    # overdrive_staff,  # DISABLED: Contract cancelled
    # overdrive_webhooks,  # DISABLED: Contract cancelled
    patron_claims_returned,
    # patron_communication,  # DISABLED: missing model dependencies
    # patron_engagement,  # DISABLED: optional
    patron_segmentation,
    permissions,
    privacy,
    print_notices,
    public_records,
    publishers,
    purchase_requests,
    reading,
    reading_certificates,
    reading_leaderboards,
    # reading_lists_public,  # DISABLED: optional
    # reading_minutes,  # DISABLED: optional
    reading_prizes,
    reading_programs,
    releases,
    reports,
    # review_responses,  # DISABLED: optional
    # rfid,  # DISABLED: optional
    # rfid_simulator,  # DISABLED: optional
    roles,
    rooms,
    # rubrics,  # DISABLED: optional
    school_reading_partnerships,
    # series_management,  # DISABLED: optional
    # sip2,  # DISABLED: optional
    sms,
    social_sharing,
    # sparql,  # DISABLED: optional
    standard_ebooks,
    # state_compliance,  # DISABLED: optional
    # strategic,  # DISABLED: missing model dependencies
    # streaming,  # DISABLED: optional
    # support,  # DISABLED: optional
    # teen_volunteer,  # DISABLED: broken timestamp column
    # threat_response,  # DISABLED: optional
    # training,  # DISABLED: optional
    # unified_compliance_audit,  # DISABLED: optional
    # postgres_search,  # DISABLED: optional
    shelf_reading,
    unified_search,
    # usage_statistics,  # DISABLED: optional
    users,
    # work_relationships,  # DISABLED: optional
    z3950_cataloging,  # ENABLED: required for copy cataloging
    program_planning,  # Program planning tools
    ban_tracker,  # Ban Tracker & Advocacy Hub
)

__all__ = [
    # Consolidated domain packages
    "acquisition",
    "board",
    "indie",
    "staff",
    # Acquisition sub-modules (backward compatibility)
    "acquisition_external",
    "acquisition_po",
    "acquisition_selection",
    "acquisition_vendors",
    # Board sub-modules (backward compatibility)
    "board_committees",
    "board_motions",
    "board_reports",
    # Indie sub-modules
    "indie_analytics",
    "indie_audiobooks",
    "indie_authors",
    "indie_catalog",
    "indie_content",
    "indie_discovery",
    "indie_discovery_collections",
    "indie_discovery_search",
    "indie_ebooks",
    "indie_engagement",
    "indie_lending",
    "indie_marc",
    "indie_reading_lists",
    "indie_recommendations",
    "indie_review",
    # Staff sub-modules (backward compatibility)
    "staff_catalog",
    "staff_collection_alerts",
    "staff_error_recovery",
    "staff_knowledge",
    "staff_outreach",
    "staff_patrons_account",
    "staff_reports",
    "staff_rooms",
    # Other modules
    "admin",
    "admin_analytics",
    "cache_dashboard",
    "ai_settings",
    "ai_tools",
    "ollama_admin",
    "announcements",
    "annual_reports",
    "api_status",
    "audit_logs",
    "audit_reversal",
    "operations_audit",
    "auth",
    "undo_operations",
    "bibframe_catalog",
    "book_challenges",
    "book_drop",
    "branches",
    "cannabis_strains",
    "card_applications",
    "catalog",
    "cipa_compliance",
    "circulation",
    "cohorts",
    "community",
    # "compliance",  # DISABLED: broken import cycle
    "consortiums",
    "content_flags",
    "database_subscriptions",
    "delivery_requests",
    "edi",
    "emergency_operations",
    "end_of_day",
    "equipment",
    "events",
    "favorites",
    "financial_reports",
    "genealogy",
    "free_ebooks",
    "feedbooks",
    "gutenberg",
    "health",
    "home_delivery_applications",
    "home_delivery_deliveries",
    "home_delivery_reports",
    "home_delivery_volunteers",
    "immigrant_services",
    "journey_analytics",
    "indie_analytics",
    "indie_audiobooks",
    "indie_authors",
    "indie_catalog",
    "indie_content",
    "indie_discovery",
    "indie_discovery_collections",
    "indie_discovery_search",
    "indie_ebooks",
    "indie_engagement",
    "indie_lending",
    "indie_marc",
    "indie_reading_lists",
    "indie_recommendations",
    "indie_review",
    "inventory",
    "librivox",
    "manybooks",
    "weeding",
    "intelligent_scheduling",
    "knowledge_base",
    "law_enforcement",
    "lcsh",
    "learning",
    "learning_certificates",
    "learning_gamification",
    "learning_lessons",
    "learning_paths",
    "learning_quizzes",
    "legal",
    "library_agents",
    "lifecycle",
    "link_health",
    "linked_data",
    "comic_cataloging",
    "manga_cataloging",
    "makerspace",
    "marketing",
    "material_cost",
    "meta_tags",
    "monitoring",
    "notifications",
    "open_library",
    "organization_features",
    "outreach",
    "overdrive",
    "overdrive_staff",
    "overdrive_webhooks",
    "patron_claims_returned",
    # "patron_communication",  # DISABLED
    "patron_engagement",
    "patron_segmentation",
    "permissions",
    "privacy",
    "print_notices",
    "public_records",
    "publishers",
    "purchase_requests",
    "reading",
    "reading_certificates",
    "reading_leaderboards",
    "reading_lists_public",
    "reading_minutes",
    "reading_prizes",
    "reading_programs",
    "releases",
    "reports",
    "review_responses",
    "rfid",
    "rfid_simulator",
    "roles",
    "rooms",
    "rubrics",
    "school_reading_partnerships",
    "series_management",
    "sip2",
    "sms",
    "social_sharing",
    "sparql",
    "standard_ebooks",
    "state_compliance",
    # "strategic",  # DISABLED
    "streaming",
    "support",
    "teen_volunteer",
    "threat_response",
    "training",
    "unified_compliance_audit",
    "postgres_search",
    "shelf_reading",
    "unified_search",
    "usage_statistics",
    "users",
    "work_relationships",
    "z3950_cataloging",
    "program_planning",
    "ban_tracker",
]
