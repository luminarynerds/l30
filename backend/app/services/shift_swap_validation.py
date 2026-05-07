# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Shift Swap Validation

Provides validation helpers for shift swap operations:
- Time range validation
- Date validation
- Shift overlap detection
- Business rule enforcement
"""

from datetime import date, time, datetime, timedelta
from typing import Tuple, Optional

from app.models import ShiftSwapListingType, ShiftType


class ShiftSwapValidationError(Exception):
    """Base exception for shift swap validation errors"""
    pass


class TimeValidationError(ShiftSwapValidationError):
    """Raised when time validation fails"""
    pass


class DateValidationError(ShiftSwapValidationError):
    """Raised when date validation fails"""
    pass


class ShiftValidationError(ShiftSwapValidationError):
    """Raised when shift validation fails"""
    pass


class ShiftSwapValidator:
    """Validator for shift swap operations"""

    @staticmethod
    def validate_time_range(start_time: time, end_time: time) -> None:
        """
        Validate that start time is before end time

        Args:
            start_time: Shift start time
            end_time: Shift end time

        Raises:
            TimeValidationError: If validation fails
        """
        if start_time >= end_time:
            raise TimeValidationError(
                f"Start time ({start_time}) must be before end time ({end_time})"
            )

        # Enforce maximum shift length (e.g., 12 hours)
        start_minutes = start_time.hour * 60 + start_time.minute
        end_minutes = end_time.hour * 60 + end_time.minute
        duration_minutes = end_minutes - start_minutes

        if duration_minutes > 12 * 60:  # 12 hours
            raise TimeValidationError(
                f"Shift duration cannot exceed 12 hours (requested: {duration_minutes // 60}h {duration_minutes % 60}m)"
            )

    @staticmethod
    def validate_shift_date(shift_date: date) -> None:
        """
        Validate that shift date is in the future

        Args:
            shift_date: Date of the shift

        Raises:
            DateValidationError: If validation fails
        """
        today = date.today()

        if shift_date < today:
            raise DateValidationError(
                f"Shift date ({shift_date}) cannot be in the past"
            )

        # Enforce maximum future date (e.g., 1 year)
        max_date = today + timedelta(days=365)
        if shift_date > max_date:
            raise DateValidationError(
                f"Shift date ({shift_date}) cannot be more than 1 year in the future"
            )

    @staticmethod
    def validate_expiration(expires_at: datetime, shift_date: date) -> None:
        """
        Validate that expiration is before shift date

        Args:
            expires_at: When the listing expires
            shift_date: Date of the shift

        Raises:
            DateValidationError: If validation fails
        """
        if expires_at.date() >= shift_date:
            raise DateValidationError(
                "Listing must expire before the shift date"
            )

    @staticmethod
    def validate_partial_shift(
        is_partial: bool,
        partial_description: Optional[str],
        shift_type: str
    ) -> None:
        """
        Validate partial shift configuration

        Args:
            is_partial: Whether this is a partial shift
            partial_description: Description of partial coverage
            shift_type: Type of shift

        Raises:
            ShiftValidationError: If validation fails
        """
        if is_partial:
            if not partial_description or len(partial_description.strip()) == 0:
                raise ShiftValidationError(
                    "Partial shifts require a description (e.g., '2-5pm of 12-5pm')"
                )

            if len(partial_description) > 255:
                raise ShiftValidationError(
                    "Partial shift description cannot exceed 255 characters"
                )

            # Allow partial shifts for all types
            if shift_type not in ["opening", "closing", "mid_day", "full_day", "partial"]:
                raise ShiftValidationError(
                    f"Invalid shift type: {shift_type}"
                )
        else:
            if shift_type == "partial" and not is_partial:
                raise ShiftValidationError(
                    "Shift type 'partial' requires is_partial=true"
                )

    @staticmethod
    def validate_swap_shift(
        swap_shift_date: Optional[date],
        swap_shift_start_time: Optional[str],
        swap_shift_end_time: Optional[str],
        listing_type: str
    ) -> None:
        """
        Validate swap shift details when claiming

        Args:
            swap_shift_date: Date of the swap shift
            swap_shift_start_time: Start time of swap
            swap_shift_end_time: End time of swap
            listing_type: Type of listing being claimed

        Raises:
            ShiftValidationError: If validation fails
        """
        # For "giving away" listings, a swap offer is optional
        # For "looking for" listings, a swap offer doesn't make sense
        if listing_type == "looking_for" and swap_shift_date:
            raise ShiftValidationError(
                "Cannot offer a swap when claiming a 'looking for' listing"
            )

        # If one swap field is provided, all must be provided
        swap_fields = [swap_shift_date, swap_shift_start_time, swap_shift_end_time]
        if any(swap_fields) and not all(swap_fields):
            raise ShiftValidationError(
                "Must provide date, start time, and end time for swap shift"
            )

        # Validate swap shift if provided
        if all(swap_fields):
            ShiftSwapValidator.validate_shift_date(swap_shift_date)

            # Parse times
            try:
                start = time.fromisoformat(swap_shift_start_time)
                end = time.fromisoformat(swap_shift_end_time)
                ShiftSwapValidator.validate_time_range(start, end)
            except ValueError as e:
                raise TimeValidationError(f"Invalid time format: {e}")

    @staticmethod
    def validate_message(message: Optional[str]) -> None:
        """
        Validate claim message

        Args:
            message: Message text

        Raises:
            ShiftValidationError: If validation fails
        """
        if message:
            if len(message) > 1000:
                raise ShiftValidationError(
                    "Message cannot exceed 1000 characters"
                )

    @staticmethod
    def validate_branch_id(branch_id: int) -> None:
        """
        Validate branch ID

        Args:
            branch_id: Branch ID to validate

        Raises:
            ShiftValidationError: If validation fails
        """
        if branch_id < 1:
            raise ShiftValidationError(
                "Branch ID must be a positive integer"
            )

    @staticmethod
    def validate_user_id(user_id: int) -> None:
        """
        Validate user ID

        Args:
            user_id: User ID to validate

        Raises:
            ShiftValidationError: If validation fails
        """
        if user_id < 1:
            raise ShiftValidationError(
                "User ID must be a positive integer"
            )

    @staticmethod
    def validate_shift_type(shift_type: str) -> None:
        """
        Validate shift type

        Args:
            shift_type: Type of shift

        Raises:
            ShiftValidationError: If validation fails
        """
        valid_types = ["opening", "closing", "mid_day", "full_day", "partial"]
        if shift_type not in valid_types:
            raise ShiftValidationError(
                f"Invalid shift type '{shift_type}'. Must be one of: {', '.join(valid_types)}"
            )

    @staticmethod
    def validate_listing_type(listing_type: str) -> None:
        """
        Validate listing type

        Args:
            listing_type: Type of listing

        Raises:
            ShiftValidationError: If validation fails
        """
        valid_types = ["giving_away", "looking_for"]
        if listing_type not in valid_types:
            raise ShiftValidationError(
                f"Invalid listing type '{listing_type}'. Must be one of: {', '.join(valid_types)}"
            )

    @staticmethod
    def validate_create_listing(
        branch_id: int,
        listing_type: str,
        shift_date: date,
        shift_start_time: time,
        shift_end_time: time,
        shift_type: str,
        is_partial: bool = False,
        partial_description: Optional[str] = None,
        expires_at: Optional[datetime] = None
    ) -> None:
        """
        Comprehensive validation for listing creation

        Args:
            All listing creation parameters

        Raises:
            ShiftSwapValidationError: If any validation fails
        """
        ShiftSwapValidator.validate_branch_id(branch_id)
        ShiftSwapValidator.validate_listing_type(listing_type)
        ShiftSwapValidator.validate_shift_date(shift_date)
        ShiftSwapValidator.validate_time_range(shift_start_time, shift_end_time)
        ShiftSwapValidator.validate_shift_type(shift_type)
        ShiftSwapValidator.validate_partial_shift(is_partial, partial_description, shift_type)

        if expires_at:
            ShiftSwapValidator.validate_expiration(expires_at, shift_date)

    @staticmethod
    def validate_claim_listing(
        listing_type: str,
        swap_shift_date: Optional[date] = None,
        swap_shift_start_time: Optional[str] = None,
        swap_shift_end_time: Optional[str] = None,
        message: Optional[str] = None
    ) -> None:
        """
        Comprehensive validation for claim creation

        Args:
            All claim parameters

        Raises:
            ShiftSwapValidationError: If any validation fails
        """
        ShiftSwapValidator.validate_listing_type(listing_type)
        ShiftSwapValidator.validate_swap_shift(
            swap_shift_date,
            swap_shift_start_time,
            swap_shift_end_time,
            listing_type
        )
        ShiftSwapValidator.validate_message(message)
