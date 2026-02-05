"""
Z39.50 Copy Cataloging Service

Enables librarians to search and retrieve MARC records from external sources
like OCLC WorldCat and Library of Congress for copy cataloging.

Note: Requires PyZ3950 library. Install with: pip install PyZ3950
Alternative: zoom library for modern Z39.50 access

Configuration is loaded from environment variables:
- Z3950_LOC_HOST, Z3950_LOC_PORT, Z3950_LOC_DATABASE
- Z3950_OCLC_HOST, Z3950_OCLC_PORT, Z3950_OCLC_DATABASE
- Z3950_OCLC_REQUIRES_AUTH
"""
import json
import logging
import os
from typing import Optional, List, Dict
from pymarc import Record

logger = logging.getLogger(__name__)


def _load_z3950_sources() -> Dict:
    """
    Load Z39.50 sources from environment variables.

    Supports both individual environment variables and a JSON_encoded
    Z3950_SOURCES_JSON variable for flexibility.

    Returns:
        Dictionary of Z39.50 source configurations
    """
    # First, try to load from JSON environment variable for advanced use cases
    z3950_json_str = os.getenv("Z3950_SOURCES_JSON")
    if z3950_json_str:
        try:
            return json.loads(z3950_json_str)
        except json.JSONDecodeError as e:
            logger.warning(f"Failed to parse Z3950_SOURCES_JSON: {e}")

    # Fall back to individual environment variables with sensible defaults
    sources = {}

    # Library of Congress configuration
    loc_config = {
        "name": "Library of Congress",
        "host": os.getenv("Z3950_LOC_HOST", "lx2.loc.gov"),
        "port": int(os.getenv("Z3950_LOC_PORT", "210")),
        "database": os.getenv("Z3950_LOC_DATABASE", "VOYAGER"),
        "syntax": "USMARC",
        "encoding": "UTF-8",
    }
    sources["loc"] = loc_config

    # OCLC WorldCat configuration
    oclc_config = {
        "name": "OCLC WorldCat",
        "host": os.getenv("Z3950_OCLC_HOST", "z3950.oclc.org"),
        "port": int(os.getenv("Z3950_OCLC_PORT", "210")),
        "database": os.getenv("Z3950_OCLC_DATABASE", "OLUCWorldCat"),
        "syntax": "USMARC",
        "encoding": "UTF-8",
        # Note: OCLC requires authentication/subscription
        "requires_auth": os.getenv("Z3950_OCLC_REQUIRES_AUTH", "true").lower() == "true",
    }
    sources["oclc"] = oclc_config

    return sources


# Z39.50 connection settings for major sources - loaded from environment
Z3950_SOURCES = _load_z3950_sources()


