# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Startup catch-up should honor the regular scheduler's email switch."""

from unittest.mock import AsyncMock, MagicMock

import pytest

from app.core.config import get_settings
from app.services.schedulers import startup_catchup


@pytest.mark.asyncio
@pytest.mark.parametrize("enabled", [False, True])
async def test_daily_jobs_match_email_configuration(monkeypatch, enabled):
    monkeypatch.setattr(get_settings(), "resend_api_key", "test" if enabled else "")
    overdue = "daily_overdue_notifications"
    retention = "daily_data_retention"
    jobs = {overdue: None, retention: None}
    monkeypatch.setattr(startup_catchup, "DAILY_JOBS_TO_CATCHUP", jobs)
    session = MagicMock()
    no_previous_run = MagicMock()
    no_previous_run.scalar_one_or_none.return_value = None
    session.return_value.__aenter__.return_value.execute = AsyncMock(return_value=no_previous_run)
    monkeypatch.setattr(startup_catchup, "AsyncSessionLocal", session)
    result = await startup_catchup.check_and_catchup_daily_jobs()
    assert (overdue in result["triggered_jobs"]) is enabled
    assert (overdue in result["skipped_jobs"]) is not enabled
    assert retention in result["triggered_jobs"]
