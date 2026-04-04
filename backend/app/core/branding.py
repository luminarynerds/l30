"""
Branding configuration for Library 2030.
Allows libraries to rebrand via environment variables without code changes.
"""

from functools import lru_cache

from pydantic_settings import BaseSettings


class BrandingSettings(BaseSettings):
    """
    Product branding configuration.
    Override via environment variables for custom deployments.
    """

    # Product naming
    PRODUCT_NAME: str = "Library 2030"
    PRODUCT_SLUG: str = "library-2030"
    PRODUCT_FULL_NAME: str = "Library 2030 System"
    PRODUCT_TAGLINE: str = "Your library, reimagined"

    # Organization (for multi-tenant deployments)
    ORG_NAME: str = "Library 2030"
    ORG_SLUG: str = "l30"

    # URLs and identifiers
    PRODUCT_URL: str = "https://library2030.org"
    SUPPORT_EMAIL: str = "hello@library2030.org"
    DOCS_URL: str = "https://library2030.org/docs"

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

    class Config:
        env_prefix = ""
        case_sensitive = False


@lru_cache
def get_branding() -> BrandingSettings:
    """
    Get cached branding settings.
    Call this function to access branding configuration.
    """
    return BrandingSettings()


# Singleton instance for convenient imports
branding = get_branding()
