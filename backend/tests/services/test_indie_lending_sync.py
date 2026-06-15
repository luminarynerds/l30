"""Sync-state tracking for the L30 -> MetisLib borrow/return mirror."""
import pytest
from app.models.indie_ebook_borrow import IndieEbookBorrow, MetisLibSyncState


def test_sync_state_enum_values():
    assert MetisLibSyncState.not_required.value == "not_required"
    assert MetisLibSyncState.synced.value == "synced"
    assert MetisLibSyncState.borrow_failed.value == "borrow_failed"
    assert MetisLibSyncState.return_failed.value == "return_failed"


def test_borrow_defaults_to_not_required():
    b = IndieEbookBorrow()
    assert b.metislib_sync_state in (None, MetisLibSyncState.not_required)
