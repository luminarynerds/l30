# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for vetting pipeline orchestrator."""
import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from app.services.vetting.models import TrackResult, TrackStatus, PipelineResult
from app.services.vetting.pipeline import VettingPipeline


@pytest.fixture
def pipeline():
    return VettingPipeline()


def _mock_track(track: str, status: TrackStatus = TrackStatus.PASS, score: float = 80.0):
    return TrackResult(track=track, status=status, score=score)


@pytest.mark.asyncio
async def test_full_pipeline_all_pass(pipeline):
    with patch.object(pipeline, "_run_dedup", new_callable=AsyncMock, return_value=(False, None, 0.1)):
        with patch.object(pipeline, "_run_tracks", new_callable=AsyncMock, return_value=[
            _mock_track("plagiarism", TrackStatus.PASS, 5),
            _mock_track("cover_art", TrackStatus.PASS),
            _mock_track("content", TrackStatus.PASS, 82),
            _mock_track("accessibility", TrackStatus.PASS, 90),
        ]):
            result = await pipeline.run(
                ebook_id=1,
                file_path="/uploads/test.epub",
                file_format="epub",
                cover_path="/uploads/cover.jpg",
                cover_art_origin="original",
                cover_proof_path=None,
                title="Test Book",
                description="A test",
                author_name="Author",
            )
    assert isinstance(result, PipelineResult)
    assert result.traffic_light == "green"
    assert result.dedup_flagged is False
    assert len(result.tracks) == 4


@pytest.mark.asyncio
async def test_dedup_flagged_routes_yellow(pipeline):
    with patch.object(pipeline, "_run_dedup", new_callable=AsyncMock, return_value=(True, 42, 0.95)):
        with patch.object(pipeline, "_run_tracks", new_callable=AsyncMock, return_value=[
            _mock_track("plagiarism", TrackStatus.PASS, 5),
            _mock_track("cover_art", TrackStatus.PASS),
            _mock_track("content", TrackStatus.PASS, 82),
            _mock_track("accessibility", TrackStatus.PASS, 90),
        ]):
            result = await pipeline.run(
                ebook_id=1,
                file_path="/uploads/test.epub",
                file_format="epub",
                cover_path="/uploads/cover.jpg",
                cover_art_origin="original",
                cover_proof_path=None,
                title="Test Book",
                description="A test",
                author_name="Author",
            )
    assert result.traffic_light == "yellow"
    assert result.dedup_flagged is True
    assert result.dedup_similar_id == 42


@pytest.mark.asyncio
async def test_red_track_gives_red_light(pipeline):
    with patch.object(pipeline, "_run_dedup", new_callable=AsyncMock, return_value=(False, None, 0.1)):
        with patch.object(pipeline, "_run_tracks", new_callable=AsyncMock, return_value=[
            _mock_track("plagiarism", TrackStatus.FAIL, 75),
            _mock_track("cover_art", TrackStatus.PASS),
            _mock_track("content", TrackStatus.PASS, 82),
            _mock_track("accessibility", TrackStatus.PASS, 90),
        ]):
            result = await pipeline.run(
                ebook_id=1,
                file_path="/uploads/test.epub",
                file_format="epub",
                cover_path=None,
                cover_art_origin=None,
                cover_proof_path=None,
                title="Test",
                description="Test",
                author_name="Author",
            )
    assert result.traffic_light == "red"


@pytest.mark.asyncio
async def test_pipeline_result_storage_dict(pipeline):
    with patch.object(pipeline, "_run_dedup", new_callable=AsyncMock, return_value=(False, None, 0.1)):
        with patch.object(pipeline, "_run_tracks", new_callable=AsyncMock, return_value=[
            _mock_track("plagiarism", TrackStatus.PASS, 5),
            _mock_track("content", TrackStatus.FLAG, 55),
        ]):
            result = await pipeline.run(
                ebook_id=1,
                file_path="/uploads/test.epub",
                file_format="epub",
                cover_path=None,
                cover_art_origin=None,
                cover_proof_path=None,
                title="Test",
                description="Test",
                author_name="Author",
            )
    d = result.to_storage_dict()
    assert "plagiarism" in d
    assert "content" in d
    assert d["traffic_light"] == "yellow"


@pytest.mark.asyncio
async def test_pipeline_computes_content_hash(pipeline):
    with patch.object(pipeline, "_run_dedup", new_callable=AsyncMock, return_value=(False, None, 0.1)):
        with patch.object(pipeline, "_run_tracks", new_callable=AsyncMock, return_value=[
            _mock_track("content", TrackStatus.PASS, 82),
        ]):
            with patch("app.services.vetting.pipeline.extract_full_text", new_callable=AsyncMock, return_value="Some text " * 100):
                result = await pipeline.run(
                    ebook_id=1,
                    file_path="/uploads/test.epub",
                    file_format="epub",
                    cover_path=None,
                    cover_art_origin=None,
                    cover_proof_path=None,
                    title="Test",
                    description="Test",
                    author_name="Author",
                )
    assert result.content_text_hash is not None
    assert len(result.content_text_hash) == 32


@pytest.mark.asyncio
async def test_ai_paused_skips_ollama_tracks(pipeline):
    with patch.object(pipeline, "_check_ai_failure_rate", new_callable=AsyncMock, return_value=True):
        with patch.object(pipeline, "_run_dedup", new_callable=AsyncMock, return_value=(False, None, 0.1)):
            with patch("app.services.vetting.pipeline.extract_full_text", new_callable=AsyncMock, return_value="Text"):
                with patch.object(pipeline.plagiarism_service, "check", new_callable=AsyncMock, return_value=_mock_track("plagiarism")):
                    with patch.object(pipeline.accessibility_service, "check", new_callable=AsyncMock, return_value=_mock_track("accessibility")):
                        result = await pipeline.run(
                            ebook_id=1,
                            file_path="/uploads/test.epub",
                            file_format="epub",
                            cover_path=None,
                            cover_art_origin=None,
                            cover_proof_path=None,
                            title="Test",
                            description="Test",
                            author_name="Author",
                        )
    skipped = [t for t in result.tracks if t.status == TrackStatus.SKIPPED]
    assert len(skipped) >= 2
    skipped_names = {t.track for t in skipped}
    assert "content" in skipped_names
    assert "cover_art" in skipped_names
