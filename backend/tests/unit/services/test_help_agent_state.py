# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from datetime import datetime, timezone

import pytest

from app.core.config import get_settings
from app.services.help_agent.state import HelpAgentState, get_help_agent_state
from app.services.organization_features_service import OrganizationFeaturesService


@pytest.fixture
def hub_configured(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "help_agent_hub_url", "https://hub.example.test")
    monkeypatch.setattr(settings, "help_agent_hub_credential", "test-credential")


@pytest.fixture
async def org_features(db):
    features = await OrganizationFeaturesService.get_or_create_features(db)
    features.help_agent_enabled = True
    features.help_agent_notice_acknowledged_at = None
    await db.commit()
    return features


async def test_state_off_when_hub_not_configured(db, monkeypatch):
    monkeypatch.setattr(get_settings(), "help_agent_hub_url", "")
    assert await get_help_agent_state(db) == HelpAgentState.OFF_NO_HUB


async def test_state_off_when_only_credential_missing(db, hub_configured, monkeypatch):
    monkeypatch.setattr(get_settings(), "help_agent_hub_credential", "")
    assert await get_help_agent_state(db) == HelpAgentState.OFF_NO_HUB


async def test_state_needs_notice_by_default_when_hub_configured(db, hub_configured, org_features):
    assert await get_help_agent_state(db) == HelpAgentState.NEEDS_NOTICE


async def test_state_on_after_notice_acknowledged(db, hub_configured, org_features):
    org_features.help_agent_notice_acknowledged_at = datetime.now(timezone.utc)
    await db.commit()
    assert await get_help_agent_state(db) == HelpAgentState.ON


async def test_state_off_by_admin_wins_over_acknowledged(db, hub_configured, org_features):
    org_features.help_agent_notice_acknowledged_at = datetime.now(timezone.utc)
    org_features.help_agent_enabled = False
    await db.commit()
    assert await get_help_agent_state(db) == HelpAgentState.OFF_BY_ADMIN
