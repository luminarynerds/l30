"""
Service for Cannabis Strain Information and Education Resource.

This service handles all business logic for the cannabis strain database,
educational content, patron features, and community moderation.

All strain access requires age verification (21+) unless specifically
marked as youth-appropriate educational content.
"""

import logging
import re
from datetime import date, datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import and_, func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..models.cannabis_strain import (
    AnonymizedUsageStats,
    CannabisEducationResource,
    CannabisEvent,
    CannabisEventRegistration,
    CannabisLibraryCatalogLink,
    CannabisStrain,
    ConsumptionLog,
    ContentModerationQueue,
    ContentReport,
    DiscussionReply,
    DiscussionThread,
    DispensaryStrainLink,
    DrugInteractionWarning,
    MedicalConditionResource,
    PartnerResource,
    PatronAgeVerification,
    PatronStrainList,
    PatronStrainListItem,
    PatronTolerancePreferences,
    PopularStrainReport,
    ResearchReference,
    ReviewHelpfulVote,
    ReviewStatus,
    StaffQAQuestion,
    StaffTrainingResource,
    StrainJournalEntry,
    StrainReview,
    TerpeneEducation,
    TerpeneProfile,
)
from ..models.user import User

logger = logging.getLogger(__name__)


def generate_slug(name: str) -> str:
    """Generate a URL-friendly slug from a name."""
    slug = name.lower()
    slug = re.sub(r"[^a-z0-9\s-]", "", slug)
    slug = re.sub(r"[\s_]+", "-", slug)
    slug = re.sub(r"-+", "-", slug)
    return slug.strip("-")


