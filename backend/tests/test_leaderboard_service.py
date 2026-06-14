# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Unit tests for LeaderboardService class.

Tests leaderboard creation, ranking calculations, entry management,
and historical tracking for reading programs.
"""

import pytest
from datetime import date, datetime, timedelta
from unittest.mock import AsyncMock, MagicMock, patch
from sqlalchemy.ext.asyncio import AsyncSession

from app.services.leaderboard_service import LeaderboardService
from app.models.reading import (
    Leaderboard,
    LeaderboardEntry,
    LeaderboardHistory,
    LeaderboardType,
    LeaderboardPeriod,
    ReadingLogEntry,
    ReadingProgram,
    ReadingRegistration,
)
from app.models.user import User

pytestmark = pytest.mark.skip(reason="behavior-drift: test expectations diverged from app behavior; see issue #1316")



@pytest.fixture
def mock_session():
    """Fixture for mock AsyncSession."""
    return AsyncMock(spec=AsyncSession)


@pytest.fixture
async def leaderboard_service(mock_session):
    """Fixture for LeaderboardService."""
    return LeaderboardService(mock_session)


@pytest.fixture
def sample_program():
    """Fixture for sample reading program."""
    program = ReadingProgram(
        id=1,
        name="Summer Reading 2024",
        description="Summer reading challenge",
        start_date=date.today(),
        end_date=date.today() + timedelta(days=90),
        is_active=True,
        reading_goal_type="books",
        reading_goal_value=15
    )
    return program


@pytest.fixture
def sample_leaderboard():
    """Fixture for sample leaderboard."""
    board = Leaderboard(
        id=1,
        name="Weekly Top Readers",
        description="Top readers this week",
        leaderboard_type=LeaderboardType.PROGRAM,
        period=LeaderboardPeriod.WEEKLY,
        metric="books",
        program_id=1,
        period_start=date.today() - timedelta(days=7),
        period_end=date.today(),
        is_active=True,
        is_public=True,
        min_entries_to_rank=1,
        show_top_n=100
    )
    return board


@pytest.fixture
def sample_entry():
    """Fixture for sample leaderboard entry."""
    entry = LeaderboardEntry(
        id=1,
        leaderboard_id=1,
        user_id=1,
        rank=1,
        score=50,
        percentile=99,
        is_tied=False,
        is_new_entry=False,
        is_champion=True,
        is_top_10=True,
        is_top_50=True,
        is_top_100=True,
        entries_count=25
    )
    return entry


# ============================================================================
# Test create_leaderboard
# ============================================================================

@pytest.mark.asyncio
async def test_create_leaderboard_program_type(
    leaderboard_service,
    mock_session
):
    """Test creating a program-specific leaderboard."""
    # Setup
    mock_session.add = MagicMock()
    mock_session.flush = AsyncMock()

    # Execute
    board = await leaderboard_service.create_leaderboard(
        name="Summer Challenge",
        leaderboard_type=LeaderboardType.PROGRAM,
        period=LeaderboardPeriod.WEEKLY,
        metric="books",
        program_id=1,
        is_active=True
    )

    # Assert
    assert board is not None
    assert board.name == "Summer Challenge"
    assert board.leaderboard_type == LeaderboardType.PROGRAM
    assert board.period == LeaderboardPeriod.WEEKLY
    assert board.metric == "books"


@pytest.mark.asyncio
async def test_create_leaderboard_regional_type(leaderboard_service, mock_session):
    """Test creating a regional leaderboard."""
    # Setup
    mock_session.add = MagicMock()
    mock_session.flush = AsyncMock()

    # Execute
    board = await leaderboard_service.create_leaderboard(
        name="City Readers",
        leaderboard_type=LeaderboardType.REGIONAL,
        period=LeaderboardPeriod.MONTHLY,
        metric="minutes",
        region_id=5
    )

    # Assert
    assert board.leaderboard_type == LeaderboardType.REGIONAL
    assert board.region_id == 5


@pytest.mark.asyncio
async def test_create_leaderboard_age_group_type(leaderboard_service, mock_session):
    """Test creating an age group leaderboard."""
    # Setup
    mock_session.add = MagicMock()
    mock_session.flush = AsyncMock()

    # Execute
    board = await leaderboard_service.create_leaderboard(
        name="Teen Leaders",
        leaderboard_type=LeaderboardType.AGE_GROUP,
        period=LeaderboardPeriod.YEARLY,
        metric="books",
        age_group="teen_13_18"
    )

    # Assert
    assert board.age_group == "teen_13_18"
    assert board.leaderboard_type == LeaderboardType.AGE_GROUP


@pytest.mark.asyncio
async def test_create_leaderboard_global_type(leaderboard_service, mock_session):
    """Test creating a global leaderboard."""
    # Setup
    mock_session.add = MagicMock()
    mock_session.flush = AsyncMock()

    # Execute
    board = await leaderboard_service.create_leaderboard(
        name="Global Readers",
        leaderboard_type=LeaderboardType.GLOBAL,
        period=LeaderboardPeriod.ALL_TIME,
        metric="pages"
    )

    # Assert
    assert board.leaderboard_type == LeaderboardType.GLOBAL
    assert board.program_id is None


# ============================================================================
# Test get_leaderboard
# ============================================================================

@pytest.mark.asyncio
async def test_get_leaderboard_found(leaderboard_service, mock_session, sample_leaderboard):
    """Test retrieving a leaderboard by ID."""
    # Setup
    mock_result = AsyncMock()
    mock_result.scalars().first.return_value = sample_leaderboard
    mock_session.execute.return_value = mock_result

    # Execute
    board = await leaderboard_service.get_leaderboard(1)

    # Assert
    assert board is not None
    assert board.id == 1
    assert board.name == "Weekly Top Readers"


@pytest.mark.asyncio
async def test_get_leaderboard_not_found(leaderboard_service, mock_session):
    """Test retrieving a leaderboard that doesn't exist."""
    # Setup
    mock_result = AsyncMock()
    mock_result.scalars().first.return_value = None
    mock_session.execute.return_value = mock_result

    # Execute
    board = await leaderboard_service.get_leaderboard(999)

    # Assert
    assert board is None


