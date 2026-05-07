# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Cloudflare Turnstile verification helper.

Used to gate public, unauthenticated POST endpoints (e.g. event registration)
against bot abuse. Production deployments must set CF_TURNSTILE_SECRET; if
unset, verification fails open with a warning to keep dev/test ergonomic.
"""
import logging

import httpx

from .config import get_settings

logger = logging.getLogger(__name__)

TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"


async def verify_turnstile(token: str | None, remote_ip: str | None) -> bool:
    """Verify a Turnstile token against Cloudflare's siteverify endpoint.

    Args:
        token: The cf-turnstile-response token from the client widget.
        remote_ip: Optional client IP for additional verification context.

    Returns:
        True if the token is valid (or verification is disabled in dev).
        False if the token is invalid, missing, or verification fails.
    """
    settings = get_settings()
    secret = settings.turnstile_secret_key

    if not secret:
        settings_env = getattr(settings, "environment", "development")
        if settings_env == "production":
            logger.error(
                "TURNSTILE_SECRET_KEY is unset in PRODUCTION -- bot verification disabled. "
                "Set CF_TURNSTILE_SECRET to enable Turnstile protection."
            )
        else:
            logger.warning(
                "TURNSTILE_SECRET_KEY is unset; skipping bot verification (fail-open). "
                "Set CF_TURNSTILE_SECRET in production."
            )
        return True

    if not token:
        logger.info("Turnstile verification failed: missing token")
        return False

    payload: dict[str, str] = {"secret": secret, "response": token}
    if remote_ip:
        payload["remoteip"] = remote_ip

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.post(TURNSTILE_VERIFY_URL, data=payload)
            data = resp.json()
            success = bool(data.get("success"))
            if not success:
                logger.info(
                    "Turnstile verification failed: %s", data.get("error-codes")
                )
            return success
    except (httpx.HTTPError, ValueError) as e:
        logger.warning("Turnstile verification error: %s", e)
        return False
