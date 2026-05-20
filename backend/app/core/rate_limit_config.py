# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Endpoint rate limit configuration with per-category limits.

Every API endpoint is mapped to a category, and each category defines
rate limits for read (GET/HEAD/OPTIONS) and write (POST/PUT/PATCH/DELETE)
operations. Limits are enforced per client IP using Redis-backed sliding
window counters for distributed tracking across multiple server instances.

Categories align with the 17 domain groups in api/v1/registry.py plus
additional functional categories for search, reports, and system endpoints.
"""

from dataclasses import dataclass
from enum import Enum
from typing import Dict, List, Tuple


class EndpointCategory(str, Enum):
    """Endpoint categories matching the domain groups in the router registry."""

    AUTH = "auth"
    CATALOG = "catalog"
    CIRCULATION = "circulation"
    BOARD = "board"
    STAFF = "staff"
    INDIE = "indie"
    ACQUISITION = "acquisition"
    LEARNING = "learning"
    HOME_DELIVERY = "home-delivery"
    COMPLIANCE = "compliance"
    COMMUNITY = "community"
    PATRON = "patron"
    ADMIN = "admin"
    INTEGRATIONS = "integrations"
    STRATEGIC = "strategic"
    FACILITIES = "facilities"
    CONTENT = "content"
    SEARCH = "search"
    REPORTS = "reports"
    SYSTEM = "system"
    PUBLIC_FORM = "public-form"


@dataclass(frozen=True)
class CategoryRateLimit:
    """Rate limit definition for an endpoint category.

    Attributes:
        read_per_minute: Max read requests (GET/HEAD/OPTIONS) per minute per IP.
        write_per_minute: Max write requests (POST/PUT/PATCH/DELETE) per minute per IP.
        burst_multiplier: Allows short bursts up to limit * multiplier within a
            10-second sub-window. Set to 1.0 to disable bursting.
    """

    read_per_minute: int
    write_per_minute: int
    burst_multiplier: float = 1.5


# ---------------------------------------------------------------------------
# Per-category rate limits
# ---------------------------------------------------------------------------
# Limits are tuned based on expected traffic patterns:
# - Auth: Tight write limits to prevent brute-force / credential stuffing
# - Staff/Admin: Higher read limits for dashboard-heavy workflows
# - Public-facing (catalog, community, content): Balanced read/write
# - Search: Generous reads, no writes
# - Reports: Low limits because report generation is expensive
# - System: Health checks are cheap, generous limits
# ---------------------------------------------------------------------------

CATEGORY_LIMITS: Dict[EndpointCategory, CategoryRateLimit] = {
    EndpointCategory.AUTH: CategoryRateLimit(
        read_per_minute=30, write_per_minute=10, burst_multiplier=1.0,
    ),
    EndpointCategory.CATALOG: CategoryRateLimit(
        read_per_minute=60, write_per_minute=30,
    ),
    EndpointCategory.CIRCULATION: CategoryRateLimit(
        read_per_minute=60, write_per_minute=30,
    ),
    EndpointCategory.BOARD: CategoryRateLimit(
        read_per_minute=60, write_per_minute=20,
    ),
    EndpointCategory.STAFF: CategoryRateLimit(
        read_per_minute=120, write_per_minute=60,
    ),
    EndpointCategory.INDIE: CategoryRateLimit(
        read_per_minute=60, write_per_minute=30,
    ),
    EndpointCategory.ACQUISITION: CategoryRateLimit(
        read_per_minute=60, write_per_minute=30,
    ),
    EndpointCategory.LEARNING: CategoryRateLimit(
        read_per_minute=60, write_per_minute=30,
    ),
    EndpointCategory.HOME_DELIVERY: CategoryRateLimit(
        read_per_minute=60, write_per_minute=30,
    ),
    EndpointCategory.COMPLIANCE: CategoryRateLimit(
        read_per_minute=60, write_per_minute=20,
    ),
    EndpointCategory.COMMUNITY: CategoryRateLimit(
        read_per_minute=60, write_per_minute=30,
    ),
    EndpointCategory.PATRON: CategoryRateLimit(
        read_per_minute=60, write_per_minute=30,
    ),
    EndpointCategory.ADMIN: CategoryRateLimit(
        read_per_minute=60, write_per_minute=30,
    ),
    EndpointCategory.INTEGRATIONS: CategoryRateLimit(
        read_per_minute=120, write_per_minute=60,
    ),
    EndpointCategory.STRATEGIC: CategoryRateLimit(
        read_per_minute=60, write_per_minute=20,
    ),
    EndpointCategory.FACILITIES: CategoryRateLimit(
        read_per_minute=60, write_per_minute=30,
    ),
    EndpointCategory.CONTENT: CategoryRateLimit(
        read_per_minute=60, write_per_minute=30,
    ),
    EndpointCategory.SEARCH: CategoryRateLimit(
        read_per_minute=60, write_per_minute=20,
    ),
    EndpointCategory.REPORTS: CategoryRateLimit(
        read_per_minute=30, write_per_minute=10,
    ),
    EndpointCategory.SYSTEM: CategoryRateLimit(
        read_per_minute=120, write_per_minute=60,
    ),
    # Public, unauthenticated patron submission forms. Turnstile-gated, so a
    # tight cap is appropriate even with bot verification in place.
    EndpointCategory.PUBLIC_FORM: CategoryRateLimit(
        read_per_minute=30, write_per_minute=3, burst_multiplier=1.0,
    ),
}


# ---------------------------------------------------------------------------
# Route prefix -> category mapping
# ---------------------------------------------------------------------------
# Ordered from most-specific to least-specific so that the first match wins.
# All prefixes are relative to ``/api/v1`` (the common router prefix).
# ---------------------------------------------------------------------------

ROUTE_CATEGORY_MAP: List[Tuple[str, EndpointCategory]] = [
    # ── Auth ──────────────────────────────────────────────────────────────
    ("/auth", EndpointCategory.AUTH),

    # ── Search (before generic content) ───────────────────────────────────
    ("/search", EndpointCategory.SEARCH),

    # ── Catalog & bibliographic ───────────────────────────────────────────
    ("/catalog", EndpointCategory.CATALOG),
    ("/bibframe-catalog", EndpointCategory.CATALOG),
    ("/cataloging/", EndpointCategory.CATALOG),
    ("/comic-cataloging", EndpointCategory.CATALOG),
    ("/manga-cataloging", EndpointCategory.CATALOG),
    ("/linked-data", EndpointCategory.CATALOG),
    ("/sparql", EndpointCategory.CATALOG),
    ("/publishers", EndpointCategory.CATALOG),

    # ── Circulation ───────────────────────────────────────────────────────
    ("/circulation", EndpointCategory.CIRCULATION),
    ("/sip2", EndpointCategory.CIRCULATION),
    ("/rfid", EndpointCategory.CIRCULATION),
    ("/equipment", EndpointCategory.CIRCULATION),
    ("/inventory", EndpointCategory.CIRCULATION),
    ("/book-drop", EndpointCategory.CIRCULATION),

    # ── Board governance ──────────────────────────────────────────────────
    ("/board", EndpointCategory.BOARD),

    # ── Staff operations (more-specific prefixes first) ───────────────────
    ("/staff/makerspace", EndpointCategory.STAFF),
    ("/staff/patrons", EndpointCategory.STAFF),
    ("/staff/rooms", EndpointCategory.STAFF),
    ("/staff/tech-booking", EndpointCategory.STAFF),
    ("/staff/outreach", EndpointCategory.STAFF),
    ("/staff/lost-damaged", EndpointCategory.STAFF),
    ("/staff/error-recovery", EndpointCategory.STAFF),
    ("/staff/panic-alerts", EndpointCategory.STAFF),
    ("/staff/print-notices", EndpointCategory.STAFF),
    ("/staff", EndpointCategory.STAFF),
    ("/staff-picks", EndpointCategory.STAFF),
    ("/staff-knowledge", EndpointCategory.STAFF),
    ("/fair-scheduling", EndpointCategory.STAFF),
    ("/shift-swap", EndpointCategory.STAFF),
    ("/end-of-day", EndpointCategory.STAFF),
    ("/end-of-shift", EndpointCategory.STAFF),
    ("/makerspace", EndpointCategory.STAFF),
    ("/pto", EndpointCategory.STAFF),
    ("/training", EndpointCategory.STAFF),

    # ── Indie author / publisher ──────────────────────────────────────────
    ("/indie", EndpointCategory.INDIE),
    ("/indie-lists", EndpointCategory.INDIE),

    # ── Acquisition & purchasing ──────────────────────────────────────────
    ("/acquisition", EndpointCategory.ACQUISITION),
    ("/edi", EndpointCategory.ACQUISITION),

    # ── Learning ──────────────────────────────────────────────────────────
    ("/learning", EndpointCategory.LEARNING),
    ("/learning-paths", EndpointCategory.LEARNING),
    ("/rubrics", EndpointCategory.LEARNING),

    # ── HomeDelivery services ────────────────────────────────────────────────
    ("/home-delivery", EndpointCategory.HOME_DELIVERY),
    ("/scheduling", EndpointCategory.HOME_DELIVERY),

    # ── Compliance & privacy ──────────────────────────────────────────────
    ("/compliance", EndpointCategory.COMPLIANCE),
    ("/cipa", EndpointCategory.COMPLIANCE),
    ("/state-compliance", EndpointCategory.COMPLIANCE),
    ("/privacy", EndpointCategory.COMPLIANCE),

    # ── Community engagement ──────────────────────────────────────────────
    ("/community", EndpointCategory.COMMUNITY),
    ("/book-clubs", EndpointCategory.COMMUNITY),
    ("/cohorts", EndpointCategory.COMMUNITY),
    ("/reading", EndpointCategory.COMMUNITY),
    ("/reading-lists", EndpointCategory.COMMUNITY),
    ("/reading-minutes", EndpointCategory.COMMUNITY),
    ("/reading-programs", EndpointCategory.COMMUNITY),
    ("/school-partnerships", EndpointCategory.COMMUNITY),
    ("/outreach", EndpointCategory.COMMUNITY),
    ("/partner-collaboration", EndpointCategory.COMMUNITY),
    ("/storytime", EndpointCategory.COMMUNITY),
    # Public reconsideration form — tighter limit (PUBLIC_FORM) than the staff
    # endpoints under /book-challenges. Must appear BEFORE the broader prefix
    # so first-match-wins resolves it correctly.
    ("/book-challenges/public/request", EndpointCategory.PUBLIC_FORM),
    ("/book-challenges", EndpointCategory.COMMUNITY),
    ("/teen-volunteer", EndpointCategory.COMMUNITY),
    ("/volunteers", EndpointCategory.COMMUNITY),

    # ── Patron management ─────────────────────────────────────────────────
    ("/patron", EndpointCategory.PATRON),
    ("/patron-engagement", EndpointCategory.PATRON),
    ("/patron-boundaries", EndpointCategory.PATRON),
    ("/card-applications", EndpointCategory.PATRON),
    ("/onboarding", EndpointCategory.PATRON),

    # ── Admin & security ──────────────────────────────────────────────────
    ("/admin", EndpointCategory.ADMIN),
    ("/users", EndpointCategory.ADMIN),
    ("/roles", EndpointCategory.ADMIN),
    ("/permissions", EndpointCategory.ADMIN),
    ("/law-enforcement", EndpointCategory.ADMIN),
    ("/threat-response", EndpointCategory.ADMIN),
    ("/public-records", EndpointCategory.ADMIN),
    ("/panic-alerts", EndpointCategory.ADMIN),

    # ── Integrations ──────────────────────────────────────────────────────
    ("/notifications", EndpointCategory.INTEGRATIONS),
    ("/streaming", EndpointCategory.INTEGRATIONS),
    ("/gutenberg", EndpointCategory.INTEGRATIONS),
    ("/databases", EndpointCategory.INTEGRATIONS),
    ("/webhooks/", EndpointCategory.INTEGRATIONS),
    ("/sms", EndpointCategory.INTEGRATIONS),
    ("/print", EndpointCategory.INTEGRATIONS),

    # ── Strategic & AI ────────────────────────────────────────────────────
    ("/strategic", EndpointCategory.STRATEGIC),
    ("/library-agents", EndpointCategory.STRATEGIC),
    ("/ai-tools", EndpointCategory.STRATEGIC),
    ("/ai-settings", EndpointCategory.STRATEGIC),
    ("/knowledge", EndpointCategory.STRATEGIC),
    ("/faq-chatbot", EndpointCategory.STRATEGIC),
    ("/meta-tags", EndpointCategory.STRATEGIC),

    # ── Facilities ────────────────────────────────────────────────────────
    ("/branches", EndpointCategory.FACILITIES),
    ("/consortiums", EndpointCategory.FACILITIES),
    ("/focus-time", EndpointCategory.FACILITIES),
    ("/joy-capture", EndpointCategory.FACILITIES),
    ("/task-batching", EndpointCategory.FACILITIES),
    ("/rooms", EndpointCategory.FACILITIES),
    ("/walk-in", EndpointCategory.FACILITIES),
    ("/tech-booking", EndpointCategory.FACILITIES),
    ("/signage", EndpointCategory.FACILITIES),

    # ── Reports ───────────────────────────────────────────────────────────
    ("/reports", EndpointCategory.REPORTS),
    ("/annual-reports", EndpointCategory.REPORTS),
    ("/financial", EndpointCategory.REPORTS),

    # ── System / health ───────────────────────────────────────────────────
    ("/health", EndpointCategory.SYSTEM),
    ("/api-status", EndpointCategory.SYSTEM),
    ("/monitoring", EndpointCategory.SYSTEM),
    ("/usage-statistics", EndpointCategory.SYSTEM),

    # ── Remaining content endpoints ───────────────────────────────────────
    ("/announcements", EndpointCategory.CONTENT),
    ("/events", EndpointCategory.CONTENT),
    ("/emergency", EndpointCategory.CONTENT),
    ("/favorites", EndpointCategory.CONTENT),
    ("/genealogy", EndpointCategory.CONTENT),
    ("/legal", EndpointCategory.CONTENT),
    ("/lifecycle", EndpointCategory.CONTENT),
    ("/link-health", EndpointCategory.CONTENT),
    ("/marketing", EndpointCategory.CONTENT),
    ("/material-costs", EndpointCategory.CONTENT),
    ("/organization-features", EndpointCategory.CONTENT),
    ("/releases", EndpointCategory.CONTENT),
    ("/review-responses", EndpointCategory.CONTENT),
    ("/series", EndpointCategory.CONTENT),
    ("/social-sharing", EndpointCategory.CONTENT),
    ("/support", EndpointCategory.CONTENT),
    ("/system-status", EndpointCategory.CONTENT),
    ("/work-relationships", EndpointCategory.CONTENT),
    ("/professional-judgment", EndpointCategory.CONTENT),
    ("/found-items", EndpointCategory.CONTENT),
    ("/semantic-search", EndpointCategory.SEARCH),
]


# HTTP methods classified as "read" operations (all others are "write").
READ_METHODS = frozenset({"GET", "HEAD", "OPTIONS"})


def classify_route(path: str) -> EndpointCategory:
    """Determine the rate-limit category for a request path.

    Strips the ``/api/v1`` prefix (if present) and performs longest-prefix
    matching against :data:`ROUTE_CATEGORY_MAP`.

    Args:
        path: The full request URL path (e.g. ``/api/v1/catalog/search``).

    Returns:
        The matching :class:`EndpointCategory`, defaulting to
        :attr:`EndpointCategory.CONTENT` for unmatched routes.
    """
    # Normalise: strip the /api/v1 or /api prefix for matching
    normalized = path
    if normalized.startswith("/api/v1"):
        normalized = normalized[7:]  # len("/api/v1") == 7
    elif normalized.startswith("/api"):
        normalized = normalized[4:]  # len("/api") == 4

    if not normalized:
        normalized = "/"

    for prefix, category in ROUTE_CATEGORY_MAP:
        if normalized.startswith(prefix):
            return category

    # Fallback: unmatched routes get the CONTENT category limits
    return EndpointCategory.CONTENT


def get_rate_limit(category: EndpointCategory, method: str) -> int:
    """Return the per-minute rate limit for a category and HTTP method.

    Args:
        category: The endpoint category.
        method: The HTTP method (e.g. ``"GET"``).

    Returns:
        Maximum requests per minute for this category/method combination.
    """
    limits = CATEGORY_LIMITS[category]
    if method.upper() in READ_METHODS:
        return limits.read_per_minute
    return limits.write_per_minute
