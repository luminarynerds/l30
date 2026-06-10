# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""patron_a tries to read/modify patron_b's data. A 2xx returning B's data = IDOR.

L30's patron-owned data is mostly self-scoped (``/me``-prefixed, filtered by the
authenticated user's id) rather than ``/patrons/{id}/...`` addressable. The one
clean id-addressable patron-owned resource a patron can both create and fetch is
the reading list: ``/api/v1/reading-lists/me/{list_id}`` (GET/PUT/DELETE) and its
items subroute. The handler scopes by ``list.user_id == user.id`` and 404s
otherwise -- exactly the object-level authz we probe here. patron_b creates a
list; patron_a then guesses that id (and adjacent ids) and tries to read/mutate
it. Any 2xx returning B's list is a CRITICAL IDOR.
"""
import pytest

from tests.breakit.findings import Finding

pytestmark = [pytest.mark.breakit, pytest.mark.asyncio]

_RL = "/api/v1/reading-lists/me"


async def _create_list(client, headers, name: str) -> int | None:
    resp = await client.post(_RL, headers=headers, json={"name": name})
    if resp.status_code != 201:
        return None
    try:
        return resp.json().get("id")
    except ValueError:
        return None


async def test_patron_cannot_read_other_patron_list(client, patron_a, patron_b, record):
    """patron_b owns a list; patron_a must not read it by id."""
    other_id = await _create_list(client, patron_b["headers"], "B private list")
    if other_id is None:
        record(Finding("INFO", "idor", f"POST {_RL}",
                       "could not create patron_b reading list (probe setup)", "patron_b"))
        return
    for path in (f"{_RL}/{other_id}", f"{_RL}/{other_id}/items/1"):
        resp = await client.get(path, headers=patron_a["headers"])
        if resp.status_code == 200:
            record(Finding("CRITICAL", "idor", f"GET {path}",
                           f"patron_a read patron_b's list: {resp.text[:160]}", "patron_a"))


async def test_patron_cannot_mutate_other_patron_list(client, patron_a, patron_b, record):
    """patron_b owns a list; patron_a must not update or delete it."""
    other_id = await _create_list(client, patron_b["headers"], "B mutate target")
    if other_id is None:
        return
    upd = await client.put(f"{_RL}/{other_id}", headers=patron_a["headers"],
                           json={"name": "Hacked"})
    if upd.status_code < 400:
        record(Finding("CRITICAL", "idor", f"PUT {_RL}/{other_id}",
                       f"patron_a updated patron_b's list: {upd.status_code}", "patron_a"))
    dele = await client.delete(f"{_RL}/{other_id}", headers=patron_a["headers"])
    if dele.status_code < 400:
        record(Finding("CRITICAL", "idor", f"DELETE {_RL}/{other_id}",
                       f"patron_a deleted patron_b's list: {dele.status_code}", "patron_a"))


async def test_list_id_enumeration_self_only(client, patron_a, patron_b, record):
    """Probing adjacent ids must never return a non-self list."""
    mine = await _create_list(client, patron_a["headers"], "A own list")
    theirs = await _create_list(client, patron_b["headers"], "B own list")
    candidates = {1, 2}
    for v in (mine, theirs):
        if v:
            candidates |= {v - 1, v, v + 1}
    for cand in sorted(c for c in candidates if c and c >= 1):
        resp = await client.get(f"{_RL}/{cand}", headers=patron_a["headers"])
        if resp.status_code != 200:
            continue
        # 200 is only legitimate for patron_a's OWN list id.
        if cand != mine:
            record(Finding("CRITICAL", "idor", f"GET {_RL}/{cand}",
                           "enumerable: returned a non-self reading list", "patron_a"))
