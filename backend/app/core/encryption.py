# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Field-level encryption for sensitive PII data.

This module provides encryption utilities for protecting personally
identifiable information (PII) at rest in the database.

Encryption uses Fernet (AES-128-CBC with HMAC) which provides:
- Authenticated encryption (prevents tampering)
- Key-based encryption with secure key derivation
- URL-safe base64 encoding for storage

Key rotation support:
- Set PII_ENCRYPTION_KEY to the new key
- Set PII_ENCRYPTION_KEY_PREVIOUS to the old key
- decrypt_pii() will try the current key first, then fall back to the previous key
- Run the re-encryption migration script to update all records

Usage:
    from app.core.encryption import encrypt_pii, decrypt_pii

    # Encrypt before storing
    user.phone = encrypt_pii(plain_phone)

    # Decrypt when reading
    plain_phone = decrypt_pii(user.phone)
"""

import base64
import hashlib
import hmac
import logging
from typing import Optional

logger = logging.getLogger(__name__)

# Lazy import to avoid circular imports
_fernet = None
_fernet_previous = None

# Metrics tracking for decryption operations
_decryption_fallback_count = 0
_decryption_failure_count = 0


def _get_fernet():
    global _fernet
    if _fernet is None:
        from .config import get_settings
        settings = get_settings()

        if not settings.pii_encryption_enabled:
            return None

        if not settings.pii_encryption_key:
            logger.warning(
                "PII encryption is enabled but PII_ENCRYPTION_KEY is not set. "
                "Encryption will be disabled."
            )
            return None

        try:
            from cryptography.fernet import Fernet
            _fernet = Fernet(settings.pii_encryption_key.encode())
        except Exception as e:
            logger.error("Failed to initialize Fernet encryption: %s", e)
            return None

    return _fernet


def _get_fernet_previous():
    global _fernet_previous
    if _fernet_previous is None:
        from .config import get_settings
        settings = get_settings()

        if not settings.pii_encryption_key_previous:
            return None

        try:
            from cryptography.fernet import Fernet
            _fernet_previous = Fernet(settings.pii_encryption_key_previous.encode())
        except Exception as e:
            logger.error("Failed to initialize previous Fernet encryption key: %s", e)
            return None

    return _fernet_previous


def _track_decryption_fallback():
    global _decryption_fallback_count
    _decryption_fallback_count += 1
    try:
        from .metrics import increment
        increment("pii_decryption_fallback_total")
    except Exception:
        logger.debug("Failed to emit decryption fallback metric", exc_info=True)


def _track_decryption_failure():
    global _decryption_failure_count
    _decryption_failure_count += 1
    try:
        from .metrics import increment
        increment("pii_decryption_failure_total")
    except Exception:
        logger.debug("Failed to emit decryption failure metric", exc_info=True)


def get_decryption_health() -> dict:
    return {
        "encryption_enabled": is_encryption_enabled(),
        "previous_key_configured": _get_fernet_previous() is not None,
        "fallback_decryptions": _decryption_fallback_count,
        "failed_decryptions": _decryption_failure_count,
    }


def encrypt_pii(plaintext: Optional[str]) -> Optional[str]:
    if plaintext is None:
        return None

    fernet = _get_fernet()
    if fernet is None:
        return plaintext  # Return unencrypted if disabled

    try:
        encrypted = fernet.encrypt(plaintext.encode())
        return encrypted.decode()
    except Exception as e:
        logger.critical("Failed to encrypt PII -- refusing to store plaintext: %s", e)
        raise ValueError(f"PII encryption failed: {e}") from e


def decrypt_pii(ciphertext: Optional[str]) -> Optional[str]:
    if ciphertext is None:
        return None

    fernet = _get_fernet()
    if fernet is None:
        return ciphertext  # Return as-is if encryption disabled

    # Try current key first
    try:
        decrypted = fernet.decrypt(ciphertext.encode())
        return decrypted.decode()
    except Exception:
        logger.debug("PII decryption failed with current key, trying fallback")

    # Try previous key (key rotation support)
    fernet_prev = _get_fernet_previous()
    if fernet_prev is not None:
        try:
            decrypted = fernet_prev.decrypt(ciphertext.encode())
            logger.warning(
                "PII decrypted with previous key — data needs re-encryption. "
                "Run the re-encryption migration to update all records."
            )
            _track_decryption_fallback()
            return decrypted.decode()
        except Exception:
            logger.debug("PII decryption failed with previous key too")

    # Neither key worked — likely unencrypted legacy data
    logger.debug("Failed to decrypt PII (may be unencrypted): returning as-is")
    _track_decryption_failure()
    return ciphertext


def is_encryption_enabled() -> bool:
    return _get_fernet() is not None


def generate_encryption_key() -> str:
    from cryptography.fernet import Fernet
    return Fernet.generate_key().decode()


class EncryptedPIIField:

    def __init__(self, storage_attr: str):
        self.storage_attr = storage_attr

    def __get__(self, obj, objtype=None):
        if obj is None:
            return self
        encrypted = getattr(obj, self.storage_attr, None)
        return decrypt_pii(encrypted)

    def __set__(self, obj, value):
        encrypted = encrypt_pii(value)
        setattr(obj, self.storage_attr, encrypted)



def hash_pii(value: str, *, field: str = "") -> str:
    from .config import get_settings
    settings = get_settings()
    key = f"{settings.secret_key}:pii:{field}".encode()
    return hmac.new(key, value.lower().strip().encode(), hashlib.sha256).hexdigest()


def _get_token_fernet():
    from cryptography.fernet import Fernet
    from .config import get_settings
    settings = get_settings()
    key_bytes = hashlib.sha256(settings.secret_key.encode()).digest()
    fernet_key = base64.urlsafe_b64encode(key_bytes)
    return Fernet(fernet_key)


def encrypt_token(plaintext: str) -> str:
    f = _get_token_fernet()
    return f.encrypt(plaintext.encode()).decode()


def decrypt_token(ciphertext: str) -> str:
    try:
        f = _get_token_fernet()
        return f.decrypt(ciphertext.encode()).decode()
    except Exception:
        return ciphertext
