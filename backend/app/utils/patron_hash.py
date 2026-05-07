# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Generate stable patron hashes for MetisLib integration."""
import hashlib
import hmac

from app.core.config import get_settings


def generate_patron_hash(user_id: int | str) -> str:
    """Generate a stable HMAC-based hash identifier for a patron.

    Uses HMAC-SHA256 with the application secret key so the hash
    cannot be reversed without knowing the key. MetisLib can correlate
    borrows by the same patron but cannot map hashes back to L30 user IDs.

    Args:
        user_id: L30 user ID

    Returns:
        16-character hex string for use with MetisLib patron tracking
    """
    settings = get_settings()
    key = settings.secret_key.encode()
    msg = str(user_id).encode()
    return hmac.new(key, msg, hashlib.sha256).hexdigest()[:16]
