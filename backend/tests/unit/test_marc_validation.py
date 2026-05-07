# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for MARC bib record enhancements and validation."""
import pytest
from unittest.mock import MagicMock
from app.services.marc_service import MARCRecordService


@pytest.fixture
def service():
    return MARCRecordService()


@pytest.fixture
def mock_ebook():
    ebook = MagicMock()
    ebook.id = 1
    ebook.title = "Test Book"
    ebook.description = "A test book about testing"
    ebook.isbn = "978-0-306-40615-7"
    ebook.file_format = MagicMock(value="epub")
    ebook.file_size_bytes = 500000
    ebook.word_count = 50000
    ebook.page_count_estimate = 200
    ebook.language = "en"
    ebook.genre = "fiction"
    ebook.subjects = ["Testing", "Books"]
    ebook.content_rating = "general"
    ebook.content_warnings = []
    ebook.lcsh_subjects = ["Fiction -- General"]
    ebook.lc_call_number = None
    ebook.dewey_number = None
    ebook.marc_notes = []
    ebook.license_type = "CC-BY-NC-ND-4.0"
    ebook.publication_year = 2026
    return ebook


@pytest.fixture
def mock_author():
    author = MagicMock()
    author.pen_name = "Smith, Jane"
    author.marca_data = {
        "100": {"a": "Smith, Jane"},
        "024": {"a": "oaid:test-author-123"},
    }
    return author


def test_record_has_024_oaid(service, mock_ebook, mock_author):
    record = service.create_marc_record(mock_ebook, mock_author)
    fields_024 = record.get_fields("024")
    assert len(fields_024) >= 1
    oaid_value = fields_024[0].get_subfields("a")[0]
    assert oaid_value == "oaid:test-author-123"


def test_record_has_540_license(service, mock_ebook, mock_author):
    record = service.create_marc_record(mock_ebook, mock_author)
    fields_540 = record.get_fields("540")
    assert len(fields_540) >= 1
    license_text = fields_540[0].get_subfields("a")[0]
    assert "Creative Commons" in license_text


def test_record_no_540_without_license(service, mock_ebook, mock_author):
    mock_ebook.license_type = None
    record = service.create_marc_record(mock_ebook, mock_author)
    fields_540 = record.get_fields("540")
    assert len(fields_540) == 0


def test_validate_record_passes_for_good_record(service, mock_ebook, mock_author):
    record = service.create_marc_record(mock_ebook, mock_author)
    is_valid, errors = service.validate_record(record)
    assert is_valid is True
    assert len(errors) == 0


def test_validate_record_catches_missing_245(service):
    from pymarc import Record
    record = Record()
    is_valid, errors = service.validate_record(record)
    assert is_valid is False
    assert any("245" in e for e in errors)


def test_validate_record_catches_missing_100(service):
    from pymarc import Record, Field, Subfield
    record = Record()
    record.add_field(Field(tag="245", indicators=["1", "0"], subfields=[Subfield("a", "Title")]))
    is_valid, errors = service.validate_record(record)
    assert is_valid is False
    assert any("100" in e for e in errors)
