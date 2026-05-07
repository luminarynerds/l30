# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for cover art verification service."""
import pytest
from unittest.mock import AsyncMock, patch
from app.services.vetting.models import TrackStatus
from app.services.vetting.cover_art import CoverArtService


@pytest.fixture
def service():
    return CoverArtService(tineye_api_key="test-key")


@pytest.fixture
def unconfigured_service():
    return CoverArtService(tineye_api_key="")


@pytest.mark.asyncio
async def test_pass_original_with_no_matches(service):
    with patch.object(service, "_tineye_search", new_callable=AsyncMock, return_value=[]):
        with patch.object(service, "_ollama_assess", new_callable=AsyncMock, return_value={
            "ai_generated_likelihood": 10, "stock_photo_likelihood": 5
        }):
            result = await service.check(
                cover_path="/uploads/covers/123.jpg",
                cover_art_origin="original",
                cover_proof_path=None,
            )
    assert result.status == TrackStatus.PASS


@pytest.mark.asyncio
async def test_flag_when_tineye_finds_similar(service):
    matches = [{"url": "http://stock.com/img.jpg", "score": 75}]
    with patch.object(service, "_tineye_search", new_callable=AsyncMock, return_value=matches):
        with patch.object(service, "_ollama_assess", new_callable=AsyncMock, return_value={
            "ai_generated_likelihood": 10, "stock_photo_likelihood": 5
        }):
            result = await service.check(
                cover_path="/uploads/covers/123.jpg",
                cover_art_origin="original",
                cover_proof_path=None,
            )
    assert result.status == TrackStatus.FLAG
    assert len(result.details["tineye_matches"]) == 1


@pytest.mark.asyncio
async def test_fail_when_exact_match_found(service):
    matches = [{"url": "http://other-book.com/cover.jpg", "score": 100}]
    with patch.object(service, "_tineye_search", new_callable=AsyncMock, return_value=matches):
        with patch.object(service, "_ollama_assess", new_callable=AsyncMock, return_value={
            "ai_generated_likelihood": 10, "stock_photo_likelihood": 5
        }):
            result = await service.check(
                cover_path="/uploads/covers/123.jpg",
                cover_art_origin="original",
                cover_proof_path=None,
            )
    assert result.status == TrackStatus.FAIL


@pytest.mark.asyncio
async def test_commissioned_without_proof_flags(service):
    with patch.object(service, "_tineye_search", new_callable=AsyncMock, return_value=[]):
        with patch.object(service, "_ollama_assess", new_callable=AsyncMock, return_value={
            "ai_generated_likelihood": 10, "stock_photo_likelihood": 5
        }):
            result = await service.check(
                cover_path="/uploads/covers/123.jpg",
                cover_art_origin="commissioned",
                cover_proof_path=None,
            )
    assert result.status == TrackStatus.FLAG
    assert "proof" in str(result.details).lower()


@pytest.mark.asyncio
async def test_skips_tineye_when_not_configured(unconfigured_service):
    with patch.object(unconfigured_service, "_ollama_assess", new_callable=AsyncMock, return_value={
        "ai_generated_likelihood": 10, "stock_photo_likelihood": 5
    }):
        result = await unconfigured_service.check(
            cover_path="/uploads/covers/123.jpg",
            cover_art_origin="original",
            cover_proof_path=None,
        )
    assert result.status in (TrackStatus.PASS, TrackStatus.FLAG)
    assert result.details.get("tineye_skipped") is True


@pytest.mark.asyncio
async def test_no_cover_returns_skipped(service):
    result = await service.check(
        cover_path=None,
        cover_art_origin=None,
        cover_proof_path=None,
    )
    assert result.status == TrackStatus.SKIPPED
