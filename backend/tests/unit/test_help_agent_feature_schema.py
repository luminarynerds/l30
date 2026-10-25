# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""The admin features API exposes help_agent_enabled so the toggle can work."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent.parent))

import pytest

from app.schemas.organization_features import (
    OrganizationFeaturesBase,
    OrganizationFeaturesUpdate,
)


@pytest.mark.unit
class TestHelpAgentFeatureSchema:
    def test_update_accepts_help_agent_enabled(self):
        update = OrganizationFeaturesUpdate(help_agent_enabled=False)
        assert update.model_dump(exclude_unset=True) == {"help_agent_enabled": False}

    def test_response_defaults_help_agent_enabled_true(self):
        assert OrganizationFeaturesBase().help_agent_enabled is True

    def test_update_does_not_accept_notice_timestamp(self):
        with pytest.raises(Exception):
            OrganizationFeaturesUpdate(help_agent_notice_acknowledged_at="2026-01-01T00:00:00Z")


@pytest.mark.unit
class TestHelpAgentAvailable:
    """help_agent_available = hub URL and credential configured AND help_agent_enabled."""

    @staticmethod
    def _serialize(monkeypatch, *, url, credential, enabled):
        from types import SimpleNamespace

        from app.api.v1 import organization_features as api
        from app.services.organization_features_service import OrganizationFeaturesService

        features = OrganizationFeaturesService._create_default_features_instance()
        features.id = 1
        features.help_agent_enabled = enabled
        monkeypatch.setattr(
            api,
            "get_settings",
            lambda: SimpleNamespace(help_agent_hub_url=url, help_agent_hub_credential=credential),
        )
        return api._serialize_features(features)

    def test_available_when_hub_configured_and_enabled(self, monkeypatch):
        r = self._serialize(monkeypatch, url="https://hub", credential="c", enabled=True)
        assert r.help_agent_available is True

    def test_unavailable_without_hub(self, monkeypatch):
        r = self._serialize(monkeypatch, url="", credential="", enabled=True)
        assert r.help_agent_available is False
        r = self._serialize(monkeypatch, url="https://hub", credential="", enabled=True)
        assert r.help_agent_available is False

    def test_unavailable_when_admin_turned_it_off(self, monkeypatch):
        r = self._serialize(monkeypatch, url="https://hub", credential="c", enabled=False)
        assert r.help_agent_available is False

    def test_update_schema_rejects_help_agent_available(self):
        with pytest.raises(Exception):
            OrganizationFeaturesUpdate(help_agent_available=True)
