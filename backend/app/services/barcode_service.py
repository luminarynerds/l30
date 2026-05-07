# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Barcode Validation Service

Provides validation for barcode formats commonly used in libraries:
- Codabar: Traditional library barcode format (used by many libraries)
- Code 39: Alphanumeric barcode (used for patron cards, items)
- Code 128: High-density barcode (modern library systems)
- Interleaved 2 of 5: Numeric only (some older systems)

Each format has specific character sets and optional check digits.
"""

import re
from dataclasses import dataclass
from enum import Enum
from typing import Optional, Tuple


class BarcodeFormat(str, Enum):
    """Supported barcode formats."""

    CODABAR = "codabar"
    CODE_39 = "code_39"
    CODE_128 = "code_128"
    INTERLEAVED_2_OF_5 = "interleaved_2_of_5"
    EAN_13 = "ean_13"
    UPC_A = "upc_a"
    UNKNOWN = "unknown"


@dataclass
class BarcodeValidationResult:
    """Result of barcode validation."""

    is_valid: bool
    format: BarcodeFormat
    normalized: str
    check_digit_valid: Optional[bool]
    error_message: Optional[str] = None


class BarcodeService:
    """
    Service for validating and normalizing library barcodes.

    Common library barcode formats:
    - Codabar: Start/stop characters A-D, digits 0-9, and -$:/.+
    - Code 39: Alphanumeric with special characters
    - Code 128: Full ASCII support
    """

    # Codabar valid characters (excluding start/stop)
    CODABAR_CHARSET = set("0123456789-$:/.+")
    CODABAR_START_STOP = set("ABCDabcdTNtn*Ee")

    # Code 39 valid characters
    CODE_39_CHARSET = set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%")
    CODE_39_VALUES = {
        "0": 0, "1": 1, "2": 2, "3": 3, "4": 4,
        "5": 5, "6": 6, "7": 7, "8": 8, "9": 9,
        "A": 10, "B": 11, "C": 12, "D": 13, "E": 14,
        "F": 15, "G": 16, "H": 17, "I": 18, "J": 19,
        "K": 20, "L": 21, "M": 22, "N": 23, "O": 24,
        "P": 25, "Q": 26, "R": 27, "S": 28, "T": 29,
        "U": 30, "V": 31, "W": 32, "X": 33, "Y": 34,
        "Z": 35, "-": 36, ".": 37, " ": 38, "$": 39,
        "/": 40, "+": 41, "%": 42,
    }

    @classmethod
    def validate_codabar(cls, barcode: str) -> BarcodeValidationResult:
        """
        Validate a Codabar barcode.

        Codabar format:
        - Start character: A, B, C, D (or lowercase, T, N, *, E)
        - Data: digits 0-9 and -$:/.+
        - Stop character: A, B, C, D (or lowercase, T, N, *, E)

        Check digit (Mod 16) is optional but verified if present.

        Args:
            barcode: Barcode string to validate

        Returns:
            BarcodeValidationResult with validation details
        """
        if not barcode or len(barcode) < 3:
            return BarcodeValidationResult(
                is_valid=False,
                format=BarcodeFormat.CODABAR,
                normalized=barcode or "",
                check_digit_valid=None,
                error_message="Codabar barcode too short (minimum 3 characters)",
            )

        barcode = barcode.strip()
        upper_barcode = barcode.upper()

        # Check start/stop characters
        start_char = upper_barcode[0]
        stop_char = upper_barcode[-1]

        # Normalize start/stop to A-D
        start_stop_map = {"T": "A", "N": "B", "*": "C", "E": "D"}
        start_char = start_stop_map.get(start_char, start_char)
        stop_char = start_stop_map.get(stop_char, stop_char)

        if start_char not in "ABCD":
            return BarcodeValidationResult(
                is_valid=False,
                format=BarcodeFormat.CODABAR,
                normalized=barcode,
                check_digit_valid=None,
                error_message=f"Invalid Codabar start character: {barcode[0]}",
            )

        if stop_char not in "ABCD":
            return BarcodeValidationResult(
                is_valid=False,
                format=BarcodeFormat.CODABAR,
                normalized=barcode,
                check_digit_valid=None,
                error_message=f"Invalid Codabar stop character: {barcode[-1]}",
            )

        # Validate data characters
        data = upper_barcode[1:-1]
        for char in data:
            if char not in cls.CODABAR_CHARSET:
                return BarcodeValidationResult(
                    is_valid=False,
                    format=BarcodeFormat.CODABAR,
                    normalized=barcode,
                    check_digit_valid=None,
                    error_message=f"Invalid character in Codabar data: {char}",
                )

        # Verify Mod 16 check digit if barcode is long enough
        check_digit_valid = None
        if len(data) >= 2:
            check_digit_valid = cls._verify_codabar_check_digit(data)

        # Normalize to uppercase with A/D start/stop
        normalized = f"A{data}A"

        return BarcodeValidationResult(
            is_valid=True,
            format=BarcodeFormat.CODABAR,
            normalized=normalized,
            check_digit_valid=check_digit_valid,
        )

    @classmethod
    def _verify_codabar_check_digit(cls, data: str) -> bool:
        """
        Verify Codabar Mod 16 check digit.

        The check digit is calculated by:
        1. Sum all numeric values
        2. Calculate mod 16
        3. Subtract from 16 to get check digit
        """
        if not data or len(data) < 2:
            return True  # No check digit to verify

        # Character values for check digit calculation
        char_values = {
            "0": 0, "1": 1, "2": 2, "3": 3, "4": 4,
            "5": 5, "6": 6, "7": 7, "8": 8, "9": 9,
            "-": 10, "$": 11, ":": 12, "/": 13, ".": 14, "+": 15,
        }

        # Assume last character is check digit
        data_chars = data[:-1]
        check_char = data[-1]

        if check_char not in char_values:
            return True  # Can't verify non-standard check digit

        total = sum(char_values.get(c, 0) for c in data_chars)
        expected_check = (16 - (total % 16)) % 16

        # Convert expected check to character
        reverse_values = {v: k for k, v in char_values.items()}
        expected_char = reverse_values.get(expected_check, "")

        return check_char == expected_char

    @classmethod
    def validate_code_39(cls, barcode: str) -> BarcodeValidationResult:
        """
        Validate a Code 39 barcode.

        Code 39 format:
        - Start/stop character: * (asterisk)
        - Data: A-Z, 0-9, and -. $/+%
        - Optional Mod 43 check digit

        Args:
            barcode: Barcode string to validate

        Returns:
            BarcodeValidationResult with validation details
        """
        if not barcode:
            return BarcodeValidationResult(
                is_valid=False,
                format=BarcodeFormat.CODE_39,
                normalized="",
                check_digit_valid=None,
                error_message="Empty barcode",
            )

        barcode = barcode.strip().upper()

        # Remove start/stop asterisks if present
        if barcode.startswith("*") and barcode.endswith("*"):
            data = barcode[1:-1]
        elif barcode.startswith("*") or barcode.endswith("*"):
            return BarcodeValidationResult(
                is_valid=False,
                format=BarcodeFormat.CODE_39,
                normalized=barcode,
                check_digit_valid=None,
                error_message="Code 39 must have both or neither start/stop asterisks",
            )
        else:
            data = barcode

        if not data:
            return BarcodeValidationResult(
                is_valid=False,
                format=BarcodeFormat.CODE_39,
                normalized=barcode,
                check_digit_valid=None,
                error_message="Code 39 barcode has no data",
            )

        # Validate characters
        for char in data:
            if char not in cls.CODE_39_CHARSET:
                return BarcodeValidationResult(
                    is_valid=False,
                    format=BarcodeFormat.CODE_39,
                    normalized=barcode,
                    check_digit_valid=None,
                    error_message=f"Invalid character in Code 39: {char}",
                )

        # Verify Mod 43 check digit if present
        check_digit_valid = None
        if len(data) >= 2:
            check_digit_valid = cls._verify_code_39_check_digit(data)

        return BarcodeValidationResult(
            is_valid=True,
            format=BarcodeFormat.CODE_39,
            normalized=f"*{data}*",
            check_digit_valid=check_digit_valid,
        )

    @classmethod
    def _verify_code_39_check_digit(cls, data: str) -> bool:
        """
        Verify Code 39 Mod 43 check digit.

        Check digit is calculated by summing character values
        and taking mod 43.
        """
        if not data or len(data) < 2:
            return True

        data_chars = data[:-1]
        check_char = data[-1]

        if check_char not in cls.CODE_39_VALUES:
            return True

        total = sum(cls.CODE_39_VALUES.get(c, 0) for c in data_chars)
        expected_check = total % 43

        # Reverse lookup for expected character
        reverse_values = {v: k for k, v in cls.CODE_39_VALUES.items()}
        expected_char = reverse_values.get(expected_check, "")

        return check_char == expected_char

    @classmethod
    def validate_code_128(cls, barcode: str) -> BarcodeValidationResult:
        """
        Validate a Code 128 barcode data string.

        Code 128 supports full ASCII (0-127), but we validate the
        data portion only (not the actual barcode encoding).

        Code 128 subsets:
        - Code 128A: Upper case + control characters
        - Code 128B: Upper + lower case (most common)
        - Code 128C: Numeric pairs only (high density)

        Args:
            barcode: Barcode data string to validate

        Returns:
            BarcodeValidationResult with validation details
        """
        if not barcode:
            return BarcodeValidationResult(
                is_valid=False,
                format=BarcodeFormat.CODE_128,
                normalized="",
                check_digit_valid=None,
                error_message="Empty barcode",
            )

        barcode = barcode.strip()

        # Code 128 accepts ASCII 0-127
        for char in barcode:
            if ord(char) > 127:
                return BarcodeValidationResult(
                    is_valid=False,
                    format=BarcodeFormat.CODE_128,
                    normalized=barcode,
                    check_digit_valid=None,
                    error_message=f"Invalid character in Code 128 (non-ASCII): {char}",
                )

        # Determine which Code 128 subset would be used

        return BarcodeValidationResult(
            is_valid=True,
            format=BarcodeFormat.CODE_128,
            normalized=barcode,
            check_digit_valid=None,  # Check digit is in encoding, not data
        )

    @classmethod
    def validate_interleaved_2_of_5(cls, barcode: str) -> BarcodeValidationResult:
        """
        Validate an Interleaved 2 of 5 barcode.

        I2of5 format:
        - Numeric only (0-9)
        - Must have even number of digits
        - Optional Mod 10 check digit

        Args:
            barcode: Barcode string to validate

        Returns:
            BarcodeValidationResult with validation details
        """
        if not barcode:
            return BarcodeValidationResult(
                is_valid=False,
                format=BarcodeFormat.INTERLEAVED_2_OF_5,
                normalized="",
                check_digit_valid=None,
                error_message="Empty barcode",
            )

        barcode = barcode.strip()

        if not barcode.isdigit():
            return BarcodeValidationResult(
                is_valid=False,
                format=BarcodeFormat.INTERLEAVED_2_OF_5,
                normalized=barcode,
                check_digit_valid=None,
                error_message="Interleaved 2 of 5 must contain only digits",
            )

        if len(barcode) % 2 != 0:
            return BarcodeValidationResult(
                is_valid=False,
                format=BarcodeFormat.INTERLEAVED_2_OF_5,
                normalized=barcode,
                check_digit_valid=None,
                error_message="Interleaved 2 of 5 must have even number of digits",
            )

        # Verify Mod 10 check digit
        check_digit_valid = cls._verify_mod_10_check_digit(barcode)

        return BarcodeValidationResult(
            is_valid=True,
            format=BarcodeFormat.INTERLEAVED_2_OF_5,
            normalized=barcode,
            check_digit_valid=check_digit_valid,
        )

    @classmethod
    def _verify_mod_10_check_digit(cls, barcode: str) -> bool:
        """
        Verify Mod 10 (Luhn) check digit.

        Algorithm:
        1. From right, double every second digit
        2. If doubling results in > 9, subtract 9
        3. Sum all digits
        4. Valid if sum mod 10 == 0
        """
        if not barcode or len(barcode) < 2:
            return True

        total = 0
        for i, char in enumerate(reversed(barcode)):
            digit = int(char)
            if i % 2 == 1:
                digit *= 2
                if digit > 9:
                    digit -= 9
            total += digit

        return total % 10 == 0

    @classmethod
    def detect_format(cls, barcode: str) -> BarcodeFormat:
        """
        Auto-detect the barcode format.

        Args:
            barcode: Barcode string to analyze

        Returns:
            Detected BarcodeFormat
        """
        if not barcode:
            return BarcodeFormat.UNKNOWN

        barcode = barcode.strip()
        upper = barcode.upper()

        # Check for Codabar (starts with A-D, T, N, *, E)
        if upper[0] in "ABCDTN*E" and len(barcode) >= 3:
            if upper[-1] in "ABCDTN*E":
                # Verify middle characters are valid Codabar
                middle = upper[1:-1]
                if all(c in cls.CODABAR_CHARSET for c in middle):
                    return BarcodeFormat.CODABAR

        # Check for Code 39 (starts/ends with *)
        if barcode.startswith("*") and barcode.endswith("*"):
            return BarcodeFormat.CODE_39

        # Check for Interleaved 2 of 5 (numeric, even length)
        if barcode.isdigit() and len(barcode) % 2 == 0:
            if len(barcode) in [12, 14, 16]:  # Common I2of5 lengths
                return BarcodeFormat.INTERLEAVED_2_OF_5

        # Check for EAN-13
        if barcode.isdigit() and len(barcode) == 13:
            return BarcodeFormat.EAN_13

        # Check for UPC-A
        if barcode.isdigit() and len(barcode) == 12:
            return BarcodeFormat.UPC_A

        # Check for Code 39 (alphanumeric with valid chars)
        if all(c in cls.CODE_39_CHARSET for c in upper):
            return BarcodeFormat.CODE_39

        # Default to Code 128 (most permissive)
        if all(ord(c) < 128 for c in barcode):
            return BarcodeFormat.CODE_128

        return BarcodeFormat.UNKNOWN

    @classmethod
    def validate(
        cls,
        barcode: str,
        expected_format: Optional[BarcodeFormat] = None,
    ) -> BarcodeValidationResult:
        """
        Validate a barcode, auto-detecting format if not specified.

        Args:
            barcode: Barcode string to validate
            expected_format: Expected format (optional, auto-detected if None)

        Returns:
            BarcodeValidationResult with validation details
        """
        if expected_format is None:
            expected_format = cls.detect_format(barcode)

        validators = {
            BarcodeFormat.CODABAR: cls.validate_codabar,
            BarcodeFormat.CODE_39: cls.validate_code_39,
            BarcodeFormat.CODE_128: cls.validate_code_128,
            BarcodeFormat.INTERLEAVED_2_OF_5: cls.validate_interleaved_2_of_5,
        }

        validator = validators.get(expected_format)
        if validator:
            return validator(barcode)

        # For unknown or unsupported formats, do basic validation
        if not barcode or not barcode.strip():
            return BarcodeValidationResult(
                is_valid=False,
                format=BarcodeFormat.UNKNOWN,
                normalized="",
                check_digit_valid=None,
                error_message="Empty barcode",
            )

        return BarcodeValidationResult(
            is_valid=True,
            format=expected_format,
            normalized=barcode.strip(),
            check_digit_valid=None,
        )

    @classmethod
    def generate_check_digit_codabar(cls, data: str) -> str:
        """
        Generate Codabar Mod 16 check digit.

        Args:
            data: Barcode data (without start/stop characters)

        Returns:
            Check digit character
        """
        char_values = {
            "0": 0, "1": 1, "2": 2, "3": 3, "4": 4,
            "5": 5, "6": 6, "7": 7, "8": 8, "9": 9,
            "-": 10, "$": 11, ":": 12, "/": 13, ".": 14, "+": 15,
        }
        reverse_values = {v: k for k, v in char_values.items()}

        total = sum(char_values.get(c.upper(), 0) for c in data)
        check_value = (16 - (total % 16)) % 16

        return reverse_values.get(check_value, "0")

    @classmethod
    def generate_check_digit_code_39(cls, data: str) -> str:
        """
        Generate Code 39 Mod 43 check digit.

        Args:
            data: Barcode data (without start/stop asterisks)

        Returns:
            Check digit character
        """
        reverse_values = {v: k for k, v in cls.CODE_39_VALUES.items()}

        total = sum(cls.CODE_39_VALUES.get(c.upper(), 0) for c in data)
        check_value = total % 43

        return reverse_values.get(check_value, "0")

    @classmethod
    def generate_check_digit_mod_10(cls, data: str) -> str:
        """
        Generate Mod 10 (Luhn) check digit.

        Args:
            data: Numeric barcode data

        Returns:
            Check digit character (0-9)
        """
        total = 0
        for i, char in enumerate(reversed(data)):
            digit = int(char)
            if i % 2 == 0:
                digit *= 2
                if digit > 9:
                    digit -= 9
            total += digit

        check_digit = (10 - (total % 10)) % 10
        return str(check_digit)


def validate_barcode(
    barcode: str,
    format: Optional[BarcodeFormat] = None,
) -> BarcodeValidationResult:
    """
    Convenience function to validate a barcode.

    Args:
        barcode: Barcode string to validate
        format: Expected format (auto-detected if None)

    Returns:
        BarcodeValidationResult
    """
    return BarcodeService.validate(barcode, format)
