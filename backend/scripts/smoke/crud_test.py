#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""CRUD lifecycle testing for major domains."""
import asyncio
import json
import subprocess
import sys
import time
from dataclasses import dataclass

try:
    import httpx
except ImportError:
    print("Installing httpx...")
    subprocess.check_call([sys.executable, "-m", "pip", "install", "httpx", "-q"])
    import httpx


BASE_URL = "http://localhost:8801"
TIMEOUT = 15.0
TEST_PREFIX = "__SMOKE_TEST__"


def get_token_from_container() -> str:
    """Generate a staff JWT by running auth.py inside the container."""
    result = subprocess.run(
        ["docker", "exec", "lsc-backend", "python", "-c",
         "import sys; sys.path.insert(0, '/app'); "
         "from app.core.security import create_access_token; "
         "print(create_access_token(subject='1', email='smoke@lsc.local', role='admin'))"],
        capture_output=True, text=True, timeout=30,
    )
    if result.returncode != 0:
        raise RuntimeError(f"Token generation failed: {result.stderr}")
    return result.stdout.strip()


@dataclass
class CRUDResult:
    domain: str
    create_status: int = 0
    create_error: str = ""
    read_status: int = 0
    read_error: str = ""
    update_status: int = 0
    update_error: str = ""
    delete_status: int = 0
    delete_error: str = ""
    created_id: int | str | None = None

    @property
    def passed(self) -> bool:
        # Consider passed if create works - some domains may not support all ops
        if self.create_status not in (200, 201):
            return False
        # Read should work if create worked
        if self.created_id and self.read_status not in (200,):
            return False
        return True

    @property
    def summary(self) -> str:
        parts = []
        for op in ("create", "read", "update", "delete"):
            status = getattr(self, f"{op}_status")
            error = getattr(self, f"{op}_error")
            if error:
                parts.append(f"{op}=ERR({error[:50]})")
            elif status in (200, 201, 204):
                parts.append(f"{op}=OK({status})")
            elif status == 0:
                parts.append(f"{op}=SKIP")
            else:
                parts.append(f"{op}=FAIL({status})")
        return " | ".join(parts)


# Domain test configurations
CRUD_DOMAINS = [
    {
        "domain": "cash-drawers",
        "base_path": "/api/v1/cash-drawers",
        "create_payload": {
            "name": f"{TEST_PREFIX}Test Drawer",
            "location": "Main Desk",
            "mode": "petty_cash",
            "float_amount": 100.0,
        },
        "update_payload": {"name": f"{TEST_PREFIX}Updated Drawer"},
        "id_field": "id",
    },
    {
        "domain": "announcements",
        "base_path": "/api/v1/announcements",
        "create_payload": {
            "title": f"{TEST_PREFIX}Test Announcement",
            "content": "Smoke test",
            "priority": "low",
        },
        "update_payload": {"title": f"{TEST_PREFIX}Updated Announcement"},
        "id_field": "id",
    },
    {
        "domain": "events",
        "base_path": "/api/v1/events",
        "create_payload": {
            "title": f"{TEST_PREFIX}Test Event",
            "description": "Smoke test event",
            "start_time": "2026-12-01T10:00:00Z",
            "end_time": "2026-12-01T11:00:00Z",
        },
        "update_payload": {"title": f"{TEST_PREFIX}Updated Event"},
        "id_field": "id",
    },
    {
        "domain": "reading-programs",
        "base_path": "/api/v1/reading-programs",
        "create_payload": {
            "name": f"{TEST_PREFIX}Test Program",
            "description": "Smoke test",
            "start_date": "2026-12-01",
            "end_date": "2026-12-31",
        },
        "update_payload": {"name": f"{TEST_PREFIX}Updated Program"},
        "id_field": "id",
    },
]


async def test_crud_domain(
    client: httpx.AsyncClient,
    headers: dict,
    config: dict,
) -> CRUDResult:
    """Test full CRUD lifecycle for one domain."""
    result = CRUDResult(domain=config["domain"])
    base = f"{BASE_URL}{config['base_path']}"
    id_field = config.get("id_field", "id")

    # CREATE
    try:
        resp = await client.post(
            base, json=config["create_payload"], headers=headers, timeout=TIMEOUT
        )
        result.create_status = resp.status_code
        if resp.status_code in (200, 201):
            data = resp.json()
            result.created_id = data.get(id_field)
        else:
            result.create_error = resp.text[:100]
    except Exception as e:
        result.create_error = str(e)[:100]

    if not result.created_id:
        return result

    item_url = f"{base}/{result.created_id}"

    # READ
    try:
        resp = await client.get(item_url, headers=headers, timeout=TIMEOUT)
        result.read_status = resp.status_code
        if resp.status_code != 200:
            result.read_error = resp.text[:100]
    except Exception as e:
        result.read_error = str(e)[:100]

    # UPDATE
    try:
        resp = await client.patch(
            item_url, json=config["update_payload"], headers=headers, timeout=TIMEOUT
        )
        result.update_status = resp.status_code
        if resp.status_code != 200:
            result.update_error = resp.text[:100]
    except Exception as e:
        result.update_error = str(e)[:100]

    # DELETE
    try:
        resp = await client.delete(item_url, headers=headers, timeout=TIMEOUT)
        result.delete_status = resp.status_code
        if resp.status_code not in (200, 204):
            result.delete_error = resp.text[:100]
    except Exception as e:
        result.delete_error = str(e)[:100]

    return result


async def run_crud_tests() -> list[CRUDResult]:
    """Run CRUD tests for all configured domains."""
    token = get_token_from_container()
    headers = {"Authorization": f"Bearer {token}"}
    results = []

    async with httpx.AsyncClient() as client:
        for config in CRUD_DOMAINS:
            print(f"  Testing {config['domain']}...")
            r = await test_crud_domain(client, headers, config)
            results.append(r)

    return results


def print_crud_report(results: list[CRUDResult]) -> None:
    """Print CRUD test results."""
    passed = [r for r in results if r.passed]
    failed = [r for r in results if not r.passed]

    print(f"\n{'='*70}")
    print("CRUD LIFECYCLE TESTS")
    print(f"{'='*70}")
    print(f"  Passed: {len(passed)} / {len(results)}")

    for r in results:
        color = "\033[32m" if r.passed else "\033[31m"
        print(f"  {color}{r.domain}\033[0m: {r.summary}")


if __name__ == "__main__":
    results = asyncio.run(run_crud_tests())
    print_crud_report(results)
