"""
DEPRECATED: Cannabis Strain Service - Compatibility Layer

This module is maintained for backward compatibility only.
All functionality has been refactored into modular services.

NEW IMPORTS:
    from app.services.cannabis import CannabisService
    from app.services.cannabis import StrainService, InventoryService, EffectsService, AnalyticsService, AgeVerificationService

MIGRATION GUIDE:
- Age verification: CannabisStrainService.verify_age -> CannabisService.age_verification.verify_age
- Strain CRUD: CannabisStrainService.get_strain -> CannabisService.strain.get_strain
- Reviews: CannabisStrainService.create_review -> CannabisService.effects.create_review
- Journal: CannabisStrainService.create_journal_entry -> CannabisService.inventory.create_journal_entry
- Analytics: CannabisStrainService.record_strain_view -> CannabisService.analytics.record_strain_view
"""

from datetime import date, datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy.ext.asyncio import AsyncSession

from .cannabis import (
    AgeVerificationService,
    AnalyticsService,
    EffectsService,
    InventoryService,
    StrainService,
    generate_slug,
)
from .cannabis.strain_service import generate_slug as _generate_slug
from ..models.cannabis_strain import CannabisStrain, ReviewStatus, TerpeneEducation
from ..models.user import User

__all__ = [
    "CannabisStrainService",
    "generate_slug",
]


