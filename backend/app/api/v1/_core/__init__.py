# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Indie modules core utilities and shared components.
"""
from ..indie.error_codes import (
    PAGE_DEFAULT,
    PAGE_SIZE_DEFAULT,
    PAGE_SIZE_MAX,
    FEED_SIZE_MAX,
    MIN_FEATURED_RATINGS,
    MIN_HIGHLY_RATED_RATINGS,
    MIN_HIGHLY_RATED_SCORE,
    MIN_AI_QUALITY_SCORE,
)
from .indie_auth import check_indie_admin, require_indie_admin
from .indie_common import (
    get_author_profile,
    get_author_by_id,
    get_verified_author,
    get_author_ebook,
    get_approved_ebook,
    get_ebook_by_id,
    check_duplicate_title,
    apply_catalog_filters,
    paginate_query,
    generate_slug,
    parse_slug_id,
    ebook_to_catalog_card,
    ebook_to_full_response,
    get_user_active_borrow,
    get_waitlist_position,
    format_pagination_meta,
    log_author_action,
    log_ebook_action,
)

__all__ = [
    "PAGE_DEFAULT",
    "PAGE_SIZE_DEFAULT",
    "PAGE_SIZE_MAX",
    "FEED_SIZE_MAX",
    "MIN_FEATURED_RATINGS",
    "MIN_HIGHLY_RATED_RATINGS",
    "MIN_HIGHLY_RATED_SCORE",
    "MIN_AI_QUALITY_SCORE",
    "check_indie_admin",
    "require_indie_admin",
    "get_author_profile",
    "get_author_by_id",
    "get_verified_author",
    "get_author_ebook",
    "get_approved_ebook",
    "get_ebook_by_id",
    "check_duplicate_title",
    "apply_catalog_filters",
    "paginate_query",
    "generate_slug",
    "parse_slug_id",
    "ebook_to_catalog_card",
    "ebook_to_full_response",
    "get_user_active_borrow",
    "get_waitlist_position",
    "format_pagination_meta",
    "log_author_action",
    "log_ebook_action",
]
