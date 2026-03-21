"""
Indie modules core utilities and shared components.
"""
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
