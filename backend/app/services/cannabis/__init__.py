"""
Cannabis Service Package.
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


class _CannabisServiceMeta(type):
    _sub_services = None

    def __getattr__(cls, name):
        if cls._sub_services is None:
            cls._sub_services = [
                cls.strain, cls.inventory, cls.effects,
                cls.analytics, cls.age_verification,
            ]
        for sub in cls._sub_services:
            attr = getattr(sub, name, None)
            if attr is not None:
                return attr
        raise AttributeError(f"type object 'CannabisService' has no attribute '{name}'")


class CannabisService(metaclass=_CannabisServiceMeta):
    """Unified cannabis service facade."""

    strain = StrainService
    inventory = InventoryService
    effects = EffectsService
    analytics = AnalyticsService
    age_verification = AgeVerificationService
