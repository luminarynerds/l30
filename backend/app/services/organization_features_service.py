"""Service for managing organization-wide feature toggles."""

import logging
from datetime import datetime, timezone
from typing import Any, Dict

from sqlalchemy import select
from sqlalchemy.exc import NoResultFound, ProgrammingError
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.organization_features import OrganizationFeatures
from ..models.user import User

logger = logging.getLogger(__name__)


class OrganizationFeaturesService:
    """Service for organization features management."""

    @staticmethod
    def _create_default_features_instance() -> OrganizationFeatures:
        """
        Create a default OrganizationFeatures instance without persisting to DB.
        Used when the table doesn't exist.

        Returns:
            OrganizationFeatures instance with default values.
        """
        return OrganizationFeatures(
            id=0,  # Placeholder ID for in-memory instance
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
            self_checkout_enabled=True,
            seed_library_enabled=False,
            acquisition_enabled=True,
            indie_platform_enabled=True,
            learning_platform_enabled=True,
            home_delivery_enabled=True,
            ai_tools_enabled=True,
            makerspace_enabled=True,
            meeting_rooms_enabled=True,
            events_enabled=True,
            ill_enabled=True,
            genealogy_enabled=True,
            free_ebooks_enabled=True,
            outreach_enabled=True,
            enabled_focus_modes=["pomodoro", "zen", "timed"],
            enabled_themes=["light", "dark", "high-contrast"],
            enabled_fonts=["default", "dyslexia-friendly", "large"],
            default_daily_goal_minutes=30,
            max_holds_per_patron=10,
            max_checkouts_per_patron=5,
            configuration={},
            age_group_limits=None,
            created_at=datetime.now(timezone.utc),
            updated_at=None,
            updated_by_id=None,
        )

    @staticmethod
    async def get_or_create_features(db: AsyncSession) -> OrganizationFeatures:
        """
        Get the singleton organization features record.
        Creates with defaults if doesn't exist.

        Gracefully handles the case where the organization_features table
        doesn't exist by returning default feature values.

        Returns:
            OrganizationFeatures instance (either from DB or defaults)
        """
        try:
            result = await db.execute(select(OrganizationFeatures))
            features = result.scalar_one_or_none()

            if not features:
                logger.info("Creating default organization features in database")
                features = OrganizationFeaturesService._create_default_features_instance()
                db.add(features)
                await db.commit()
                await db.refresh(features)

            return features

        except ProgrammingError as e:
            # Handle the case where the organization_features table doesn't exist
            if "organization_features" in str(e) or "relation" in str(e).lower():
                logger.warning(
                    "Organization features table does not exist. "
                    "Returning default feature settings. "
                    "This is expected during initial setup or before migrations are run."
                )
                return OrganizationFeaturesService._create_default_features_instance()
            else:
                # Re-raise if it's a different programming error
                raise

    @staticmethod
    async def update_features(
        db: AsyncSession, update_data: Dict[str, Any], updated_by: User
    ) -> OrganizationFeatures:
        """
        Update organization features.

        Args:
            db: Database session
            update_data: Dictionary of fields to update
            updated_by: Admin user making the change

        Returns:
            Updated OrganizationFeatures instance

        Raises:
            ProgrammingError: If the table doesn't exist (will be caught at endpoint level)
        """
        try:
            features = await OrganizationFeaturesService.get_or_create_features(db)

            # Update only provided fields
            for key, value in update_data.items():
                if key != "reason" and hasattr(features, key):
                    setattr(features, key, value)

            features.updated_at = datetime.now(timezone.utc)
            features.updated_by_id = updated_by.id

            await db.commit()
            await db.refresh(features)

            logger.info(
                f"Organization features updated by {updated_by.email}. "
                f"Reason: {update_data.get('reason', 'Not provided')}"
            )

            return features

        except ProgrammingError as e:
            # If table doesn't exist, log warning and raise (update requires table)
            if "organization_features" in str(e) or "relation" in str(e).lower():
                logger.error(
                    "Cannot update organization features: "
                    "organization_features table does not exist. "
                    "Run database migrations before attempting updates."
                )
            raise

    @staticmethod
    async def is_feature_enabled(db: AsyncSession, feature_name: str) -> bool:
        """
        Check if a specific feature is enabled.

        Gracefully handles missing table by returning default feature state.

        Args:
            db: Database session
            feature_name: Name of the feature (e.g., 'gamification_enabled')

        Returns:
            Boolean indicating if feature is enabled (defaults to True for unknown features)
        """
        try:
            features = await OrganizationFeaturesService.get_or_create_features(db)
            return getattr(features, feature_name, False)
        except ProgrammingError as e:
            # If table doesn't exist, return default state from in-memory instance
            if "organization_features" in str(e) or "relation" in str(e).lower():
                logger.debug(
                    f"Organization features table missing; returning default state for {feature_name}"
                )
                default_features = OrganizationFeaturesService._create_default_features_instance()
                return getattr(default_features, feature_name, False)
            else:
                raise
