# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Centralized Validation Service

Consolidates validation functions scattered across the codebase into a single
reusable service. Provides consistent validation for common operations like
email, password, entity existence checks, and status transitions.

Usage:
    from services.validation_service import validation_service

    # Basic field validation
    validation_service.validate_email("user@example.com")
    validation_service.validate_password("SecurePass123!")

    # Entity existence checks
    await validation_service.check_user_exists(user_id, db)
    await validation_service.check_catalog_item_exists(item_id, db)

    # Complex validations
    await validation_service.validate_status_transition(
        current_status="ACTIVE",
        new_status="ARCHIVED",
        status_enum=UserStatus
    )
"""

import logging
import re
from typing import Type, Optional, Any
from enum import Enum

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)


class ValidationService:
    """Centralized validation service for API operations."""

    # Email validation pattern (RFC 5322 simplified)
    EMAIL_PATTERN = re.compile(
        r"^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$"
    )

    # Password requirements: min 8 chars, uppercase, lowercase, digit, special char
    PASSWORD_PATTERN = re.compile(
        r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$"
    )

    # Name validation: alphanumeric, spaces, hyphens, apostrophes
    NAME_PATTERN = re.compile(r"^[a-zA-Z\s'-]{2,100}$")

    # Slug validation: alphanumeric, hyphens, underscores
    SLUG_PATTERN = re.compile(r"^[a-z0-9_-]{1,100}$")

    def validate_email(self, email: str) -> str:
        """
        Validate email format.

        Args:
            email: Email address to validate

        Returns:
            Normalized email (lowercase)

        Raises:
            HTTPException: If email format is invalid
        """
        email = email.strip().lower()

        if not email or len(email) > 254:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid email address",
            )

        if not self.EMAIL_PATTERN.match(email):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email format is invalid",
            )

        return email

    def validate_password(
        self,
        password: str,
        min_length: int = 8,
        require_uppercase: bool = True,
        require_lowercase: bool = True,
        require_digit: bool = True,
        require_special: bool = True,
    ) -> None:
        """
        Validate password strength.

        Args:
            password: Password to validate
            min_length: Minimum password length
            require_uppercase: Must contain uppercase letter
            require_lowercase: Must contain lowercase letter
            require_digit: Must contain digit
            require_special: Must contain special character (@$!%*?&)

        Raises:
            HTTPException: If password doesn't meet requirements
        """
        if not password or len(password) < min_length:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Password must be at least {min_length} characters long",
            )

        if require_uppercase and not any(c.isupper() for c in password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password must contain at least one uppercase letter",
            )

        if require_lowercase and not any(c.islower() for c in password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password must contain at least one lowercase letter",
            )

        if require_digit and not any(c.isdigit() for c in password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password must contain at least one digit",
            )

        if require_special and not any(c in "@$!%*?&" for c in password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password must contain at least one special character (@$!%*?&)",
            )

    def validate_name(self, name: str, field_name: str = "name") -> str:
        """
        Validate name format.

        Args:
            name: Name to validate
            field_name: Name of the field (for error messages)

        Returns:
            Trimmed name

        Raises:
            HTTPException: If name format is invalid
        """
        name = name.strip() if name else ""

        if not name or len(name) < 2 or len(name) > 100:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{field_name} must be between 2 and 100 characters",
            )

        if not self.NAME_PATTERN.match(name):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{field_name} contains invalid characters",
            )

        return name

    def validate_slug(self, slug: str) -> str:
        """
        Validate slug format (URL-friendly identifier).

        Args:
            slug: Slug to validate

        Returns:
            Validated slug

        Raises:
            HTTPException: If slug format is invalid
        """
        slug = slug.strip().lower() if slug else ""

        if not slug or len(slug) > 100:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Slug must be between 1 and 100 characters",
            )

        if not self.SLUG_PATTERN.match(slug):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Slug must contain only lowercase letters, numbers, hyphens, and underscores",
            )

        return slug

    def validate_url(self, url: str, field_name: str = "URL") -> str:
        """
        Validate URL format.

        Args:
            url: URL to validate
            field_name: Name of the field (for error messages)

        Returns:
            Validated URL

        Raises:
            HTTPException: If URL format is invalid
        """
        url = url.strip() if url else ""

        if not url:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{field_name} is required",
            )

        if not url.startswith(("http://", "https://")):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{field_name} must start with http:// or https://",
            )

        if len(url) > 2048:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{field_name} is too long (max 2048 characters)",
            )

        return url

    def validate_range(
        self,
        value: int,
        min_val: int,
        max_val: int,
        field_name: str = "value",
    ) -> int:
        """
        Validate numeric range.

        Args:
            value: Value to validate
            min_val: Minimum allowed value
            max_val: Maximum allowed value
            field_name: Name of the field (for error messages)

        Returns:
            Validated value

        Raises:
            HTTPException: If value is outside valid range
        """
        if value < min_val or value > max_val:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{field_name} must be between {min_val} and {max_val}",
            )

        return value

    def validate_enum(
        self,
        value: str,
        enum_class: Type[Enum],
        field_name: str = "value",
    ) -> Enum:
        """
        Validate enum value.

        Args:
            value: Value to validate
            enum_class: Enum class to validate against
            field_name: Name of the field (for error messages)

        Returns:
            Validated enum value

        Raises:
            HTTPException: If value is not in enum
        """
        try:
            return enum_class(value)
        except ValueError:
            valid_values = [e.value for e in enum_class]
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{field_name} must be one of: {', '.join(valid_values)}",
            )

    async def check_user_exists(
        self,
        user_id: int,
        db: AsyncSession,
        raise_on_missing: bool = True,
    ) -> Optional[Any]:
        """
        Check if user exists by ID.

        Args:
            user_id: User ID to check
            db: Database session
            raise_on_missing: Raise HTTPException if user not found

        Returns:
            User object if found, None otherwise

        Raises:
            HTTPException: If user not found and raise_on_missing=True
        """
        from ..models.user import User

        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()

        if not user and raise_on_missing:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found",
            )

        return user

    async def check_user_by_email_exists(
        self,
        email: str,
        db: AsyncSession,
        raise_on_missing: bool = True,
    ) -> Optional[Any]:
        """
        Check if user exists by email.

        Args:
            email: User email to check
            db: Database session
            raise_on_missing: Raise HTTPException if user not found

        Returns:
            User object if found, None otherwise

        Raises:
            HTTPException: If user not found and raise_on_missing=True
        """
        from ..models.user import User

        email = self.validate_email(email)
        result = await db.execute(
            select(User).where(User.email == email)
        )
        user = result.scalar_one_or_none()

        if not user and raise_on_missing:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found",
            )

        return user

    async def check_catalog_item_exists(
        self,
        item_id: int,
        db: AsyncSession,
        raise_on_missing: bool = True,
    ) -> Optional[Any]:
        """
        Check if catalog item exists by ID.

        Args:
            item_id: Catalog item ID to check
            db: Database session
            raise_on_missing: Raise HTTPException if item not found

        Returns:
            CatalogItem object if found, None otherwise

        Raises:
            HTTPException: If item not found and raise_on_missing=True
        """
        from ..models.catalog import CatalogItem

        result = await db.execute(
            select(CatalogItem).where(CatalogItem.id == item_id)
        )
        item = result.scalar_one_or_none()

        if not item and raise_on_missing:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Catalog item not found",
            )

        return item

    async def check_entity_exists(
        self,
        model: Type[Any],
        entity_id: int,
        db: AsyncSession,
        id_field: str = "id",
        entity_name: str = "resource",
    ) -> Optional[Any]:
        """
        Generic check if entity exists.

        Args:
            model: SQLAlchemy model class
            entity_id: Entity ID to check
            db: Database session
            id_field: Name of the ID field (default: "id")
            entity_name: Name of entity for error messages

        Returns:
            Entity object if found, None otherwise

        Raises:
            HTTPException: If entity not found
        """
        id_attr = getattr(model, id_field)
        result = await db.execute(
            select(model).where(id_attr == entity_id)
        )
        entity = result.scalar_one_or_none()

        if not entity:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"{entity_name} not found",
            )

        return entity

    def validate_status_transition(
        self,
        current_status: str,
        new_status: str,
        allowed_transitions: dict[str, list[str]],
        status_name: str = "status",
    ) -> None:
        """
        Validate status transition is allowed.

        Args:
            current_status: Current status value
            new_status: New status value
            allowed_transitions: Dict mapping current -> allowed new statuses
            status_name: Name of status field (for error messages)

        Raises:
            HTTPException: If transition is not allowed
        """
        if current_status not in allowed_transitions:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unknown {status_name}: {current_status}",
            )

        if new_status not in allowed_transitions[current_status]:
            allowed = ", ".join(allowed_transitions[current_status])
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot transition from {current_status} to {new_status}. Allowed: {allowed}",
            )

    def validate_non_empty_string(
        self,
        value: str,
        field_name: str = "field",
        max_length: Optional[int] = None,
        min_length: int = 1,
    ) -> str:
        """
        Validate string is not empty.

        Args:
            value: String to validate
            field_name: Name of field (for error messages)
            max_length: Maximum string length
            min_length: Minimum string length

        Returns:
            Trimmed value

        Raises:
            HTTPException: If validation fails
        """
        value = value.strip() if value else ""

        if len(value) < min_length:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{field_name} is required",
            )

        if max_length and len(value) > max_length:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{field_name} cannot exceed {max_length} characters",
            )

        return value

    def validate_positive_integer(
        self,
        value: int,
        field_name: str = "value",
        allow_zero: bool = False,
    ) -> int:
        """
        Validate integer is positive.

        Args:
            value: Integer to validate
            field_name: Name of field (for error messages)
            allow_zero: Allow zero as valid value

        Returns:
            Validated value

        Raises:
            HTTPException: If value is not positive
        """
        min_val = 0 if allow_zero else 1

        if value < min_val:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{field_name} must be greater than {min_val - 1}",
            )

        return value


# Singleton instance
validation_service = ValidationService()
