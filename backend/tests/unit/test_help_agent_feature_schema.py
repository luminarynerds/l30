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
