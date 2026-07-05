# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Regression tests for the key-separation batch (findings #8, #10).

#8  TOTP secrets: the home-rolled XOR fallback is gone. Decryption either
    succeeds via Fernet or raises; it never silently reinterprets ciphertext
    with a repeating-key XOR "cipher".
#10 Blind-index and token keys must be derivable from dedicated secrets, not
    silently collapsed onto SECRET_KEY:
      a) hash_pii keys on PII_HASH_KEY when set;
      b) token encryption keys on TOKEN_ENCRYPTION_KEY when set;
      c) production refuses to boot with PII encryption on but PII_HASH_KEY unset.
"""

import os
import pathlib
import shutil
import subprocess
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from cryptography.fernet import Fernet

BACKEND = pathlib.Path(__file__).resolve().parents[1]
REPO_ROOT = BACKEND.parent


def _src(rel: str) -> str:
    return (BACKEND / rel).read_text()


def run_setup_sh(tmp_path: pathlib.Path) -> dict:
    """Copy setup.sh + its inputs into tmp_path, run it non-interactively
    (feeding domain/library-name/from-email prompt answers), and parse the
    resulting .env into a dict."""
    for name in ("setup.sh", ".env.dist", "branding.json.example"):
        shutil.copy(REPO_ROOT / name, tmp_path / name)
    (tmp_path / "setup.sh").chmod(0o755)

    answers = "library.example.org\nTest Library\nhello@library.example.org\n"
    result = subprocess.run(
        ["bash", "setup.sh"],
        cwd=tmp_path,
        input=answers,
        capture_output=True,
        text=True,
        timeout=30,
    )
    assert result.returncode == 0, f"setup.sh failed:\n{result.stdout}\n{result.stderr}"

    env = {}
    for line in (tmp_path / ".env").read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        env[key] = value
    return env


# ---- #8 TOTP XOR fallback removed ----

def test_totp_source_has_no_xor_fallback():
    # The actual fallback code (repeating-key XOR over base64-decoded bytes) is
    # gone; only the Fernet path and a hard raise remain.
    s = _src("app/core/totp.py")
    assert "e ^ key[i % len(key)]" not in s
    assert "from base64 import b64decode" not in s
    assert "b64decode(encrypted" not in s


def test_totp_roundtrip_and_hard_failure():
    try:
        from app.core.totp import decrypt_totp_secret, encrypt_totp_secret
    except Exception as e:  # degraded host venv can't construct BrandingSettings
        pytest.skip(f"totp import unavailable in this env: {e}")
    secret = "JBSWY3DPEHPK3PXP"
    assert decrypt_totp_secret(encrypt_totp_secret(secret)) == secret
    with pytest.raises(ValueError, match="Failed to decrypt TOTP secret"):
        decrypt_totp_secret("not-a-valid-fernet-token")


# ---- #10a hash_pii keys on the dedicated PII_HASH_KEY ----

def test_hash_pii_uses_dedicated_key_when_set():
    from app.core import encryption
    dedicated = SimpleNamespace(pii_hash_key="dedicated", secret_key="sessionsecret")
    fallback = SimpleNamespace(pii_hash_key="", secret_key="sessionsecret")
    with patch("app.core.config.get_settings", return_value=dedicated):
        h_dedicated = encryption.hash_pii("7405550101", field="phone")
    with patch("app.core.config.get_settings", return_value=fallback):
        h_fallback = encryption.hash_pii("7405550101", field="phone")
    # Distinct keys must produce distinct blind indexes (no silent collapse).
    assert h_dedicated != h_fallback


# ---- #10b token encryption keys on the dedicated TOKEN_ENCRYPTION_KEY ----

def test_token_fernet_uses_dedicated_key_when_set():
    from app.core import encryption
    dedicated = SimpleNamespace(token_encryption_key="tokenkey", secret_key="sessionsecret")
    fallback = SimpleNamespace(token_encryption_key="", secret_key="sessionsecret")
    with patch("app.core.config.get_settings", return_value=dedicated):
        ct = encryption.encrypt_token("vendor-api-key")
        assert encryption.decrypt_token(ct) == "vendor-api-key"
    # A token sealed under the dedicated key is NOT readable under the fallback
    # key: the two secrets are genuinely separated.
    with patch("app.core.config.get_settings", return_value=fallback):
        assert encryption.decrypt_token(ct) == ct  # InvalidToken -> passthrough


# ---- #10c production boot guard ----

def test_production_requires_pii_hash_key():
    base = {
        "ENVIRONMENT": "production",
        "SECRET_KEY": "x" * 40,
        "DATABASE_URL": "postgresql+asyncpg://u:p@h/db",
        "PII_ENCRYPTION_ENABLED": "true",
        "PII_ENCRYPTION_KEY": Fernet.generate_key().decode(),
        "WATERMARK_SECRET_SALT": "realsalt",
        "DOWNLOAD_IP_HASH_SALT": "realsalt2",
    }
    from app.core.config import Settings
    with patch.dict(os.environ, {**base, "PII_HASH_KEY": ""}, clear=True):
        with pytest.raises(ValueError, match="PII_HASH_KEY must be set"):
            Settings()
    with patch.dict(os.environ, {**base, "PII_HASH_KEY": "dedicated-hash-key"}, clear=True):
        assert Settings().pii_hash_key == "dedicated-hash-key"


# ---- setup.sh must actually generate the PII_HASH_KEY it requires (fresh-install defect) ----

def test_setup_sh_generates_pii_hash_key(tmp_path):
    env = run_setup_sh(tmp_path)
    assert "PII_HASH_KEY" in env
    assert len(env["PII_HASH_KEY"]) == 64
