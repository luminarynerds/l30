# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Service for streamlined patron onboarding and registration."""

import logging
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import and_, or_, select

from ..models.reading import ReadingProgram, ReadingProgramType

logger = logging.getLogger(__name__)


async def check_summer_reading_active(db=None) -> bool:
    """Check if summer reading program is currently active.

    This is a placeholder for checking system settings or program calendar.
    In production, this would query the system settings or program database.

    Returns:
        True if summer reading is active, False otherwise
    """
    if db is not None:
        today = datetime.now(timezone.utc).date()
        result = await db.execute(
            select(ReadingProgram.id)
            .where(
                and_(
                    ReadingProgram.is_active.is_(True),
                    ReadingProgram.start_date <= today,
                    ReadingProgram.end_date >= today,
                    or_(
                        ReadingProgram.program_type == ReadingProgramType.summer,
                        ReadingProgram.name.ilike("%summer%"),
                    ),
                )
            )
            .limit(1)
        )
        return result.scalar_one_or_none() is not None

    # For now, assume summer reading is active June-August
    current_month = datetime.now(timezone.utc).month
    return 6 <= current_month <= 8


async def auto_enroll_summer_reading(user_id: int, db) -> bool:
    """Automatically enroll patron in summer reading program if active.

    Args:
        user_id: The user/patron ID
        db: Database session

    Returns:
        True if enrollment was successful or not applicable, False if
        enrollment could not be completed.
    """
    # Check if summer reading is active
    is_active = await check_summer_reading_active(db)
    if not is_active:
        logger.info(f"Summer reading not active, skipping enrollment for user {user_id}")
        return True

    # Auto-enrollment is not yet implemented - report honestly
    logger.warning(
        f"Summer reading auto-enrollment not implemented: user {user_id} was NOT "
        "enrolled. A SummerReadingEnrollment model and integration with the "
        "reading_registrations table is required to enable this feature."
    )
    return False


async def validate_and_normalize_address(
    address_line1: Optional[str],
    address_line2: Optional[str] = None,
    city: Optional[str] = None,
    state: Optional[str] = None,
    zip_code: Optional[str] = None,
) -> dict:
    """Validate and normalize patron address using local format checks.

    Performs basic local validation (field presence, length, character checks)
    and normalization (title-case, uppercase state codes). Does NOT call any
    external service such as USPS CASS or a geocoding API.

    Args:
        address_line1: Street address
        address_line2: Apt, Suite, Unit, etc.
        city: City name
        state: State code (2-letter abbreviation)
        zip_code: ZIP or ZIP+4 code

    Returns:
        Dictionary with normalized address components and a list of
        validation warnings, or error info if validation fails.
    """
    result = {
        "valid": True,
        "normalized": False,
        "address_line1": address_line1,
        "address_line2": address_line2,
        "city": city,
        "state": state,
        "zip_code": zip_code,
        "warnings": [],
    }

    try:
        # External validator integration is optional; run robust local validation/normalization.

        if not address_line1 or len(address_line1.strip()) < 5:
            result["valid"] = False
            result["warnings"].append("Street address is too short or missing")
            return result

        if not city or len(city.strip()) < 2:
            result["valid"] = False
            result["warnings"].append("City is required")
            return result

        if state and len(state) != 2:
            result["warnings"].append("State code should be 2 letters")

        if zip_code and not zip_code.replace("-", "").isdigit():
            result["warnings"].append("ZIP code should contain only digits and hyphens")

        # Normalize state to uppercase
        if state:
            result["state"] = state.upper()

        # Basic normalization
        result["address_line1"] = address_line1.strip().title() if address_line1 else None
        if address_line2:
            result["address_line2"] = address_line2.strip().upper() if address_line2 else None
        result["city"] = city.strip().title() if city else None

        result["normalized"] = True
        return result

    except Exception as e:
        logger.error(f"Address validation error: {e}")
        result["valid"] = False
        result["warnings"].append("Address validation failed due to an unexpected error")
        return result


async def get_address_suggestions(partial_address: str) -> list[dict]:
    """Get address suggestions based on partial input.

    Returns hardcoded placeholder suggestions for demonstration purposes.
    A production implementation would integrate with an address autocomplete
    API (e.g., SmartyStreets, Google Places, or USPS Web Tools) to provide
    real suggestions.

    Args:
        partial_address: Partial address string from user input (min 3 chars)

    Returns:
        List of matching address suggestion dictionaries (max 5).
    """
    if not partial_address or len(partial_address.strip()) < 3:
        return []

    try:
        suggestions = [
            {
                "address": "123 Main Street, Springfield, IL 62701",
                "city": "Springfield",
                "state": "IL",
                "zip_code": "62701",
            },
            {
                "address": "124 Main Street, Springfield, IL 62701",
                "city": "Springfield",
                "state": "IL",
                "zip_code": "62701",
            },
            {
                "address": "125 Market Street, Springfield, IL 62702",
                "city": "Springfield",
                "state": "IL",
                "zip_code": "62702",
            },
        ]

        # Filter suggestions based on partial address
        filtered = [
            s for s in suggestions
            if s["address"].lower().startswith(partial_address.lower())
        ]

        return filtered[:5]  # Return max 5 suggestions

    except Exception as e:
        logger.error(f"Failed to get address suggestions: {e}")
        return []


async def calculate_patron_type(
    age: Optional[int] = None,
    date_of_birth: Optional[str] = None,
) -> str:
    """Determine patron type based on age.

    Args:
        age: Age of patron
        date_of_birth: ISO format date of birth

    Returns:
        Patron type: 'child', 'teen', or 'adult'
    """
    # Default to adult if no age info
    if age is None and date_of_birth is None:
        return "adult"

    try:
        if age:
            calculated_age = age
        elif date_of_birth:
            from datetime import date
            birth_date = date.fromisoformat(date_of_birth)
            today = date.today()
            calculated_age = today.year - birth_date.year - (
                (today.month, today.day) < (birth_date.month, birth_date.day)
            )
        else:
            return "adult"

        if calculated_age < 13:
            return "child"
        elif calculated_age < 18:
            return "teen"
        else:
            return "adult"

    except Exception as e:
        logger.error(f"Failed to calculate patron type: {e}")
        return "adult"
