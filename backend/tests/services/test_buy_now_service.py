# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for Buy It Now trigger logic."""
import pytest
from unittest.mock import AsyncMock

from app.services.buy_now_service import (
    should_show_buy_now,
    BuyNowConfig,
    DemandLevel,
    compute_demand_level,
)


@pytest.mark.asyncio
async def test_buy_now_below_threshold():
    config = BuyNowConfig(min_holds_ratio=3, min_absolute_holds=3)
    result = await should_show_buy_now(db=AsyncMock(), ebook_id=1, active_holds=2, total_copies=1, config=config, force_override=None)
    assert result is False


@pytest.mark.asyncio
async def test_buy_now_above_threshold():
    config = BuyNowConfig(min_holds_ratio=3, min_absolute_holds=3)
    result = await should_show_buy_now(db=AsyncMock(), ebook_id=1, active_holds=4, total_copies=1, config=config, force_override=None)
    assert result is True


@pytest.mark.asyncio
async def test_buy_now_ratio_met_but_absolute_not():
    config = BuyNowConfig(min_holds_ratio=2, min_absolute_holds=5)
    result = await should_show_buy_now(db=AsyncMock(), ebook_id=1, active_holds=3, total_copies=1, config=config, force_override=None)
    assert result is False


@pytest.mark.asyncio
async def test_buy_now_force_on():
    config = BuyNowConfig(min_holds_ratio=3, min_absolute_holds=3)
    result = await should_show_buy_now(db=AsyncMock(), ebook_id=1, active_holds=0, total_copies=1, config=config, force_override=True)
    assert result is True


@pytest.mark.asyncio
async def test_buy_now_force_off():
    config = BuyNowConfig(min_holds_ratio=3, min_absolute_holds=3)
    result = await should_show_buy_now(db=AsyncMock(), ebook_id=1, active_holds=100, total_copies=1, config=config, force_override=False)
    assert result is False


@pytest.mark.asyncio
async def test_default_config():
    config = BuyNowConfig()
    assert config.min_holds_ratio == 15
    assert config.min_absolute_holds == 3
    assert config.growing_threshold == 5
    assert config.high_threshold == 10
    assert config.enabled is True


def test_compute_demand_level_none():
    config = BuyNowConfig()
    level, progress = compute_demand_level(2, 1, config)
    assert level == DemandLevel.NONE
    assert 0.0 <= progress <= 1.0


def test_compute_demand_level_growing():
    config = BuyNowConfig()
    level, progress = compute_demand_level(6, 1, config)
    assert level == DemandLevel.GROWING
    assert 0.0 < progress < 1.0


def test_compute_demand_level_high():
    config = BuyNowConfig()
    level, progress = compute_demand_level(12, 1, config)
    assert level == DemandLevel.HIGH
    assert 0.0 < progress < 1.0


def test_compute_demand_level_card_available():
    config = BuyNowConfig()
    level, progress = compute_demand_level(15, 1, config)
    assert level == DemandLevel.CARD_AVAILABLE
    assert progress == 1.0


def test_compute_demand_level_disabled():
    config = BuyNowConfig(enabled=False)
    level, progress = compute_demand_level(100, 1, config)
    assert level == DemandLevel.NONE
    assert progress == 0.0


def test_compute_demand_level_zero_copies():
    config = BuyNowConfig()
    level, progress = compute_demand_level(20, 0, config)
    assert level == DemandLevel.CARD_AVAILABLE
