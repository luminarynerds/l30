# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Targeted checks for MARC staff-maintenance capabilities."""

from types import SimpleNamespace

from app.services.field_protection_service import BatchFieldUpdateService, FieldProtectionService


def test_field_protection_always_protects_9xx_fields():
    service = FieldProtectionService()

    assert service.is_field_protected("900", {}) is True
    assert service.is_field_protected("955", {}) is True
    assert service.is_field_protected("999", {}) is True


def test_merge_metadata_protects_local_notes_when_enabled():
    service = FieldProtectionService()

    existing = {
        "500": {"origin": "local", "protected": False},
        "650": {"origin": "imported", "protected": False},
    }
    imported = {
        "500": {"origin": "imported", "source": "loc"},
        "650": {"origin": "imported", "source": "loc"},
    }

    merged, protected, conflicts = service.merge_field_metadata(
        existing_metadata=existing,
        imported_metadata=imported,
        protection_settings={
            "protect_9xx_fields": True,
            "protect_local_notes": True,
            "merge_strategy": "preserve_local",
        },
    )

    assert "500" in protected
    assert conflicts["500"]["action"] == "kept_local"
    assert merged["500"]["protected"] is True


def test_batch_update_adds_and_deletes_subject_field():
    updater = BatchFieldUpdateService()
    ebook = SimpleNamespace(lcsh_subjects=[], lc_call_number=None, dewey_number=None, marc_notes=[])

    updater._add_field(ebook, "650", "Libraries")
    assert ebook.lcsh_subjects == ["Libraries"]

    updater._delete_field(ebook, "650")
    assert ebook.lcsh_subjects == []


def test_batch_update_adds_note_field_for_local_edits():
    updater = BatchFieldUpdateService()
    ebook = SimpleNamespace(lcsh_subjects=[], lc_call_number=None, dewey_number=None, marc_notes=[])

    updater._add_field(ebook, "500", "Local processing note")

    assert ebook.marc_notes == [{"field": "500", "value": "Local processing note"}]
