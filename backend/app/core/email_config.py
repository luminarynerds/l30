# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Helpers for resolving email-provider configuration.

The transactional email path (`core/email.py`) reads keys from env via
`get_settings()`. Marketing-side code historically read a parallel value
out of `organization_features.configuration.email_marketing.sendgrid_api_key`
that admins could type in the UI. This module unifies that: env is canonical,
DB is a fallback for installs that haven't set the env var yet, and a mismatch
is logged so operators can clean up the stale row.
"""

from typing import Optional, Tuple

from .config import get_settings
from .logging import get_logger

logger = get_logger(__name__)


def resolve_marketing_email_key(
    db_email_marketing_config: Optional[dict],
) -> Tuple[Optional[str], str]:
    """Return (key, source) for marketing email sends.

    Source is one of:
        - 'env': key came from RESEND_API_KEY / SENDGRID_API_KEY env var
        - 'db':  key came from organization_features.configuration.email_marketing
        - 'none': no key is configured anywhere

    Env always wins. If both env and DB hold non-empty values and they differ,
    a warning is logged (lengths only, never the keys themselves) and env is
    used for the actual send.
    """
    settings = get_settings()
    env_key = (settings.resend_api_key or settings.sendgrid_api_key or "").strip()

    db_key = ""
    if db_email_marketing_config:
        raw = db_email_marketing_config.get("sendgrid_api_key") or ""
        if isinstance(raw, str):
            db_key = raw.strip()

    if env_key:
        if db_key and db_key != env_key:
            logger.warning(
                "marketing.email.config.split",
                extra={"env_len": len(env_key), "db_len": len(db_key)},
            )
        return env_key, "env"

    if db_key:
        return db_key, "db"

    return None, "none"
