# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""SSL/TLS certificate monitoring service.

This module provides automated monitoring of SSL certificates to prevent
outages due to certificate expiration. It checks:
1. Let's Encrypt certificates on the server
2. Configurable external domains
3. SIP2 TLS certificates (if configured)

Metrics are exported for Prometheus alerting.
"""

import ssl
import socket
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Optional
from cryptography import x509
from cryptography.hazmat.backends import default_backend

from ..core.config import get_settings
from ..core.logging import get_logger

settings = get_settings()
logger = get_logger(__name__)

# Certificate paths to monitor
LETSENCRYPT_CERT_PATH = settings.letsencrypt_cert_path

# Warning thresholds in days
EXPIRY_WARNING_DAYS = 14
EXPIRY_CRITICAL_DAYS = 7


class CertificateInfo:
    """Information about a certificate's validity."""

    def __init__(
        self,
        domain: str,
        expires_at: Optional[datetime] = None,
        is_valid: bool = False,
        error: Optional[str] = None,
        days_until_expiry: Optional[int] = None,
    ):
        self.domain = domain
        self.expires_at = expires_at
        self.is_valid = is_valid
        self.error = error
        self.days_until_expiry = days_until_expiry

    @property
    def is_expiring_soon(self) -> bool:
        """Check if certificate expires within warning threshold."""
        if self.days_until_expiry is None:
            return False
        return self.days_until_expiry <= EXPIRY_WARNING_DAYS

    @property
    def is_critical(self) -> bool:
        """Check if certificate expires within critical threshold."""
        if self.days_until_expiry is None:
            return False
        return self.days_until_expiry <= EXPIRY_CRITICAL_DAYS

    @property
    def is_expired(self) -> bool:
        """Check if certificate has already expired."""
        if self.days_until_expiry is None:
            return False
        return self.days_until_expiry <= 0


def check_file_certificate(cert_path: str) -> CertificateInfo:
    """Check expiration of a certificate file.

    Args:
        cert_path: Path to the certificate file (PEM format)

    Returns:
        CertificateInfo with certificate details
    """
    domain = Path(cert_path).parent.name

    try:
        if not Path(cert_path).exists():
            return CertificateInfo(
                domain=domain,
                is_valid=False,
                error=f"Certificate file not found: {cert_path}",
            )

        with open(cert_path, "rb") as f:
            cert_data = f.read()

        cert = x509.load_pem_x509_certificate(cert_data, default_backend())
        expires_at = cert.not_valid_after_utc
        now = datetime.now(timezone.utc)
        days_until_expiry = (expires_at - now).days

        return CertificateInfo(
            domain=domain,
            expires_at=expires_at,
            is_valid=True,
            days_until_expiry=days_until_expiry,
        )

    except Exception as e:
        logger.error(f"Error reading certificate {cert_path}: {e}")
        return CertificateInfo(
            domain=domain,
            is_valid=False,
            error=str(e),
        )


def check_remote_certificate(hostname: str, port: int = 443) -> CertificateInfo:
    """Check expiration of a remote SSL certificate.

    Args:
        hostname: Hostname to check
        port: Port number (default: 443)

    Returns:
        CertificateInfo with certificate details
    """
    try:
        context = ssl.create_default_context()
        with socket.create_connection((hostname, port), timeout=10) as sock:
            with context.wrap_socket(sock, server_hostname=hostname) as ssock:
                cert = ssock.getpeercert()

        # Parse expiration date
        expires_str = cert.get("notAfter", "")
        if expires_str:
            # Format: "Mar 15 12:00:00 2025 GMT"
            expires_at = datetime.strptime(expires_str, "%b %d %H:%M:%S %Y %Z")
            expires_at = expires_at.replace(tzinfo=timezone.utc)
            now = datetime.now(timezone.utc)
            days_until_expiry = (expires_at - now).days

            return CertificateInfo(
                domain=hostname,
                expires_at=expires_at,
                is_valid=True,
                days_until_expiry=days_until_expiry,
            )
        else:
            return CertificateInfo(
                domain=hostname,
                is_valid=False,
                error="Could not parse certificate expiration",
            )

    except ssl.SSLError as e:
        return CertificateInfo(
            domain=hostname,
            is_valid=False,
            error=f"SSL error: {e}",
        )
    except socket.timeout:
        return CertificateInfo(
            domain=hostname,
            is_valid=False,
            error="Connection timed out",
        )
    except Exception as e:
        return CertificateInfo(
            domain=hostname,
            is_valid=False,
            error=str(e),
        )


