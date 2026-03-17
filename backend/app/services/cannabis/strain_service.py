"""
Cannabis Strain CRUD and Core Operations Service.

This service handles create, read, update, and delete operations for cannabis
strains, including strain verification, lineage tracking, and similarity matching.
"""

import logging
import re
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import and_, func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...models.cannabis_strain import (
    CannabisStrain,
    TerpeneEducation,
    TerpeneProfile,
)
from ...models.user import User

logger = logging.getLogger(__name__)


def generate_slug(name: str) -> str:
    """Generate a URL-friendly slug from a name."""
    slug = name.lower()
    slug = re.sub(r"[^a-z0-9\s-]", "", slug)
    slug = re.sub(r"[\s_]+", "-", slug)
    slug = re.sub(r"-+", "-", slug)
    return slug.strip("-")


class StrainService:
    """Service for cannabis strain CRUD operations."""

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
        strain = await StrainService.get_strain(db, strain_id, load_relationships=False)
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
        strain = await StrainService.get_strain(db, strain_id, load_relationships=False)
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
        strain = await StrainService.get_strain(db, strain_id, load_relationships=False)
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
        strain = await StrainService.get_strain(db, strain_id)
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
        strain = await StrainService.get_strain(db, strain_id)
        if not strain:
            return {}

        async def get_parents(s: CannabisStrain, current_depth: int) -> List[Dict]:
            if current_depth >= depth:
                return []

            parents = []
            for parent in [s.parent_strain_1, s.parent_strain_2]:
                if parent:
                    parent_with_rels = await StrainService.get_strain(db, parent.id)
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
            safe_name = terpene_name.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
            query = query.where(TerpeneEducation.name.ilike(f"%{safe_name}%"))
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
        safe_name = terpene_name.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        subquery = (
            select(TerpeneProfile.strain_id)
            .where(TerpeneProfile.terpene_name.ilike(f"%{safe_name}%"))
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
