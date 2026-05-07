# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Virus/Malware Scanning Service for File Uploads

Provides multi-layered security scanning for uploaded files:
1. ClamAV integration (primary) - Real antivirus scanning via clamd daemon
2. Magic bytes validation - Ensures file content matches claimed type
3. Hash-based checking - Blocks known malware signatures

Configuration:
- VIRUS_SCAN_ENABLED: Enable/disable scanning (default: True in production)
- CLAMAV_SOCKET: Path to ClamAV socket (default: /var/run/clamav/clamd.sock)
- CLAMAV_HOST: ClamAV TCP host (alternative to socket)
- CLAMAV_PORT: ClamAV TCP port (default: 3310)
"""

import hashlib
import logging
import os
from dataclasses import dataclass
from enum import Enum
from io import BytesIO
from pathlib import Path
from typing import Optional

logger = logging.getLogger(__name__)


class ScanResult(Enum):
    """Result of a virus scan operation."""
    CLEAN = "clean"
    INFECTED = "infected"
    SUSPICIOUS = "suspicious"
    ERROR = "error"
    SKIPPED = "skipped"


@dataclass
class VirusScanResult:
    """Detailed result of a virus scan."""
    status: ScanResult
    message: str
    threat_name: Optional[str] = None
    scanner_used: Optional[str] = None
    details: Optional[dict] = None

    @property
    def is_safe(self) -> bool:
        """Returns True if file is safe to accept."""
        return self.status in (ScanResult.CLEAN, ScanResult.SKIPPED)


# Magic bytes signatures for allowed ebook formats
# These are the expected file headers for each format
MAGIC_SIGNATURES = {
    # PDF: %PDF-
    "pdf": [
        (b"%PDF-", 0),
    ],
    # EPUB: ZIP file with specific structure (starts with PK)
    "epub": [
        (b"PK\x03\x04", 0),  # Standard ZIP header
        (b"PK\x05\x06", 0),  # Empty archive
    ],
    # MOBI: Has BOOKMOBI or PalmDOC header
    "mobi": [
        (b"BOOKMOBI", 60),   # MOBI magic at offset 60
        (b"TEXtREAd", 60),   # PalmDOC/PRC variant
    ],
    # AZW3/KF8: Similar to MOBI but with KF8 marker
    "azw3": [
        (b"BOOKMOBI", 60),   # Same structure as MOBI
        (b"PK\x03\x04", 0),  # Can also be ZIP-based (KFX)
    ],
}

# Known malware SHA256 hashes (sample - in production, use an updated threat feed)
# These are example EICAR test file hashes and known malicious ebook hashes
KNOWN_MALWARE_HASHES = {
    # EICAR test file hash
    "275a021bbfb6489e54d471899f7db9d1663fc695ec2fe2a2c4538aabf651fd0f",
    # Additional known malicious hashes would be loaded from a database or API
}

# Suspicious patterns in file content (basic heuristics)
SUSPICIOUS_PATTERNS = [
    # JavaScript in PDFs
    b"/JS",
    b"/JavaScript",
    # Embedded executables
    b"MZ\x90\x00",  # DOS/PE executable header
    b"\x7fELF",     # ELF executable header
    # Macro indicators
    b"AutoOpen",
    b"Auto_Open",
    b"Document_Open",
    # PowerShell
    b"powershell",
    b"IEX(",
    # Shell commands
    b"/bin/sh",
    b"/bin/bash",
    b"cmd.exe",
]


class VirusScannerService:
    """
    Multi-layered virus scanning service.

    Provides defense-in-depth through multiple scanning methods:
    1. ClamAV antivirus (if available)
    2. File type validation via magic bytes
    3. Known malware hash checking
    4. Basic heuristic pattern detection
    """

    def __init__(
        self,
        enabled: bool = True,
        clamav_socket: Optional[str] = None,
        clamav_host: Optional[str] = None,
        clamav_port: int = 3310,
        fail_on_error: bool = True,
    ):
        """
        Initialize the virus scanner.

        Args:
            enabled: Whether scanning is enabled (can be disabled in dev)
            clamav_socket: Path to ClamAV Unix socket
            clamav_host: ClamAV TCP host (alternative to socket)
            clamav_port: ClamAV TCP port
            fail_on_error: If True, scanner errors result in rejection (fail-closed)
        """
        self.enabled = enabled
        self.clamav_socket = clamav_socket or os.getenv(
            "CLAMAV_SOCKET", "/var/run/clamav/clamd.sock"
        )
        self.clamav_host = clamav_host or os.getenv("CLAMAV_HOST")
        self.clamav_port = clamav_port
        self.fail_on_error = fail_on_error
        self._clamd = None
        self._clamd_available: Optional[bool] = None

    def _get_clamd_client(self):
        """Get or create ClamAV daemon client."""
        if self._clamd is not None:
            return self._clamd

        try:
            import clamd

            # Try Unix socket first
            if self.clamav_socket and Path(self.clamav_socket).exists():
                self._clamd = clamd.ClamdUnixSocket(path=self.clamav_socket)
                self._clamd.ping()  # Test connection
                logger.info(f"Connected to ClamAV via socket: {self.clamav_socket}")
                return self._clamd

            # Try TCP connection
            if self.clamav_host:
                self._clamd = clamd.ClamdNetworkSocket(
                    host=self.clamav_host,
                    port=self.clamav_port
                )
                self._clamd.ping()  # Test connection
                logger.info(f"Connected to ClamAV via TCP: {self.clamav_host}:{self.clamav_port}")
                return self._clamd

        except ImportError:
            logger.debug("clamd module not installed, ClamAV scanning disabled")
        except Exception as e:
            logger.warning(f"ClamAV connection failed: {e}")

        self._clamd_available = False
        return None

    def _is_clamd_available(self) -> bool:
        """Check if ClamAV daemon is available."""
        if self._clamd_available is not None:
            return self._clamd_available

        client = self._get_clamd_client()
        self._clamd_available = client is not None
        return self._clamd_available

    async def scan_file(
        self,
        file_content: bytes,
        filename: str,
        expected_format: str,
    ) -> VirusScanResult:
        """
        Perform comprehensive virus/malware scan on file content.

        Args:
            file_content: Raw bytes of the uploaded file
            filename: Original filename
            expected_format: Expected file format (pdf, epub, mobi, azw3)

        Returns:
            VirusScanResult with scan outcome
        """
        if not self.enabled:
            logger.debug(f"Virus scanning disabled, skipping scan for: {filename}")
            return VirusScanResult(
                status=ScanResult.SKIPPED,
                message="Virus scanning is disabled",
                scanner_used="none"
            )

        # Layer 1: Validate file magic bytes
        magic_result = self._check_magic_bytes(file_content, expected_format)
        if not magic_result.is_safe:
            return magic_result

        # Layer 2: Check against known malware hashes
        hash_result = self._check_malware_hash(file_content)
        if not hash_result.is_safe:
            return hash_result

        # Layer 3: Basic heuristic pattern detection
        heuristic_result = self._check_suspicious_patterns(file_content, expected_format)
        if not heuristic_result.is_safe:
            return heuristic_result

        # Layer 4: ClamAV scan (if available)
        clamav_result = await self._scan_with_clamav(file_content, filename)
        if clamav_result is not None:
            return clamav_result

        # All checks passed
        return VirusScanResult(
            status=ScanResult.CLEAN,
            message="File passed all security scans",
            scanner_used="magic_bytes,hash_check,heuristics"
        )

    def _check_magic_bytes(
        self,
        content: bytes,
        expected_format: str
    ) -> VirusScanResult:
        """
        Validate file content matches expected format via magic bytes.

        This prevents attackers from uploading malicious files with
        renamed extensions (e.g., executable renamed to .pdf).
        """
        format_lower = expected_format.lower()
        signatures = MAGIC_SIGNATURES.get(format_lower)

        if not signatures:
            logger.warning(f"No magic signature defined for format: {format_lower}")
            # Unknown format - allow but flag
            return VirusScanResult(
                status=ScanResult.CLEAN,
                message="Format validation skipped (unknown format)",
                scanner_used="magic_bytes"
            )

        # Check if any signature matches
        for signature, offset in signatures:
            if len(content) > offset + len(signature):
                if content[offset:offset + len(signature)] == signature:
                    return VirusScanResult(
                        status=ScanResult.CLEAN,
                        message="File magic bytes match expected format",
                        scanner_used="magic_bytes"
                    )

        # No signature matched
        return VirusScanResult(
            status=ScanResult.SUSPICIOUS,
            message=f"File content does not match expected {format_lower.upper()} format. "
                    f"The file may be corrupted or misidentified.",
            scanner_used="magic_bytes",
            details={"expected_format": format_lower}
        )

    def _check_malware_hash(self, content: bytes) -> VirusScanResult:
        """
        Check file hash against known malware signatures.

        Uses SHA256 for hash comparison against a set of known
        malicious file hashes.
        """
        file_hash = hashlib.sha256(content).hexdigest()

        if file_hash in KNOWN_MALWARE_HASHES:
            logger.warning(f"Malware hash match detected: {file_hash}")
            return VirusScanResult(
                status=ScanResult.INFECTED,
                message="File matches known malware signature",
                threat_name="Known.Malware.Hash",
                scanner_used="hash_check",
                details={"sha256": file_hash}
            )

        return VirusScanResult(
            status=ScanResult.CLEAN,
            message="File hash not in malware database",
            scanner_used="hash_check",
            details={"sha256": file_hash}
        )

    def _check_suspicious_patterns(
        self,
        content: bytes,
        expected_format: str
    ) -> VirusScanResult:
        """
        Check for suspicious patterns in file content.

        Uses basic heuristics to detect potentially malicious content
        such as embedded scripts, executables, or shell commands.
        """
        detected_patterns = []

        # Sample first 100KB and last 10KB for pattern matching
        # This provides coverage without scanning entire large files
        sample_size = 100 * 1024
        content_sample = content[:sample_size]
        if len(content) > sample_size:
            content_sample += content[-10240:]

        content_lower = content_sample.lower()

        for pattern in SUSPICIOUS_PATTERNS:
            pattern_lower = pattern.lower() if isinstance(pattern, bytes) else pattern
            if pattern_lower in content_lower:
                detected_patterns.append(pattern.decode('utf-8', errors='replace'))

        if detected_patterns:
            # For ebooks, some patterns might be false positives
            # PDFs with JavaScript for forms are common, so just warn
            if expected_format.lower() == "pdf" and all(
                p in ["/JS", "/JavaScript"] for p in detected_patterns
            ):
                logger.info(f"PDF contains JavaScript (may be interactive form): {detected_patterns}")
                return VirusScanResult(
                    status=ScanResult.CLEAN,
                    message="File contains JavaScript (may be interactive form)",
                    scanner_used="heuristics",
                    details={"patterns": detected_patterns, "severity": "low"}
                )

            logger.warning(f"Suspicious patterns detected: {detected_patterns}")
            return VirusScanResult(
                status=ScanResult.SUSPICIOUS,
                message=f"File contains suspicious content patterns: {', '.join(detected_patterns[:3])}",
                threat_name="Suspicious.Pattern.Detected",
                scanner_used="heuristics",
                details={"patterns": detected_patterns}
            )

        return VirusScanResult(
            status=ScanResult.CLEAN,
            message="No suspicious patterns detected",
            scanner_used="heuristics"
        )

    async def _scan_with_clamav(
        self,
        content: bytes,
        filename: str
    ) -> Optional[VirusScanResult]:
        """
        Scan file content using ClamAV daemon.

        Returns None if ClamAV is not available (other layers will be used).
        Returns VirusScanResult if scan was performed.
        """
        client = self._get_clamd_client()
        if client is None:
            if self.fail_on_error:
                logger.error(
                    "ClamAV is unreachable but virus scanning is enabled with "
                    "fail_on_error=True. Rejecting upload for safety."
                )
                return VirusScanResult(
                    status=ScanResult.ERROR,
                    message="Virus scanning service is unavailable. Upload rejected for safety.",
                    scanner_used="clamav",
                    details={"error": "ClamAV daemon is not reachable"}
                )
            logger.debug("ClamAV not available, skipping antivirus scan")
            return None

        try:
            # Use instream for memory scanning (doesn't write temp files)
            result = client.instream(BytesIO(content))

            if result is None:
                logger.error("ClamAV returned empty result")
                if self.fail_on_error:
                    return VirusScanResult(
                        status=ScanResult.ERROR,
                        message="Antivirus scan failed - please try again",
                        scanner_used="clamav"
                    )
                return None

            # Result format: {'stream': ('OK', None)} or {'stream': ('FOUND', 'VirusName')}
            status, threat = result.get("stream", ("UNKNOWN", None))

            if status == "OK":
                logger.debug(f"ClamAV scan clean for: {filename}")
                return VirusScanResult(
                    status=ScanResult.CLEAN,
                    message="Antivirus scan passed",
                    scanner_used="clamav"
                )
            elif status == "FOUND":
                logger.warning(f"ClamAV detected threat in {filename}: {threat}")
                return VirusScanResult(
                    status=ScanResult.INFECTED,
                    message=f"Malware detected: {threat}",
                    threat_name=threat,
                    scanner_used="clamav"
                )
            else:
                logger.warning(f"ClamAV returned unexpected status: {status}")
                if self.fail_on_error:
                    return VirusScanResult(
                        status=ScanResult.ERROR,
                        message="Antivirus scan returned unexpected result",
                        scanner_used="clamav",
                        details={"raw_status": status}
                    )
                return None

        except Exception as e:
            logger.error(f"ClamAV scan error: {e}")
            self._clamd = None  # Reset client for next attempt
            self._clamd_available = None

            if self.fail_on_error:
                return VirusScanResult(
                    status=ScanResult.ERROR,
                    message="Antivirus scan failed - please try again later",
                    scanner_used="clamav",
                    details={"error": str(e)}
                )
            return None


# Singleton instance management
_scanner_instance: Optional[VirusScannerService] = None


def get_virus_scanner() -> VirusScannerService:
    """
    Get the configured virus scanner instance.

    Configuration is read from application settings (config.py):
    - virus_scan_enabled: Enable/disable scanning
    - virus_scan_fail_on_error: Fail-closed behavior on errors
    - clamav_socket: Path to ClamAV Unix socket
    - clamav_host: ClamAV TCP host (alternative to socket)
    - clamav_port: ClamAV TCP port (default: 3310)
    """
    global _scanner_instance

    if _scanner_instance is None:
        from ..core.config import get_settings
        settings = get_settings()

        # In development, scanning is disabled by default unless explicitly enabled
        env = settings.environment.lower()
        enabled = settings.virus_scan_enabled
        if env == "development" and not os.getenv("VIRUS_SCAN_ENABLED"):
            # Default to disabled in development unless explicitly set
            enabled = False

        _scanner_instance = VirusScannerService(
            enabled=enabled,
            fail_on_error=settings.virus_scan_fail_on_error,
            clamav_socket=settings.clamav_socket if settings.clamav_socket else None,
            clamav_host=settings.clamav_host if settings.clamav_host else None,
            clamav_port=settings.clamav_port,
        )

        logger.info(
            f"Virus scanner initialized: enabled={enabled}, "
            f"fail_on_error={settings.virus_scan_fail_on_error}, "
            f"environment={env}"
        )

    return _scanner_instance


def reset_scanner() -> None:
    """Reset scanner instance (useful for testing)."""
    global _scanner_instance
    _scanner_instance = None
