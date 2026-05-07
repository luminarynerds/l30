# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Title Extraction Utilities

This module provides reusable functions for extracting and normalizing titles
from various data structures encountered in BIBFRAME, MARC, and JSON-LD processing.

Handles multiple variants:
- Simple string titles
- Dictionary-based BIBFRAME structures with bf:mainTitle and bf:title
- Array-wrapped titles
- Nested title objects with multiple property names
- Empty or missing titles with sensible defaults
"""

import logging
from typing import Any, List, Optional

logger = logging.getLogger(__name__)


def safe_extract_title(data: Any, default: str = "Unknown Title") -> str:
    """
    Safely extract a single title string from various data structures.

    This function is the primary entry point for title extraction and handles:
    - Simple string titles
    - Nested dictionary structures with various title property names
    - Array-wrapped titles
    - None/empty values with graceful fallback to default

    Args:
        data: The source data to extract title from (dict, list, str, or None)
        default: Default title to return if extraction fails

    Returns:
        A non-empty string title, or the default value

    Examples:
        >>> safe_extract_title("Pride and Prejudice")
        'Pride and Prejudice'

        >>> safe_extract_title({"bf:title": {"bf:mainTitle": "The Great Gatsby"}})
        'The Great Gatsby'

        >>> safe_extract_title([{"mainTitle": "Moby Dick"}])
        'Moby Dick'

        >>> safe_extract_title(None)
        'Unknown Title'

        >>> safe_extract_title({"title": {"@value": "Custom Title"}})
        'Custom Title'
    """
    if isinstance(data, str):
        return data if data.strip() else default

    if data is None or (isinstance(data, (dict, list)) and not data):
        return default

    # Handle dictionary structures
    if isinstance(data, dict):
        # Try various title property names in order of preference
        title = (
            data.get("bf:title") or
            data.get("title") or
            data.get("mainTitle") or
            data.get("bf:mainTitle")
        )

        # Recursively handle nested structures
        if title:
            return safe_extract_title(title, default)

    # Handle array structures
    if isinstance(data, list) and data:
        # Process first element recursively
        return safe_extract_title(data[0], default)

    return default


def extract_title_variants(data: Any) -> List[str]:
    """
    Extract multiple title variants from data structures.

    Collects all distinct titles found in nested structures, useful for
    capturing title variations, variants, and alternative forms.

    Args:
        data: The source data to extract titles from

    Returns:
        List of unique title strings (may be empty if none found)

    Examples:
        >>> extract_title_variants({
        ...     "title": "Main Title",
        ...     "variant_titles": ["Alt Title 1", "Alt Title 2"]
        ... })
        ['Main Title', 'Alt Title 1', 'Alt Title 2']

        >>> extract_title_variants([
        ...     {"mainTitle": "Title A"},
        ...     {"mainTitle": "Title B"}
        ... ])
        ['Title A', 'Title B']
    """
    variants = []
    visited = set()  # Prevent duplicates

    def _extract_recursive(item: Any) -> None:
        """Recursively extract titles from nested structures."""
        if isinstance(item, str):
            if item.strip() and item not in visited:
                variants.append(item)
                visited.add(item)
            return

        if isinstance(item, dict):
            # Check all title-like keys
            for key in ["bf:title", "title", "mainTitle", "bf:mainTitle",
                       "subtitle", "bf:subtitle", "variantTitle", "bf:variantTitle"]:
                if key in item and item[key]:
                    _extract_recursive(item[key])

            # Also check title_variant (JSON field from database)
            if "title_variant" in item and item["title_variant"]:
                try:
                    import json
                    if isinstance(item["title_variant"], str):
                        variants_list = json.loads(item["title_variant"])
                        if isinstance(variants_list, list):
                            for v in variants_list:
                                _extract_recursive(v)
                except (json.JSONDecodeError, TypeError) as e:
                    logger.warning("Failed to parse title_variant JSON: %s", e)
                    pass

            return

        if isinstance(item, list):
            for element in item:
                _extract_recursive(element)
            return

    _extract_recursive(data)
    return variants


def extract_subtitle(data: Any) -> Optional[str]:
    """
    Extract a subtitle from data structures.

    Handles subtitle-specific extraction with support for both BIBFRAME
    and traditional title/subtitle structures.

    Args:
        data: The source data to extract subtitle from

    Returns:
        Subtitle string if found, None otherwise

    Examples:
        >>> extract_subtitle({"bf:subtitle": "A Novel"})
        'A Novel'

        >>> extract_subtitle({"subtitle": "Lessons"})
        'Lessons'

        >>> extract_subtitle({"title": {"mainTitle": "Main", "subtitle": "Sub"}})
        'Sub'
    """
    if isinstance(data, str):
        return data if data.strip() else None

    if isinstance(data, dict):
        # Try various subtitle property names
        subtitle = (
            data.get("bf:subtitle") or
            data.get("subtitle")
        )

        # If subtitle is nested in title object, extract recursively
        if not subtitle and ("bf:title" in data or "title" in data):
            title_obj = data.get("bf:title") or data.get("title")
            if isinstance(title_obj, dict):
                subtitle = (
                    title_obj.get("bf:subtitle") or
                    title_obj.get("subtitle")
                )

        # Recursively handle if still a structure
        if subtitle and isinstance(subtitle, (dict, list)):
            return extract_subtitle(subtitle)

        return subtitle if subtitle else None

    if isinstance(data, list) and data:
        return extract_subtitle(data[0])

    return None


def normalize_title_for_sorting(title: str) -> str:
    """
    Normalize a title for sorting by removing leading articles.

    Removes common articles in English, French, Spanish, and German
    to improve alphabetical sorting.

    Args:
        title: The title to normalize

    Returns:
        Title with leading article removed, or original if no article found

    Examples:
        >>> normalize_title_for_sorting("The Great Gatsby")
        'Great Gatsby'

        >>> normalize_title_for_sorting("Le Petit Prince")
        'Petit Prince'

        >>> normalize_title_for_sorting("Pride and Prejudice")
        'Pride and Prejudice'
    """
    title_lower = title.lower().strip()

    # Articles in multiple languages
    articles = [
        "the ", "a ", "an ",  # English
        "le ", "la ", "les ",  # French
        "el ", "los ", "las ",  # Spanish
        "der ", "die ", "das ",  # German
    ]

    for article in articles:
        if title_lower.startswith(article):
            return title[len(article):]

    return title