class CannabisStrainService:
    """
    DEPRECATED: Unified cannabis strain service.

    This class provides a backward-compatible interface that delegates to
    the modular services. All new code should use the modular services directly.

    Example:
        # Old way (deprecated)
        strain = await CannabisStrainService.get_strain(db, strain_id)

        # New way (preferred)
        strain = await CannabisService.strain.get_strain(db, strain_id)
    """

    # =========================================================================
    # AGE VERIFICATION (delegated to AgeVerificationService)
    # =========================================================================

    @staticmethod
    async def verify_age(
        db: AsyncSession,
        user_id: int,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        terms_version: str = "1.0",
    ):
        """Delegate to AgeVerificationService."""
        return await AgeVerificationService.verify_age(
            db, user_id, ip_address, user_agent, terms_version
        )

    @staticmethod
    async def check_age_verification(db: AsyncSession, user_id: int):
        """Delegate to AgeVerificationService."""
        return await AgeVerificationService.check_age_verification(db, user_id)

    @staticmethod
    async def revoke_age_verification(db: AsyncSession, user_id: int) -> bool:
        """Delegate to AgeVerificationService."""
        return await AgeVerificationService.revoke_age_verification(db, user_id)

    # =========================================================================
    # STRAIN CRUD (delegated to StrainService)
    # =========================================================================

    @staticmethod
    async def create_strain(db: AsyncSession, data: Dict[str, Any], created_by: User):
        """Delegate to StrainService."""
        return await StrainService.create_strain(db, data, created_by)

    @staticmethod
    async def get_strain(
        db: AsyncSession, strain_id: int, load_relationships: bool = True
    ):
        """Delegate to StrainService."""
        return await StrainService.get_strain(db, strain_id, load_relationships)

    @staticmethod
    async def get_strain_by_slug(
        db: AsyncSession, slug: str, load_relationships: bool = True
    ):
        """Delegate to StrainService."""
        return await StrainService.get_strain_by_slug(db, slug, load_relationships)

    @staticmethod
    async def search_strains(
        db: AsyncSession,
        query_text: Optional[str] = None,
        strain_types: Optional[List[str]] = None,
        thc_min: Optional[float] = None,
        thc_max: Optional[float] = None,
        cbd_min: Optional[float] = None,
        cbd_max: Optional[float] = None,
        effects: Optional[List[str]] = None,
        medical_uses: Optional[List[str]] = None,
        flavors: Optional[List[str]] = None,
        terpenes: Optional[List[str]] = None,
        grow_difficulty: Optional[str] = None,
        sort_by: str = "name",
        sort_order: str = "asc",
        page: int = 1,
        per_page: int = 20,
    ):
        """Delegate to StrainService."""
        return await StrainService.search_strains(
            db,
            query_text,
            strain_types,
            thc_min,
            thc_max,
            cbd_min,
            cbd_max,
            effects,
            medical_uses,
            flavors,
            terpenes,
            grow_difficulty,
            sort_by,
            sort_order,
            page,
            per_page,
        )

    @staticmethod
    async def update_strain(
        db: AsyncSession,
        strain_id: int,
        data: Dict[str, Any],
    ):
        """Delegate to StrainService."""
        return await StrainService.update_strain(db, strain_id, data)

    @staticmethod
    async def verify_strain(db: AsyncSession, strain_id: int, verified_by: User):
        """Delegate to StrainService."""
        return await StrainService.verify_strain(db, strain_id, verified_by)

    @staticmethod
    async def delete_strain(db: AsyncSession, strain_id: int) -> bool:
        """Delegate to StrainService."""
        return await StrainService.delete_strain(db, strain_id)

    @staticmethod
    async def get_similar_strains(
        db: AsyncSession,
        strain_id: int,
        limit: int = 5,
    ):
        """Delegate to StrainService."""
        return await StrainService.get_similar_strains(db, strain_id, limit)

    @staticmethod
    async def get_strain_lineage(
        db: AsyncSession,
        strain_id: int,
        depth: int = 3,
    ):
        """Delegate to StrainService."""
        return await StrainService.get_strain_lineage(db, strain_id, depth)

    # =========================================================================
    # TERPENE MANAGEMENT (delegated to StrainService)
    # =========================================================================

    @staticmethod
    async def add_terpene_profile(db: AsyncSession, strain_id: int, data: Dict[str, Any]):
        """Delegate to StrainService."""
        return await StrainService.add_terpene_profile(db, strain_id, data)

    @staticmethod
    async def get_terpene_education(
        db: AsyncSession, terpene_name: Optional[str] = None
    ) -> List[TerpeneEducation]:
        """Delegate to StrainService."""
        return await StrainService.get_terpene_education(db, terpene_name)

    @staticmethod
    async def get_strains_by_terpene(
        db: AsyncSession,
        terpene_name: str,
        page: int = 1,
        per_page: int = 20,
    ):
        """Delegate to StrainService."""
        return await StrainService.get_strains_by_terpene(db, terpene_name, page, per_page)

    # =========================================================================
    # REVIEWS (delegated to EffectsService)
    # =========================================================================

    @staticmethod
    async def create_review(db: AsyncSession, user_id: int, data: Dict[str, Any]):
        """Delegate to EffectsService."""
        return await EffectsService.create_review(db, user_id, data)

    @staticmethod
    async def get_review(db: AsyncSession, review_id: int):
        """Delegate to EffectsService."""
        return await EffectsService.get_review(db, review_id)

    @staticmethod
    async def get_strain_reviews(
        db: AsyncSession,
        strain_id: int,
        status: Optional[ReviewStatus] = ReviewStatus.APPROVED,
        page: int = 1,
        per_page: int = 20,
    ):
        """Delegate to EffectsService."""
        return await EffectsService.get_strain_reviews(db, strain_id, status, page, per_page)

    @staticmethod
    async def get_user_reviews(
        db: AsyncSession,
        user_id: int,
        page: int = 1,
        per_page: int = 20,
    ):
        """Delegate to EffectsService."""
        return await EffectsService.get_user_reviews(db, user_id, page, per_page)

    @staticmethod
    async def update_review(
        db: AsyncSession,
        review_id: int,
        user_id: int,
        data: Dict[str, Any],
    ):
        """Delegate to EffectsService."""
        return await EffectsService.update_review(db, review_id, user_id, data)

    @staticmethod
    async def moderate_review(
        db: AsyncSession,
        review_id: int,
        moderator_id: int,
        action: ReviewStatus,
        rejection_reason: Optional[str] = None,
        moderation_notes: Optional[str] = None,
    ):
        """Delegate to EffectsService."""
        return await EffectsService.moderate_review(
            db, review_id, moderator_id, action, rejection_reason, moderation_notes
        )

    @staticmethod
    async def soft_delete_review(
        db: AsyncSession,
        review_id: int,
        user_id: int,
        deletion_reason: Optional[str] = None,
    ) -> bool:
        """Delegate to EffectsService."""
        return await EffectsService.soft_delete_review(db, review_id, user_id, deletion_reason)

    @staticmethod
    async def vote_review_helpful(
        db: AsyncSession,
        review_id: int,
        user_id: int,
    ) -> bool:
        """Delegate to EffectsService."""
        return await EffectsService.vote_review_helpful(db, review_id, user_id)

    @staticmethod
    async def _update_strain_rating(db: AsyncSession, strain_id: int):
        """Delegate to EffectsService."""
        return await EffectsService._update_strain_rating(db, strain_id)

    # =========================================================================
    # JOURNAL AND PERSONAL TRACKING (delegated to InventoryService)
    # =========================================================================

    @staticmethod
    async def create_journal_entry(db: AsyncSession, user_id: int, data: Dict[str, Any]):
        """Delegate to InventoryService."""
        return await InventoryService.create_journal_entry(db, user_id, data)

    @staticmethod
    async def get_journal_entry(db: AsyncSession, entry_id: int, user_id: int):
        """Delegate to InventoryService."""
        return await InventoryService.get_journal_entry(db, entry_id, user_id)

    @staticmethod
    async def get_user_journal_entries(
        db: AsyncSession,
        user_id: int,
        strain_id: Optional[int] = None,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
        page: int = 1,
        per_page: int = 20,
    ):
        """Delegate to InventoryService."""
        return await InventoryService.get_user_journal_entries(
            db, user_id, strain_id, start_date, end_date, page, per_page
        )

    @staticmethod
    async def update_journal_entry(
        db: AsyncSession,
        entry_id: int,
        user_id: int,
        data: Dict[str, Any],
    ):
        """Delegate to InventoryService."""
        return await InventoryService.update_journal_entry(db, entry_id, user_id, data)

    @staticmethod
    async def delete_journal_entry(db: AsyncSession, entry_id: int, user_id: int) -> bool:
        """Delegate to InventoryService."""
        return await InventoryService.delete_journal_entry(db, entry_id, user_id)

    @staticmethod
    async def log_consumption(db: AsyncSession, user_id: int, data: Dict[str, Any]):
        """Delegate to InventoryService."""
        return await InventoryService.log_consumption(db, user_id, data)

    @staticmethod
    async def get_consumption_logs(
        db: AsyncSession,
        user_id: int,
        page: int = 1,
        per_page: int = 50,
    ):
        """Delegate to InventoryService."""
        return await InventoryService.get_consumption_logs(db, user_id, page, per_page)

    @staticmethod
    async def delete_all_consumption_logs(db: AsyncSession, user_id: int) -> int:
        """Delegate to InventoryService."""
        return await InventoryService.delete_all_consumption_logs(db, user_id)

    # =========================================================================
    # STRAIN LISTS (delegated to InventoryService)
    # =========================================================================

    @staticmethod
    async def create_strain_list(db: AsyncSession, user_id: int, data: Dict[str, Any]):
        """Delegate to InventoryService."""
        return await InventoryService.create_strain_list(db, user_id, data)

    @staticmethod
    async def update_strain_list(
        db: AsyncSession,
        list_id: int,
        user_id: int,
        data: Dict[str, Any],
        privacy_audit_logger: Optional[Any] = None,
    ):
        """Delegate to InventoryService."""
        return await InventoryService.update_strain_list(
            db, list_id, user_id, data, privacy_audit_logger
        )

    @staticmethod
    async def get_user_strain_lists(db: AsyncSession, user_id: int):
        """Delegate to InventoryService."""
        return await InventoryService.get_user_strain_lists(db, user_id)

    @staticmethod
    async def get_strain_list(db: AsyncSession, list_id: int, user_id: Optional[int] = None):
        """Delegate to InventoryService."""
        return await InventoryService.get_strain_list(db, list_id, user_id)

    @staticmethod
    async def add_strain_to_list(
        db: AsyncSession,
        list_id: int,
        user_id: int,
        strain_id: int,
        notes: Optional[str] = None,
    ):
        """Delegate to InventoryService."""
        return await InventoryService.add_strain_to_list(db, list_id, user_id, strain_id, notes)

    @staticmethod
    async def remove_strain_from_list(
        db: AsyncSession,
        list_id: int,
        user_id: int,
        strain_id: int,
    ) -> bool:
        """Delegate to InventoryService."""
        return await InventoryService.remove_strain_from_list(db, list_id, user_id, strain_id)

    # =========================================================================
    # TOLERANCE AND PREFERENCES (delegated to InventoryService)
    # =========================================================================

    @staticmethod
    async def update_tolerance_preferences(
        db: AsyncSession,
        user_id: int,
        data: Dict[str, Any],
    ):
        """Delegate to InventoryService."""
        return await InventoryService.update_tolerance_preferences(db, user_id, data)

    @staticmethod
    async def get_tolerance_preferences(db: AsyncSession, user_id: int):
        """Delegate to InventoryService."""
        return await InventoryService.get_tolerance_preferences(db, user_id)

    # =========================================================================
    # EDUCATIONAL CONTENT (delegated to AnalyticsService)
    # =========================================================================

    @staticmethod
    async def create_education_resource(db: AsyncSession, data: Dict[str, Any], created_by: User):
        """Delegate to AnalyticsService."""
        return await AnalyticsService.create_education_resource(db, data, created_by)

    @staticmethod
    async def get_education_resources(
        db: AsyncSession,
        topic: Optional[str] = None,
        resource_type: Optional[str] = None,
        age_verification_required: Optional[bool] = None,
        is_youth_appropriate: Optional[bool] = None,
        is_published: bool = True,
        page: int = 1,
        per_page: int = 20,
    ):
        """Delegate to AnalyticsService."""
        return await AnalyticsService.get_education_resources(
            db,
            topic,
            resource_type,
            age_verification_required,
            is_youth_appropriate,
            is_published,
            page,
            per_page,
        )

    @staticmethod
    async def get_education_resource(
        db: AsyncSession,
        resource_id: Optional[int] = None,
        slug: Optional[str] = None,
    ):
        """Delegate to AnalyticsService."""
        return await AnalyticsService.get_education_resource(db, resource_id, slug)

    @staticmethod
    async def increment_resource_view(db: AsyncSession, resource_id: int):
        """Delegate to AnalyticsService."""
        return await AnalyticsService.increment_resource_view(db, resource_id)

    # =========================================================================
    # MEDICAL CONDITIONS (delegated to AnalyticsService)
    # =========================================================================

    @staticmethod
    async def get_medical_conditions(db: AsyncSession):
        """Delegate to AnalyticsService."""
        return await AnalyticsService.get_medical_conditions(db)

    @staticmethod
    async def get_medical_condition(db: AsyncSession, condition_id: int):
        """Delegate to AnalyticsService."""
        return await AnalyticsService.get_medical_condition(db, condition_id)

    @staticmethod
    async def get_strains_for_condition(
        db: AsyncSession,
        condition_id: int,
        page: int = 1,
        per_page: int = 20,
    ):
        """Delegate to AnalyticsService."""
        return await AnalyticsService.get_strains_for_condition(db, condition_id, page, per_page)

    # =========================================================================
    # DISCUSSIONS (delegated to EffectsService)
    # =========================================================================

    @staticmethod
    async def create_discussion_thread(db: AsyncSession, user_id: int, data: Dict[str, Any]):
        """Delegate to EffectsService."""
        return await EffectsService.create_discussion_thread(db, user_id, data)

    @staticmethod
    async def get_discussion_threads(
        db: AsyncSession,
        category: Optional[str] = None,
        status: Optional[ReviewStatus] = ReviewStatus.APPROVED,
        page: int = 1,
        per_page: int = 20,
    ):
        """Delegate to EffectsService."""
        return await EffectsService.get_discussion_threads(db, category, status, page, per_page)

    @staticmethod
    async def get_discussion_thread(
        db: AsyncSession,
        thread_id: int,
        include_replies: bool = True,
    ):
        """Delegate to EffectsService."""
        return await EffectsService.get_discussion_thread(db, thread_id, include_replies)

    @staticmethod
    async def create_discussion_reply(
        db: AsyncSession,
        thread_id: int,
        user_id: int,
        data: Dict[str, Any],
    ):
        """Delegate to EffectsService."""
        return await EffectsService.create_discussion_reply(db, thread_id, user_id, data)

    # =========================================================================
    # Q&A (delegated to EffectsService)
    # =========================================================================

    @staticmethod
    async def create_question(db: AsyncSession, user_id: int, data: Dict[str, Any]):
        """Delegate to EffectsService."""
        return await EffectsService.create_question(db, user_id, data)

    @staticmethod
    async def answer_question(
        db: AsyncSession,
        question_id: int,
        staff_user_id: int,
        answer: str,
        is_published: bool = False,
    ):
        """Delegate to EffectsService."""
        return await EffectsService.answer_question(
            db, question_id, staff_user_id, answer, is_published
        )

    @staticmethod
    async def get_published_qa(db: AsyncSession, page: int = 1, per_page: int = 20):
        """Delegate to EffectsService."""
        return await EffectsService.get_published_qa(db, page, per_page)

    # =========================================================================
    # EVENTS (delegated to AnalyticsService)
    # =========================================================================

    @staticmethod
    async def create_event(db: AsyncSession, data: Dict[str, Any], created_by: User):
        """Delegate to AnalyticsService."""
        return await AnalyticsService.create_event(db, data, created_by)

    @staticmethod
    async def get_upcoming_events(
        db: AsyncSession,
        event_type: Optional[str] = None,
        page: int = 1,
        per_page: int = 20,
    ):
        """Delegate to AnalyticsService."""
        return await AnalyticsService.get_upcoming_events(db, event_type, page, per_page)

    @staticmethod
    async def register_for_event(db: AsyncSession, event_id: int, user_id: int):
        """Delegate to AnalyticsService."""
        return await AnalyticsService.register_for_event(db, event_id, user_id)

    # =========================================================================
    # MODERATION (delegated to EffectsService)
    # =========================================================================

    @staticmethod
    async def get_moderation_queue(
        db: AsyncSession,
        content_type: Optional[str] = None,
        status: ReviewStatus = ReviewStatus.PENDING,
        page: int = 1,
        per_page: int = 50,
    ):
        """Delegate to EffectsService."""
        return await EffectsService.get_moderation_queue(db, content_type, status, page, per_page)

    @staticmethod
    async def report_content(
        db: AsyncSession,
        reporter_id: int,
        content_type: str,
        content_id: int,
        reason: str,
        description: Optional[str] = None,
    ):
        """Delegate to EffectsService."""
        return await EffectsService.report_content(
            db, reporter_id, content_type, content_id, reason, description
        )

    # =========================================================================
    # ANALYTICS (delegated to AnalyticsService)
    # =========================================================================

    @staticmethod
    async def record_strain_view(db: AsyncSession, strain_id: int):
        """Delegate to AnalyticsService."""
        return await AnalyticsService.record_strain_view(db, strain_id)

    @staticmethod
    async def record_search(db: AsyncSession, search_type: str, search_value: str):
        """Delegate to AnalyticsService."""
        return await AnalyticsService.record_search(db, search_type, search_value)

    @staticmethod
    async def get_popular_strains(db: AsyncSession, days: int = 30, limit: int = 10):
        """Delegate to AnalyticsService."""
        return await AnalyticsService.get_popular_strains(db, days, limit)

    # =========================================================================
    # EXTERNAL RESOURCES (delegated to AnalyticsService)
    # =========================================================================

    @staticmethod
    async def get_dispensary_links(db: AsyncSession, strain_id: int):
        """Delegate to AnalyticsService."""
        return await AnalyticsService.get_dispensary_links(db, strain_id)

    @staticmethod
    async def get_partner_resources(db: AsyncSession, partner_type: Optional[str] = None):
        """Delegate to AnalyticsService."""
        return await AnalyticsService.get_partner_resources(db, partner_type)

    @staticmethod
    async def get_research_references(
        db: AsyncSession,
        topic: Optional[str] = None,
        condition: Optional[str] = None,
        page: int = 1,
        per_page: int = 20,
    ):
        """Delegate to AnalyticsService."""
        return await AnalyticsService.get_research_references(
            db, topic, condition, page, per_page
        )

    # =========================================================================
    # STAFF TRAINING (delegated to AnalyticsService)
    # =========================================================================

    @staticmethod
    async def get_staff_training_resources(db: AsyncSession, category: Optional[str] = None):
        """Delegate to AnalyticsService."""
        return await AnalyticsService.get_staff_training_resources(db, category)

    @staticmethod
    async def get_drug_interactions(db: AsyncSession, drug_name: Optional[str] = None):
        """Delegate to AnalyticsService."""
        return await AnalyticsService.get_drug_interactions(db, drug_name)