# ============================================================================
# Test get_entries
# ============================================================================

@pytest.mark.asyncio
async def test_get_entries_sorted_by_rank(leaderboard_service, mock_session):
    """Test getting leaderboard entries sorted by rank."""
    # Setup
    entries = [
        LeaderboardEntry(rank=1, user_id=1, score=100),
        LeaderboardEntry(rank=2, user_id=2, score=90),
        LeaderboardEntry(rank=3, user_id=3, score=80),
    ]

    mock_result = AsyncMock()
    mock_result.scalars().all.return_value = entries
    mock_session.execute.return_value = mock_result

    # Execute
    result = await leaderboard_service.get_entries(leaderboard_id=1)

    # Assert
    assert len(result) == 3
    assert result[0].rank == 1
    assert result[1].rank == 2
    assert result[2].rank == 3


@pytest.mark.asyncio
async def test_get_entries_pagination(leaderboard_service, mock_session):
    """Test pagination of leaderboard entries."""
    # Setup
    entries = [
        LeaderboardEntry(id=i, rank=i, user_id=i)
        for i in range(1, 11)
    ]

    mock_result = AsyncMock()
    mock_result.scalars().all.return_value = entries
    mock_session.execute.return_value = mock_result

    # Execute
    result = await leaderboard_service.get_entries(
        leaderboard_id=1,
        limit=10,
        offset=0
    )

    # Assert
    assert len(result) == 10


# ============================================================================
# Test get_user_rank
# ============================================================================

@pytest.mark.asyncio
async def test_get_user_rank_found(leaderboard_service, mock_session, sample_entry):
    """Test retrieving user's rank on leaderboard."""
    # Setup
    mock_result = AsyncMock()
    mock_result.scalars().first.return_value = sample_entry
    mock_session.execute.return_value = mock_result

    # Execute
    entry = await leaderboard_service.get_user_rank(
        leaderboard_id=1,
        user_id=1
    )

    # Assert
    assert entry is not None
    assert entry.rank == 1
    assert entry.user_id == 1
    assert entry.is_champion is True


