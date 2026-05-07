# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Dual-message error framework for L30 Library."""
from fastapi import HTTPException


class APIError(HTTPException):
    """HTTPException with user_message, staff_detail, and next_steps.
    
    This error class provides neurodivergent-friendly error messages that are
    clear, concise, and action-oriented. Each error includes:
    - user_message: Simple, jargon-free message for end users
    - staff_detail: Technical context for staff/support debugging
    - next_steps: Clear action items for the user to resolve the issue
    """
    
    def __init__(
        self,
        status_code: int,
        user_message: str,
        staff_detail: str,
        next_steps: list[str] | None = None,
    ) -> None:
        super().__init__(status_code=status_code, detail=user_message)
        self.staff_detail = staff_detail
        self.next_steps = next_steps or []
