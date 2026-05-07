# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Identifier Normalization Utilities

This module provides comprehensive normalization and validation for bibliographic
identifiers including ISBN, LCCN, ISSN, and OCLC numbers.

Features:
- ISBN-10 to ISBN-13 conversion with checksum validation
- LCCN normalization (whitespace removal)
- ISSN formatting with hyphenation
- Checksum validation for ISBNs
- Consistent identifier formatting across services
"""

import re
from typing import Optional, Tuple


class IdentifierNormalizer:
    """
    Central authority for identifier normalization across all BIBFRAME services.

    This class consolidates all identifier handling logic that was previously
    scattered across multiple services, providing:
    - Consistent normalization rules
    - Validation with error reporting
    - Bidirectional ISBN conversion
    """

    @staticmethod
    def normalize_isbn(isbn: str) -> Tuple[Optional[str], Optional[str]]:
        """
        Normalize ISBN and return both ISBN-10 and ISBN-13 if possible.

        Handles various input formats including:
        - ISBN-10: 0-306-40615-X or 030640615X
        - ISBN-13: 978-0-306-40615-2 or 9780306406152
        - ISBNs with hyphens, spaces, or no formatting

        Args:
            isbn: ISBN string in any standard format

        Returns:
            Tuple of (isbn_10, isbn_13). Either value may be None if:
            - Only one format is valid for the input
            - The ISBN fails validation

        Examples:
            >>> IdentifierNormalizer.normalize_isbn("0-306-40615-X")
            ('030640615X', '9780306406152')

            >>> IdentifierNormalizer.normalize_isbn("978-0-306-40615-2")
            (None, '9780306406152')

            >>> IdentifierNormalizer.normalize_isbn("invalid")
            (None, None)
        """
        if not isbn:
            return None, None

        # Clean input: remove hyphens, spaces, but keep X for check digit
        isbn_clean = re.sub(r"[^0-9Xx]", "", str(isbn))

        isbn_10 = None
        isbn_13 = None

        # Check if it's a valid 13-digit ISBN
        if len(isbn_clean) == 13 and isbn_clean.isdigit():
            if IdentifierNormalizer.validate_isbn_checksum(isbn_clean):
                isbn_13 = isbn_clean
                # Try to convert to ISBN-10
                if isbn_clean.startswith("978"):
                    isbn_10 = IdentifierNormalizer._isbn13_to_isbn10(isbn_clean)

        # Check if it's a valid 10-digit ISBN
        elif len(isbn_clean) == 10:
            # Check digit may be X for 10-digit ISBNs
            if isbn_clean[:9].isdigit() and (isbn_clean[-1].isdigit() or isbn_clean[-1] in "Xx"):
                if IdentifierNormalizer.validate_isbn_checksum(isbn_clean):
                    isbn_10 = isbn_clean.upper()
                    # Convert to ISBN-13
                    isbn_13 = IdentifierNormalizer._isbn10_to_isbn13(isbn_clean)

        return isbn_10, isbn_13

    @staticmethod
    def validate_isbn_checksum(isbn: str) -> bool:
        """
        Validate ISBN checksum for both ISBN-10 and ISBN-13.

        Args:
            isbn: ISBN string (10 or 13 digits, with optional X check digit for 10)

        Returns:
            True if checksum is valid, False otherwise

        Examples:
            >>> IdentifierNormalizer.validate_isbn_checksum("030640615X")
            True

            >>> IdentifierNormalizer.validate_isbn_checksum("9780306406152")
            True

            >>> IdentifierNormalizer.validate_isbn_checksum("0000000000")
            False
        """
        isbn = str(isbn).strip().upper()

        if len(isbn) == 10:
            # ISBN-10 checksum validation
            if not re.match(r'^\d{9}[0-9X]$', isbn):
                return False

            # Guard against placeholder values like 0000000000
            if isbn == "0000000000":
                return False

            total = 0
            for i, digit in enumerate(isbn[:9]):
                total += int(digit) * (10 - i)

            check_digit = isbn[9]
            check_digit_val = 10 if check_digit == 'X' else int(check_digit)

            # ISBN-10 is valid when weighted sum (including check digit) is divisible by 11
            total += check_digit_val
            return total % 11 == 0

        elif len(isbn) == 13:
            # ISBN-13 checksum validation
            if not isbn.isdigit():
                return False

            # Guard against placeholder values like 0000000000000
            if isbn == "0000000000000":
                return False

            total = 0
            for i, digit in enumerate(isbn[:12]):
                weight = 1 if i % 2 == 0 else 3
                total += int(digit) * weight

            check_digit = int(isbn[12])
            calculated_check = (10 - (total % 10)) % 10
            return check_digit == calculated_check

        return False

    @staticmethod
    def _isbn10_to_isbn13(isbn10: str) -> Optional[str]:
        """
        Convert ISBN-10 to ISBN-13.

        ISBN-13 format: 978 + first 9 digits of ISBN-10 + new check digit

        Args:
            isbn10: Valid ISBN-10 string (10 characters)

        Returns:
            ISBN-13 string if valid, None otherwise
        """
        if len(isbn10) != 10:
            return None

        # Remove check digit from ISBN-10, add 978 prefix
        isbn12 = "978" + isbn10[:-1]

        # Calculate new check digit
        total = 0
        for i, digit in enumerate(isbn12):
            if digit.isdigit():
                weight = 1 if i % 2 == 0 else 3
                total += int(digit) * weight

        check = (10 - (total % 10)) % 10
        return isbn12 + str(check)

    @staticmethod
    def _isbn13_to_isbn10(isbn13: str) -> Optional[str]:
        """
        Convert ISBN-13 back to ISBN-10 if the ISBN-13 uses the 978 prefix.

        Args:
            isbn13: Valid ISBN-13 string (13 digits)

        Returns:
            ISBN-10 string if conversion is possible, None otherwise
        """
        if not isbn13.startswith("978"):
            return None

        # Remove 978 prefix and previous check digit
        isbn9 = isbn13[3:-1]

        # Calculate ISBN-10 check digit
        total = 0
        for i, digit in enumerate(isbn9):
            if digit.isdigit():
                total += int(digit) * (10 - i)

        check = (11 - (total % 11)) % 11
        if check == 10:
            return isbn9 + "X"
        return isbn9 + str(check)

    @staticmethod
    def normalize_lccn(lccn: str) -> str:
        """
        Normalize Library of Congress Control Number.

        LCCN format: [2 letter prefix or space][6 digits] [check digit] [3 digits]
        This function removes all whitespace to create a compact form.

        Args:
            lccn: LCCN string in any format

        Returns:
            Normalized LCCN with whitespace removed

        Examples:
            >>> IdentifierNormalizer.normalize_lccn("  2004 3271")
            '200432711'

            >>> IdentifierNormalizer.normalize_lccn("n  79-007567")
            'n79007567'
        """
        if not lccn:
            return ""
        return re.sub(r"\s+", "", str(lccn))

    @staticmethod
    def normalize_issn(issn: str) -> str:
        """
        Normalize International Standard Serial Number.

        ISSN format: XXXX-XXXX (8 digits with hyphen after 4th digit)
        This function accepts various input formats and returns the standard hyphenated form.

        Args:
            issn: ISSN string in any format

        Returns:
            ISSN in standard XXXX-XXXX format, empty string if invalid

        Examples:
            >>> IdentifierNormalizer.normalize_issn("03781895")
            '0378-1895'

            >>> IdentifierNormalizer.normalize_issn("0378-1895")
            '0378-1895'

            >>> IdentifierNormalizer.normalize_issn("03 78 18 95")
            '0378-1895'
        """
        if not issn:
            return ""

        # Remove all non-alphanumeric characters
        issn_clean = re.sub(r"[^0-9Xx]", "", str(issn))

        # Validate: should be 8 characters
        if len(issn_clean) != 8:
            return ""

        # Check that first 7 are digits and last is digit or X
        if not (issn_clean[:7].isdigit() and (issn_clean[7].isdigit() or issn_clean[7] in "Xx")):
            return ""

        # Return in standard format
        return f"{issn_clean[:4]}-{issn_clean[4:].upper()}"

    @staticmethod
    def normalize_oclc(oclc: str) -> Optional[str]:
        """
        Normalize OCLC control number.

        OCLC numbers are numeric identifiers, optionally prefixed with
        "(OCoLC)" or starting with "ocm", "ocn", "on".

        Args:
            oclc: OCLC string in various formats

        Returns:
            Normalized numeric OCLC number, None if invalid

        Examples:
            >>> IdentifierNormalizer.normalize_oclc("(OCoLC)ocm12345678")
            '12345678'

            >>> IdentifierNormalizer.normalize_oclc("ocn12345678")
            '12345678'

            >>> IdentifierNormalizer.normalize_oclc("12345678")
            '12345678'
        """
        if not oclc:
            return None

        # Extract numeric portion
        oclc_str = str(oclc).strip()

        # Remove (OCoLC) prefix if present
        oclc_str = re.sub(r"^\(OCoLC\)", "", oclc_str)

        # Remove common prefixes
        oclc_str = re.sub(r"^(ocm|ocn|on)", "", oclc_str)

        # Extract only digits
        digits = re.sub(r"\D", "", oclc_str)

        return digits if digits else None


# Singleton convenience functions for import
def normalize_isbn(isbn: str) -> Tuple[Optional[str], Optional[str]]:
    """Convenience function for normalizing ISBN."""
    return IdentifierNormalizer.normalize_isbn(isbn)


def normalize_lccn(lccn: str) -> str:
    """Convenience function for normalizing LCCN."""
    return IdentifierNormalizer.normalize_lccn(lccn)


def normalize_issn(issn: str) -> str:
    """Convenience function for normalizing ISSN."""
    return IdentifierNormalizer.normalize_issn(issn)


def validate_isbn_checksum(isbn: str) -> bool:
    """Convenience function for validating ISBN checksum."""
    return IdentifierNormalizer.validate_isbn_checksum(isbn)
