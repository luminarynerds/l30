"""Service for managing organization-wide feature toggles."""

import logging
from datetime import datetime
from typing import Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.exc import NoResultFound

from ..models.organization_features import OrganizationFeatures
from ..models.user import User

logger = logging.getLogger(__name__)


class OrganizationFeaturesService:
    """Service for organization features management."""
    
    @staticmethod
    async def get_or_create_features(db: AsyncSession) -> OrganizationFeatures:
        """
        Get the singleton organization features record.
        Creates with defaults if doesn't exist.
        """
        result = await db.execute(select(OrganizationFeatures))
        features = result.scalar_one_or_none()
        
        if not features:
            logger.info("Creating default organization features")
            features = OrganizationFeatures(
                gamification_enabled=True,
                reading_programs_enabled=True,
                board_features_enabled=True,
                training_modules_enabled=True,
                community_features_enabled=True,
                email_notifications_enabled=True,
                ernie_sightings_enabled=True,
                cookie_of_week_enabled=True,
                banned_books_tracking_enabled=True,
                patron_portal_enabled=True,
                enabled_focus_modes=["pomodoro", "zen", "timed"],
                enabled_themes=["light", "dark", "high-contrast"],
                enabled_fonts=["default", "dyslexia-friendly", "large"],
                default_daily_goal_minutes=30,
                max_holds_per_patron=10,
                max_checkouts_per_patron=5,
                configuration={}
            )
            db.add(features)
            await db.commit()
            await db.refresh(features)
        
        return features
    
    @staticmethod
    async def update_features(
        db: AsyncSession,
        update_data: Dict[str, Any],
        updated_by: User
    ) -> OrganizationFeatures:
        """
        Update organization features.
        
        Args:
            db: Database session
            update_data: Dictionary of fields to update
            updated_by: Admin user making the change
            
        Returns:
            Updated OrganizationFeatures instance
        """
        features = await OrganizationFeaturesService.get_or_create_features(db)
        
        # Update only provided fields
        for key, value in update_data.items():
            if key != "reason" and hasattr(features, key):
                setattr(features, key, value)
        
        features.updated_at = datetime.utcnow()
        features.updated_by_id = updated_by.id
        
        await db.commit()
        await db.refresh(features)
        
        logger.info(
            f"Organization features updated by {updated_by.email}. "
            f"Reason: {update_data.get('reason', 'Not provided')}"
        )
        
        return features
    
    @staticmethod
    async def is_feature_enabled(db: AsyncSession, feature_name: str) -> bool:
        """
        Check if a specific feature is enabled.
        
        Args:
            db: Database session
            feature_name: Name of the feature (e.g., 'gamification_enabled')
            
        Returns:
            Boolean indicating if feature is enabled
        """
        features = await OrganizationFeaturesService.get_or_create_features(db)
        return getattr(features, feature_name, False)
