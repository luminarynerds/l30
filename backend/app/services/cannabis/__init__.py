"""
Cannabis Service Package.

This package provides a modular service layer for cannabis strain management,
including CRUD operations, inventory tracking, effects and reviews, analytics,
age verification, and educational resources.

Modules:
- strain_service: Core strain CRUD and lineage operations
- inventory_service: Personal strain lists, journals, and consumption tracking
- effects_service: Reviews, discussions, Q&A, and content moderation
- analytics_service: Analytics, events, education resources, and external links
- age_verification_service: Age verification for restricted content

Usage:
    from app.services.cannabis import CannabisService

    # Access specific service components
    strain = await CannabisService.strain.get_strain(db, strain_id)
    reviews = await CannabisService.effects.get_strain_reviews(db, strain_id)
    events = await CannabisService.analytics.get_upcoming_events(db)
"""

from .age_verification_service import AgeVerificationService
from .analytics_service import AnalyticsService
from .effects_service import EffectsService
from .inventory_service import InventoryService
from .strain_service import StrainService, generate_slug

__all__ = [
    "CannabisService",
    "StrainService",
    "InventoryService",
    "EffectsService",
    "AnalyticsService",
    "AgeVerificationService",
    "generate_slug",
]


class CannabisService:
    """
    Unified cannabis service facade providing access to all cannabis-related operations.

    This class provides a convenient interface to all cannabis service modules:
    - strain: Strain CRUD and lineage operations
    - inventory: Personal tracking and list management
    - effects: Reviews, discussions, and content
    - analytics: Analytics, events, and external resources
    - age_verification: Age verification
    """

    strain = StrainService
    inventory = InventoryService
    effects = EffectsService
    analytics = AnalyticsService
    age_verification = AgeVerificationService
