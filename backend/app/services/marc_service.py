"""
MARC Record Generation Service

Generates MARC21 records for indie ebooks to enable:
- Integration with library ILS/OPAC systems
- Interoperability with other library systems
- Professional cataloging standards compliance
- Export in MARC21 binary and MARCXML formats
"""
import os
from datetime import datetime, timezone
from io import BytesIO
from typing import Optional
import xml.etree.ElementTree as ET

from pymarc import Record, Field, Subfield, XMLWriter, MARCWriter

from ..models.indie_author import IndieEbook, IndieAuthor, ContentRating
from ..core.branding import branding

_LIBRARY_CODE = os.environ.get("LIBRARY_CODE", "L30")
_LIBRARY_NAME = os.environ.get("LIBRARY_NAME", "My Library")


# MARC21 field definitions
# https://www.loc.gov/marc/bibliographic/

GENRE_TO_LCSH = {
    "Fiction": ["Fiction"],
    "Mystery/Thriller": ["Detective and mystery stories", "Suspense fiction"],
    "Romance": ["Love stories", "Romance fiction"],
    "Science Fiction": ["Science fiction"],
    "Fantasy": ["Fantasy fiction"],
    "Horror": ["Horror tales"],
    "Literary Fiction": ["Fiction", "Literary fiction"],
    "Historical Fiction": ["Historical fiction"],
    "Non-Fiction": [],
    "Biography/Memoir": ["Biographies", "Autobiographies"],
    "Self-Help": ["Self-help techniques"],
    "Business": ["Business", "Management"],
    "History": ["History"],
    "Science": ["Science"],
    "Poetry": ["Poetry"],
    "Humor": ["Wit and humor"],
    "Children's": ["Children's stories"],
    "Young Adult": ["Young adult fiction"],
}

CONTENT_RATING_TO_TARGET_AUDIENCE = {
    ContentRating.G: "g",  # General
    ContentRating.PG: "d",  # Teen (PG)
    ContentRating.PG13: "d",  # Teen (PG-13)
    ContentRating.R: "e",  # Mature (R)
}

LANGUAGE_CODES = {
    "en": "eng",
    "es": "spa",
    "fr": "fre",
    "de": "ger",
    "it": "ita",
    "pt": "por",
    "ru": "rus",
    "zh": "chi",
    "ja": "jpn",
    "ko": "kor",
}


