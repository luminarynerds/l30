# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Server-side HTML sanitization for rich-text fields.

Used as defense in depth alongside frontend DOMPurify rendering. Catches
HTML that bypasses the editor (RSS readers, sitemap crawlers, third-party
API consumers receive raw stored HTML) and catches the case where a staff
account is phished or copy-pastes attacker-supplied markup.

Allowlist matches what TipTap StarterKit (with heading levels 2-4) + Link
+ Image + the custom Callout extension emit. Strike (``<s>``) is included
because StarterKit ships it by default and the markdown shortcut works
even though no toolbar button is wired up.

Anything outside the allowlist is dropped; ``style`` attributes,
``on*`` handlers, and ``javascript:`` URLs are stripped.
"""
from __future__ import annotations

import nh3

# Tags the rich-text editor can emit. h1 is intentionally excluded because
# the page <h1> is reserved for the post title.
_ALLOWED_TAGS: frozenset[str] = frozenset({
    "h2", "h3", "h4",
    "p", "ul", "ol", "li", "blockquote",
    "code", "pre", "hr", "strong", "em", "s",
    "a", "img", "br",
    "div", "span",
})

# Per-tag attribute allowlist. Anything not listed is dropped, which
# implicitly handles ``style`` and ``on*`` handlers.
_ALLOWED_ATTRIBUTES: dict[str, set[str]] = {
    "a": {"href", "target", "rel", "title"},
    "img": {"src", "alt", "title", "width", "height"},
    # Callout extension: <div data-callout-type="..." class="callout">
    "div": {"data-callout-type", "class"},
    "span": {"class"},
    # TipTap CodeBlock may emit <code class="language-X"> inside <pre>.
    "code": {"class"},
}

# URL schemes permitted on ``a[href]``. Relative URLs (no scheme) are
# always permitted by nh3; ``javascript:``, ``data:``, ``vbscript:``,
# etc. are stripped because they are not listed.
_ALLOWED_URL_SCHEMES: frozenset[str] = frozenset({"http", "https", "mailto"})


def _sanitize_html(value: str | None) -> str | None:
    """Strip non-allowlisted HTML from a rich-text field.

    Returns ``None`` for ``None`` input and the empty string for empty
    input so the Pydantic validator can be used in ``mode="before"``
    without changing the field's nullability semantics.
    """
    if value is None:
        return None
    if not isinstance(value, str):
        # Let Pydantic's own type coercion/validation handle non-strings
        # downstream; don't silently coerce here.
        return value
    if not value:
        return value
    return nh3.clean(
        value,
        tags=set(_ALLOWED_TAGS),
        attributes={k: set(v) for k, v in _ALLOWED_ATTRIBUTES.items()},
        url_schemes=set(_ALLOWED_URL_SCHEMES),
        # Pass link_rel=None so the caller's ``rel`` attribute survives;
        # nh3's default ("noopener noreferrer") would otherwise reject
        # any explicit rel value.
        link_rel=None,
    )
