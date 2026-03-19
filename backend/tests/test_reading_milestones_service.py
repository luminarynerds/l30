"""Tests for ReadingMilestoneService."""

import pytest
from app.models.reading_status import ShelfStatus
from app.services.reading_milestone_service import ReadingMilestoneService
from app.services.reading_status_service import ReadingStatusService


@pytest.mark.asyncio
async def test_first_book_finished_milestone(test_db, test_patron, test_catalog_item):
    """Finishing first book triggers books_finished_1 milestone."""
    await ReadingStatusService.set_status(
        test_db, test_patron.id, test_catalog_item.id, ShelfStatus.finished
    )
    milestones = await ReadingMilestoneService.get_milestones(test_db, test_patron.id)
    keys = [m.milestone_key for m in milestones]
    assert "books_finished_1" in keys


@pytest.mark.asyncio
async def test_no_duplicate_milestones(test_db, test_patron, test_catalog_item):
    """Same milestone is not awarded twice."""
    # First finish
    await ReadingStatusService.set_status(
        test_db, test_patron.id, test_catalog_item.id, ShelfStatus.finished
    )
    milestones_before = await ReadingMilestoneService.get_milestones(test_db, test_patron.id)

    # Try to trigger again
    milestone = await ReadingMilestoneService.check_and_award(
        test_db, test_patron.id, trigger="status_change"
    )
    assert milestone is None  # No new milestone
    milestones_after = await ReadingMilestoneService.get_milestones(test_db, test_patron.id)
    assert len(milestones_after) == len(milestones_before)


@pytest.mark.asyncio
async def test_dismiss_milestone(test_db, test_patron, test_catalog_item):
    """Dismissed milestones are hidden from default queries."""
    await ReadingStatusService.set_status(
        test_db, test_patron.id, test_catalog_item.id, ShelfStatus.finished
    )
    milestones = await ReadingMilestoneService.get_milestones(test_db, test_patron.id)
    assert len(milestones) > 0

    await ReadingMilestoneService.dismiss_milestone(
        test_db, test_patron.id, milestones[0].id
    )

    visible = await ReadingMilestoneService.get_milestones(test_db, test_patron.id)
    assert len(visible) == len(milestones) - 1

    all_milestones = await ReadingMilestoneService.get_milestones(
        test_db, test_patron.id, include_dismissed=True
    )
    assert len(all_milestones) == len(milestones)


@pytest.mark.asyncio
async def test_dismiss_nonexistent_milestone(test_db, test_patron):
    """Dismissing a nonexistent milestone returns False."""
    result = await ReadingMilestoneService.dismiss_milestone(
        test_db, test_patron.id, 99999
    )
    assert result is False
