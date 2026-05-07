# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from datetime import datetime, timezone

from fastapi import HTTPException, status


def check_card_access(user, access_level: str = "digital") -> None:
    if user.card_type == "full":
        return

    if user.card_type == "temporary":
        now = datetime.now(timezone.utc)
        trial_active = (
            user.card_trial_expires_at is not None
            and user.card_trial_expires_at > now
        )

        if access_level == "physical":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="A full library card is required for physical items. Visit the library to upgrade your temporary card.",
            )

        if not trial_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your temporary card has expired. Visit the library to get a full card and access everything.",
            )

        return

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Valid library card required.",
    )
