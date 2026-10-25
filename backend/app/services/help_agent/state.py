# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Whether the staff "Get help" agent is available, and why not."""

from enum import StrEnum

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.services.organization_features_service import OrganizationFeaturesService


class HelpAgentState(StrEnum):
    OFF_NO_HUB = "off_no_hub"
    OFF_BY_ADMIN = "off_by_admin"
    NEEDS_NOTICE = "needs_notice"
    ON = "on"


async def get_help_agent_state(db: AsyncSession) -> HelpAgentState:
    settings = get_settings()
    if not (settings.help_agent_hub_url and settings.help_agent_hub_credential):
        return HelpAgentState.OFF_NO_HUB
    features = await OrganizationFeaturesService.get_or_create_features(db)
    if not features.help_agent_enabled:
        return HelpAgentState.OFF_BY_ADMIN
    if features.help_agent_notice_acknowledged_at is None:
        return HelpAgentState.NEEDS_NOTICE
    return HelpAgentState.ON
