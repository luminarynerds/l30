# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for vetting pipeline enum changes."""
import pytest
from app.models.indie_author import (
    EbookSubmissionStatus,
    ReviewDecision,
    CoverArtOrigin,
)


def test_ebook_submission_status_has_automated_review():
    assert EbookSubmissionStatus.AUTOMATED_REVIEW.value == "automated_review"


def test_ebook_submission_status_has_returned():
    assert EbookSubmissionStatus.RETURNED.value == "returned"


def test_ebook_submission_status_has_declined():
    assert EbookSubmissionStatus.DECLINED.value == "declined"


def test_ebook_submission_status_no_old_values():
    values = [e.value for e in EbookSubmissionStatus]
    assert "ai_review" not in values
    assert "revision_requested" not in values
    assert "rejected" not in values


def test_review_decision_has_decline():
    assert ReviewDecision.DECLINE.value == "decline"


def test_review_decision_has_return():
    assert ReviewDecision.RETURN.value == "return"


def test_review_decision_no_old_values():
    values = [e.value for e in ReviewDecision]
    assert "reject" not in values
    assert "needs_revision" not in values


def test_cover_art_origin_values():
    assert CoverArtOrigin.ORIGINAL.value == "original"
    assert CoverArtOrigin.COMMISSIONED.value == "commissioned"
    assert CoverArtOrigin.LICENSED.value == "licensed"
