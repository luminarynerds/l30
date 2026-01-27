"""
Field-level encryption for sensitive PII data.

This module provides encryption utilities for protecting personally
identifiable information (PII) at rest in the database.

Encryption uses Fernet (AES-128-CBC with HMAC) which provides:
- Authenticated encryption (prevents tampering)
- Key-based encryption with secure key derivation
- URL-safe base64 encoding for storage

Usage:
    from app.core.encryption import encrypt_pii, decrypt_pii

    # Encrypt before storing
    user.phone = encrypt_pii(plain_phone)

    # Decrypt when reading
    plain_phone = decrypt_pii(user.phone)
"""

import logging
from functools import lru_cache
from typing import Optional

logger = logging.getLogger(__name__)

# Lazy import to avoid circular imports
_fernet = None


def _get_fernet():
    """Get Fernet instance (lazy initialization)."""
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
            logger.error(f"Failed to initialize Fernet encryption: {e}")
            return None

    return _fernet


def encrypt_pii(plaintext: Optional[str]) -> Optional[str]:
    """
    Encrypt a PII field value for storage.

    Args:
        plaintext: The plain text value to encrypt

    Returns:
        Encrypted value as base64 string, or original value if encryption disabled
    """
    if plaintext is None:
        return None

    fernet = _get_fernet()
    if fernet is None:
        return plaintext  # Return unencrypted if disabled

    try:
        encrypted = fernet.encrypt(plaintext.encode())
        return encrypted.decode()
    except Exception as e:
        logger.error(f"Failed to encrypt PII: {e}")
        return plaintext  # Fail open to avoid data loss


def decrypt_pii(ciphertext: Optional[str]) -> Optional[str]:
    """
    Decrypt a PII field value from storage.

    Args:
        ciphertext: The encrypted value

    Returns:
        Decrypted plain text, or original value if decryption fails
    """
    if ciphertext is None:
        return None

    fernet = _get_fernet()
    if fernet is None:
        return ciphertext  # Return as-is if encryption disabled

    try:
        decrypted = fernet.decrypt(ciphertext.encode())
        return decrypted.decode()
    except Exception as e:
        # This might be unencrypted data from before encryption was enabled
        # Log at debug level to avoid flooding logs during migration
        logger.debug(f"Failed to decrypt PII (may be unencrypted): {e}")
        return ciphertext  # Return as-is


def is_encryption_enabled() -> bool:
    """Check if PII encryption is enabled and properly configured."""
    return _get_fernet() is not None


def generate_encryption_key() -> str:
    """
    Generate a new Fernet encryption key.

    Use this to generate a key for PII_ENCRYPTION_KEY environment variable.

    Returns:
        Base64-encoded Fernet key
    """
    from cryptography.fernet import Fernet
    return Fernet.generate_key().decode()


class EncryptedPIIField:
    """
    Descriptor for encrypting/decrypting PII fields transparently.

    Usage in models:
        class User(Base):
            _phone = Column('phone', String(500))  # Encrypted storage
            phone = EncryptedPIIField('_phone')    # Transparent access

    This allows transparent encryption/decryption:
        user.phone = "555-1234"      # Encrypts and stores
        print(user.phone)            # Decrypts and returns "555-1234"
    """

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
