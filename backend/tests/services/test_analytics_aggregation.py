# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for analytics aggregation service."""
import pytest
from unittest.mock import AsyncMock, MagicMock
from datetime import date

from app.services.analytics_aggregation_service import (
    aggregate_author_metrics,
    aggregate_book_analytics,
)


@pytest.mark.asyncio
async def test_aggregate_author_metrics_creates_record():
    db = AsyncMock()
    mock_result = MagicMock()
    mock_result.scalar.return_value = 5
    mock_result.scalar_one_or_none.return_value = None
    mock_result.all.return_value = []
    db.execute.return_value = mock_result

    result = await aggregate_author_metrics(
        db=db, author_id=1, start_date=date(2026, 3, 1), end_date=date(2026, 3, 31), period="monthly",
    )
    assert result is not None
    assert db.add.called


@pytest.mark.asyncio
async def test_aggregate_book_analytics_creates_record():
    db = AsyncMock()
    mock_result = MagicMock()
    mock_result.scalar.return_value = 10
    mock_result.scalar_one_or_none.return_value = None
    mock_result.all.return_value = []
    db.execute.return_value = mock_result

    result = await aggregate_book_analytics(
        db=db, ebook_id=1, author_id=1, start_date=date(2026, 3, 1), end_date=date(2026, 3, 31), period="monthly",
    )
    assert result is not None
    assert db.add.called
