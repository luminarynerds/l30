# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Centralized URL Configuration Module

This module consolidates all hardcoded URLs used throughout the application
into a single, configurable source. All URLs can be overridden via environment
variables for flexibility across development, staging, and production environments.

Categories:
- Internal URLs: Frontend and backend services
- External Library/Reference Services: Authority control systems (VIAF, LOC, etc.)
- Book/Media Services: Metadata and cover art services
- Library of Congress Services: LC-specific APIs and search interfaces
- Court Portal URLs: State and county court system URLs
- Placeholder/Default URLs: Fallback values for missing content
"""

import logging
import os
from dataclasses import dataclass, field, fields
from enum import Enum
from typing import Dict, List, Optional
from urllib.parse import urljoin, urlparse

logger = logging.getLogger(__name__)


class URLCategory(str, Enum):
    """Enumeration of URL categories."""
    INTERNAL = "internal"
    EXTERNAL_LIBRARIES = "external_libraries"
    BOOK_MEDIA_SERVICES = "book_media_services"
    LIBRARY_OF_CONGRESS = "library_of_congress"
    COURT_PORTALS = "court_portals"
    DEFAULTS = "defaults"


@dataclass
class InternalURLs:
    """Internal service URLs for this application."""

    # Frontend service
    frontend_url: str = field(
        default_factory=lambda: os.getenv(
            "INTERNAL_FRONTEND_URL",
            "https://library2030.org"
        ),
        metadata={"description": "Main frontend application URL"}
    )

    # Frontend documentation
    docs_url: str = field(
        default_factory=lambda: os.getenv(
            "INTERNAL_DOCS_URL",
            "https://library2030.org/docs"
        ),
        metadata={"description": "Documentation URL"}
    )

    # Product/landing page
    product_url: str = field(
        default_factory=lambda: os.getenv(
            "INTERNAL_PRODUCT_URL",
            "https://library2030.org"
        ),
        metadata={"description": "Product/landing page URL"}
    )

    # Base URI for RDF/schema.org resources
    base_uri: str = field(
        default_factory=lambda: os.getenv(
            "INTERNAL_BASE_URI",
            "https://library.library2030.org"
        ),
        metadata={"description": "Base URI for RDF and schema.org resources"}
    )


@dataclass
class ExternalLibraryURLs:
    """External authority control and reference service URLs."""

    # Virtual International Authority File
    viaf_base: str = field(
        default_factory=lambda: os.getenv(
            "EXTERNAL_VIAF_BASE",
            "https://viaf.org/viaf/"
        ),
        metadata={"description": "VIAF (Virtual International Authority File) base URL"}
    )

    # Library of Congress Authorities (names)
    loc_authorities_names: str = field(
        default_factory=lambda: os.getenv(
            "EXTERNAL_LOC_AUTHORITIES_NAMES",
            "https://id.loc.gov/authorities/names/"
        ),
        metadata={"description": "Library of Congress Name Authorities"}
    )

    # WorldCat FAST (Faceted Application of Subject Terminology)
    worldcat_fast: str = field(
        default_factory=lambda: os.getenv(
            "EXTERNAL_WORLDCAT_FAST",
            "https://id.worldcat.org/fast/"
        ),
        metadata={"description": "WorldCat FAST headings"}
    )

    # Wikidata entity URIs
    wikidata_entity: str = field(
        default_factory=lambda: os.getenv(
            "EXTERNAL_WIKIDATA_ENTITY",
            "https://www.wikidata.org/entity/"
        ),
        metadata={"description": "Wikidata entity URIs"}
    )

    # ORCID (Open Researcher and Contributor ID)
    orcid: str = field(
        default_factory=lambda: os.getenv(
            "EXTERNAL_ORCID",
            "https://orcid.org/"
        ),
        metadata={"description": "ORCID researcher identifiers"}
    )

    # GND (Gemeinsame Normdatei - German National Library)
    gnd: str = field(
        default_factory=lambda: os.getenv(
            "EXTERNAL_GND",
            "https://d-nb.info/gnd/"
        ),
        metadata={"description": "GND (Deutsche Nationalbibliothek) identifiers"}
    )

    # DOI (Digital Object Identifier)
    doi: str = field(
        default_factory=lambda: os.getenv(
            "EXTERNAL_DOI",
            "https://doi.org/"
        ),
        metadata={"description": "DOI resolver"}
    )

    # WorldCat OCLC identifiers
    oclc: str = field(
        default_factory=lambda: os.getenv(
            "EXTERNAL_OCLC",
            "https://www.worldcat.org/oclc/"
        ),
        metadata={"description": "WorldCat OCLC numbers"}
    )


@dataclass
class BookMediaServiceURLs:
    """URLs for book and media metadata services."""

    # Open Library API and covers
    openlibrary_base: str = field(
        default_factory=lambda: os.getenv(
            "MEDIA_OPENLIBRARY_BASE",
            "https://openlibrary.org/"
        ),
        metadata={"description": "Open Library API base URL"}
    )

    openlibrary_covers: str = field(
        default_factory=lambda: os.getenv(
            "MEDIA_OPENLIBRARY_COVERS",
            "https://covers.openlibrary.org/"
        ),
        metadata={"description": "Open Library book covers"}
    )

    # Google Books API
    google_books_api: str = field(
        default_factory=lambda: os.getenv(
            "MEDIA_GOOGLE_BOOKS_API",
            "https://www.googleapis.com/books/v1/volumes"
        ),
        metadata={"description": "Google Books API endpoint"}
    )

    # iTunes Search API
    itunes_search: str = field(
        default_factory=lambda: os.getenv(
            "MEDIA_ITUNES_SEARCH",
            "https://itunes.apple.com/search"
        ),
        metadata={"description": "iTunes media search API"}
    )

    # MusicBrainz API
    musicbrainz_release: str = field(
        default_factory=lambda: os.getenv(
            "MEDIA_MUSICBRAINZ_RELEASE",
            "https://musicbrainz.org/ws/2/release"
        ),
        metadata={"description": "MusicBrainz release information"}
    )

    # Cover Art Archive
    coverart_archive: str = field(
        default_factory=lambda: os.getenv(
            "MEDIA_COVERART_ARCHIVE",
            "https://coverartarchive.org/release"
        ),
        metadata={"description": "Cover Art Archive for music releases"}
    )

    # OMDB (Open Movie Database) API
    omdb_api: str = field(
        default_factory=lambda: os.getenv(
            "MEDIA_OMDB_API",
            "https://www.omdbapi.com"
        ),
        metadata={"description": "OMDB movie/TV database API"}
    )

    # Gutendex (Project Gutenberg API)
    gutendex: str = field(
        default_factory=lambda: os.getenv(
            "MEDIA_GUTENDEX",
            "https://gutendex.com"
        ),
        metadata={"description": "Gutendex - Project Gutenberg API"}
    )


@dataclass
class LibraryOfCongressURLs:
    """Library of Congress specific service URLs."""

    # LC Base URL
    lc_base: str = field(
        default_factory=lambda: os.getenv(
            "LOC_BASE",
            "https://id.loc.gov"
        ),
        metadata={"description": "Library of Congress base URL"}
    )

    # LC Search interface
    lc_search: str = field(
        default_factory=lambda: os.getenv(
            "LOC_SEARCH",
            "https://id.loc.gov/search/"
        ),
        metadata={"description": "Library of Congress search interface"}
    )

    # LC BibFrame (Bibliographic Framework)
    lc_bibframe: str = field(
        default_factory=lambda: os.getenv(
            "LOC_BIBFRAME",
            "https://id.loc.gov/resources/works"
        ),
        metadata={"description": "Library of Congress BibFrame resources"}
    )

    # LC SRU (Search/Retrieve via URL)
    lc_sru: str = field(
        default_factory=lambda: os.getenv(
            "LOC_SRU",
            "https://lx2.loc.gov/sru/lcdb"
        ),
        metadata={"description": "Library of Congress SRU search service"}
    )


@dataclass
class CourtPortalURLs:
    """State and county court portal URLs."""

    # California courts
    alameda_court: str = field(
        default_factory=lambda: os.getenv(
            "COURT_ALAMEDA",
            "https://www.alamedacourts.org"
        ),
        metadata={"description": "Alameda County Courts"}
    )

    la_court: str = field(
        default_factory=lambda: os.getenv(
            "COURT_LA",
            "https://www.lacourt.org"
        ),
        metadata={"description": "Los Angeles County Courts"}
    )

    san_diego_court: str = field(
        default_factory=lambda: os.getenv(
            "COURT_SAN_DIEGO",
            "https://www.sdcourt.ca.gov"
        ),
        metadata={"description": "San Diego County Courts"}
    )

    san_bernardino_court: str = field(
        default_factory=lambda: os.getenv(
            "COURT_SAN_BERNARDINO",
            "https://www.sbcourts.org"
        ),
        metadata={"description": "San Bernardino County Courts"}
    )

    # New York courts
    new_york_court: str = field(
        default_factory=lambda: os.getenv(
            "COURT_NEW_YORK",
            "https://www.nycourts.gov"
        ),
        metadata={"description": "New York Court System"}
    )

    # Texas courts
    harris_county_court: str = field(
        default_factory=lambda: os.getenv(
            "COURT_HARRIS_COUNTY_TX",
            "https://www.harriscountytx.gov/courts"
        ),
        metadata={"description": "Harris County, Texas Courts"}
    )

    travis_county_court: str = field(
        default_factory=lambda: os.getenv(
            "COURT_TRAVIS_COUNTY_TX",
            "https://www.austintexas.gov/travis-county-courts"
        ),
        metadata={"description": "Travis County, Texas Courts (Austin)"}
    )

    # Florida courts
    miami_dade_court: str = field(
        default_factory=lambda: os.getenv(
            "COURT_MIAMI_DADE",
            "https://www.miamidadecourts.gov"
        ),
        metadata={"description": "Miami-Dade County Courts"}
    )

    hillsborough_court: str = field(
        default_factory=lambda: os.getenv(
            "COURT_HILLSBOROUGH",
            "https://www.hillsboroughcourts.org"
        ),
        metadata={"description": "Hillsborough County Courts"}
    )


@dataclass
class DefaultURLs:
    """Placeholder and default URLs."""

    # Default Open Graph image for social media sharing
    default_og_image: str = field(
        default_factory=lambda: os.getenv(
            "DEFAULT_OG_IMAGE",
            "https://library.example.com/default-og-image.jpg"
        ),
        metadata={"description": "Default Open Graph image for social sharing"}
    )

    # Default base URL for generic references
    base_url: str = field(
        default_factory=lambda: os.getenv(
            "DEFAULT_BASE_URL",
            "https://library.example.com"
        ),
        metadata={"description": "Default base URL for generic references"}
    )


class URLConfig:
    """
    Centralized URL configuration management.

    This class aggregates all URL categories and provides methods for accessing,
    validating, and managing URLs throughout the application.

    All URLs are loaded from environment variables with sensible defaults.
    """

    def __init__(self):
        """Initialize all URL categories."""
        self.internal = InternalURLs()
        self.external_libraries = ExternalLibraryURLs()
        self.book_media_services = BookMediaServiceURLs()
        self.library_of_congress = LibraryOfCongressURLs()
        self.court_portals = CourtPortalURLs()
        self.defaults = DefaultURLs()

    def get_category(self, category: URLCategory) -> object:
        """
        Get all URLs in a specific category.

        Args:
            category: The URLCategory to retrieve

        Returns:
            The dataclass instance for the requested category
        """
        category_map = {
            URLCategory.INTERNAL: self.internal,
            URLCategory.EXTERNAL_LIBRARIES: self.external_libraries,
            URLCategory.BOOK_MEDIA_SERVICES: self.book_media_services,
            URLCategory.LIBRARY_OF_CONGRESS: self.library_of_congress,
            URLCategory.COURT_PORTALS: self.court_portals,
            URLCategory.DEFAULTS: self.defaults,
        }
        return category_map.get(category)

    def get_all_urls(self) -> Dict[str, Dict[str, str]]:
        """
        Get all URLs organized by category.

        Returns:
            Dictionary mapping category names to dictionaries of URLs
        """
        all_urls = {}
        for category in URLCategory:
            category_obj = self.get_category(category)
            category_urls = {}
            for f in fields(category_obj):
                category_urls[f.name] = getattr(category_obj, f.name)
            all_urls[category.value] = category_urls
        return all_urls

    @staticmethod
    def _validate_url(url: str) -> bool:
        """
        Validate a URL format.

        Args:
            url: The URL to validate

        Returns:
            True if the URL is valid, False otherwise
        """
        try:
            result = urlparse(url)
            # Check that we have at least a scheme and netloc
            return all([result.scheme, result.netloc])
        except Exception as e:
            logger.warning("URL validation error for '%s': %s", url, e)
            return False

    def validate_all_urls(self) -> tuple[bool, List[str]]:
        """
        Validate all configured URLs.

        This method checks all URLs in all categories to ensure they are
        properly formatted. This should be called at application startup.

        Returns:
            Tuple of (is_valid, list_of_invalid_urls)
        """
        invalid_urls = []
        all_urls = self.get_all_urls()

        for category, urls in all_urls.items():
            for url_name, url_value in urls.items():
                if not self._validate_url(url_value):
                    invalid_urls.append(f"{category}.{url_name}: {url_value}")
                    logger.warning(
                        f"Invalid URL in {category}.{url_name}: {url_value}"
                    )

        is_valid = len(invalid_urls) == 0
        if is_valid:
            logger.info("All URLs validated successfully")
        else:
            logger.error("%s invalid URLs found", len(invalid_urls))

        return is_valid, invalid_urls

    def get_url(self, category: str, url_name: str) -> Optional[str]:
        """
        Get a specific URL by category and name.

        Args:
            category: The category name (matches URLCategory values)
            url_name: The specific URL name within the category

        Returns:
            The URL string, or None if not found
        """
        try:
            category_enum = URLCategory(category)
            category_obj = self.get_category(category_enum)
            return getattr(category_obj, url_name, None)
        except (ValueError, AttributeError) as e:
            logger.warning("Could not retrieve URL %s.%s: %s", category, url_name, e)
            return None

    def get_urls_by_pattern(self, pattern: str) -> Dict[str, str]:
        """
        Get all URLs matching a pattern (case-insensitive substring match).

        Args:
            pattern: Substring to match in URL names

        Returns:
            Dictionary of matching URL names and values
        """
        matching_urls = {}
        pattern_lower = pattern.lower()
        all_urls = self.get_all_urls()

        for category, urls in all_urls.items():
            for url_name, url_value in urls.items():
                if pattern_lower in url_name.lower() or pattern_lower in url_value.lower():
                    matching_urls[f"{category}.{url_name}"] = url_value

        return matching_urls

    def build_url(self, base_url: str, *path_parts) -> str:
        """
        Build a complete URL from a base URL and path parts.

        Args:
            base_url: The base URL to start with
            *path_parts: URL path segments to append

        Returns:
            The complete URL
        """
        result = base_url
        for part in path_parts:
            if part:
                result = urljoin(result, str(part).lstrip("/"))
        return result

    def print_config(self, mask_sensitive: bool = False) -> str:
        """
        Print all configured URLs in a readable format.

        Args:
            mask_sensitive: If True, masks sensitive URLs for logging

        Returns:
            Formatted string of all URLs
        """
        output = ["=" * 80]
        output.append("URL Configuration Report")
        output.append("=" * 80)

        all_urls = self.get_all_urls()

        for category, urls in all_urls.items():
            output.append(f"\n[{category.upper()}]")
            for url_name, url_value in urls.items():
                if mask_sensitive and any(
                    sensitive in url_name.lower()
                    for sensitive in ["api", "key", "secret"]
                ):
                    display_value = "***MASKED***"
                else:
                    display_value = url_value
                output.append(f"  {url_name}: {display_value}")

        output.append("\n" + "=" * 80)
        return "\n".join(output)


# Global instance for easy access
_config_instance = None


def get_url_config() -> URLConfig:
    """
    Get the global URLConfig instance (singleton pattern).

    Returns:
        The URLConfig instance
    """
    global _config_instance
    if _config_instance is None:
        _config_instance = URLConfig()
    return _config_instance


def init_url_config() -> tuple[bool, List[str]]:
    """
    Initialize URL configuration and validate all URLs.

    This should be called at application startup.

    Returns:
        Tuple of (is_valid, list_of_invalid_urls)
    """
    config = get_url_config()
    is_valid, invalid_urls = config.validate_all_urls()

    if is_valid:
        logger.info("URL configuration initialized successfully")
    else:
        logger.error(
            f"URL configuration initialization found {len(invalid_urls)} "
            "invalid URLs. Please check environment configuration."
        )

    return is_valid, invalid_urls


if __name__ == "__main__":
    # Example usage and testing
    config = get_url_config()
    print(config.print_config())

    # Validate all URLs
    is_valid, invalid = config.validate_all_urls()
    print(f"\nValidation Result: {'✓ Valid' if is_valid else '✗ Invalid'}")

    if invalid:
        print("\nInvalid URLs:")
        for url in invalid:
            print(f"  - {url}")

    # Example: Get specific URL
    print(f"\nFrontend URL: {config.internal.frontend_url}")

    # Example: Get URL by pattern
    print("\nLOC-related URLs:")
    loc_urls = config.get_urls_by_pattern("loc")
    for key, value in loc_urls.items():
        print(f"  {key}: {value}")