class MARCRecordService:
    """Service for generating and exporting MARC records for indie ebooks."""

    # Library identifiers (customize for your library)
    LIBRARY_CODE = _LIBRARY_CODE
    LIBRARY_NAME = _LIBRARY_NAME
    CATALOGING_SOURCE = f"{_LIBRARY_CODE}cat"  # Cataloging source code

    def generate_leader(self, ebook: IndieEbook) -> str:
        """
        Generate MARC leader (positions 00-23).

        Format: 00000nam a2200000 a 4500
        - 00-04: Record length (calculated later)
        - 05: Record status (n = new)
        - 06: Type of record (a = language material)
        - 07: Bibliographic level (m = monograph)
        - 08: Type of control (blank)
        - 09: Character coding scheme (a = UCS/Unicode)
        - 10: Indicator count (2)
        - 11: Subfield code count (2)
        - 12-16: Base address of data
        - 17: Encoding level (blank = full)
        - 18: Descriptive cataloging form (a = AACR2)
        - 19: Multipart resource record level (blank)
        - 20-23: Entry map (4500)
        """
        if ebook.marc_leader:
            return ebook.marc_leader
        return "00000nam a2200000 a 4500"

    def generate_008(self, ebook: IndieEbook) -> str:
        """
        Generate MARC 008 field (40 characters of fixed-length data).

        Positions:
        - 00-05: Date entered on file (YYMMDD)
        - 06: Type of date (s = single date)
        - 07-10: Date 1 (publication year)
        - 11-14: Date 2 (blank for single date)
        - 15-17: Place of publication (xxu = United States)
        - 18-21: Illustrations (blank = none)
        - 22: Target audience
        - 23: Form of item (o = online resource)
        - 24-27: Nature of contents
        - 28: Government publication (blank)
        - 29: Conference publication (0 = not)
        - 30: Festschrift (0 = not)
        - 31: Index (0 = no index)
        - 32: Undefined
        - 33: Literary form
        - 34: Biography (blank)
        - 35-37: Language
        - 38: Modified record (blank)
        - 39: Cataloging source (d = other)
        """
        if ebook.marc_008:
            return ebook.marc_008

        now = datetime.now(timezone.utc)
        date_entered = now.strftime("%y%m%d")

        pub_year = str(ebook.publication_year or now.year)
        if len(pub_year) != 4:
            pub_year = str(now.year)

        audience = CONTENT_RATING_TO_TARGET_AUDIENCE.get(ebook.content_rating, " ")
        lang = LANGUAGE_CODES.get(ebook.language, "eng")

        # Determine literary form based on genre
        literary_form = "1" if ebook.genre and "Fiction" in ebook.genre else "0"

        # Build the 008 field
        field_008 = (
            f"{date_entered}"  # 00-05: Date entered
            f"s"  # 06: Single date
            f"{pub_year}"  # 07-10: Date 1
            f"    "  # 11-14: Date 2 (blank)
            f"xxu"  # 15-17: United States
            f"    "  # 18-21: No illustrations
            f"{audience}"  # 22: Target audience
            f"o"  # 23: Online resource
            f"    "  # 24-27: Nature of contents
            f" "  # 28: Not government pub
            f"0"  # 29: Not conference
            f"0"  # 30: Not festschrift
            f"0"  # 31: No index
            f" "  # 32: Undefined
            f"{literary_form}"  # 33: Literary form
            f" "  # 34: Biography
            f"{lang}"  # 35-37: Language
            f" "  # 38: Modified record
            f"d"  # 39: Cataloging source
        )

        return field_008[:40].ljust(40)

    def create_marc_record(self, ebook: IndieEbook, author: IndieAuthor) -> Record:
        """
        Create a full MARC21 record for an indie ebook.

        Fields included:
        - LDR: Leader
        - 001: Control number
        - 005: Date/time of last transaction
        - 006: Additional material characteristics
        - 007: Physical description
        - 008: Fixed-length data elements
        - 020: ISBN
        - 040: Cataloging source
        - 050: LC call number (if provided by staff)
        - 082: Dewey decimal (if provided by staff)
        - 100: Main entry - Personal name
        - 245: Title statement
        - 264: Production, publication, distribution
        - 300: Physical description
        - 336: Content type
        - 337: Media type
        - 338: Carrier type
        - 347: Digital file characteristics
        - 490: Series statement (indie authors series)
        - 500: General note
        - 506: Access restrictions
        - 520: Summary
        - 521: Target audience note
        - 538: System details note
        - 650: Subject - Topical term (LCSH)
        - 655: Genre/form
        - 710: Added entry - Corporate name (library)
        - 856: Electronic location
        """
        record = Record()

        # Set leader
        record.leader = self.generate_leader(ebook)

        # 001 - Control Number
        record.add_field(Field(
            tag="001",
            data=f"{branding.MARC_PREFIX}-INDIE-{ebook.id:08d}"
        ))

        # 005 - Date and Time of Latest Transaction
        record.add_field(Field(
            tag="005",
            data=datetime.now().strftime("%Y%m%d%H%M%S.0")
        ))

        # 006 - Additional Material Characteristics (electronic resource)
        record.add_field(Field(
            tag="006",
            data="m     o  d        "
        ))

        # 007 - Physical Description (electronic resource)
        record.add_field(Field(
            tag="007",
            data="cr |||||||||||"
        ))

        # 008 - Fixed-Length Data Elements
        record.add_field(Field(
            tag="008",
            data=self.generate_008(ebook)
        ))

        # 020 - ISBN (if provided)
        if ebook.isbn:
            record.add_field(Field(
                tag="020",
                indicators=[" ", " "],
                subfields=[Subfield(code="a", value=ebook.isbn)]
            ))

        # 024 — OAID (Open Author ID) from MARCA
        if author.marca_data and author.marca_data.get("024"):
            oaid = author.marca_data["024"].get("a", "")
            if oaid:
                record.add_field(Field(
                    tag="024",
                    indicators=["7", " "],
                    subfields=[Subfield(code="a", value=oaid), Subfield(code="2", value="oaid")],
                ))

        # 040 - Cataloging Source
        record.add_field(Field(
            tag="040",
            indicators=[" ", " "],
            subfields=[
                Subfield(code="a", value=self.CATALOGING_SOURCE),
                Subfield(code="b", value="eng"),
                Subfield(code="e", value="rda"),
                Subfield(code="c", value=self.CATALOGING_SOURCE),
            ]
        ))

        # 050 - Library of Congress Call Number (if staff-provided)
        if ebook.lc_call_number:
            record.add_field(Field(
                tag="050",
                indicators=["1", "4"],  # 1=LC assignment, 4=assigned by non-LC agency
                subfields=[Subfield(code="a", value=ebook.lc_call_number)]
            ))

        # 082 - Dewey Decimal Classification (if staff-provided)
        if ebook.dewey_number:
            record.add_field(Field(
                tag="082",
                indicators=["0", "4"],  # Full edition, assigned by non-LC agency
                subfields=[Subfield(code="a", value=ebook.dewey_number)]
            ))

        # 100 - Main Entry - Personal Name
        record.add_field(Field(
            tag="100",
            indicators=["1", " "],  # Surname entry
            subfields=[
                Subfield(code="a", value=f"{author.pen_name},"),
                Subfield(code="e", value="author."),
            ]
        ))

        # 245 - Title Statement
        title_subfields = [
            Subfield(code="a", value=f"{ebook.title} /"),
            Subfield(code="c", value=f"{author.pen_name}."),
        ]

        # Calculate non-filing characters (for articles like "The", "A", "An")
        nonfiling = 0
        title_lower = ebook.title.lower()
        if title_lower.startswith("the "):
            nonfiling = 4
        elif title_lower.startswith("an "):
            nonfiling = 3
        elif title_lower.startswith("a "):
            nonfiling = 2

        record.add_field(Field(
            tag="245",
            indicators=["1", str(nonfiling)],
            subfields=title_subfields
        ))

        # 264 - Production, Publication, Distribution
        pub_year = ebook.publication_year or datetime.now().year
        record.add_field(Field(
            tag="264",
            indicators=[" ", "1"],  # Publication
            subfields=[
                Subfield(code="a", value=f"[{os.environ.get('LIBRARY_CITY', '')}] :"),
                Subfield(code="b", value="Self-published,"),
                Subfield(code="c", value=f"[{pub_year}]"),
            ]
        ))

        # 300 - Physical Description
        extent_parts = ["1 online resource"]
        if ebook.page_count_estimate:
            extent_parts.append(f"({ebook.page_count_estimate} pages)")
        record.add_field(Field(
            tag="300",
            indicators=[" ", " "],
            subfields=[Subfield(code="a", value=" ".join(extent_parts))]
        ))

        # 336 - Content Type (RDA)
        record.add_field(Field(
            tag="336",
            indicators=[" ", " "],
            subfields=[
                Subfield(code="a", value="text"),
                Subfield(code="b", value="txt"),
                Subfield(code="2", value="rdacontent"),
            ]
        ))

        # 337 - Media Type (RDA)
        record.add_field(Field(
            tag="337",
            indicators=[" ", " "],
            subfields=[
                Subfield(code="a", value="computer"),
                Subfield(code="b", value="c"),
                Subfield(code="2", value="rdamedia"),
            ]
        ))

        # 338 - Carrier Type (RDA)
        record.add_field(Field(
            tag="338",
            indicators=[" ", " "],
            subfields=[
                Subfield(code="a", value="online resource"),
                Subfield(code="b", value="cr"),
                Subfield(code="2", value="rdacarrier"),
            ]
        ))

        # 347 - Digital File Characteristics
        if ebook.file_format:
            file_type = {
                "pdf": "PDF",
                "epub": "EPUB",
                "mobi": "MOBI",
                "azw3": "Kindle",
            }.get(ebook.file_format.value.lower(), "text file")
            record.add_field(Field(
                tag="347",
                indicators=[" ", " "],
                subfields=[
                    Subfield(code="a", value="text file"),
                    Subfield(code="b", value=file_type),
                    Subfield(code="2", value="rda"),
                ]
            ))

        # 490 - Series Statement (all indie books in a local series)
        record.add_field(Field(
            tag="490",
            indicators=["0", " "],  # Series not traced
            subfields=[Subfield(code="a", value=f"{_LIBRARY_NAME} indie authors collection")]
        ))

        # 500 - General Note
        record.add_field(Field(
            tag="500",
            indicators=[" ", " "],
            subfields=[Subfield(code="a", value="Self-published indie title, locally submitted.")]
        ))

        # 506 - Access Restrictions
        record.add_field(Field(
            tag="506",
            indicators=["1", " "],  # Restrictions apply
            subfields=[
                Subfield(code="a", value="Available to library cardholders."),
                Subfield(code="f", value="Lending library"),
            ]
        ))

        # 520 - Summary
        if ebook.description:
            summary = ebook.description[:1500]  # Truncate long descriptions
            record.add_field(Field(
                tag="520",
                indicators=[" ", " "],
                subfields=[Subfield(code="a", value=summary)]
            ))

        # 521 - Target Audience Note
        audience_note = {
            ContentRating.G: "General audience.",
            ContentRating.PG: "Parental guidance suggested.",
            ContentRating.PG13: "For ages 13 and up.",
            ContentRating.R: "For adults (18+).",
            ContentRating.NC17: "Adults only.",
        }.get(ebook.content_rating, "General audience.")
        record.add_field(Field(
            tag="521",
            indicators=[" ", " "],
            subfields=[Subfield(code="a", value=audience_note)]
        ))

        # 538 - System Details Note
        record.add_field(Field(
            tag="538",
            indicators=[" ", " "],
            subfields=[Subfield(code="a", value="Mode of access: Library digital lending platform.")]
        ))

        # 540 — Terms governing use (CC license)
        license_type = getattr(ebook, "license_type", None)
        if license_type:
            license_text = (
                "Licensed under Creative Commons Attribution-NonCommercial-NoDerivatives "
                "4.0 International (CC BY-NC-ND 4.0)"
            )
            record.add_field(Field(
                tag="540",
                indicators=[" ", " "],
                subfields=[
                    Subfield(code="a", value=license_text),
                    Subfield(code="u", value="https://creativecommons.org/licenses/by-nc-nd/4.0/"),
                ],
            ))

        # Content warnings as 500 notes
        if ebook.content_warnings:
            warnings = "; ".join(ebook.content_warnings)
            record.add_field(Field(
                tag="500",
                indicators=[" ", " "],
                subfields=[Subfield(code="a", value=f"Content advisory: {warnings}.")]
            ))

        # 650 - Subject Headings (LCSH)
        # Use staff-provided LCSH if available, otherwise map from genre
        subjects = ebook.lcsh_subjects if ebook.lcsh_subjects else []

        if not subjects and ebook.genre:
            # Auto-map genre to LCSH
            subjects = GENRE_TO_LCSH.get(ebook.genre, [])

        for subject in subjects:
            record.add_field(Field(
                tag="650",
                indicators=[" ", "0"],  # LCSH
                subfields=[Subfield(code="a", value=f"{subject}.")]
            ))

        # Add subjects from tags
        if ebook.subjects:
            for subj in ebook.subjects[:5]:  # Limit to 5 tag-based subjects
                record.add_field(Field(
                    tag="653",
                    indicators=[" ", " "],  # Uncontrolled index term
                    subfields=[Subfield(code="a", value=subj)]
                ))

        # 655 - Genre/Form
        if ebook.genre:
            record.add_field(Field(
                tag="655",
                indicators=[" ", "7"],
                subfields=[
                    Subfield(code="a", value=f"{ebook.genre}."),
                    Subfield(code="2", value="lcgft"),
                ]
            ))

        # Always add Electronic books genre
        record.add_field(Field(
            tag="655",
            indicators=[" ", "7"],
            subfields=[
                Subfield(code="a", value="Electronic books."),
                Subfield(code="2", value="lcgft"),
            ]
        ))

        # 710 - Corporate Name (Library)
        record.add_field(Field(
            tag="710",
            indicators=["2", " "],
            subfields=[
                Subfield(code="a", value=self.LIBRARY_NAME),
                Subfield(code="e", value="issuing body."),
            ]
        ))

        # 856 - Electronic Access (placeholder URL)
        record.add_field(Field(
            tag="856",
            indicators=["4", "0"],  # HTTP, resource
            subfields=[
                Subfield(code="u", value=f"https://library.library2030.org/indie/ebook/{ebook.id}"),
                Subfield(code="y", value="Access ebook"),
                Subfield(code="z", value="Library card required"),
            ]
        ))

        # Add any staff-provided MARC notes
        if ebook.marc_notes:
            for note in ebook.marc_notes:
                if isinstance(note, dict) and "field" in note and "value" in note:
                    record.add_field(Field(
                        tag=note.get("field", "500"),
                        indicators=[" ", " "],
                        subfields=[Subfield(code="a", value=note["value"])]
                    ))

        return record

    def validate_record(self, record: Record) -> tuple[bool, list[str]]:
        """
        Validate a MARC record against basic MARC21 requirements.
        Spec Section 6.3: Records validated before leaving the system.
        Returns (is_valid, list_of_errors).
        """
        errors = []

        if not record.get_fields("245"):
            errors.append("Missing required field 245 (Title)")
        if not record.get_fields("100") and not record.get_fields("110"):
            errors.append("Missing required field 100 (Author) or 110 (Corporate)")

        from pymarc import Leader
        if isinstance(record.leader, (str, Leader)):
            leader_str = str(record.leader)
            if len(leader_str) != 24:
                errors.append(f"Leader must be 24 characters, got {len(leader_str)}")

        fields_008 = record.get_fields("008")
        if fields_008 and isinstance(fields_008[0].data, str) and len(fields_008[0].data) != 40:
            errors.append("008 field must be 40 characters")

        for f020 in record.get_fields("020"):
            isbn = f020.get_subfields("a")
            if isbn:
                isbn_val = isbn[0].replace("-", "").replace(" ", "")
                if len(isbn_val) not in (10, 13):
                    errors.append(f"Invalid ISBN length: {isbn_val}")

        return len(errors) == 0, errors

    def export_marc21(self, record: Record) -> bytes:
        """Export a single MARC record to MARC21 binary format."""
        output = BytesIO()
        writer = MARCWriter(output)
        writer.write(record)
        result = output.getvalue()
        writer.close()
        return result

    def export_marc21_batch(self, records: list[Record]) -> bytes:
        """Export multiple MARC records to a single MARC21 binary file."""
        output = BytesIO()
        writer = MARCWriter(output)
        for record in records:
            writer.write(record)
        result = output.getvalue()
        writer.close()
        return result

    def export_marcxml(self, record: Record) -> str:
        """Export a single MARC record to MARCXML format."""
        output = BytesIO()
        writer = XMLWriter(output)
        writer.write(record)
        result = output.getvalue().decode("utf-8")
        writer.close()
        return result

    def export_marcxml_batch(self, records: list[Record]) -> str:
        """Export multiple MARC records to MARCXML format."""
        output = BytesIO()
        writer = XMLWriter(output)
        for record in records:
            writer.write(record)
        result = output.getvalue().decode("utf-8")
        writer.close()
        return result

    def export_dublin_core(self, ebook: IndieEbook, author: IndieAuthor) -> str:
        """
        Export ebook metadata as Dublin Core XML (simpler format).

        Useful for systems that don't support full MARC.
        """
        dc = ET.Element("oai_dc:dc")
        dc.set("xmlns:oai_dc", "http://www.openarchives.org/OAI/2.0/oai_dc/")
        dc.set("xmlns:dc", "http://purl.org/dc/elements/1.1/")

        # dc:title
        ET.SubElement(dc, "dc:title").text = ebook.title

        # dc:creator
        ET.SubElement(dc, "dc:creator").text = author.pen_name

        # dc:subject (genre and tags)
        if ebook.genre:
            ET.SubElement(dc, "dc:subject").text = ebook.genre
        if ebook.subjects:
            for subj in ebook.subjects:
                ET.SubElement(dc, "dc:subject").text = subj

        # dc:description
        if ebook.description:
            ET.SubElement(dc, "dc:description").text = ebook.description[:500]

        # dc:publisher
        ET.SubElement(dc, "dc:publisher").text = "Self-published"

        # dc:date
        if ebook.publication_year:
            ET.SubElement(dc, "dc:date").text = str(ebook.publication_year)

        # dc:type
        ET.SubElement(dc, "dc:type").text = "Text"

        # dc:format
        if ebook.file_format:
            ET.SubElement(dc, "dc:format").text = f"application/{ebook.file_format.value}"

        # dc:identifier
        if ebook.isbn:
            ET.SubElement(dc, "dc:identifier").text = f"ISBN:{ebook.isbn}"
        ET.SubElement(dc, "dc:identifier").text = f"{branding.MARC_PREFIX}-INDIE:{ebook.id}"

        # dc:language
        ET.SubElement(dc, "dc:language").text = ebook.language

        # dc:rights
        ET.SubElement(dc, "dc:rights").text = f"Available for lending through {_LIBRARY_NAME}"

        return ET.tostring(dc, encoding="unicode", xml_declaration=True)


# Singleton instance
marc_service = MARCRecordService()
