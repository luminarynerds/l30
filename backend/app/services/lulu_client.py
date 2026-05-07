# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Lulu Direct API client for print-on-demand."""
import logging
from typing import Optional

import httpx

from ..core.config import get_settings
from .lulu_errors import (
    LuluError, LuluUnavailable, LuluTimeout,
    LuluAuthError, LuluValidationError, LuluNotFound
)

logger = logging.getLogger(__name__)

LULU_API_BASE = "https://api.lulu.com"
LULU_SANDBOX_BASE = "https://api.sandbox.lulu.com"
LULU_AUTH_URL = "https://api.lulu.com/auth/realms/glasstree/protocol/openid-connect/token"
LULU_SANDBOX_AUTH_URL = "https://api.sandbox.lulu.com/auth/realms/glasstree/protocol/openid-connect/token"


class LuluClient:
    """Async client for Lulu Direct Print API."""

    def __init__(self):
        settings = get_settings()
        self._sandbox = settings.lulu_sandbox
        self._base_url = LULU_SANDBOX_BASE if self._sandbox else LULU_API_BASE
        self._auth_url = LULU_SANDBOX_AUTH_URL if self._sandbox else LULU_AUTH_URL
        self._client_key = settings.lulu_client_key
        self._client_secret = settings.lulu_client_secret
        self._timeout = 30.0
        self._http_client: Optional[httpx.AsyncClient] = None
        self._access_token: Optional[str] = None

    async def _authenticate(self) -> str:
        async with httpx.AsyncClient() as client:
            try:
                resp = await client.post(
                    self._auth_url,
                    data={
                        "grant_type": "client_credentials",
                        "client_id": self._client_key,
                        "client_secret": self._client_secret,
                    },
                    timeout=15.0,
                )
                if resp.status_code != 200:
                    raise LuluAuthError(f"Auth failed: {resp.status_code}")
                self._access_token = resp.json()["access_token"]
                return self._access_token
            except httpx.ConnectError:
                raise LuluUnavailable()
            except httpx.TimeoutException:
                raise LuluTimeout()

    async def _get_client(self) -> httpx.AsyncClient:
        if not self._access_token:
            await self._authenticate()
        if self._http_client is None or self._http_client.is_closed:
            self._http_client = httpx.AsyncClient(
                base_url=self._base_url,
                timeout=httpx.Timeout(self._timeout),
                headers={
                    "Authorization": f"Bearer {self._access_token}",
                    "Content-Type": "application/json",
                },
            )
        return self._http_client

    async def _request(self, method: str, path: str, **kwargs) -> dict:
        client = await self._get_client()
        try:
            resp = await client.request(method, path, **kwargs)
            if resp.status_code == 401:
                await self._authenticate()
                client = await self._get_client()
                resp = await client.request(method, path, **kwargs)
            if resp.status_code == 404:
                raise LuluNotFound()
            if resp.status_code == 400:
                raise LuluValidationError(resp.text)
            if resp.status_code >= 500:
                raise LuluError(f"Server error: {resp.status_code}", resp.status_code)
            return resp.json()
        except httpx.ConnectError:
            raise LuluUnavailable()
        except httpx.TimeoutException:
            raise LuluTimeout()
        except LuluError:
            raise
        except Exception as e:
            raise LuluError(f"Unexpected error: {e}")

    async def create_print_job(self, line_items: list[dict], shipping_address: dict) -> dict:
        return await self._request("POST", "/print-jobs/", json={
            "line_items": line_items,
            "shipping_address": shipping_address,
        })

    async def get_print_job(self, job_id: str) -> dict:
        return await self._request("GET", f"/print-jobs/{job_id}/")

    async def get_shipping_options(self, line_items: list[dict], shipping_address: dict) -> dict:
        return await self._request("POST", "/shipping-options/", json={
            "line_items": line_items,
            "shipping_address": shipping_address,
        })

    async def get_print_job_costs(self, line_items: list[dict]) -> dict:
        return await self._request("POST", "/print-job-cost-calculations/", json={
            "line_items": line_items,
        })

    async def close(self):
        if self._http_client and not self._http_client.is_closed:
            await self._http_client.aclose()


_client: LuluClient | None = None


def get_lulu_client() -> LuluClient:
    global _client
    if _client is None:
        _client = LuluClient()
    return _client
