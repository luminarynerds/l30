# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Literacy Resource Recommendation Service - AI-Powered Resource Matching.

This service handles:
- Intelligent resource recommendations
- Collection curation and management
- Resource discovery
- Learning path suggestions
"""

from typing import List, Dict, Optional
from datetime import datetime
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, func
from sqlalchemy.orm import selectinload

from app.models.literacy_resources import (
    LiteracyResource, LiteracyResourceRecommendation, LiteracyCollection,
    LiteracyCollectionItem, LiteracyResourceType, AssessmentLevel
)
from app.models.literacy_learner import LiteracyLearner


class ResourceRecommendationService:
    """Intelligent resource matching based on learner level and goals."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def recommend_resources(
        self,
        learner_id: int,
        limit: int = 10
    ) -> List[Dict]:
        """
        Generate personalized resource recommendations for a learner.

        Considers:
        - Current proficiency level
        - Learning goals
        - Previous resource interactions
        - Engagement patterns
        """
        learner = await self.db.get(LiteracyLearner, learner_id)
        if not learner:
            return []

        recommendations = []

        # Get relevant resources for learner's level
        resources = await self._get_resources_by_level(learner.current_level)

        # Score and rank resources
        scored_resources = []
        for resource in resources:
            score = await self._calculate_recommendation_score(learner_id, resource)
            scored_resources.append((resource, score))

        # Sort by score
        scored_resources.sort(key=lambda x: x[1], reverse=True)

        # Create recommendation records
        for rank, (resource, score) in enumerate(scored_resources[:limit]):
            rec = LiteracyResourceRecommendation(
                learner_id=learner_id,
                resource_id=resource.id,
                recommendation_score=Decimal(str(score)),
                order_rank=rank + 1,
                reason=self._generate_recommendation_reason(resource, learner)
            )
            self.db.add(rec)

            recommendations.append({
                "resource_id": resource.id,
                "title": resource.title,
                "type": str(resource.resource_type),
                "level": str(resource.min_level) if resource.min_level else None,
                "theme": str(resource.theme) if resource.theme else None,
                "author": resource.author,
                "score": float(score),
                "reason": rec.reason,
                "url": resource.resource_url,
                "is_digital": resource.is_digital
            })

        await self.db.flush()
        return recommendations

    async def get_resources_by_level(
        self,
        level: AssessmentLevel,
        limit: int = 20
    ) -> List[Dict]:
        """Get all resources available for a specific level."""
        resources = await self._get_resources_by_level(level)

        return [
            {
                "id": r.id,
                "title": r.title,
                "type": str(r.resource_type),
                "format": str(r.format),
                "theme": str(r.theme) if r.theme else None,
                "author": r.author,
                "publisher": r.publisher,
                "rating": float(r.average_rating) if r.average_rating else None,
                "is_featured": r.is_featured,
                "accessibility_notes": r.accessibility_notes
            }
            for r in resources[:limit]
        ]

    async def create_collection(
        self,
        curator_id: int,
        name: str,
        description: str,
        min_level: Optional[AssessmentLevel] = None,
        max_level: Optional[AssessmentLevel] = None,
        theme: Optional[str] = None,
        resource_ids: Optional[List[int]] = None
    ) -> Dict:
        """Create a new curated reading collection."""
        collection = LiteracyCollection(
            curator_id=curator_id,
            name=name,
            description=description,
            min_level=min_level,
            max_level=max_level,
            theme=theme,
            is_active=True
        )
        self.db.add(collection)
        await self.db.flush()

        # Add resources to collection
        if resource_ids:
            for position, resource_id in enumerate(resource_ids, 1):
                item = LiteracyCollectionItem(
                    collection_id=collection.id,
                    resource_id=resource_id,
                    position=position
                )
                self.db.add(item)

            collection.item_count = len(resource_ids)

        await self.db.flush()

        return {
            "id": collection.id,
            "name": collection.name,
            "description": collection.description,
            "item_count": collection.item_count,
            "created_at": collection.created_at.isoformat() if collection.created_at else None
        }

    async def get_collection(self, collection_id: int) -> Optional[Dict]:
        """Get collection details with resources."""
        collection = await self.db.get(
            LiteracyCollection,
            collection_id,
            options=[selectinload(LiteracyCollection.items).selectinload(LiteracyCollectionItem.resource)]
        )

        if not collection:
            return None

        items = [
            {
                "position": item.position,
                "resource": {
                    "id": item.resource.id,
                    "title": item.resource.title,
                    "author": item.resource.author,
                    "type": str(item.resource.resource_type),
                    "level": str(item.resource.min_level) if item.resource.min_level else None,
                }
            }
            for item in collection.items
        ]

        return {
            "id": collection.id,
            "name": collection.name,
            "description": collection.description,
            "type": collection.collection_type,
            "min_level": str(collection.min_level) if collection.min_level else None,
            "max_level": str(collection.max_level) if collection.max_level else None,
            "theme": str(collection.theme) if collection.theme else None,
            "item_count": collection.item_count,
            "is_featured": collection.is_featured,
            "items": items
        }

    async def rank_resources(
        self,
        learner_id: int,
        resource_ids: List[int]
    ) -> List[Dict]:
        """Rank a list of resources for a specific learner."""
        learner = await self.db.get(LiteracyLearner, learner_id)
        if not learner:
            return []

        scored_resources = []

        for resource_id in resource_ids:
            resource = await self.db.get(LiteracyResource, resource_id)
            if resource:
                score = await self._calculate_recommendation_score(learner_id, resource)
                scored_resources.append((resource, score))

        scored_resources.sort(key=lambda x: x[1], reverse=True)

        return [
            {
                "resource_id": r.id,
                "title": r.title,
                "score": float(s)
            }
            for r, s in scored_resources
        ]

    async def _get_resources_by_level(
        self,
        level: Optional[AssessmentLevel]
    ) -> List[LiteracyResource]:
        """Get resources matching a proficiency level."""
        if not level:
            return []

        resources = await self.db.scalars(
            select(LiteracyResource).where(
                and_(
                    LiteracyResource.is_active == True,
                    LiteracyResource.min_level <= level,
                    (LiteracyResource.max_level >= level) |
                    (LiteracyResource.max_level == None)
                )
            ).order_by(LiteracyResource.is_featured.desc(), LiteracyResource.average_rating.desc())
        )

        return list(resources)

    async def _calculate_recommendation_score(
        self,
        learner_id: int,
        resource: LiteracyResource
    ) -> float:
        """
        Calculate recommendation score for a resource (0-1 scale).

        Factors:
        - Level alignment (40%)
        - Theme match with goals (30%)
        - Resource quality/rating (20%)
        - Format accessibility (10%)
        """
        learner = await self.db.get(LiteracyLearner, learner_id)
        if not learner:
            return 0.0

        scores = []
        weights = []

        # Level alignment (40%)
        level_score = 1.0 if (
            learner.current_level and
            resource.min_level and
            resource.min_level <= learner.current_level
        ) else 0.5
        scores.append(level_score)
        weights.append(0.40)

        # Theme match with goals (30%)
        theme_score = 0.5
        if learner.primary_goal_type and resource.theme:
            if learner.primary_goal_type.lower() in str(resource.theme).lower():
                theme_score = 1.0
        scores.append(theme_score)
        weights.append(0.30)

        # Quality/rating (20%)
        rating_score = 0.5
        if resource.average_rating:
            rating_score = float(resource.average_rating) / 5.0
        scores.append(rating_score)
        weights.append(0.20)

        # Format accessibility (10%)
        format_score = 1.0 if resource.is_digital else 0.8
        scores.append(format_score)
        weights.append(0.10)

        # Calculate weighted average
        total_weight = sum(weights)
        weighted_sum = sum(s * w for s, w in zip(scores, weights))
        final_score = weighted_sum / total_weight if total_weight > 0 else 0.5

        return min(1.0, max(0.0, final_score))

    @staticmethod
    def _generate_recommendation_reason(
        resource: LiteracyResource,
        learner: LiteracyLearner
    ) -> str:
        """Generate a human-readable reason for the recommendation."""
        if resource.is_featured:
            return "Featured resource for your level"

        if resource.average_rating and resource.average_rating >= 4.5:
            return "Highly rated by learners"

        if resource.theme and learner.primary_goal_type:
            if str(resource.theme) in learner.primary_goal_type.lower():
                return f"Matches your {learner.primary_goal_type.replace('_', ' ').lower()} goal"

        return "Recommended for your level"
