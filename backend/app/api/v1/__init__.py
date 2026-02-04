# API v1 router exports

# Consolidated domain packages
from . import (
    acquisition,
    board,
    indie,
    staff,
)

# Sub-module references for backward compatibility
from .acquisition import external as acquisition_external
from .acquisition import main as acquisition
from .acquisition import po as acquisition_po
from .acquisition import selection as acquisition_selection
from .acquisition import vendors as acquisition_vendors

from .board import committees as board_committees
from .board import main as board
from .board import motions as board_motions
from .board import public_comments as board_public_comments

# Indie modules (note: no renaming needed, they're already clean)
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
from .staff import dashboard as staff_dashboard
from .staff import fines as staff_fines
from .staff import lost_damaged as staff_lost_damaged
from .staff import main as staff
from .staff import makerspace as staff_makerspace
from .staff import outreach as staff_outreach
from .staff import patrons_account as staff_patrons_account
from .staff import picks as staff_picks
from .staff import reports as staff_reports
from .staff import rooms as staff_rooms

# Other modules (non-consolidated, kept as individual files)
from . import (
    admin,
    admin_analytics,
    ai_settings,
    ai_tools,
    announcements,
    api_status,
    audit_logs,
    audit_reversal,
    auth,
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
    community,
    consortiums,
    content_flags,
    database_subscriptions,
    edi,
    equipment,
    events,
    favorites,
    financial_reports,
    genealogy,
    gutenberg,
    health,
    homebound_applications,
    homebound_deliveries,
    homebound_reports,
    homebound_volunteers,
    inventory,
    knowledge_base,
    law_enforcement,
    lcsh,
    learning,
    learning_certificates,
    learning_gamification,
    learning_lessons,
    learning_paths,
    learning_quizzes,
    legal,
    library_agents,
    lifecycle,
    link_health,
    linked_data,
    makerspace,
    marketing,
    material_cost,
    meta_tags,
    monitoring,
    notifications,
    organization_features,
    outreach,
    overdrive,
    overdrive_staff,
    overdrive_webhooks,
    patron_claims_returned,
    patron_communication,
    patron_segmentation,
    permissions,
    privacy,
    print_notices,
    public_records,
    reading,
    reading_lists_public,
    reading_minutes,
    reading_programs,
    releases,
    reports,
    review_responses,
    rfid,
    rfid_simulator,
    roles,
    rooms,
    rubrics,
    sip2,
    sms,
    social_sharing,
    sparql,
    state_compliance,
    strategic,
    streaming,
    training,
    unified_search,
    usage_statistics,
    users,
    z3950_cataloging,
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
    "staff_dashboard",
    "staff_fines",
    "staff_lost_damaged",
    "staff_makerspace",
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
    "api_status",
    "audit_logs",
    "audit_reversal",
    "auth",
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
    "consortiums",
    "content_flags",
    "database_subscriptions",
    "edi",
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
    "inventory",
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
    "patron_communication",
    "patron_segmentation",
    "permissions",
    "privacy",
    "print_notices",
    "public_records",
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
    "sip2",
    "sms",
    "social_sharing",
    "sparql",
    "state_compliance",
    "strategic",
    "streaming",
    "training",
    "unified_search",
    "usage_statistics",
    "users",
    "z3950_cataloging",
]
