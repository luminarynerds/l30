# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Tests for admin data-export bundle — Task 1 scaffold.

Covers:
- require_director_or_super_admin: raises 403 for UserRole.ADMIN
- require_director_or_super_admin: returns user for UserRole.DIRECTOR
- require_director_or_super_admin: returns user for UserRole.SUPER_ADMIN
"""

import pytest

from app.api.v1.dependencies import require_director_or_super_admin
from app.models.user import User, UserRole


def _make_user(role: UserRole) -> User:
    """Construct a transient User with the given role (no DB session needed)."""
    return User(
        email=f"{role.value}@example.com",
        first_name="Test",
        last_name="User",
        role=role,
    )


@pytest.mark.asyncio
async def test_require_director_or_super_admin_blocks_admin():
    from fastapi import HTTPException

    user = _make_user(UserRole.ADMIN)
    with pytest.raises(HTTPException) as exc_info:
        await require_director_or_super_admin(current_user=user)
    assert exc_info.value.status_code == 403


@pytest.mark.asyncio
async def test_require_director_or_super_admin_allows_director():
    user = _make_user(UserRole.DIRECTOR)
    result = await require_director_or_super_admin(current_user=user)
    assert result is user


@pytest.mark.asyncio
async def test_require_director_or_super_admin_allows_super_admin():
    user = _make_user(UserRole.SUPER_ADMIN)
    result = await require_director_or_super_admin(current_user=user)
    assert result is user


# ============================================================================
# Task 2 — serialization + content-hash + encrypted-zip helpers
# ============================================================================

import pyzipper

from app.api.v1.admin_data_export import (
    _build_encrypted_zip,
    _canonical_sha256,
)


def test_canonical_sha256_stable_across_insertion_order():
    """Same files in different insertion order produce the same hash."""
    files_a = {
        "library_system.json": b'{"a": 1}',
        "regions.json": b"[]",
        "users.json": b'[{"id": 1}]',
    }
    # Build an equivalent dict with a different insertion order.
    files_b = {
        "users.json": b'[{"id": 1}]',
        "library_system.json": b'{"a": 1}',
        "regions.json": b"[]",
    }
    assert _canonical_sha256(files_a) == _canonical_sha256(files_b)


def test_canonical_sha256_returns_64_hex_chars():
    digest = _canonical_sha256({"library_system.json": b'{"a": 1}'})
    assert len(digest) == 64
    assert all(c in "0123456789abcdef" for c in digest)


def test_canonical_sha256_changes_with_content():
    a = _canonical_sha256({"users.json": b'[{"id": 1}]'})
    b = _canonical_sha256({"users.json": b'[{"id": 2}]'})
    assert a != b


def test_build_encrypted_zip_namelist_matches_input():
    files = {
        "library_system.json": b'{"a": 1}',
        "users.json": b'[{"id": 1}]',
    }
    buf = _build_encrypted_zip(files, "correct-horse-battery")
    with pyzipper.AESZipFile(buf, "r") as zf:
        assert set(zf.namelist()) == set(files.keys())


def test_build_encrypted_zip_reads_only_with_correct_passphrase():
    """In WZ_AES filenames are cleartext, so opening + namelist always works;
    only reading the *content* requires the passphrase."""
    files = {"users.json": b'[{"id": 1, "secret": "no"}]'}
    passphrase = "correct-horse-battery"
    buf = _build_encrypted_zip(files, passphrase)

    # Correct passphrase -> content decrypts.
    with pyzipper.AESZipFile(buf, "r") as zf:
        zf.setpassword(passphrase.encode("utf-8"))
        assert zf.read("users.json") == files["users.json"]

    # Wrong passphrase -> read raises.
    buf.seek(0)
    with pyzipper.AESZipFile(buf, "r") as zf:
        zf.setpassword(b"wrong-passphrase-xx")
        with pytest.raises(RuntimeError):
            zf.read("users.json")

    # No passphrase -> read raises.
    buf.seek(0)
    with pyzipper.AESZipFile(buf, "r") as zf:
        with pytest.raises(RuntimeError):
            zf.read("users.json")
