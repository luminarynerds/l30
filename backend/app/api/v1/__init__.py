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
from .board import committees as board_committees
from .board import motions as board_motions
from .board import public_comments as board_public_comments
from .board import reports as board_reports

# Indie modules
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
from .staff import circulation as staff_circulation
from .staff import collection_alerts as staff_collection_alerts
from .staff import dashboard as staff_dashboard
from .staff import error_recovery as staff_error_recovery
from .staff import knowledge as staff_knowledge
from .staff import lost_damaged as staff_lost_damaged
from .staff import makerspace as staff_makerspace
from .staff import medical_emergency_alerts as staff_medical_emergency_alerts
from .staff import outreach as staff_outreach
from .staff import patrons_account as staff_patrons_account
from .staff import picks as staff_picks
from .staff import reports as staff_reports
from .staff import rooms as staff_rooms

# Other modules (non-consolidated, kept as individual files)
from . import (
    admin,
    # admin_analytics,  # DISABLED for v0.1: depends on ReadingList and social sharing models
    ai_settings,
    ai_tools,
    announcements,
    annual_reports,
    api_status,
    audit_logs,
    audit_reversal,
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
    edi,
    # emergency_operations,  # DISABLED: missing model dependencies
    end_of_day,
    equipment,
    events,
    # favorites,  # DISABLED for v0.1: depends on ReadingList model
    financial_reports,
    genealogy,
    gutenberg,
    health,
    homebound_applications,
    homebound_deliveries,
    homebound_reports,
    homebound_volunteers,
    # indie_admin_advanced,  # DISABLED: missing indie_author models
    indie_authors,
    # indie_author_dashboard,  # DISABLED: missing indie_author models
    indie_catalog,
    indie_discovery,
    indie_ebooks,
    indie_lending,
    indie_marc,
    indie_reading_lists,
    indie_review,
    # indie_royalties,  # DISABLED: missing indie_author models
    # indie_stripe_connect,  # DISABLED: missing indie_author models
    inventory,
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
    # legal,  # DISABLED: missing LegalCollection model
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
    organization_features,
    outreach,
    overdrive,
    overdrive_staff,
    overdrive_webhooks,
    patron_claims_returned,
    # patron_communication,  # DISABLED: missing model dependencies
    # patron_engagement,  # DISABLED: optional
    # patron_segmentation,  # DISABLED: optional
    permissions,
    privacy,
    print_notices,
    public_records,
    publishers,
    reading,
    # reading_lists_public,  # DISABLED: optional
    # reading_minutes,  # DISABLED: optional
    reading_programs,
    releases,
    reports,
    # review_responses,  # DISABLED: optional
    # rfid,  # DISABLED: optional
    # rfid_simulator,  # DISABLED: optional
    roles,
    rooms,
    # rubrics,  # DISABLED: optional
    # school_reading_partnerships,  # DISABLED: missing model dependencies
    # series_management,  # DISABLED: optional
    # sip2,  # DISABLED: optional
    sms,
    # social_sharing,  # DISABLED: missing ReadingList model dependency
    # sparql,  # DISABLED: optional
    # state_compliance,  # DISABLED: optional
    # strategic,  # DISABLED: missing model dependencies
    # streaming,  # DISABLED: optional
    # support,  # DISABLED: optional
    # teen_volunteer,  # DISABLED: broken timestamp column
    # threat_response,  # DISABLED: optional
    # training,  # DISABLED: optional
    # unified_compliance_audit,  # DISABLED: optional
    # postgres_search,  # DISABLED: optional
    unified_search,
    # usage_statistics,  # DISABLED: optional
    users,
    # work_relationships,  # DISABLED: optional
    # z3950_cataloging,  # DISABLED: optional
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
    "board_public_comments",
    "board_reports",
    # Indie sub-modules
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
    "staff_circulation",
    "staff_collection_alerts",
    "staff_dashboard",
    "staff_error_recovery",
    "staff_knowledge",
    "staff_lost_damaged",
    "staff_makerspace",
    "staff_medical_emergency_alerts",
    "staff_outreach",
    "staff_patrons_account",
    "staff_picks",
    "staff_reports",
    "staff_rooms",
    # Other modules
    "admin",
    "admin_analytics",
    "ai_settings",
    "ai_tools",
    "announcements",
    "annual_reports",
    "api_status",
    "audit_logs",
    "audit_reversal",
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
    "edi",
    # "emergency_operations",  # DISABLED: missing model dependencies
    "end_of_day",
    "equipment",
    "events",
    "favorites",
    "financial_reports",
    "genealogy",
    "gutenberg",
    "health",
    "homebound_applications",
    "homebound_deliveries",
    "homebound_reports",
    "homebound_volunteers",
    "indie_admin_advanced",
    "indie_authors",
    "indie_author_dashboard",
    "indie_catalog",
    "indie_discovery",
    "indie_ebooks",
    "indie_lending",
    "indie_marc",
    "indie_reading_lists",
    "indie_review",
    "indie_royalties",
    "indie_stripe_connect",
    "inventory",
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
    "reading",
    "reading_lists_public",
    "reading_minutes",
    "reading_programs",
    "releases",
    "reports",
    "review_responses",
    "rfid",
    "rfid_simulator",
    "roles",
    "rooms",
    "rubrics",
    # "school_reading_partnerships",  # DISABLED
    "series_management",
    "sip2",
    "sms",
    # "social_sharing",  # DISABLED: missing ReadingList model dependency
    "sparql",
    "state_compliance",
    # "strategic",  # DISABLED
    "streaming",
    "support",
    "teen_volunteer",
    "threat_response",
    "training",
    "unified_compliance_audit",
    "postgres_search",
    "unified_search",
    "usage_statistics",
    "users",
    "work_relationships",
    "z3950_cataloging",
]