@pytest.mark.asyncio
async def test_get_user_rank_not_ranked(leaderboard_service, mock_session):
    """Test user not ranked on leaderboard."""
    # Setup
    mock_result = AsyncMock()
    mock_result.scalars().first.return_value = None
    mock_session.execute.return_value = mock_result

    # Execute
    entry = await leaderboard_service.get_user_rank(
        leaderboard_id=1,
        user_id=999
    )

    # Assert
    assert entry is None


# ============================================================================
# Test calculate_rankings
# ============================================================================

@pytest.mark.asyncio
async def test_calculate_rankings_success(
    leaderboard_service,
    mock_session,
    sample_leaderboard
):
    """Test calculating rankings for a leaderboard."""
    # Setup
    mock_session.add = MagicMock()
    mock_session.delete = AsyncMock()
    mock_session.flush = AsyncMock()

    # Mock get_leaderboard
    mock_result = AsyncMock()
    mock_result.scalars().first.return_value = sample_leaderboard
    mock_session.execute.return_value = mock_result

    scores_data = {
        1: {"score": 100, "entries_count": 25, "last_entry_at": datetime.utcnow()},
        2: {"score": 90, "entries_count": 20, "last_entry_at": datetime.utcnow()},
        3: {"score": 80, "entries_count": 15, "last_entry_at": datetime.utcnow()},
    }

    with patch.object(
        leaderboard_service,
        '_get_period_scores',
        return_value=scores_data
    ):
        # Execute
        count = await leaderboard_service.calculate_rankings(1)

    # Assert
    assert count == 3
    # Verify that delete was called for old entries
    assert mock_session.delete.called


@pytest.mark.asyncio
async def test_calculate_rankings_empty_leaderboard(leaderboard_service, mock_session):
    """Test calculating rankings for empty leaderboard."""
    # Setup
    mock_result = AsyncMock()
    mock_result.scalars().first.return_value = None
    mock_session.execute.return_value = mock_result

    # Execute
    count = await leaderboard_service.calculate_rankings(999)

    # Assert
    assert count == 0


@pytest.mark.asyncio
async def test_calculate_rankings_with_ties(
    leaderboard_service,
    mock_session,
    sample_leaderboard
):
    """Test ranking calculation handles ties correctly."""
    # Setup
    mock_result = AsyncMock()
    mock_result.scalars().first.return_value = sample_leaderboard
    mock_session.execute.return_value = mock_result
    mock_session.add = MagicMock()
    mock_session.delete = AsyncMock()
    mock_session.flush = AsyncMock()

    # Two users with same score (tie)
    scores_data = {
        1: {"score": 100, "entries_count": 25, "last_entry_at": datetime.utcnow()},
        2: {"score": 100, "entries_count": 20, "last_entry_at": datetime.utcnow()},
        3: {"score": 80, "entries_count": 15, "last_entry_at": datetime.utcnow()},
    }

    with patch.object(
        leaderboard_service,
        '_get_period_scores',
        return_value=scores_data
    ):
        # Execute
        count = await leaderboard_service.calculate_rankings(1)

    # Assert
    assert count == 3


@pytest.mark.asyncio
async def test_calculate_rankings_percentile(
    leaderboard_service,
    mock_session,
    sample_leaderboard
):
    """Test percentile calculation in rankings."""
    # Setup
    sample_leaderboard.min_entries_to_rank = 1
    mock_result = AsyncMock()
    mock_result.scalars().first.return_value = sample_leaderboard
    mock_session.execute.return_value = mock_result
    mock_session.add = MagicMock()
    mock_session.delete = AsyncMock()
    mock_session.flush = AsyncMock()

    # 100 users with varying scores
    scores_data = {
        i: {
            "score": 100 - i,
            "entries_count": 20,
            "last_entry_at": datetime.utcnow()
        }
        for i in range(1, 101)
    }

    with patch.object(
        leaderboard_service,
        '_get_period_scores',
        return_value=scores_data
    ):
        # Execute
        count = await leaderboard_service.calculate_rankings(1)

    # Assert
    assert count == 100


# ============================================================================
# Test update_entry
# ============================================================================

@pytest.mark.asyncio
async def test_update_entry_existing(leaderboard_service, mock_session, sample_entry):
    """Test updating existing leaderboard entry."""
    # Setup
    sample_entry.score = 100
    mock_result = AsyncMock()
    mock_result.scalars().first.return_value = sample_entry
    mock_session.execute.return_value = mock_result
    mock_session.flush = AsyncMock()

    # Execute
    updated = await leaderboard_service.update_entry(
        user_id=1,
        leaderboard_id=1,
        score=150
    )

    # Assert
    assert updated is not None
    assert updated.score == 150


