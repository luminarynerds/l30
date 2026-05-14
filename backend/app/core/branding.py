# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Branding configuration for the library platform.

Centralizes all library-specific branding, contact info, and visual identity
so a fork can rebrand by editing one file (branding.json in the project root).

System identifiers (card prefixes, cache namespaces, etc.) live alongside
public-facing fields (name, email, colors) in a single config object.

Override priority:
  1. Environment variables (existing behavior, highest priority)
  2. branding.json file (new, for fork-friendly overrides)
  3. Defaults defined below (L30 values)
"""

import json
from functools import lru_cache
from pathlib import Path

from pydantic import model_validator
from pydantic_settings import BaseSettings


def _find_branding_json() -> dict:
    """Load branding.json overrides if the file exists."""
    candidates = [
        Path("/opt/l30/branding.json"),
        Path("/app/branding.json"),
        Path(__file__).resolve().parents[3] / "branding.json",
    ]
    for path in candidates:
        if path.is_file():
            with open(path) as f:
                data = json.load(f)
            return {k: v for k, v in data.items() if not k.startswith("_")}
    return {}


class BrandingSettings(BaseSettings):
    """
    Library branding and identity configuration.

    Fork? Copy branding.json.example to branding.json in the project root
    and edit to match your library. All fields are optional -- defaults
    match L30.
    """

    # --- Public-facing identity ---
    library_name: str = "l/30 Community Library"
    library_short_name: str = "l/30"
    domain: str = "https://l30.org"

    # Contact info
    contact_email: str = "howdy@l30.org"
    privacy_email: str = "privacy@l30.org"
    indie_email: str = "indie@l30.org"
    giving_email: str = "giving@l30.org"
    events_email: str = "events@l30.org"
    print_email: str = "print@l30.org"
    makerspace_email: str = "makerspace@l30.org"
    phone: str = "(555) 123-4567"
    address_line1: str = "123 Main Street"
    address_line2: str = "Somewhere Up North"
    city: str = "Somewhere Up North"
    state: str = "ON"
    zip_code: str = "L1R 1R3"
    country: str = "Canada"
    fax: str = ""

    # Legal / institutional
    legal_name: str = ""
    tax_id: str = ""
    state_library_id: str = ""
    governance_type: str = "municipal"
    fiscal_year_start_month: int = 1
    timezone: str = "America/Toronto"

    # Visual identity
    primary_color: str = "#E89B44"
    accent_color: str = "#8B5E5E"

    # Demo / instance flags
    is_demo: bool = False

    # Social presence (fediverse / Bluesky). Empty string hides the link in the UI.
    bluesky_url: str = ""
    mastodon_url: str = ""

    # Seasonal callout (e.g. Summer Reading Challenge). False = hide block on landing.
    seasonal_callout_active: bool = False

    # --- Product naming ---
    PRODUCT_NAME: str = "Library 2030"
    PRODUCT_SLUG: str = "library-2030"
    PRODUCT_FULL_NAME: str = "Library 2030 System"
    PRODUCT_TAGLINE: str = "Your library, reimagined"

    # Organization (for multi-tenant deployments)
    ORG_NAME: str = "Library 2030"
    ORG_SLUG: str = "l30"

    # URLs and identifiers
    PRODUCT_URL: str = "https://l30.org"
    SUPPORT_EMAIL: str = "hello@l30.org"
    DOCS_URL: str = "https://l30.org/docs"

    # API metadata
    API_TITLE: str = "Library 2030 API"
    API_DESCRIPTION: str = "Next-generation library platform"
    API_VERSION: str = "1.0.0"

    # System identifiers (used in card numbers, MARC records, cache keys, metrics)
    CARD_PREFIX: str = "L30"
    TEMP_CARD_PREFIX: str = "TMP"
    MARC_PREFIX: str = "L30"
    CACHE_NAMESPACE: str = "l30"
    METRICS_PREFIX: str = "l30"
    USER_AGENT: str = "Library-2030/1.0"

    @model_validator(mode="before")
    @classmethod
    def apply_json_overrides(cls, values):
        """Merge branding.json values under env vars (env wins)."""
        json_data = _find_branding_json()
        if json_data:
            for key, val in json_data.items():
                if key not in values or values[key] is None:
                    values[key] = val
        return values

    class Config:
        env_prefix = ""
        case_sensitive = False


@lru_cache
def get_branding() -> BrandingSettings:
    """Get cached branding settings."""
    return BrandingSettings()


# Singleton instance for convenient imports
branding = get_branding()
