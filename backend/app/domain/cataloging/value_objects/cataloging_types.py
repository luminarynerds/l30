"""
Value objects for the Cataloging bounded context.
"""

from __future__ import annotations

import enum
import re
from dataclasses import dataclass, field

from app.domain.shared.value_objects.base import ValueObject


class ItemType(str, enum.Enum):
    """The type of library material."""

    BOOK = "book"
    AUDIOBOOK = "audiobook"
    EBOOK = "ebook"
    DVD = "dvd"
    BLURAY = "bluray"
    CD = "cd"
    VINYL = "vinyl"
    MAGAZINE = "magazine"
    GAME = "game"
    EQUIPMENT = "equipment"
    KIT = "kit"
    OTHER = "other"


class ItemStatus(str, enum.Enum):
    """The current status of a physical item copy."""

    AVAILABLE = "available"
    CHECKED_OUT = "checked_out"
    ON_HOLD = "on_hold"
    IN_TRANSIT = "in_transit"
    ON_ORDER = "on_order"
    IN_PROCESSING = "in_processing"
    MISSING = "missing"
    LOST = "lost"
    DAMAGED = "damaged"
    WITHDRAWN = "withdrawn"
    REFERENCE = "reference"
    RESTRICTED = "restricted"


class CatalogingStatus(str, enum.Enum):
    """The workflow status of a bibliographic record in the cataloging process."""

    DRAFT = "draft"
    IN_REVIEW = "in_review"
    CATALOGED = "cataloged"
    NEEDS_UPDATE = "needs_update"


@dataclass(frozen=True)
class ISBN(ValueObject):
    """
    International Standard Book Number value object.

    Validates both ISBN-10 and ISBN-13 formats. Stores the normalized
    (hyphens removed) form internally.
    """

    value: str = ""

    def __post_init__(self) -> None:
        if not self.value:
            return
        normalized = self.value.replace("-", "").replace(" ", "")
        object.__setattr__(self, "value", normalized)
        if not self._is_valid():
            raise ValueError(f"Invalid ISBN: {self.value}")

    def _is_valid(self) -> bool:
        """Validate ISBN-10 or ISBN-13 format and check digit."""
        if len(self.value) == 10:
            return self._is_valid_isbn10()
        elif len(self.value) == 13:
            return self._is_valid_isbn13()
        return False

    def _is_valid_isbn10(self) -> bool:
        """Validate ISBN-10 check digit."""
        if not re.match(r"^\d{9}[\dXx]$", self.value):
            return False
        total = 0
        for i, char in enumerate(self.value):
            if char in ("X", "x"):
                total += 10
            else:
                total += int(char) * (10 - i)
        return total % 11 == 0

    def _is_valid_isbn13(self) -> bool:
        """Validate ISBN-13 check digit."""
        if not re.match(r"^\d{13}$", self.value):
            return False
        total = 0
        for i, char in enumerate(self.value):
            if i % 2 == 0:
                total += int(char)
            else:
                total += int(char) * 3
        return total % 10 == 0

    def __str__(self) -> str:
        return self.value


@dataclass(frozen=True)
class BibliographicData(ValueObject):
    """
    Core bibliographic information for a catalog item.

    This value object encapsulates the descriptive metadata that identifies
    a work in the library catalog.
    """

    title: str = ""
    author: str = ""
    isbn: ISBN | None = None
    publisher: str = ""
    publication_year: int | None = None
    subjects: tuple[str, ...] = field(default_factory=tuple)
    language: str = "eng"

    def __post_init__(self) -> None:
        if not self.title:
            raise ValueError("Bibliographic data must include a title")
        # Ensure subjects is a tuple for immutability
        if isinstance(self.subjects, list):
            object.__setattr__(self, "subjects", tuple(self.subjects))
