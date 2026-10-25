# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""HTTP client for the help hub (protocol v1).

Every failure to get a usable answer raises HubUnavailable. The HTTP status is
logged; the credential and request bodies never are.
"""

import logging

import httpx

logger = logging.getLogger(__name__)

HUB_TIMEOUT_SECONDS = 20.0


class HubUnavailable(Exception):
    """The hub could not be reached or gave an unusable answer."""


def _validate_turn(data: dict) -> None:
    """Reject any 2xx turn response whose shape the orchestrator could not
    safely walk. Mutates `data` only to default tool_calls to []."""

    def bad(why: str):
        logger.warning("help hub turn response malformed: %s", why)
        raise HubUnavailable(f"hub response malformed: {why}")

    for key in ("status", "conversation_id"):
        if not isinstance(data.get(key), str) or not data[key]:
            bad(f"{key} missing or not a string")
    if data.get("text") is not None and not isinstance(data["text"], str):
        bad("text not a string")
    if data.get("ticket") is not None and not isinstance(data["ticket"], dict):
        bad("ticket not an object")
    calls = data.get("tool_calls")
    if calls is None:
        data["tool_calls"] = []
        return
    if not isinstance(calls, list):
        bad("tool_calls not a list")
    for call in calls:
        if not isinstance(call, dict):
            bad("tool call not an object")
        if not isinstance(call.get("id"), str) or not isinstance(call.get("name"), str):
            bad("tool call id or name not a string")
        if call.get("input") is None:
            call["input"] = {}
        elif not isinstance(call["input"], dict):
            bad("tool call input not an object")


class HubClient:
    def __init__(self, settings, transport: httpx.AsyncBaseTransport | None = None):
        self._base_url = (settings.help_agent_hub_url or "").rstrip("/")
        self._headers = {"Authorization": f"Bearer {settings.help_agent_hub_credential}"}
        self._transport = transport

    async def _request(self, method: str, path: str, body: dict | None = None) -> dict:
        try:
            async with httpx.AsyncClient(
                base_url=self._base_url,
                headers=self._headers,
                timeout=HUB_TIMEOUT_SECONDS,
                transport=self._transport,
            ) as client:
                response = await client.request(method, path, json=body)
        except httpx.HTTPError as exc:
            logger.warning("help hub %s %s failed: %s", method, path, type(exc).__name__)
            raise HubUnavailable("hub unreachable") from exc
        if not response.is_success:
            logger.warning("help hub %s %s returned HTTP %s", method, path, response.status_code)
            raise HubUnavailable(f"hub returned HTTP {response.status_code}")
        try:
            data = response.json()
        except ValueError as exc:
            logger.warning("help hub %s %s returned invalid JSON", method, path)
            raise HubUnavailable("hub returned invalid JSON") from exc
        if not isinstance(data, dict):
            raise HubUnavailable("hub returned a non-object body")
        return data

    async def post_turn(self, body: dict) -> dict:
        data = await self._request("POST", "/v1/turns", body)
        _validate_turn(data)
        return data

    async def open_ticket(self, body: dict) -> dict:
        return await self._request("POST", "/v1/tickets", body)

    async def status(self) -> dict:
        return await self._request("GET", "/v1/status")