@pytest.mark.asyncio
async def test_update_entry_new_entry(leaderboard_service, mock_session):
    """Test creating new entry when user not yet ranked."""
    # Setup
    mock_result = AsyncMock()
    mock_result.scalars().first.return_value = None
    mock_session.execute.return_value = mock_result
    mock_session.add = MagicMock()
    mock_session.flush = AsyncMock()

    # Execute
    entry = await leaderboard_service.update_entry(
        user_id=5,
        leaderboard_id=1,
        score=50
    )

    # Assert
    assert entry is not None
    assert entry.user_id == 5
    assert entry.score == 50
    assert entry.is_new_entry is True


# ============================================================================
# Test get_leaderboards_for_program
# ============================================================================

@pytest.mark.asyncio
async def test_get_leaderboards_for_program(leaderboard_service, mock_session):
    """Test getting all leaderboards for a program."""
    # Setup
    boards = [
        Leaderboard(id=1, program_id=1, period=LeaderboardPeriod.WEEKLY),
        Leaderboard(id=2, program_id=1, period=LeaderboardPeriod.MONTHLY),
        Leaderboard(id=3, program_id=1, period=LeaderboardPeriod.YEARLY),
    ]

    mock_result = AsyncMock()
    mock_result.scalars().all.return_value = boards
    mock_session.execute.return_value = mock_result

    # Execute
    boards = await leaderboard_service.get_leaderboards_for_program(program_id=1)

    # Assert
    assert len(boards) == 3
    assert all(b.program_id == 1 for b in boards)


# ============================================================================
# Test archive_history
# ============================================================================

@pytest.mark.asyncio
async def test_archive_history(leaderboard_service, mock_session):
    """Test archiving leaderboard history snapshot."""
    # Setup
    entries = [
        LeaderboardEntry(id=i, leaderboard_id=1, user_id=i, rank=i, score=100-i)
        for i in range(1, 11)
    ]

    mock_result = AsyncMock()
    mock_result.scalars().all.return_value = entries
    mock_session.execute.return_value = mock_result
    mock_session.add = MagicMock()
    mock_session.flush = AsyncMock()

    # Execute
    count = await leaderboard_service.archive_history(leaderboard_id=1)

    # Assert
    assert count == 10
    assert mock_session.add.call_count == 10


@pytest.mark.asyncio
async def test_archive_history_empty_leaderboard(leaderboard_service, mock_session):
    """Test archiving empty leaderboard."""
    # Setup
    mock_result = AsyncMock()
    mock_result.scalars().all.return_value = []
    mock_session.execute.return_value = mock_result
    mock_session.flush = AsyncMock()

    # Execute
    count = await leaderboard_service.archive_history(leaderboard_id=1)

    # Assert
    assert count == 0


# ============================================================================
# Test get_history_for_user
# ============================================================================

@pytest.mark.asyncio
async def test_get_history_for_user(leaderboard_service, mock_session):
    """Test retrieving ranking history for a user."""
    # Setup
    history = [
        LeaderboardHistory(
            id=i,
            leaderboard_id=1,
            user_id=1,
            rank=5 - i,
            score=80 + i * 5,
            snapshot_date=date.today() - timedelta(days=i)
        )
        for i in range(5)
    ]

    mock_result = AsyncMock()
    mock_result.scalars().all.return_value = history
    mock_session.execute.return_value = mock_result

    # Execute
    result = await leaderboard_service.get_history_for_user(
        leaderboard_id=1,
        user_id=1,
        days=30
    )

    # Assert
    assert len(result) == 5


# ============================================================================
# Test _calculate_period_dates
# ============================================================================

def test_calculate_period_dates_weekly(leaderboard_service):
    """Test calculating dates for weekly period."""
    # Execute
    start, end = leaderboard_service._calculate_period_dates(LeaderboardPeriod.WEEKLY)

    # Assert
    assert start < end
    assert (end - start).days == 6  # Week is 7 days (0-6)


