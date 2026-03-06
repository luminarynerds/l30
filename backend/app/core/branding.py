"""
Branding configuration for Little Schitt Creek Library.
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
    PRODUCT_NAME: str = "Little Schitt Creek Library"
    PRODUCT_SLUG: str = "little-schitt-creek-library"
    PRODUCT_FULL_NAME: str = "Little Schitt Creek Library System"
    PRODUCT_TAGLINE: str = "Community Library Management Made Simple"

    # Organization (for multi-tenant deployments)
    ORG_NAME: str = "Little Schitt Creek Library"
    ORG_SLUG: str = "lsc"

    # URLs and identifiers
    PRODUCT_URL: str = "https://littleschitt.com"
    SUPPORT_EMAIL: str = "admin@littleschitt.com"
    DOCS_URL: str = "https://littleschitt.com/docs"

    # API metadata
    API_TITLE: str = "Little Schitt Creek Library API"
    API_DESCRIPTION: str = "Community library management system"
    API_VERSION: str = "1.0.0"

    # System identifiers (used in card numbers, MARC records, cache keys, metrics)
    CARD_PREFIX: str = "LSC"
    MARC_PREFIX: str = "LSC"
    CACHE_NAMESPACE: str = "lsc"
    METRICS_PREFIX: str = "lsc"
    USER_AGENT: str = "LSC-Library-System/1.0"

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
