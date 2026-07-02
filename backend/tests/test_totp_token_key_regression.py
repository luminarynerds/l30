# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Regression tests for the crypto-key hardening batch.

security-findings.md #8 (retire the legacy XOR TOTP fallback) and #10 (keep
PII blind-index + token encryption off the JWT signing secret).
"""

import base64
import hashlib
import pathlib
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from cryptography.fernet import Fernet

BACKEND = pathlib.Path(__file__).resolve().parents[1]


def _src(rel: str) -> str:
    return (BACKEND / rel).read_text()


# ---- #8 TOTP: no legacy XOR fallback ----

def test_totp_secret_roundtrips():
    from app.core.totp import encrypt_totp_secret, decrypt_totp_secret
    secret = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP"
    assert decrypt_totp_secret(encrypt_totp_secret(secret)) == secret


def test_totp_decrypt_raises_on_non_fernet_input():
    # Legacy XOR fallback is gone: a non-Fernet value is a hard error, never
    # silently XOR-"decrypted" against secret_key.
    from app.core.totp import decrypt_totp_secret
    with pytest.raises(ValueError):
        decrypt_totp_secret("not-a-fernet-token")


def test_totp_source_has_no_xor_fallback():
    s = _src("app/core/totp.py")
    assert "No XOR fallback" in s
    assert "e ^ key[i % len(key)]" not in s


# ---- #10 token encryption decoupled from the JWT signing secret ----

def test_token_fernet_not_derived_from_secret_key():
    from app.core import encryption
    fake = SimpleNamespace(
        token_encryption_key="a-distinct-token-secret",
        pii_encryption_key="",
        secret_key="jwt-signing-secret",
    )
    with patch("app.core.config.get_settings", return_value=fake):
        blob = encryption.encrypt_token("sk-vendor-api-key")
        assert encryption.decrypt_token(blob) == "sk-vendor-api-key"
        # A Fernet keyed on secret_key must NOT be able to read it.
        legacy = Fernet(base64.urlsafe_b64encode(
            hashlib.sha256(b"jwt-signing-secret").digest()
        ))
        with pytest.raises(Exception):
            legacy.decrypt(blob.encode())


def test_token_fernet_falls_back_to_pii_key_not_secret_key():
    s = _src("app/core/encryption.py")
    assert "settings.token_encryption_key" in s
    assert "or settings.pii_encryption_key" in s
    # the old unconditional secret_key derivation is gone
    assert "hashlib.sha256(settings.secret_key.encode())" not in s


# ---- #10 production requires a distinct PII_HASH_KEY (fail closed) ----

def test_config_requires_pii_hash_key_in_production():
    s = _src("app/core/config.py")
    assert "PII_HASH_KEY must be set in production" in s
    assert 'token_encryption_key: str = Field(default="", alias="TOKEN_ENCRYPTION_KEY")' in s
