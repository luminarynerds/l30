# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
import logging
from types import SimpleNamespace

import httpx
import pytest

from app.services.help_agent.hub_client import HubClient, HubUnavailable


def _settings(url):
    return SimpleNamespace(help_agent_hub_url=url, help_agent_hub_credential="cred")


def _client(url, seen):
    def handle(request):
        seen.append(request)
        return httpx.Response(200, json={"public_id": "T-1"})

    return HubClient(_settings(url), transport=httpx.MockTransport(handle))


@pytest.mark.parametrize(
    "url", ["http://hub.example.test", "ftp://hub.example.test", "hub.example.test"]
)
async def test_non_https_hub_is_refused_without_sending(url, caplog, monkeypatch):
    monkeypatch.setattr(HubClient, "_warned_insecure", False)
    seen: list = []
    # "app" has propagate=False once app.main is imported, so attach caplog directly.
    hub_logger = logging.getLogger("app.services.help_agent.hub_client")
    hub_logger.addHandler(caplog.handler)
    try:
        with pytest.raises(HubUnavailable):
            await _client(url, seen).open_ticket({})
        with pytest.raises(HubUnavailable):
            await _client(url, seen).open_ticket({})
    finally:
        hub_logger.removeHandler(caplog.handler)
    assert seen == []
    # The same record can reach caplog twice (direct handler + root) when "app" still propagates.
    assert len({id(r) for r in caplog.records if "must be https" in r.message}) == 1


@pytest.mark.parametrize(
    "url", ["https://hub.example.test", "http://127.0.0.1:9000", "http://localhost:9000"]
)
async def test_https_and_local_http_are_allowed(url):
    seen: list = []
    assert await _client(url, seen).open_ticket({}) == {"public_id": "T-1"}
    assert len(seen) == 1