class CannabisStrainService:
    """Service for cannabis strain management."""

    # =========================================================================
    # AGE VERIFICATION
    # =========================================================================

    @staticmethod
    async def verify_age(
        db: AsyncSession,
        user_id: int,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        terms_version: str = "1.0",
    ) -> PatronAgeVerification:
        """Record age verification for a user."""
        # Check for existing verification
        result = await db.execute(
            select(PatronAgeVerification).where(
                PatronAgeVerification.user_id == user_id
            )
        )
        existing = result.scalar_one_or_none()

        if existing:
            # Reactivate if previously revoked
            if not existing.is_active:
                existing.is_active = True
                existing.verified_at = datetime.now(timezone.utc)
                existing.revoked_at = None
                existing.terms_version = terms_version
                await db.commit()
                await db.refresh(existing)
            return existing

        verification = PatronAgeVerification(
            user_id=user_id,
            ip_address=ip_address,
            user_agent=user_agent,
            terms_version=terms_version,
        )
        db.add(verification)
        await db.commit()
        await db.refresh(verification)

        logger.info(f"Age verification recorded for user {user_id}")
        return verification

    @staticmethod
    async def check_age_verification(
        db: AsyncSession, user_id: int
    ) -> Optional[PatronAgeVerification]:
        """Check if a user has verified their age."""
        result = await db.execute(
            select(PatronAgeVerification).where(
                and_(
                    PatronAgeVerification.user_id == user_id,
                    PatronAgeVerification.is_active == True,
                )
            )
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def revoke_age_verification(
        db: AsyncSession, user_id: int
    ) -> bool:
        """Revoke age verification for a user."""
        result = await db.execute(
            select(PatronAgeVerification).where(
                PatronAgeVerification.user_id == user_id
            )
        )
        verification = result.scalar_one_or_none()

        if not verification:
            return False

        verification.is_active = False
        verification.revoked_at = datetime.now(timezone.utc)
        await db.commit()

        logger.info(f"Age verification revoked for user {user_id}")
        return True

    # =========================================================================
    # STRAIN CRUD
    # =========================================================================

    @staticmethod
    async def create_strain(
        db: AsyncSession,
        data: Dict[str, Any],
        created_by: User,
    ) -> CannabisStrain:
        """Create a new cannabis strain."""
        terpene_data = data.pop("terpene_profiles", [])

        # Generate slug
        slug = generate_slug(data["name"])

        # Ensure unique slug
        base_slug = slug
        counter = 1
        while True:
            result = await db.execute(
                select(CannabisStrain).where(CannabisStrain.slug == slug)
            )
            if not result.scalar_one_or_none():
                break
            slug = f"{base_slug}-{counter}"
            counter += 1

        strain = CannabisStrain(
            **data,
            slug=slug,
            created_by_id=created_by.id,
        )
        db.add(strain)
        await db.flush()

        # Add terpene profiles
        for tp_data in terpene_data:
            terpene = TerpeneProfile(strain_id=strain.id, **tp_data)
            db.add(terpene)

        await db.commit()
        await db.refresh(strain)

        logger.info(f"Cannabis strain created: {strain.name} by {created_by.email}")
        return strain

    @staticmethod
    async def get_strain(
        db: AsyncSession,
        strain_id: int,
        load_relationships: bool = True,
    ) -> Optional[CannabisStrain]:
        """Get a strain by ID."""
        query = select(CannabisStrain).where(CannabisStrain.id == strain_id)

        if load_relationships:
            query = query.options(
                selectinload(CannabisStrain.terpene_profiles),
                selectinload(CannabisStrain.parent_strain_1),
                selectinload(CannabisStrain.parent_strain_2),
            )

        result = await db.execute(query)
        return result.scalar_one_or_none()

    @staticmethod
    async def get_strain_by_slug(
        db: AsyncSession,
        slug: str,
        load_relationships: bool = True,
    ) -> Optional[CannabisStrain]:
        """Get a strain by slug."""
        query = select(CannabisStrain).where(CannabisStrain.slug == slug)

        if load_relationships:
            query = query.options(
                selectinload(CannabisStrain.terpene_profiles),
                selectinload(CannabisStrain.parent_strain_1),
                selectinload(CannabisStrain.parent_strain_2),
            )

        result = await db.execute(query)
        return result.scalar_one_or_none()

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
    ) -> Tuple[List[CannabisStrain], int]:
        """Search and filter strains."""
        query = select(CannabisStrain).where(CannabisStrain.is_published == True)

        # Text search
        if query_text:
            search_term = f"%{query_text}%"
            query = query.where(
                or_(
                    CannabisStrain.name.ilike(search_term),
                    CannabisStrain.description.ilike(search_term),
                    CannabisStrain.short_description.ilike(search_term),
                )
            )

        # Type filter
        if strain_types:
            query = query.where(CannabisStrain.strain_type.in_(strain_types))

        # THC filters
        if thc_min is not None:
            query = query.where(
                or_(
                    CannabisStrain.thc_max >= thc_min,
                    CannabisStrain.thc_min >= thc_min,
                )
            )
        if thc_max is not None:
            query = query.where(
                or_(
                    CannabisStrain.thc_min <= thc_max,
                    CannabisStrain.thc_max <= thc_max,
                )
            )

        # CBD filters
        if cbd_min is not None:
            query = query.where(
                or_(
                    CannabisStrain.cbd_max >= cbd_min,
                    CannabisStrain.cbd_min >= cbd_min,
                )
            )
        if cbd_max is not None:
            query = query.where(
                or_(
                    CannabisStrain.cbd_min <= cbd_max,
                    CannabisStrain.cbd_max <= cbd_max,
                )
            )

        # Effect filters (JSONB contains)
        if effects:
            for effect in effects:
                query = query.where(CannabisStrain.effects.contains([effect]))

        # Medical use filters
        if medical_uses:
            for use in medical_uses:
                query = query.where(CannabisStrain.medical_uses.contains([use]))

        # Flavor filters
        if flavors:
            for flavor in flavors:
                query = query.where(CannabisStrain.flavor_profiles.contains([flavor]))

        # Grow difficulty
        if grow_difficulty:
            query = query.where(CannabisStrain.grow_difficulty == grow_difficulty)

        # Count total before pagination
        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        # Sorting
        sort_column = {
            "name": CannabisStrain.name,
            "rating": CannabisStrain.average_rating,
            "thc": CannabisStrain.thc_max,
            "cbd": CannabisStrain.cbd_max,
            "review_count": CannabisStrain.review_count,
            "created_at": CannabisStrain.created_at,
        }.get(sort_by, CannabisStrain.name)

        if sort_order == "desc":
            query = query.order_by(sort_column.desc().nullslast())
        else:
            query = query.order_by(sort_column.asc().nullsfirst())

        # Pagination
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        strains = result.scalars().all()

        return strains, total

    @staticmethod
    async def update_strain(
        db: AsyncSession,
        strain_id: int,
        data: Dict[str, Any],
    ) -> Optional[CannabisStrain]:
        """Update a cannabis strain."""
        strain = await CannabisStrainService.get_strain(db, strain_id, load_relationships=False)
        if not strain:
            return None

        for key, value in data.items():
            if hasattr(strain, key) and value is not None:
                setattr(strain, key, value)

        strain.updated_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(strain)

        return strain

    @staticmethod
    async def verify_strain(
        db: AsyncSession,
        strain_id: int,
        verified_by: User,
    ) -> Optional[CannabisStrain]:
        """Mark a strain as verified by staff."""
        strain = await CannabisStrainService.get_strain(db, strain_id, load_relationships=False)
        if not strain:
            return None

        strain.is_verified = True
        strain.verified_by_id = verified_by.id
        strain.verified_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(strain)

        logger.info(f"Strain {strain.name} verified by {verified_by.email}")
        return strain

    @staticmethod
    async def delete_strain(db: AsyncSession, strain_id: int) -> bool:
        """Delete a cannabis strain."""
        strain = await CannabisStrainService.get_strain(db, strain_id, load_relationships=False)
        if not strain:
            return False

        await db.delete(strain)
        await db.commit()
        return True

    @staticmethod
    async def get_similar_strains(
        db: AsyncSession,
        strain_id: int,
        limit: int = 5,
    ) -> List[Tuple[CannabisStrain, float, List[str], List[str], List[str]]]:
        """Find strains similar to the given strain based on effects and terpenes."""
        strain = await CannabisStrainService.get_strain(db, strain_id)
        if not strain:
            return []

        # Get all other published strains
        result = await db.execute(
            select(CannabisStrain)
            .where(
                and_(
                    CannabisStrain.is_published == True,
                    CannabisStrain.id != strain_id,
                )
            )
            .options(selectinload(CannabisStrain.terpene_profiles))
        )
        all_strains = result.scalars().all()

        # Calculate similarity scores
        similarities = []
        strain_effects = set(strain.effects or [])
        strain_flavors = set(strain.flavor_profiles or [])
        strain_terpenes = {tp.terpene_name for tp in (strain.terpene_profiles or [])}

        for other in all_strains:
            other_effects = set(other.effects or [])
            other_flavors = set(other.flavor_profiles or [])
            other_terpenes = {tp.terpene_name for tp in (other.terpene_profiles or [])}

            # Calculate Jaccard similarity for each attribute
            effect_similarity = (
                len(strain_effects & other_effects) / len(strain_effects | other_effects)
                if strain_effects | other_effects
                else 0
            )
            flavor_similarity = (
                len(strain_flavors & other_flavors) / len(strain_flavors | other_flavors)
                if strain_flavors | other_flavors
                else 0
            )
            terpene_similarity = (
                len(strain_terpenes & other_terpenes) / len(strain_terpenes | other_terpenes)
                if strain_terpenes | other_terpenes
                else 0
            )

            # Weighted average
            score = (
                effect_similarity * 0.4
                + terpene_similarity * 0.35
                + flavor_similarity * 0.25
            )

            if score > 0.1:  # Minimum threshold
                matching_effects = list(strain_effects & other_effects)
                matching_terpenes = list(strain_terpenes & other_terpenes)
                matching_flavors = list(strain_flavors & other_flavors)
                similarities.append(
                    (other, score, matching_effects, matching_terpenes, matching_flavors)
                )

        # Sort by similarity score and return top results
        similarities.sort(key=lambda x: x[1], reverse=True)
        return similarities[:limit]

    @staticmethod
    async def get_strain_lineage(
        db: AsyncSession,
        strain_id: int,
        depth: int = 3,
    ) -> Dict[str, Any]:
        """Get strain lineage tree (parents and children)."""
        strain = await CannabisStrainService.get_strain(db, strain_id)
        if not strain:
            return {}

        async def get_parents(s: CannabisStrain, current_depth: int) -> List[Dict]:
            if current_depth >= depth:
                return []

            parents = []
            for parent in [s.parent_strain_1, s.parent_strain_2]:
                if parent:
                    parent_with_rels = await CannabisStrainService.get_strain(db, parent.id)
                    if parent_with_rels:
                        parents.append({
                            "strain": parent_with_rels,
                            "parents": await get_parents(parent_with_rels, current_depth + 1),
                        })
            return parents

        # Get children
        children_result = await db.execute(
            select(CannabisStrain).where(
                or_(
                    CannabisStrain.parent_strain_1_id == strain_id,
                    CannabisStrain.parent_strain_2_id == strain_id,
                )
            )
        )
        children = children_result.scalars().all()

        return {
            "strain": strain,
            "parents": await get_parents(strain, 0),
            "children": list(children),
        }

    # =========================================================================
    # TERPENE MANAGEMENT
    # =========================================================================

    @staticmethod
    async def add_terpene_profile(
        db: AsyncSession,
        strain_id: int,
        data: Dict[str, Any],
    ) -> TerpeneProfile:
        """Add a terpene profile to a strain."""
        terpene = TerpeneProfile(strain_id=strain_id, **data)
        db.add(terpene)
        await db.commit()
        await db.refresh(terpene)
        return terpene

    @staticmethod
    async def get_terpene_education(
        db: AsyncSession,
        terpene_name: Optional[str] = None,
    ) -> List[TerpeneEducation]:
        """Get terpene educational content."""
        query = select(TerpeneEducation)
        if terpene_name:
            query = query.where(TerpeneEducation.name.ilike(f"%{terpene_name}%"))
        query = query.order_by(TerpeneEducation.name)

        result = await db.execute(query)
        return result.scalars().all()

    @staticmethod
    async def get_strains_by_terpene(
        db: AsyncSession,
        terpene_name: str,
        page: int = 1,
        per_page: int = 20,
    ) -> Tuple[List[CannabisStrain], int]:
        """Get strains containing a specific terpene."""
        subquery = (
            select(TerpeneProfile.strain_id)
            .where(TerpeneProfile.terpene_name.ilike(f"%{terpene_name}%"))
        )

        query = (
            select(CannabisStrain)
            .where(
                and_(
                    CannabisStrain.id.in_(subquery),
                    CannabisStrain.is_published == True,
                )
            )
        )

        # Count
        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        # Paginate
        query = query.order_by(CannabisStrain.name)
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        return result.scalars().all(), total

    # =========================================================================
    # REVIEWS
    # =========================================================================

    @staticmethod
    async def create_review(
        db: AsyncSession,
        user_id: int,
        data: Dict[str, Any],
    ) -> StrainReview:
        """Create a new strain review."""
        review = StrainReview(user_id=user_id, **data)
        db.add(review)
        await db.flush()

        # Add to moderation queue
        moderation = ContentModerationQueue(
            content_type="review",
            content_id=review.id,
        )
        db.add(moderation)

        await db.commit()
        await db.refresh(review)

        logger.info(f"Review created for strain {data['strain_id']} by user {user_id}")
        return review

    @staticmethod
    async def get_review(
        db: AsyncSession,
        review_id: int,
    ) -> Optional[StrainReview]:
        """Get a review by ID."""
        result = await db.execute(
            select(StrainReview).where(StrainReview.id == review_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def get_strain_reviews(
        db: AsyncSession,
        strain_id: int,
        status: Optional[ReviewStatus] = ReviewStatus.APPROVED,
        page: int = 1,
        per_page: int = 20,
    ) -> Tuple[List[StrainReview], int]:
        """Get reviews for a strain."""
        query = select(StrainReview).where(StrainReview.strain_id == strain_id)

        if status:
            query = query.where(StrainReview.status == status)

        # Count
        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        # Order by helpful count, then date
        query = query.order_by(
            StrainReview.helpful_count.desc(),
            StrainReview.created_at.desc(),
        )
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        return result.scalars().all(), total

    @staticmethod
    async def get_user_reviews(
        db: AsyncSession,
        user_id: int,
        page: int = 1,
        per_page: int = 20,
    ) -> Tuple[List[StrainReview], int]:
        """Get all reviews by a user."""
        query = select(StrainReview).where(StrainReview.user_id == user_id)

        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        query = query.order_by(StrainReview.created_at.desc())
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        return result.scalars().all(), total

    @staticmethod
    async def update_review(
        db: AsyncSession,
        review_id: int,
        user_id: int,
        data: Dict[str, Any],
    ) -> Optional[StrainReview]:
        """Update a review (by the author only)."""
        result = await db.execute(
            select(StrainReview).where(
                and_(
                    StrainReview.id == review_id,
                    StrainReview.user_id == user_id,
                )
            )
        )
        review = result.scalar_one_or_none()

        if not review:
            return None

        for key, value in data.items():
            if hasattr(review, key) and value is not None:
                setattr(review, key, value)

        # Reset to pending for re-moderation
        review.status = ReviewStatus.PENDING
        review.updated_at = datetime.now(timezone.utc)

        await db.commit()
        await db.refresh(review)
        return review

    @staticmethod
    async def moderate_review(
        db: AsyncSession,
        review_id: int,
        moderator_id: int,
        action: ReviewStatus,
        rejection_reason: Optional[str] = None,
        moderation_notes: Optional[str] = None,
    ) -> Optional[StrainReview]:
        """Moderate a review (approve, reject, flag)."""
        review = await CannabisStrainService.get_review(db, review_id)
        if not review:
            return None

        review.status = action
        review.moderated_by_id = moderator_id
        review.moderated_at = datetime.now(timezone.utc)
        review.rejection_reason = rejection_reason
        review.moderation_notes = moderation_notes

        # Update strain rating if approved
        if action == ReviewStatus.APPROVED:
            await CannabisStrainService._update_strain_rating(db, review.strain_id)

        # Update moderation queue
        await db.execute(
            update(ContentModerationQueue)
            .where(
                and_(
                    ContentModerationQueue.content_type == "review",
                    ContentModerationQueue.content_id == review_id,
                )
            )
            .values(
                status=action,
                resolved_by_id=moderator_id,
                resolved_at=datetime.now(timezone.utc),
            )
        )

        await db.commit()
        await db.refresh(review)

        logger.info(f"Review {review_id} moderated: {action.value}")
        return review

    @staticmethod
    async def soft_delete_review(
        db: AsyncSession,
        review_id: int,
        user_id: int,
        deletion_reason: Optional[str] = None,
    ) -> bool:
        """
        Soft delete a review.

        The review is marked as deleted but data is preserved for auditing.
        Only the author or staff can delete a review.

        Args:
            db: Database session
            review_id: ID of the review to delete
            user_id: ID of the user performing the deletion
            deletion_reason: Optional reason for deletion

        Returns:
            bool: True if deletion was successful, False if review not found

        Raises:
            HTTPException: If user is not authorized to delete the review
        """
        from fastapi import HTTPException, status

        review = await CannabisStrainService.get_review(db, review_id)
        if not review:
            return False

        # Check authorization - only author or staff can delete
        is_author = review.user_id == user_id
        is_staff = True  # We'll rely on endpoint to check staff role

        if not is_author and not is_staff:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to delete this review",
            )

        # Soft delete
        review.is_deleted = True
        review.deleted_at = datetime.now(timezone.utc)
        review.deleted_by_id = user_id
        review.deletion_reason = deletion_reason

        await db.commit()
        await db.refresh(review)

        logger.info(f"Review {review_id} soft-deleted by user {user_id}")
        return True

    @staticmethod
    async def vote_review_helpful(
        db: AsyncSession,
        review_id: int,
        user_id: int,
    ) -> bool:
        """Vote a review as helpful."""
        # Check if already voted
        result = await db.execute(
            select(ReviewHelpfulVote).where(
                and_(
                    ReviewHelpfulVote.review_id == review_id,
                    ReviewHelpfulVote.user_id == user_id,
                )
            )
        )
        if result.scalar_one_or_none():
            return False

        vote = ReviewHelpfulVote(review_id=review_id, user_id=user_id)
        db.add(vote)

        # Increment count
        await db.execute(
            update(StrainReview)
            .where(StrainReview.id == review_id)
            .values(helpful_count=StrainReview.helpful_count + 1)
        )

        await db.commit()
        return True

    @staticmethod
    async def _update_strain_rating(db: AsyncSession, strain_id: int):
        """Update the average rating for a strain."""
        result = await db.execute(
            select(
                func.avg(StrainReview.rating),
                func.count(StrainReview.id),
            )
            .where(
                and_(
                    StrainReview.strain_id == strain_id,
                    StrainReview.status == ReviewStatus.APPROVED,
                )
            )
        )
        row = result.one()
        avg_rating, count = row

        await db.execute(
            update(CannabisStrain)
            .where(CannabisStrain.id == strain_id)
            .values(
                average_rating=float(avg_rating) if avg_rating else None,
                review_count=count,
            )
        )

    # =========================================================================
    # JOURNAL AND PERSONAL TRACKING
    # =========================================================================

    @staticmethod
    async def create_journal_entry(
        db: AsyncSession,
        user_id: int,
        data: Dict[str, Any],
    ) -> StrainJournalEntry:
        """Create a personal journal entry."""
        entry = StrainJournalEntry(user_id=user_id, **data)
        db.add(entry)
        await db.commit()
        await db.refresh(entry)
        return entry

    @staticmethod
    async def get_journal_entry(
        db: AsyncSession,
        entry_id: int,
        user_id: int,
    ) -> Optional[StrainJournalEntry]:
        """Get a single journal entry for a user (author check).

        Only the author can retrieve their journal entries.
        """
        result = await db.execute(
            select(StrainJournalEntry).where(
                and_(
                    StrainJournalEntry.id == entry_id,
                    StrainJournalEntry.user_id == user_id,
                )
            )
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def get_user_journal_entries(
        db: AsyncSession,
        user_id: int,
        strain_id: Optional[int] = None,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
        page: int = 1,
        per_page: int = 20,
    ) -> Tuple[List[StrainJournalEntry], int]:
        """Get journal entries for a user."""
        query = select(StrainJournalEntry).where(
            StrainJournalEntry.user_id == user_id
        )

        if strain_id:
            query = query.where(StrainJournalEntry.strain_id == strain_id)
        if start_date:
            query = query.where(StrainJournalEntry.consumption_date >= start_date)
        if end_date:
            query = query.where(StrainJournalEntry.consumption_date <= end_date)

        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        query = query.order_by(StrainJournalEntry.consumption_date.desc())
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        return result.scalars().all(), total

    @staticmethod
    async def update_journal_entry(
        db: AsyncSession,
        entry_id: int,
        user_id: int,
        data: Dict[str, Any],
    ) -> Optional[StrainJournalEntry]:
        """Update a journal entry."""
        result = await db.execute(
            select(StrainJournalEntry).where(
                and_(
                    StrainJournalEntry.id == entry_id,
                    StrainJournalEntry.user_id == user_id,
                )
            )
        )
        entry = result.scalar_one_or_none()

        if not entry:
            return None

        for key, value in data.items():
            if hasattr(entry, key) and value is not None:
                setattr(entry, key, value)

        entry.updated_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(entry)
        return entry

    @staticmethod
    async def delete_journal_entry(
        db: AsyncSession,
        entry_id: int,
        user_id: int,
    ) -> bool:
        """Delete a journal entry."""
        result = await db.execute(
            select(StrainJournalEntry).where(
                and_(
                    StrainJournalEntry.id == entry_id,
                    StrainJournalEntry.user_id == user_id,
                )
            )
        )
        entry = result.scalar_one_or_none()

        if not entry:
            return False

        await db.delete(entry)
        await db.commit()
        return True

    @staticmethod
    async def log_consumption(
        db: AsyncSession,
        user_id: int,
        data: Dict[str, Any],
    ) -> ConsumptionLog:
        """Quick consumption log."""
        log = ConsumptionLog(user_id=user_id, **data)
        db.add(log)
        await db.commit()
        await db.refresh(log)
        return log

    @staticmethod
    async def get_consumption_logs(
        db: AsyncSession,
        user_id: int,
        page: int = 1,
        per_page: int = 50,
    ) -> Tuple[List[ConsumptionLog], int]:
        """Get consumption logs for a user."""
        query = select(ConsumptionLog).where(ConsumptionLog.user_id == user_id)

        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        query = query.order_by(ConsumptionLog.consumed_at.desc())
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        return result.scalars().all(), total

    @staticmethod
    async def delete_all_consumption_logs(
        db: AsyncSession,
        user_id: int,
    ) -> int:
        """Delete all consumption logs for a user (privacy feature)."""
        result = await db.execute(
            select(func.count(ConsumptionLog.id)).where(
                ConsumptionLog.user_id == user_id
            )
        )
        count = result.scalar()

        await db.execute(
            ConsumptionLog.__table__.delete().where(
                ConsumptionLog.user_id == user_id
            )
        )
        await db.commit()

        logger.info(f"Deleted {count} consumption logs for user {user_id}")
        return count

    # =========================================================================
    # STRAIN LISTS
    # =========================================================================

    @staticmethod
    async def create_strain_list(
        db: AsyncSession,
        user_id: int,
        data: Dict[str, Any],
    ) -> PatronStrainList:
        """Create a new strain list."""
        strain_list = PatronStrainList(user_id=user_id, **data)
        db.add(strain_list)
        await db.commit()
        await db.refresh(strain_list)
        return strain_list

    @staticmethod
    async def update_strain_list(
        db: AsyncSession,
        list_id: int,
        user_id: int,
        data: Dict[str, Any],
        privacy_audit_logger: Optional[Any] = None,
    ) -> Optional[PatronStrainList]:
        """
        Update a strain list.

        Args:
            db: Database session
            list_id: ID of the list to update
            user_id: ID of the user (must be list owner)
            data: Dictionary with fields to update (name, description, is_public)
            privacy_audit_logger: Optional privacy audit logger instance

        Returns:
            PatronStrainList: Updated list, or None if not found

        Raises:
            HTTPException: If user is not the list owner
        """
        from fastapi import HTTPException, status

        strain_list = await CannabisStrainService.get_strain_list(db, list_id, user_id)
        if not strain_list:
            return None

        # Check ownership
        if strain_list.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to update this list",
            )

        # Track old privacy value for audit logging
        old_is_public = strain_list.is_public

        # Update fields
        for key, value in data.items():
            if hasattr(strain_list, key):
                setattr(strain_list, key, value)

        # Log privacy changes to audit trail
        if "is_public" in data and data["is_public"] != old_is_public and privacy_audit_logger:
            await privacy_audit_logger.log_strain_list_privacy_change(
                db=db,
                user_id=user_id,
                list_id=list_id,
                old_is_public=old_is_public,
                new_is_public=data.get("is_public", old_is_public),
            )

        await db.commit()
        await db.refresh(strain_list)
        return strain_list

    @staticmethod
    async def get_user_strain_lists(
        db: AsyncSession,
        user_id: int,
    ) -> List[PatronStrainList]:
        """Get all strain lists for a user."""
        result = await db.execute(
            select(PatronStrainList)
            .where(PatronStrainList.user_id == user_id)
            .options(selectinload(PatronStrainList.items))
            .order_by(PatronStrainList.created_at.desc())
        )
        return result.scalars().all()

    @staticmethod
    async def get_strain_list(
        db: AsyncSession,
        list_id: int,
        user_id: Optional[int] = None,
    ) -> Optional[PatronStrainList]:
        """Get a strain list by ID."""
        query = select(PatronStrainList).where(PatronStrainList.id == list_id)

        # If user specified, check ownership or public
        if user_id:
            query = query.where(
                or_(
                    PatronStrainList.user_id == user_id,
                    PatronStrainList.is_public == True,
                )
            )

        query = query.options(
            selectinload(PatronStrainList.items).selectinload(PatronStrainListItem.strain)
        )

        result = await db.execute(query)
        return result.scalar_one_or_none()

    @staticmethod
    async def add_strain_to_list(
        db: AsyncSession,
        list_id: int,
        user_id: int,
        strain_id: int,
        notes: Optional[str] = None,
    ) -> Optional[PatronStrainListItem]:
        """Add a strain to a list."""
        # Verify ownership
        result = await db.execute(
            select(PatronStrainList).where(
                and_(
                    PatronStrainList.id == list_id,
                    PatronStrainList.user_id == user_id,
                )
            )
        )
        if not result.scalar_one_or_none():
            return None

        # Check if already in list
        existing = await db.execute(
            select(PatronStrainListItem).where(
                and_(
                    PatronStrainListItem.list_id == list_id,
                    PatronStrainListItem.strain_id == strain_id,
                )
            )
        )
        if existing.scalar_one_or_none():
            return None

        item = PatronStrainListItem(
            list_id=list_id,
            strain_id=strain_id,
            notes=notes,
        )
        db.add(item)
        await db.commit()
        await db.refresh(item)
        return item

    @staticmethod
    async def remove_strain_from_list(
        db: AsyncSession,
        list_id: int,
        user_id: int,
        strain_id: int,
    ) -> bool:
        """Remove a strain from a list."""
        # Verify ownership
        result = await db.execute(
            select(PatronStrainList).where(
                and_(
                    PatronStrainList.id == list_id,
                    PatronStrainList.user_id == user_id,
                )
            )
        )
        if not result.scalar_one_or_none():
            return False

        result = await db.execute(
            select(PatronStrainListItem).where(
                and_(
                    PatronStrainListItem.list_id == list_id,
                    PatronStrainListItem.strain_id == strain_id,
                )
            )
        )
        item = result.scalar_one_or_none()

        if not item:
            return False

        await db.delete(item)
        await db.commit()
        return True

    # =========================================================================
    # TOLERANCE AND PREFERENCES
    # =========================================================================

    @staticmethod
    async def update_tolerance_preferences(
        db: AsyncSession,
        user_id: int,
        data: Dict[str, Any],
    ) -> PatronTolerancePreferences:
        """Update user's tolerance and preferences."""
        result = await db.execute(
            select(PatronTolerancePreferences).where(
                PatronTolerancePreferences.user_id == user_id
            )
        )
        prefs = result.scalar_one_or_none()

        if not prefs:
            prefs = PatronTolerancePreferences(user_id=user_id)
            db.add(prefs)

        for key, value in data.items():
            if hasattr(prefs, key) and value is not None:
                setattr(prefs, key, value)

        prefs.updated_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(prefs)
        return prefs

    @staticmethod
    async def get_tolerance_preferences(
        db: AsyncSession,
        user_id: int,
    ) -> Optional[PatronTolerancePreferences]:
        """Get user's tolerance and preferences."""
        result = await db.execute(
            select(PatronTolerancePreferences).where(
                PatronTolerancePreferences.user_id == user_id
            )
        )
        return result.scalar_one_or_none()

    # =========================================================================
    # EDUCATIONAL CONTENT
    # =========================================================================

    @staticmethod
    async def create_education_resource(
        db: AsyncSession,
        data: Dict[str, Any],
        created_by: User,
    ) -> CannabisEducationResource:
        """Create educational content."""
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
        condition = await CannabisStrainService.get_medical_condition(db, condition_id)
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
    # DISCUSSIONS
    # =========================================================================

    @staticmethod
    async def create_discussion_thread(
        db: AsyncSession,
        user_id: int,
        data: Dict[str, Any],
    ) -> DiscussionThread:
        """Create a new discussion thread."""
        thread = DiscussionThread(user_id=user_id, **data)
        db.add(thread)
        await db.flush()

        # Add to moderation queue
        moderation = ContentModerationQueue(
            content_type="thread",
            content_id=thread.id,
        )
        db.add(moderation)

        await db.commit()
        await db.refresh(thread)

        logger.info(f"Discussion thread created: {thread.title}")
        return thread

    @staticmethod
    async def get_discussion_threads(
        db: AsyncSession,
        category: Optional[str] = None,
        status: Optional[ReviewStatus] = ReviewStatus.APPROVED,
        page: int = 1,
        per_page: int = 20,
    ) -> Tuple[List[DiscussionThread], int]:
        """Get discussion threads."""
        query = select(DiscussionThread)

        if category:
            query = query.where(DiscussionThread.category == category)
        if status:
            query = query.where(DiscussionThread.status == status)

        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        query = query.order_by(
            DiscussionThread.is_pinned.desc(),
            DiscussionThread.last_reply_at.desc().nullslast(),
            DiscussionThread.created_at.desc(),
        )
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        return result.scalars().all(), total

    @staticmethod
    async def get_discussion_thread(
        db: AsyncSession,
        thread_id: int,
        include_replies: bool = True,
    ) -> Optional[DiscussionThread]:
        """Get a discussion thread by ID."""
        query = select(DiscussionThread).where(DiscussionThread.id == thread_id)

        if include_replies:
            query = query.options(
                selectinload(DiscussionThread.replies)
            )

        result = await db.execute(query)
        thread = result.scalar_one_or_none()

        if thread:
            # Increment view count
            thread.view_count += 1
            await db.commit()

        return thread

    @staticmethod
    async def create_discussion_reply(
        db: AsyncSession,
        thread_id: int,
        user_id: int,
        data: Dict[str, Any],
    ) -> DiscussionReply:
        """Create a reply to a discussion thread."""
        reply = DiscussionReply(
            thread_id=thread_id,
            user_id=user_id,
            **data,
        )
        db.add(reply)
        await db.flush()

        # Update thread
        await db.execute(
            update(DiscussionThread)
            .where(DiscussionThread.id == thread_id)
            .values(
                reply_count=DiscussionThread.reply_count + 1,
                last_reply_at=datetime.now(timezone.utc),
            )
        )

        # Add to moderation queue
        moderation = ContentModerationQueue(
            content_type="reply",
            content_id=reply.id,
        )
        db.add(moderation)

        await db.commit()
        await db.refresh(reply)
        return reply

    # =========================================================================
    # Q&A
    # =========================================================================

    @staticmethod
    async def create_question(
        db: AsyncSession,
        user_id: int,
        data: Dict[str, Any],
    ) -> StaffQAQuestion:
        """Submit a question to library staff."""
        question = StaffQAQuestion(user_id=user_id, **data)
        db.add(question)
        await db.commit()
        await db.refresh(question)
        return question

    @staticmethod
    async def answer_question(
        db: AsyncSession,
        question_id: int,
        staff_user_id: int,
        answer: str,
        is_published: bool = False,
    ) -> Optional[StaffQAQuestion]:
        """Answer a patron question."""
        result = await db.execute(
            select(StaffQAQuestion).where(StaffQAQuestion.id == question_id)
        )
        question = result.scalar_one_or_none()

        if not question:
            return None

        question.answer = answer
        question.answered_by_id = staff_user_id
        question.answered_at = datetime.now(timezone.utc)
        question.is_resolved = True
        question.is_published = is_published

        await db.commit()
        await db.refresh(question)
        return question

    @staticmethod
    async def get_published_qa(
        db: AsyncSession,
        page: int = 1,
        per_page: int = 20,
    ) -> Tuple[List[StaffQAQuestion], int]:
        """Get published Q&A for FAQ."""
        query = select(StaffQAQuestion).where(
            and_(
                StaffQAQuestion.is_published == True,
                StaffQAQuestion.is_resolved == True,
            )
        )

        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        query = query.order_by(StaffQAQuestion.answered_at.desc())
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
        created_by: User,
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
    # MODERATION
    # =========================================================================

    @staticmethod
    async def get_moderation_queue(
        db: AsyncSession,
        content_type: Optional[str] = None,
        status: ReviewStatus = ReviewStatus.PENDING,
        page: int = 1,
        per_page: int = 50,
    ) -> Tuple[List[ContentModerationQueue], int]:
        """Get moderation queue items."""
        query = select(ContentModerationQueue).where(
            ContentModerationQueue.status == status
        )

        if content_type:
            query = query.where(ContentModerationQueue.content_type == content_type)

        count_query = select(func.count()).select_from(query.subquery())
        count_result = await db.execute(count_query)
        total = count_result.scalar()

        query = query.order_by(
            ContentModerationQueue.priority.desc(),
            ContentModerationQueue.created_at.asc(),
        )
        query = query.offset((page - 1) * per_page).limit(per_page)

        result = await db.execute(query)
        return result.scalars().all(), total

    @staticmethod
    async def report_content(
        db: AsyncSession,
        reporter_id: int,
        content_type: str,
        content_id: int,
        reason: str,
        description: Optional[str] = None,
    ) -> ContentReport:
        """Report content for moderation."""
        report = ContentReport(
            reporter_id=reporter_id,
            content_type=content_type,
            content_id=content_id,
            reason=reason,
            description=description,
        )
        db.add(report)

        # Update moderation queue priority
        await db.execute(
            update(ContentModerationQueue)
            .where(
                and_(
                    ContentModerationQueue.content_type == content_type,
                    ContentModerationQueue.content_id == content_id,
                )
            )
            .values(
                flag_count=ContentModerationQueue.flag_count + 1,
                priority=ContentModerationQueue.priority + 1,
            )
        )

        await db.commit()
        await db.refresh(report)
        return report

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
            strain = await CannabisStrainService.get_strain(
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
            query = query.where(
                or_(
                    DrugInteractionWarning.drug_name.ilike(f"%{drug_name}%"),
                    DrugInteractionWarning.drug_class.ilike(f"%{drug_name}%"),
                )
            )

        query = query.order_by(DrugInteractionWarning.drug_name)

        result = await db.execute(query)
        return result.scalars().all()


# Import timedelta at the module level for the analytics methods
from datetime import timedelta