class Z3950Service:
    """Service for Z39.50 copy cataloging"""

    def __init__(self):
        """Initialize Z39.50 service"""
        try:
            from PyZ3950 import zoom
            self.zoom = zoom
            self.available = True
        except ImportError:
            logger.warning(
                "PyZ3950 not installed. Z39.50 copy cataloging unavailable. "
                "Install with: pip install PyZ3950"
            )
            self.available = False
            self.zoom = None

    async def search_by_isbn(
        self, isbn: str, source: str = "loc", max_results: int = 5
    ) -> List[Dict]:
        """
        Search for MARC records by ISBN.

        Args:
            isbn: ISBN to search for (10 or 13 digits)
            source: Z39.50 source ('loc' or 'oclc')
            max_results: Maximum number of results to return

        Returns:
            List of dicts containing MARC record data
        """
        if not self.available:
            return []

        # Clean ISBN (remove dashes and spaces)
        isbn_clean = isbn.replace("-", "").replace(" ", "").strip()

        if not isbn_clean:
            return []

        query = f'@attr 1=7 "{isbn_clean}"'  # 1=7 is ISBN attribute
        return await self._search(query, source, max_results)

    async def search_by_title(
        self, title: str, source: str = "loc", max_results: int = 10
    ) -> List[Dict]:
        """
        Search for MARC records by title.

        Args:
            title: Title to search for
            source: Z39.50 source ('loc' or 'oclc')
            max_results: Maximum number of results to return

        Returns:
            List of dicts containing MARC record data
        """
        if not self.available:
            return []

        if not title or not title.strip():
            return []

        query = f'@attr 1=4 "{title}"'  # 1=4 is title attribute
        return await self._search(query, source, max_results)

    async def search_by_author(
        self, author: str, source: str = "loc", max_results: int = 10
    ) -> List[Dict]:
        """
        Search for MARC records by author.

        Args:
            author: Author name to search for
            source: Z39.50 source ('loc' or 'oclc')
            max_results: Maximum number of results to return

        Returns:
            List of dicts containing MARC record data
        """
        if not self.available:
            return []

        if not author or not author.strip():
            return []

        query = f'@attr 1=1003 "{author}"'  # 1=1003 is author attribute
        return await self._search(query, source, max_results)

    async def search_combined(
        self,
        isbn: Optional[str] = None,
        title: Optional[str] = None,
        author: Optional[str] = None,
        source: str = "loc",
        max_results: int = 10,
    ) -> List[Dict]:
        """
        Search for MARC records using multiple criteria.

        Args:
            isbn: ISBN to search for (optional)
            title: Title to search for (optional)
            author: Author name to search for (optional)
            source: Z39.50 source ('loc' or 'oclc')
            max_results: Maximum number of results to return

        Returns:
            List of dicts containing MARC record data
        """
        if not self.available:
            return []

        # Build combined query
        query_parts = []

        if isbn:
            isbn_clean = isbn.replace("-", "").replace(" ", "").strip()
            if isbn_clean:
                query_parts.append(f'@attr 1=7 "{isbn_clean}"')

        if title and title.strip():
            query_parts.append(f'@attr 1=4 "{title}"')

        if author and author.strip():
            query_parts.append(f'@attr 1=1003 "{author}"')

        if not query_parts:
            return []

        # Combine with AND operator
        if len(query_parts) == 1:
            query = query_parts[0]
        else:
            query = "@and " + " @and ".join(query_parts)

        return await self._search(query, source, max_results)

    async def _search(
        self, query: str, source: str, max_results: int
    ) -> List[Dict]:
        """
        Internal method to perform Z39.50 search.

        Args:
            query: Z39.50 query string
            source: Z39.50 source identifier
            max_results: Maximum number of results

        Returns:
            List of dicts containing MARC record data
        """
        if not self.available or source not in Z3950_SOURCES:
            return []

        config = Z3950_SOURCES[source]

        # Check if authentication is required but not configured
        if config.get("requires_auth"):
            logger.warning(f"{config['name']} requires authentication - skipping")
            return []

        results = []

        try:
            # Create connection
            conn = self.zoom.Connection(
                config["host"],
                config["port"],
                databaseName=config["database"],
                preferredRecordSyntax=config["syntax"],
            )

            # Perform search
            result_set = conn.search(self.zoom.Query("PQF", query))

            # Retrieve records
            for i in range(min(len(result_set), max_results)):
                try:
                    record_data = result_set[i].data

                    # Parse MARC record
                    from pymarc import Record as MARCRecord

                    if isinstance(record_data, bytes):
                        marc_record = MARCRecord(data=record_data)
                    else:
                        marc_record = MARCRecord(data=record_data.encode("utf-8"))

                    # Extract key fields for preview
                    record_dict = self._extract_marc_fields(marc_record)
                    record_dict["source"] = config["name"]
                    record_dict["raw_marc"] = record_data

                    results.append(record_dict)

                except Exception as e:
                    logger.error(f"Error parsing record {i}: {e}", exc_info=True)
                    continue

            conn.close()

        except Exception as e:
            logger.error(f"Z39.50 search error for {source}: {e}", exc_info=True)

        return results

    def _extract_marc_fields(self, marc_record: Record) -> Dict:
        """
        Extract key fields from MARC record for preview and cataloging form population.

        Args:
            marc_record: PyMARC Record object

        Returns:
            Dict with extracted fields
        """
        result = {
            "title": None,
            "author": None,
            "isbn": None,
            "publisher": None,
            "publication_year": None,
            "description": None,
            "subjects": [],
            "lc_call_number": None,
            "dewey_decimal": None,
            "page_count": None,
            "control_number": None,
        }

        try:
            # Control number (001)
            if marc_record["001"]:
                result["control_number"] = marc_record["001"].data

            # ISBN (020$a)
            if marc_record["020"]:
                isbn = marc_record["020"]["a"]
                if isbn:
                    # Clean ISBN (remove qualifiers)
                    result["isbn"] = isbn.split()[0].replace("-", "")

            # LC Call Number (050$a)
            if marc_record["050"]:
                result["lc_call_number"] = marc_record["050"]["a"]

            # Dewey Decimal (082$a)
            if marc_record["082"]:
                result["dewey_decimal"] = marc_record["082"]["a"]

            # Author (100$a)
            if marc_record["100"]:
                result["author"] = marc_record["100"]["a"]

            # Title (245$a and $b)
            if marc_record["245"]:
                title_parts = []
                if marc_record["245"]["a"]:
                    title_parts.append(marc_record["245"]["a"].rstrip(" /:"))
                if marc_record["245"]["b"]:
                    title_parts.append(marc_record["245"]["b"].rstrip(" /:"))
                result["title"] = " ".join(title_parts)

            # Publisher and publication year (260 or 264)
            pub_field = marc_record["264"] or marc_record["260"]
            if pub_field:
                if pub_field["b"]:
                    result["publisher"] = pub_field["b"].rstrip(" ,")
                if pub_field["c"]:
                    year_str = pub_field["c"].strip("[].,")
                    # Extract 4-digit year
                    import re

                    year_match = re.search(r"\d{4}", year_str)
                    if year_match:
                        result["publication_year"] = int(year_match.group())

            # Physical description (300$a - page count)
            if marc_record["300"]:
                extent = marc_record["300"]["a"]
                if extent:
                    import re

                    # Extract page count
                    page_match = re.search(r"(\d+)\s*p", extent.lower())
                    if page_match:
                        result["page_count"] = int(page_match.group(1))

            # Summary/Description (520$a)
            if marc_record["520"]:
                result["description"] = marc_record["520"]["a"]

            # Subject headings (650$a)
            for field in marc_record.get_fields("650"):
                if field["a"]:
                    result["subjects"].append(field["a"].rstrip("."))

        except Exception as e:
            logger.error(f"Error extracting MARC fields: {e}", exc_info=True)

        return result

    async def get_record_details(
        self, control_number: str, source: str = "loc"
    ) -> Optional[Dict]:
        """
        Retrieve full record details by control number.

        Args:
            control_number: MARC control number
            source: Z39.50 source

        Returns:
            Dict with full MARC record data
        """
        if not self.available:
            return None

        query = f'@attr 1=12 "{control_number}"'  # 1=12 is control number
        results = await self._search(query, source, 1)

        return results[0] if results else None

    def mark_fields_as_imported(self, record_dict: Dict, source: str) -> Dict:
        """
        Mark all fields in a Z39.50 record as imported with source tracking.

        Args:
            record_dict: Extracted MARC fields dictionary
            source: Z39.50 source identifier

        Returns:
            Dictionary with field origin metadata
        """
        field_metadata = {}

        # Mark standard fields as imported
        imported_fields = [
            "title", "author", "isbn", "publisher", "publication_year",
            "description", "subjects", "lc_call_number", "dewey_decimal"
        ]

        for field in imported_fields:
            if field in record_dict and record_dict[field]:
                # Map to MARC field tags
                field_tag = self._get_marc_field_tag(field)
                if field_tag:
                    field_metadata[field_tag] = {
                        "origin": "imported",
                        "source": source,
                        "protected": False,
                        "imported_from": source,
                        "imported_at": str(datetime.now(timezone.utc).isoformat()),
                    }

        return field_metadata

    def _get_marc_field_tag(self, field_name: str) -> Optional[str]:
        """Map field name to MARC field tag"""
        mapping = {
            "title": "245",
            "author": "100",
            "isbn": "020",
            "publisher": "264",
            "publication_year": "264",
            "description": "520",
            "subjects": "650",
            "lc_call_number": "050",
            "dewey_decimal": "082",
        }
        return mapping.get(field_name)


# Singleton instance
z3950_service = Z3950Service()

# Import at end to avoid circular imports
from datetime import datetime, timezone
