"""Tests for Buy It Now trigger logic."""
import pytest
from unittest.mock import AsyncMock

from app.services.buy_now_service import should_show_buy_now, BuyNowConfig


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
    assert config.min_holds_ratio == 3
    assert config.min_absolute_holds == 3
    assert config.enabled is True
