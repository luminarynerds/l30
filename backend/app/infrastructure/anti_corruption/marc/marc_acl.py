"""
MARC21 Anti-Corruption Layer

Translates between MARC21/MARCXML bibliographic record formats and our
domain's BibliographicData value object.

MARC21 is a complex, field-based format where data is stored in numbered
fields (e.g., 245 = Title, 100 = Author, 020 = ISBN). This ACL isolates
the domain from MARC's complexity.

The domain only works with BibliographicData value objects. This layer
handles:
- Importing MARC records → BibliographicData
- Exporting BibliographicData → MARC records
- Z39.50 search result translation
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from typing import Any

logger = logging.getLogger(__name__)


@dataclass
class MARCImportResult:
    """Result of importing a MARC record into domain format."""

    success: bool
    title: str = ""
    author: str = ""
    isbn: str = ""
    publisher: str = ""
    publication_year: str = ""
    subjects: list[str] = field(default_factory=list)
    language: str = "eng"
    item_type: str = "book"
    errors: list[str] = field(default_factory=list)
    raw_fields: dict[str, str] = field(default_factory=dict)


@dataclass
class MARCExportRecord:
    """MARC field data ready for serialization."""

    leader: str = ""
    control_fields: dict[str, str] = field(default_factory=dict)
    data_fields: list[dict[str, Any]] = field(default_factory=list)


class MARCAntiCorruptionLayer:
    """
    Translates between MARC21 format and our domain's bibliographic model.

    Inbound:  MARC record → BibliographicData value object
    Outbound: BibliographicData → MARC record for ILS/OPAC export
    """

    # MARC field → domain field mapping
    FIELD_MAP = {
        "020": "isbn",       # ISBN
        "100": "author",     # Main author
        "245": "title",      # Title
        "260": "publisher",  # Publication info (older records)
        "264": "publisher",  # Publication info (RDA records)
        "650": "subjects",   # Subject headings
        "008": "_control",   # Fixed-length data (date, language, etc.)
    }

    # Item type detection from MARC leader and 008 positions
    LEADER_TYPE_MAP = {
        "a": "book",        # Language material
        "c": "cd",          # Notated music
        "e": "book",        # Cartographic material
        "g": "dvd",         # Projected medium
        "i": "audiobook",   # Nonmusical sound recording
        "j": "cd",          # Musical sound recording
        "m": "game",        # Computer file
        "o": "kit",         # Kit
    }

    # Genre → LCSH subject heading mapping
    GENRE_LCSH_MAP = {
        "fiction": "Fiction",
        "mystery": "Detective and mystery fiction",
        "romance": "Love stories",
        "science_fiction": "Science fiction",
        "fantasy": "Fantasy fiction",
        "horror": "Horror fiction",
        "historical_fiction": "Historical fiction",
        "biography": "Biography",
        "poetry": "Poetry",
        "children": "Children's literature",
        "young_adult": "Young adult fiction",
    }

    def import_record(self, marc_data: dict[str, Any]) -> MARCImportResult:
        """
        Import a MARC record into our domain format.

        Accepts a dict representation of MARC fields (as produced by pymarc
        or Z39.50 results).
        """
        result = MARCImportResult(success=True)
        errors: list[str] = []

        # Extract title from 245
        title_field = self._get_field(marc_data, "245")
        if title_field:
            result.title = self._extract_subfield(title_field, "a", "")
            subtitle = self._extract_subfield(title_field, "b", "")
            if subtitle:
                result.title = f"{result.title.rstrip(' /:')} : {subtitle.rstrip(' /.')}"
            result.title = result.title.rstrip(" /.")
        else:
            errors.append("Missing 245 (title) field")

        # Extract author from 100
        author_field = self._get_field(marc_data, "100")
        if author_field:
            result.author = self._extract_subfield(author_field, "a", "").rstrip(",.")

        # Extract ISBN from 020
        isbn_field = self._get_field(marc_data, "020")
        if isbn_field:
            result.isbn = self._extract_subfield(isbn_field, "a", "").split(" ")[0]

        # Extract publisher from 264 (preferred) or 260
        pub_field = self._get_field(marc_data, "264") or self._get_field(marc_data, "260")
        if pub_field:
            result.publisher = self._extract_subfield(pub_field, "b", "").rstrip(",.")
            pub_date = self._extract_subfield(pub_field, "c", "").rstrip(".")
            result.publication_year = self._extract_year(pub_date)

        # Extract subjects from 650 (repeatable)
        result.subjects = self._get_all_subjects(marc_data)

        # Extract language and item type from 008 and leader
        control = marc_data.get("008", "")
        if control and len(control) >= 38:
            result.language = control[35:38].strip()

        leader = marc_data.get("leader", "")
        if leader and len(leader) >= 7:
            type_code = leader[6:7]
            result.item_type = self.LEADER_TYPE_MAP.get(type_code, "book")

        result.errors = errors
        if errors and not result.title:
            result.success = False

        return result

    def export_record(
        self,
        title: str,
        author: str = "",
        isbn: str = "",
        publisher: str = "",
        publication_year: str = "",
        subjects: list[str] | None = None,
        language: str = "eng",
        item_type: str = "book",
        genre: str = "",
    ) -> MARCExportRecord:
        """
        Export domain bibliographic data to MARC format.

        Returns a MARCExportRecord ready for serialization to MARC21 or MARCXML.
        """
        record = MARCExportRecord()

        # Leader
        type_of_record = "a"  # Default language material
        for code, itype in self.LEADER_TYPE_MAP.items():
            if itype == item_type:
                type_of_record = code
                break
        record.leader = f"00000n{type_of_record}m a2200000 a 4500"

        # 008 - Fixed-length data
        lang = language[:3].ljust(3) if language else "eng"
        year = publication_year[:4] if publication_year else "    "
        record.control_fields["008"] = (
            f"000000s{year}    xx      000 0 {lang} d"
        )

        # Data fields
        if isbn:
            record.data_fields.append({
                "tag": "020",
                "indicators": [" ", " "],
                "subfields": [{"code": "a", "value": isbn}],
            })

        if author:
            record.data_fields.append({
                "tag": "100",
                "indicators": ["1", " "],
                "subfields": [{"code": "a", "value": author}],
            })

        record.data_fields.append({
            "tag": "245",
            "indicators": ["1", "0"],
            "subfields": [{"code": "a", "value": title}],
        })

        if publisher or publication_year:
            subfields = []
            if publisher:
                subfields.append({"code": "b", "value": publisher})
            if publication_year:
                subfields.append({"code": "c", "value": publication_year})
            record.data_fields.append({
                "tag": "264",
                "indicators": [" ", "1"],
                "subfields": subfields,
            })

        for subject in (subjects or []):
            record.data_fields.append({
                "tag": "650",
                "indicators": [" ", "0"],
                "subfields": [{"code": "a", "value": subject}],
            })

        # Add genre-based LCSH heading
        if genre:
            lcsh = self.GENRE_LCSH_MAP.get(genre.lower())
            if lcsh:
                record.data_fields.append({
                    "tag": "655",
                    "indicators": [" ", "7"],
                    "subfields": [
                        {"code": "a", "value": lcsh},
                        {"code": "2", "value": "lcgft"},
                    ],
                })

        return record

    def translate_z3950_result(self, z3950_record: dict[str, Any]) -> MARCImportResult:
        """
        Translate a Z39.50 search result into our domain format.
        Z39.50 results are typically MARC records, so we delegate to import_record.
        """
        return self.import_record(z3950_record)

    # --- Private helpers ---

    def _get_field(
        self, marc_data: dict[str, Any], tag: str
    ) -> dict[str, Any] | None:
        """Get the first occurrence of a MARC field."""
        fields = marc_data.get("fields", marc_data.get("datafields", []))
        if isinstance(fields, list):
            for f in fields:
                if isinstance(f, dict) and f.get("tag") == tag:
                    return f
        elif isinstance(fields, dict):
            return fields.get(tag)
        # Also check top-level key
        return marc_data.get(tag)

    def _extract_subfield(
        self, field_data: dict[str, Any], code: str, default: str = ""
    ) -> str:
        """Extract a subfield value from a MARC data field."""
        subfields = field_data.get("subfields", [])
        if isinstance(subfields, list):
            for sf in subfields:
                if isinstance(sf, dict) and sf.get("code") == code:
                    return str(sf.get("value", default))
        return default

    def _get_all_subjects(self, marc_data: dict[str, Any]) -> list[str]:
        """Extract all 650 subject headings."""
        subjects: list[str] = []
        fields = marc_data.get("fields", marc_data.get("datafields", []))
        if isinstance(fields, list):
            for f in fields:
                if isinstance(f, dict) and f.get("tag") == "650":
                    subj = self._extract_subfield(f, "a", "").rstrip(".")
                    if subj:
                        subjects.append(subj)
        return subjects

    def _extract_year(self, date_str: str) -> str:
        """Extract a 4-digit year from a publication date string."""
        import re

        match = re.search(r"\d{4}", date_str)
        return match.group(0) if match else ""
