"""
Cannabis Analytics and Educational Resources Service.

This service handles strain analytics, educational content, medical conditions,
events, external resources, and staff training materials.
"""

import logging
from datetime import date, datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import and_, func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ...models.cannabis_strain import (
    AnonymizedUsageStats,
    CannabisEducationResource,
    CannabisEvent,
    CannabisEventRegistration,
    CannabisStrain,
    DispensaryStrainLink,
    DrugInteractionWarning,
    MedicalConditionResource,
    PartnerResource,
    PopularStrainReport,
    ResearchReference,
    StaffTrainingResource,
)

logger = logging.getLogger(__name__)


class AnalyticsService:
    """Service for cannabis analytics, education, and external resources."""

    # =========================================================================
    # EDUCATIONAL CONTENT
    # =========================================================================

    @staticmethod
    async def create_education_resource(
        db: AsyncSession,
        data: Dict[str, Any],
        created_by: Any,
    ) -> CannabisEducationResource:
        """Create educational content."""
        from .strain_service import generate_slug

        slug = generate_slug(data["title"])

        # Ensure unique slug
        base_slug = slug
        counter = 1
        while True:
            result = await db.execute(
                select(CannabisEducationResource).where(
                    CannabisEducationResource.slug == slug
                )
            )
            if not result.scalar_one_or_none():
                break
            slug = f"{base_slug}-{counter}"
            counter += 1

        resource = CannabisEducationResource(
            **data,
            slug=slug,
            created_by_id=created_by.id,
        )
        db.add(resource)
        await db.commit()
        await db.refresh(resource)

        logger.info(f"Education resource created: {resource.title}")
        return resource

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
    ) -> Tuple[List[CannabisEducationResource], int]:
        """Get educational resources with filters."""
        query = select(CannabisEducationResource)

        if is_published:
            query = query.where(CannabisEducationResource.is_published == True)
        if topic:
            query = query.where(CannabisEducationResource.topic == topic)
        if resource_type:
            query = query.where(CannabisEducationResource.resource_type == resource_type)
        if age_verification_required is not None:
            query = query.where(
                CannabisEducationResource.age_verification_required == age_verification_required
            )
        if is_youth_appropriate is not None:
            query = query.where(
                CannabisEducationResource.is_youth_appropriate == is_youth_appropriate
            )

        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        query = query.order_by(
            CannabisEducationResource.is_featured.desc(),
            CannabisEducationResource.created_at.desc(),
        )
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        return result.scalars().all(), total

    @staticmethod
    async def get_education_resource(
        db: AsyncSession,
        resource_id: Optional[int] = None,
        slug: Optional[str] = None,
    ) -> Optional[CannabisEducationResource]:
        """Get an educational resource by ID or slug."""
        if resource_id:
            query = select(CannabisEducationResource).where(
                CannabisEducationResource.id == resource_id
            )
        elif slug:
            query = select(CannabisEducationResource).where(
                CannabisEducationResource.slug == slug
            )
        else:
            return None

        result = await db.execute(query)
        return result.scalar_one_or_none()

    @staticmethod
    async def increment_resource_view(
        db: AsyncSession,
        resource_id: int,
    ):
        """Increment view count for a resource."""
        await db.execute(
            update(CannabisEducationResource)
            .where(CannabisEducationResource.id == resource_id)
            .values(view_count=CannabisEducationResource.view_count + 1)
        )
        await db.commit()

    # =========================================================================
    # MEDICAL CONDITIONS
    # =========================================================================

    @staticmethod
    async def get_medical_conditions(
        db: AsyncSession,
    ) -> List[MedicalConditionResource]:
        """Get all medical condition resources."""
        result = await db.execute(
            select(MedicalConditionResource)
            .where(MedicalConditionResource.is_published == True)
            .order_by(MedicalConditionResource.condition_name)
        )
        return result.scalars().all()

    @staticmethod
    async def get_medical_condition(
        db: AsyncSession,
        condition_id: int,
    ) -> Optional[MedicalConditionResource]:
        """Get a medical condition resource."""
        result = await db.execute(
            select(MedicalConditionResource).where(
                MedicalConditionResource.id == condition_id
            )
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def get_strains_for_condition(
        db: AsyncSession,
        condition_id: int,
        page: int = 1,
        per_page: int = 20,
    ) -> Tuple[List[CannabisStrain], int]:
        """Get suggested strains for a medical condition."""
        condition = await AnalyticsService.get_medical_condition(db, condition_id)
        if not condition:
            return [], 0

        # Find strains matching suggested effects and strain types
        query = select(CannabisStrain).where(CannabisStrain.is_published == True)

        # Filter by suggested strain types
        if condition.suggested_strain_types:
            query = query.where(
                CannabisStrain.strain_type.in_(condition.suggested_strain_types)
            )

        # Filter by helpful effects
        if condition.potentially_helpful_effects:
            for effect in condition.potentially_helpful_effects[:3]:  # Limit to top 3
                query = query.where(CannabisStrain.effects.contains([effect]))

        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        query = query.order_by(CannabisStrain.average_rating.desc().nullslast())
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        return result.scalars().all(), total

    # =========================================================================
    # EVENTS
    # =========================================================================

    @staticmethod
    async def create_event(
        db: AsyncSession,
        data: Dict[str, Any],
        created_by: Any,
    ) -> CannabisEvent:
        """Create a cannabis education event."""
        event = CannabisEvent(**data, created_by_id=created_by.id)
        db.add(event)
        await db.commit()
        await db.refresh(event)

        logger.info(f"Cannabis event created: {event.title}")
        return event

    @staticmethod
    async def get_upcoming_events(
        db: AsyncSession,
        event_type: Optional[str] = None,
        page: int = 1,
        per_page: int = 20,
    ) -> Tuple[List[CannabisEvent], int]:
        """Get upcoming events."""
        now = datetime.now(timezone.utc)
        query = select(CannabisEvent).where(
            and_(
                CannabisEvent.is_published == True,
                CannabisEvent.is_cancelled == False,
                CannabisEvent.start_time > now,
            )
        )

        if event_type:
            query = query.where(CannabisEvent.event_type == event_type)

        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        query = query.order_by(CannabisEvent.start_time.asc())
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        return result.scalars().all(), total

    @staticmethod
    async def register_for_event(
        db: AsyncSession,
        event_id: int,
        user_id: int,
    ) -> Optional[CannabisEventRegistration]:
        """Register for an event."""
        # Check if event exists and has capacity
        result = await db.execute(
            select(CannabisEvent).where(CannabisEvent.id == event_id)
        )
        event = result.scalar_one_or_none()

        if not event or event.is_cancelled:
            return None

        # Check existing registration
        existing = await db.execute(
            select(CannabisEventRegistration).where(
                and_(
                    CannabisEventRegistration.event_id == event_id,
                    CannabisEventRegistration.user_id == user_id,
                )
            )
        )
        if existing.scalar_one_or_none():
            return None

        # Check capacity
        if event.max_attendees:
            count_result = await db.execute(
                select(func.count(CannabisEventRegistration.id)).where(
                    and_(
                        CannabisEventRegistration.event_id == event_id,
                        CannabisEventRegistration.cancelled_at.is_(None),
                    )
                )
            )
            current_count = count_result.scalar()
            if current_count >= event.max_attendees:
                return None

        registration = CannabisEventRegistration(
            event_id=event_id,
            user_id=user_id,
        )
        db.add(registration)
        await db.commit()
        await db.refresh(registration)
        return registration

    # =========================================================================
    # ANALYTICS (ANONYMIZED)
    # =========================================================================

    @staticmethod
    async def record_strain_view(
        db: AsyncSession,
        strain_id: int,
    ):
        """Record an anonymized strain view."""
        today = date.today()

        # Try to update existing record
        result = await db.execute(
            update(AnonymizedUsageStats)
            .where(
                and_(
                    AnonymizedUsageStats.stat_date == today,
                    AnonymizedUsageStats.stat_type == "strain_view",
                    AnonymizedUsageStats.strain_id == strain_id,
                )
            )
            .values(count=AnonymizedUsageStats.count + 1)
            .returning(AnonymizedUsageStats.id)
        )

        if not result.scalar_one_or_none():
            # Create new record
            stat = AnonymizedUsageStats(
                stat_date=today,
                stat_type="strain_view",
                strain_id=strain_id,
                count=1,
            )
            db.add(stat)

        await db.commit()

    @staticmethod
    async def record_search(
        db: AsyncSession,
        search_type: str,
        search_value: str,
    ):
        """Record an anonymized search."""
        today = date.today()

        kwargs = {
            "stat_date": today,
            "stat_type": f"{search_type}_search",
        }

        if search_type == "effect":
            kwargs["effect_searched"] = search_value
        elif search_type == "condition":
            kwargs["condition_searched"] = search_value

        stat = AnonymizedUsageStats(**kwargs, count=1)
        db.add(stat)
        await db.commit()

    @staticmethod
    async def get_popular_strains(
        db: AsyncSession,
        days: int = 30,
        limit: int = 10,
    ) -> List[Dict]:
        """Get most viewed strains (anonymized)."""
        from .strain_service import StrainService

        cutoff = date.today() - timedelta(days=days)

        result = await db.execute(
            select(
                AnonymizedUsageStats.strain_id,
                func.sum(AnonymizedUsageStats.count).label("view_count"),
            )
            .where(
                and_(
                    AnonymizedUsageStats.stat_type == "strain_view",
                    AnonymizedUsageStats.stat_date >= cutoff,
                    AnonymizedUsageStats.strain_id.isnot(None),
                )
            )
            .group_by(AnonymizedUsageStats.strain_id)
            .order_by(func.sum(AnonymizedUsageStats.count).desc())
            .limit(limit)
        )

        popular = []
        for row in result:
            strain = await StrainService.get_strain(
                db, row.strain_id, load_relationships=False
            )
            if strain:
                popular.append({
                    "strain_id": strain.id,
                    "strain_name": strain.name,
                    "view_count": row.view_count,
                    "review_count": strain.review_count,
                    "average_rating": strain.average_rating,
                })

        return popular

    # =========================================================================
    # EXTERNAL RESOURCES
    # =========================================================================

    @staticmethod
    async def get_dispensary_links(
        db: AsyncSession,
        strain_id: int,
    ) -> List[DispensaryStrainLink]:
        """Get dispensary links for a strain."""
        result = await db.execute(
            select(DispensaryStrainLink)
            .where(
                and_(
                    DispensaryStrainLink.strain_id == strain_id,
                    DispensaryStrainLink.is_active == True,
                )
            )
            .order_by(DispensaryStrainLink.is_local.desc())
        )
        return result.scalars().all()

    @staticmethod
    async def get_partner_resources(
        db: AsyncSession,
        partner_type: Optional[str] = None,
    ) -> List[PartnerResource]:
        """Get partner resources."""
        query = select(PartnerResource).where(PartnerResource.is_active == True)

        if partner_type:
            query = query.where(PartnerResource.partner_type == partner_type)

        query = query.order_by(PartnerResource.name)

        result = await db.execute(query)
        return result.scalars().all()

    @staticmethod
    async def get_research_references(
        db: AsyncSession,
        topic: Optional[str] = None,
        condition: Optional[str] = None,
        page: int = 1,
        per_page: int = 20,
    ) -> Tuple[List[ResearchReference], int]:
        """Get research references."""
        query = select(ResearchReference)

        if topic:
            query = query.where(ResearchReference.topics.contains([topic]))
        if condition:
            query = query.where(ResearchReference.related_conditions.contains([condition]))

        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        query = query.order_by(
            ResearchReference.is_featured.desc(),
            ResearchReference.publication_year.desc().nullslast(),
        )
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        return result.scalars().all(), total

    # =========================================================================
    # STAFF TRAINING
    # =========================================================================

    @staticmethod
    async def get_staff_training_resources(
        db: AsyncSession,
        category: Optional[str] = None,
    ) -> List[StaffTrainingResource]:
        """Get staff training resources."""
        query = select(StaffTrainingResource).where(
            StaffTrainingResource.is_published == True
        )

        if category:
            query = query.where(StaffTrainingResource.category == category)

        query = query.order_by(
            StaffTrainingResource.is_required.desc(),
            StaffTrainingResource.title,
        )

        result = await db.execute(query)
        return result.scalars().all()

    @staticmethod
    async def get_drug_interactions(
        db: AsyncSession,
        drug_name: Optional[str] = None,
    ) -> List[DrugInteractionWarning]:
        """Get drug interaction warnings."""
        query = select(DrugInteractionWarning)

        if drug_name:
            safe_drug = drug_name.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
            query = query.where(
                or_(
                    DrugInteractionWarning.drug_name.ilike(f"%{safe_drug}%"),
                    DrugInteractionWarning.drug_class.ilike(f"%{safe_drug}%"),
                )
            )

        query = query.order_by(DrugInteractionWarning.drug_name)

        result = await db.execute(query)
        return result.scalars().all()
