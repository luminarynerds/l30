# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for plagiarism detection service."""
import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from app.services.vetting.models import TrackStatus
from app.services.vetting.plagiarism import PlagiarismService


@pytest.fixture
def service():
    return PlagiarismService(api_key="test-key", email="test@example.com")


@pytest.fixture
def unconfigured_service():
    return PlagiarismService(api_key="", email="")


@pytest.mark.asyncio
async def test_skips_when_not_configured(unconfigured_service):
    result = await unconfigured_service.check("Some text content")
    assert result.track == "plagiarism"
    assert result.status == TrackStatus.SKIPPED
    assert "not configured" in result.error


@pytest.mark.asyncio
async def test_skips_empty_text(service):
    result = await service.check("")
    assert result.status == TrackStatus.SKIPPED
    assert "empty" in result.error.lower()


@pytest.mark.asyncio
async def test_returns_pass_for_low_match(service):
    mock_response = {
        "scannedDocument": {"totalWords": 5000},
        "results": {"internet": [], "database": []},
        "statistics": {"identicalWords": 100, "similarWords": 50},
    }
    with patch.object(service, "_submit_and_poll", new_callable=AsyncMock, return_value=mock_response):
        result = await service.check("Some book text " * 500)
    assert result.status == TrackStatus.PASS
    assert result.score is not None
    assert result.score < 15


@pytest.mark.asyncio
async def test_returns_flag_for_medium_match(service):
    mock_response = {
        "scannedDocument": {"totalWords": 5000},
        "results": {
            "internet": [{"url": "http://example.com", "matchedWords": 1500}],
            "database": [],
        },
        "statistics": {"identicalWords": 1200, "similarWords": 300},
    }
    with patch.object(service, "_submit_and_poll", new_callable=AsyncMock, return_value=mock_response):
        result = await service.check("Some book text " * 500)
    assert result.status == TrackStatus.FLAG
    assert result.score >= 15


@pytest.mark.asyncio
async def test_returns_fail_for_high_match(service):
    mock_response = {
        "scannedDocument": {"totalWords": 5000},
        "results": {
            "internet": [{"url": "http://example.com/stolen", "matchedWords": 3500}],
            "database": [],
        },
        "statistics": {"identicalWords": 3000, "similarWords": 500},
    }
    with patch.object(service, "_submit_and_poll", new_callable=AsyncMock, return_value=mock_response):
        result = await service.check("Some book text " * 500)
    assert result.status == TrackStatus.FAIL
    assert result.score >= 50


@pytest.mark.asyncio
async def test_handles_api_error(service):
    with patch.object(service, "_submit_and_poll", new_callable=AsyncMock, side_effect=Exception("API down")):
        result = await service.check("Some book text " * 500)
    assert result.status == TrackStatus.ERROR
    assert "API down" in result.error