async def check_all_certificates() -> list[CertificateInfo]:
    """Check all monitored certificates.

    Returns:
        List of CertificateInfo for all checked certificates
    """
    results = []

    # Check Let's Encrypt certificate
    logger.info("Checking Let's Encrypt certificate")
    letsencrypt_info = check_file_certificate(LETSENCRYPT_CERT_PATH)
    results.append(letsencrypt_info)

    if letsencrypt_info.is_valid:
        logger.info(
            f"Let's Encrypt certificate expires in {letsencrypt_info.days_until_expiry} days",
            extra={
                "domain": letsencrypt_info.domain,
                "expires_at": letsencrypt_info.expires_at.isoformat() if letsencrypt_info.expires_at else None,
                "days_until_expiry": letsencrypt_info.days_until_expiry,
            },
        )
    else:
        logger.warning(
            f"Let's Encrypt certificate check failed: {letsencrypt_info.error}",
            extra={"domain": letsencrypt_info.domain},
        )

    # Check SIP2 TLS certificate if configured
    if settings.sip2_use_tls and settings.sip2_tls_cert:
        logger.info("Checking SIP2 TLS certificate")
        sip2_info = check_file_certificate(settings.sip2_tls_cert)
        results.append(sip2_info)

        if sip2_info.is_valid:
            logger.info(
                f"SIP2 TLS certificate expires in {sip2_info.days_until_expiry} days",
                extra={
                    "cert_path": settings.sip2_tls_cert,
                    "days_until_expiry": sip2_info.days_until_expiry,
                },
            )
        else:
            logger.warning(
                f"SIP2 TLS certificate check failed: {sip2_info.error}",
                extra={"cert_path": settings.sip2_tls_cert},
            )

    # Check external domain (verify our own site)
    logger.info("Checking external certificate for %s", settings.external_cert_domain)
    external_info = check_remote_certificate(settings.external_cert_domain)
    results.append(external_info)

    return results


async def run_certificate_check() -> dict:
    """Run certificate check and return summary.

    This is the main entry point called by the scheduler.

    Returns:
        dict with summary of certificate check results
    """
    logger.info("Starting scheduled certificate expiration check")

    results = await check_all_certificates()

    # Process results
    expired = []
    critical = []
    warning = []
    valid = []
    errors = []

    for cert in results:
        if not cert.is_valid:
            errors.append(cert)
        elif cert.is_expired:
            expired.append(cert)
        elif cert.is_critical:
            critical.append(cert)
        elif cert.is_expiring_soon:
            warning.append(cert)
        else:
            valid.append(cert)

    # Log warnings for expiring certificates
    for cert in expired:
        logger.critical(
            f"CERTIFICATE EXPIRED: {cert.domain}",
            extra={
                "domain": cert.domain,
                "expires_at": cert.expires_at.isoformat() if cert.expires_at else None,
            },
        )

    for cert in critical:
        logger.error(
            f"Certificate expiring soon (CRITICAL): {cert.domain} - {cert.days_until_expiry} days",
            extra={
                "domain": cert.domain,
                "days_until_expiry": cert.days_until_expiry,
                "expires_at": cert.expires_at.isoformat() if cert.expires_at else None,
            },
        )

    for cert in warning:
        logger.warning(
            f"Certificate expiring soon: {cert.domain} - {cert.days_until_expiry} days",
            extra={
                "domain": cert.domain,
                "days_until_expiry": cert.days_until_expiry,
                "expires_at": cert.expires_at.isoformat() if cert.expires_at else None,
            },
        )

    for cert in errors:
        logger.error(
            f"Certificate check error: {cert.domain} - {cert.error}",
            extra={"domain": cert.domain, "error": cert.error},
        )

    summary = {
        "total_checked": len(results),
        "valid": len(valid),
        "warning": len(warning),
        "critical": len(critical),
        "expired": len(expired),
        "errors": len(errors),
        "certificates": [
            {
                "domain": cert.domain,
                "is_valid": cert.is_valid,
                "days_until_expiry": cert.days_until_expiry,
                "expires_at": cert.expires_at.isoformat() if cert.expires_at else None,
                "error": cert.error,
            }
            for cert in results
        ],
    }

    logger.info(
        "Certificate check completed",
        extra=summary,
    )

    return summary
