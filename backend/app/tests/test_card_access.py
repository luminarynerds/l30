# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from datetime import datetime, timedelta, timezone
from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException

from app.api.v1._core.card_access import check_card_access


def _make_user(card_type="full", trial_expires_at=None):
    user = MagicMock()
    user.card_type = card_type
    user.card_trial_expires_at = trial_expires_at
    return user


def test_full_card_has_access():
    user = _make_user(card_type="full")
    # Should not raise
    check_card_access(user, access_level="digital")
    check_card_access(user, access_level="physical")


def test_temp_card_active_trial_digital_access():
    user = _make_user(
        card_type="temporary",
        trial_expires_at=datetime.now(timezone.utc) + timedelta(days=3),
    )
    # Should not raise for digital
    check_card_access(user, access_level="digital")


def test_temp_card_active_trial_no_physical_access():
    user = _make_user(
        card_type="temporary",
        trial_expires_at=datetime.now(timezone.utc) + timedelta(days=3),
    )
    with pytest.raises(HTTPException) as exc_info:
        check_card_access(user, access_level="physical")
    assert exc_info.value.status_code == 403


def test_temp_card_expired_trial_no_access():
    user = _make_user(
        card_type="temporary",
        trial_expires_at=datetime.now(timezone.utc) - timedelta(days=1),
    )
    with pytest.raises(HTTPException) as exc_info:
        check_card_access(user, access_level="digital")
    assert exc_info.value.status_code == 403