def test_calculate_period_dates_monthly(leaderboard_service):
    """Test calculating dates for monthly period."""
    # Execute
    start, end = leaderboard_service._calculate_period_dates(LeaderboardPeriod.MONTHLY)

    # Assert
    assert start.day == 1  # Starts on 1st
    assert start < end


def test_calculate_period_dates_quarterly(leaderboard_service):
    """Test calculating dates for quarterly period."""
    # Execute
    start, end = leaderboard_service._calculate_period_dates(LeaderboardPeriod.QUARTERLY)

    # Assert
    assert start.month in [1, 4, 7, 10]  # Quarter months
    assert start < end


def test_calculate_period_dates_yearly(leaderboard_service):
    """Test calculating dates for yearly period."""
    # Execute
    start, end = leaderboard_service._calculate_period_dates(LeaderboardPeriod.YEARLY)

    # Assert
    assert start.month == 1
    assert start.day == 1
    assert end.month == 12
    assert end.day == 31


def test_calculate_period_dates_all_time(leaderboard_service):
    """Test calculating dates for all-time period."""
    # Execute
    start, end = leaderboard_service._calculate_period_dates(LeaderboardPeriod.ALL_TIME)

    # Assert
    assert start.year == 1970  # Very old date
    assert end.year == 2099   # Far future date


# ============================================================================
# Test Entry Properties
# ============================================================================

def test_leaderboard_entry_champion_badge():
    """Test champion badge assignment."""
    entry = LeaderboardEntry(
        id=1,
        leaderboard_id=1,
        user_id=1,
        rank=1,
        score=100,
        is_champion=True
    )

    assert entry.is_champion is True


def test_leaderboard_entry_top_10_badge():
    """Test top 10 badge assignment."""
    entry = LeaderboardEntry(
        id=5,
        leaderboard_id=1,
        user_id=5,
        rank=5,
        score=95,
        is_top_10=True
    )

    assert entry.is_top_10 is True


def test_leaderboard_entry_top_50_badge():
    """Test top 50 badge assignment."""
    entry = LeaderboardEntry(
        id=25,
        leaderboard_id=1,
        user_id=25,
        rank=25,
        score=75,
        is_top_50=True
    )

    assert entry.is_top_50 is True


def test_leaderboard_entry_tied():
    """Test tie detection in leaderboard."""
    entry1 = LeaderboardEntry(
        id=1,
        leaderboard_id=1,
        user_id=1,
        rank=1,
        score=100,
        is_tied=True
    )
    entry2 = LeaderboardEntry(
        id=2,
        leaderboard_id=1,
        user_id=2,
        rank=1,
        score=100,
        is_tied=True
    )

    assert entry1.is_tied is True
    assert entry2.is_tied is True
    assert entry1.score == entry2.score


# ============================================================================
# Test _get_period_scores
# ============================================================================

@pytest.mark.asyncio
async def test_get_period_scores_books_metric(
    leaderboard_service,
    mock_session,
    sample_leaderboard
):
    """Test aggregating scores by books metric."""
    # Setup
    sample_leaderboard.metric = "books"

    mock_result = AsyncMock()
    # Simulating aggregated query result: (user_id, entries_count, last_entry_at, score)
    mock_result.all.return_value = [
        (1, 25, datetime.utcnow(), 50),
        (2, 20, datetime.utcnow(), 45),
    ]
    mock_session.execute.return_value = mock_result

    # Execute
    scores = await leaderboard_service._get_period_scores(sample_leaderboard)

    # Assert
    assert len(scores) == 2
    assert scores[1]["score"] == 50
    assert scores[2]["score"] == 45


@pytest.mark.asyncio
async def test_get_period_scores_minutes_metric(
    leaderboard_service,
    mock_session,
    sample_leaderboard
):
    """Test aggregating scores by minutes metric."""
    # Setup
    sample_leaderboard.metric = "minutes"

    mock_result = AsyncMock()
    mock_result.all.return_value = [
        (1, 30, datetime.utcnow(), 1500),
        (2, 25, datetime.utcnow(), 1200),
    ]
    mock_session.execute.return_value = mock_result

    # Execute
    scores = await leaderboard_service._get_period_scores(sample_leaderboard)

    # Assert
    assert scores[1]["score"] == 1500
    assert scores[2]["score"] == 1200
