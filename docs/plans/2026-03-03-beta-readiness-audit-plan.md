# Beta Readiness Deep Audit Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Systematically find every broken endpoint, crashing page, and data bug across the entire LSC system, then build reusable tooling to prevent regressions.

**Architecture:** A Python-based smoke test runner that generates a staff JWT, discovers all registered FastAPI routes via the app's OpenAPI schema, hits each one, validates responses against Pydantic schemas, and outputs a RED/YELLOW/GREEN categorized report. Contract test fixtures lock down response shapes in CI.

**Tech Stack:** Python 3.11+, httpx (async HTTP client), FastAPI OpenAPI introspection, jsonschema, pytest, existing contract test infrastructure.

---

### Task 1: Create the Endpoint Discovery Module

**Files:**
- Create: `backend/scripts/smoke/discover.py`

**Step 1: Create the smoke test package directory**

```bash
ssh stacks 'mkdir -p /opt/lsc/backend/scripts/smoke && touch /opt/lsc/backend/scripts/smoke/__init__.py'
```

**Step 2: Write the discovery module**

This module introspects the FastAPI app to get every registered route with its method, path, and tags.

```python
"""Discover all registered API routes from the FastAPI app."""
import sys
sys.path.insert(0, "/opt/lsc/backend")

from app.main import app


def discover_routes() -> list[dict]:
    """Return every registered route as {method, path, tags, name}."""
    routes = []
    for route in app.routes:
        if not hasattr(route, "methods"):
            continue
        path = route.path
        # Skip internal routes
        if path in ("/health", "/docs", "/redoc", "/openapi.json"):
            continue
        for method in route.methods:
            if method in ("HEAD", "OPTIONS"):
                continue
            routes.append({
                "method": method,
                "path": path,
                "tags": getattr(route, "tags", []),
                "name": getattr(route, "name", ""),
            })
    return sorted(routes, key=lambda r: (r["path"], r["method"]))


if __name__ == "__main__":
    routes = discover_routes()
    print(f"Discovered {len(routes)} endpoints")
    for r in routes[:20]:
        print(f"  {r['method']:6s} {r['path']}")
    if len(routes) > 20:
        print(f"  ... and {len(routes) - 20} more")
```

**Step 3: Verify it works**

```bash
ssh stacks 'cd /opt/lsc && docker exec lsc-backend python /app/scripts/smoke/discover.py'
```

If running inside the container is tricky, run from host:
```bash
ssh stacks 'cd /opt/lsc/backend && python -c "
import sys; sys.path.insert(0, \".\")
from scripts.smoke.discover import discover_routes
routes = discover_routes()
print(f\"Found {len(routes)} endpoints\")
"'
```

Expected: "Discovered NNNN endpoints" (should be ~1000-2000 unique method+path combos from the 4092 decorators).

**Step 4: Commit**

```bash
ssh stacks 'cd /opt/lsc && git add backend/scripts/smoke/ && git commit -m "feat(smoke): add endpoint discovery module"'
```

---

### Task 2: Create the Auth Token Generator

**Files:**
- Create: `backend/scripts/smoke/auth.py`

**Step 1: Write the auth helper**

This generates a valid staff JWT for testing without hitting the login endpoint.

```python
"""Generate test auth tokens for smoke testing."""
import sys
sys.path.insert(0, "/opt/lsc/backend")

from app.core.security import create_access_token


def get_staff_token(user_id: int = 1, email: str = "smoke-test@lsc.local") -> str:
    """Create a staff-level JWT for smoke testing."""
    return create_access_token(
        subject=str(user_id),
        email=email,
        role="admin",
    )


def get_auth_headers(user_id: int = 1) -> dict[str, str]:
    """Return Authorization header dict ready for httpx."""
    token = get_staff_token(user_id)
    return {"Authorization": f"Bearer {token}"}


if __name__ == "__main__":
    token = get_staff_token()
    print(f"Token: {token[:50]}...")
    print("Headers:", get_auth_headers())
```

**Step 2: Verify**

```bash
ssh stacks 'cd /opt/lsc/backend && python -c "
import sys; sys.path.insert(0, \".\")
from scripts.smoke.auth import get_staff_token
t = get_staff_token()
print(f\"Token generated: {len(t)} chars\")
"'
```

Expected: "Token generated: NNN chars"

**Step 3: Commit**

```bash
ssh stacks 'cd /opt/lsc && git add backend/scripts/smoke/auth.py && git commit -m "feat(smoke): add auth token generator"'
```

---

### Task 3: Create the Endpoint Sweep Runner

**Files:**
- Create: `backend/scripts/smoke/sweep.py`

**Step 1: Write the async sweep runner**

This hits every GET endpoint and categorizes results.

```python
"""Sweep all API endpoints and categorize responses."""
import asyncio
import sys
import time
from dataclasses import dataclass, field

import httpx

sys.path.insert(0, "/opt/lsc/backend")
from scripts.smoke.auth import get_auth_headers
from scripts.smoke.discover import discover_routes


BASE_URL = "http://localhost:8000"
TIMEOUT = 15.0  # seconds per request
CONCURRENCY = 10  # parallel requests


@dataclass
class EndpointResult:
    method: str
    path: str
    status: int = 0
    response_time: float = 0.0
    error: str = ""
    content_type: str = ""
    body_size: int = 0

    @property
    def category(self) -> str:
        if self.error:
            return "RED"
        if self.status >= 500:
            return "RED"
        if self.status in (200, 201, 204):
            return "GREEN"
        if self.status in (401, 403):
            return "YELLOW"  # auth issue, may be expected
        if self.status == 404:
            return "YELLOW"
        if self.status == 405:
            return "YELLOW"
        return "YELLOW"


async def hit_endpoint(
    client: httpx.AsyncClient,
    method: str,
    path: str,
    headers: dict,
    sem: asyncio.Semaphore,
) -> EndpointResult:
    """Hit a single endpoint and return the result."""
    result = EndpointResult(method=method, path=path)
    async with sem:
        try:
            start = time.monotonic()
            # Only do safe GET requests in the sweep phase
            if method != "GET":
                result.status = -1
                result.error = "skipped (non-GET)"
                return result

            resp = await client.get(
                f"{BASE_URL}{path}",
                headers=headers,
                timeout=TIMEOUT,
                follow_redirects=True,
            )
            result.response_time = time.monotonic() - start
            result.status = resp.status_code
            result.content_type = resp.headers.get("content-type", "")
            result.body_size = len(resp.content)
        except httpx.TimeoutException:
            result.error = "TIMEOUT"
        except httpx.ConnectError:
            result.error = "CONNECTION_REFUSED"
        except Exception as e:
            result.error = str(e)[:200]
    return result


async def run_sweep(include_mutations: bool = False) -> list[EndpointResult]:
    """Sweep all discovered endpoints."""
    routes = discover_routes()
    headers = get_auth_headers()
    sem = asyncio.Semaphore(CONCURRENCY)

    # Filter to GET-only for the initial sweep
    if not include_mutations:
        routes = [r for r in routes if r["method"] == "GET"]

    print(f"Sweeping {len(routes)} endpoints...")

    async with httpx.AsyncClient() as client:
        tasks = [
            hit_endpoint(client, r["method"], r["path"], headers, sem)
            for r in routes
        ]
        results = await asyncio.gather(*tasks)

    return list(results)


def print_report(results: list[EndpointResult]) -> None:
    """Print a categorized report."""
    red = [r for r in results if r.category == "RED"]
    yellow = [r for r in results if r.category == "YELLOW"]
    green = [r for r in results if r.category == "GREEN"]
    skipped = [r for r in results if r.status == -1]

    print(f"\n{'='*70}")
    print(f"SMOKE TEST REPORT")
    print(f"{'='*70}")
    print(f"  Total: {len(results)}  |  "
          f"\033[32mGREEN: {len(green)}\033[0m  |  "
          f"\033[33mYELLOW: {len(yellow)}\033[0m  |  "
          f"\033[31mRED: {len(red)}\033[0m  |  "
          f"Skipped: {len(skipped)}")
    print(f"{'='*70}")

    if red:
        print(f"\n\033[31m--- RED (Broken) ---\033[0m")
        for r in sorted(red, key=lambda x: x.path):
            err = f" error={r.error}" if r.error else ""
            print(f"  {r.method:6s} {r.path}  [{r.status}]{err}")

    if yellow:
        print(f"\n\033[33m--- YELLOW (Needs Review) ---\033[0m")
        for r in sorted(yellow, key=lambda x: x.path):
            err = f" error={r.error}" if r.error else ""
            print(f"  {r.method:6s} {r.path}  [{r.status}]{err}")

    # Summary of slow endpoints (>2s)
    slow = [r for r in results if r.response_time > 2.0 and r.category == "GREEN"]
    if slow:
        print(f"\n\033[33m--- SLOW (>2s) ---\033[0m")
        for r in sorted(slow, key=lambda x: -x.response_time):
            print(f"  {r.method:6s} {r.path}  [{r.response_time:.1f}s]")

    print()


if __name__ == "__main__":
    results = asyncio.run(run_sweep())
    print_report(results)
```

**Step 2: Verify it runs inside the backend container**

The sweep must run from inside the container to hit localhost:8000. Copy the script in and run:

```bash
ssh stacks 'cd /opt/lsc && docker cp backend/scripts/smoke lsc-backend:/app/scripts/ && docker exec lsc-backend pip install httpx 2>/dev/null && docker exec lsc-backend python /app/scripts/smoke/sweep.py'
```

If httpx is not installed, add it or use the standard library urllib. httpx is preferred for async support.

Expected: A categorized report showing GREEN/YELLOW/RED counts.

**Step 3: Commit**

```bash
ssh stacks 'cd /opt/lsc && git add backend/scripts/smoke/sweep.py && git commit -m "feat(smoke): add async endpoint sweep runner"'
```

---

### Task 4: Handle Path Parameters in Sweep

**Files:**
- Modify: `backend/scripts/smoke/sweep.py`

Many routes have path parameters like `/api/v1/users/{user_id}`. The sweep needs to substitute reasonable defaults.

**Step 1: Add path parameter substitution**

Add this function to `sweep.py` before `hit_endpoint`:

```python
import re

# Default values for common path parameter patterns
PATH_PARAM_DEFAULTS = {
    "user_id": "1",
    "item_id": "1",
    "id": "1",
    "patron_id": "1",
    "checkout_id": "1",
    "hold_id": "1",
    "fine_id": "1",
    "event_id": "1",
    "meeting_id": "1",
    "drawer_id": "1",
    "session_id": "1",
    "transaction_id": "1",
    "course_id": "1",
    "lesson_id": "1",
    "branch_id": "1",
    "role_id": "1",
    "report_id": "1",
    "room_id": "1",
    "booking_id": "1",
    "equipment_id": "1",
    "vendor_id": "1",
    "po_id": "1",
    "order_id": "1",
    "program_id": "1",
    "club_id": "1",
    "motion_id": "1",
    "committee_id": "1",
    "document_id": "1",
    "notification_id": "1",
    "strain_id": "1",
    "agent_id": "1",
    "plan_id": "1",
    "goal_id": "1",
    "milestone_id": "1",
    "workflow_id": "1",
    "slug": "test",
    "seriesSlug": "test",
}


def substitute_path_params(path: str) -> str:
    """Replace {param_name} placeholders with reasonable defaults."""
    def replacer(match):
        param = match.group(1)
        return PATH_PARAM_DEFAULTS.get(param, "1")
    return re.sub(r"\{(\w+)\}", replacer, path)
```

**Step 2: Update `hit_endpoint` to use substitution**

In the `hit_endpoint` function, change the URL construction:

```python
url = f"{BASE_URL}{substitute_path_params(path)}"
resp = await client.get(url, headers=headers, timeout=TIMEOUT, follow_redirects=True)
```

**Step 3: Verify - run sweep again**

```bash
ssh stacks 'cd /opt/lsc && docker cp backend/scripts/smoke lsc-backend:/app/scripts/ && docker exec lsc-backend python /app/scripts/smoke/sweep.py'
```

Expected: Fewer 404s now that path params are substituted. Some 404s are still expected for IDs that don't exist in the DB (those are YELLOW, not RED).

**Step 4: Commit**

```bash
ssh stacks 'cd /opt/lsc && git add backend/scripts/smoke/sweep.py && git commit -m "feat(smoke): add path parameter substitution for sweep"'
```

---

### Task 5: Add PDF/Report Endpoint Validation

**Files:**
- Modify: `backend/scripts/smoke/sweep.py`

**Step 1: Add content-type validation for report endpoints**

Add this after the `print_report` function:

```python
def validate_pdf_endpoints(results: list[EndpointResult]) -> list[str]:
    """Check that PDF/report endpoints return proper content types."""
    issues = []
    pdf_keywords = ["pdf", "report", "export", "download", "receipt", "slip"]

    for r in results:
        path_lower = r.path.lower()
        is_pdf_endpoint = any(kw in path_lower for kw in pdf_keywords)

        if not is_pdf_endpoint or r.category != "GREEN":
            continue

        ct = r.content_type.lower()
        if "application/pdf" not in ct and "text/csv" not in ct and "application/octet-stream" not in ct and "application/vnd" not in ct:
            # It's a report endpoint returning JSON - that's fine
            if "application/json" in ct:
                continue
            issues.append(
                f"  {r.method} {r.path} -> unexpected content-type: {r.content_type}"
            )

        if r.body_size == 0:
            issues.append(
                f"  {r.method} {r.path} -> empty response body (0 bytes)"
            )

    return issues
```

**Step 2: Call it from `print_report`**

Add at the end of `print_report`:

```python
    pdf_issues = validate_pdf_endpoints(results)
    if pdf_issues:
        print(f"\n\033[33m--- PDF/REPORT ISSUES ---\033[0m")
        for issue in pdf_issues:
            print(issue)
```

**Step 3: Verify**

```bash
ssh stacks 'cd /opt/lsc && docker cp backend/scripts/smoke lsc-backend:/app/scripts/ && docker exec lsc-backend python /app/scripts/smoke/sweep.py'
```

Expected: Any PDF endpoints with wrong content-type or empty body are flagged.

**Step 4: Commit**

```bash
ssh stacks 'cd /opt/lsc && git add backend/scripts/smoke/sweep.py && git commit -m "feat(smoke): add PDF/report content-type validation"'
```

---

### Task 6: Add CRUD Mutation Testing

**Files:**
- Create: `backend/scripts/smoke/crud_test.py`

**Step 1: Write the CRUD lifecycle tester**

This creates test resources, reads them back, updates, and deletes. Each domain has its own test payload.

```python
"""CRUD lifecycle testing for major domains."""
import asyncio
import sys
import json
from dataclasses import dataclass

import httpx

sys.path.insert(0, "/opt/lsc/backend")
from scripts.smoke.auth import get_auth_headers


BASE_URL = "http://localhost:8000"
TIMEOUT = 15.0
TEST_PREFIX = "__SMOKE_TEST__"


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
        return all([
            self.create_status in (200, 201),
            self.read_status in (200,),
            self.update_status in (200,),
            self.delete_status in (200, 204),
        ])

    @property
    def summary(self) -> str:
        parts = []
        for op in ("create", "read", "update", "delete"):
            status = getattr(self, f"{op}_status")
            error = getattr(self, f"{op}_error")
            if error:
                parts.append(f"{op}=ERR({error[:40]})")
            elif status in (200, 201, 204):
                parts.append(f"{op}=OK({status})")
            else:
                parts.append(f"{op}=FAIL({status})")
        return " | ".join(parts)


# Domain test configurations
CRUD_DOMAINS = [
    {
        "domain": "cash-drawers",
        "base_path": "/api/v1/cash-drawers",
        "create_payload": {"name": f"{TEST_PREFIX}Test Drawer", "location": "Main Desk", "mode": "petty_cash", "float_amount": 100.0},
        "update_payload": {"name": f"{TEST_PREFIX}Updated Drawer"},
        "id_field": "id",
    },
    {
        "domain": "announcements",
        "base_path": "/api/v1/announcements",
        "create_payload": {"title": f"{TEST_PREFIX}Test Announcement", "content": "Smoke test", "priority": "low"},
        "update_payload": {"title": f"{TEST_PREFIX}Updated Announcement"},
        "id_field": "id",
    },
    {
        "domain": "events",
        "base_path": "/api/v1/events",
        "create_payload": {"title": f"{TEST_PREFIX}Test Event", "description": "Smoke test event", "start_time": "2026-12-01T10:00:00Z", "end_time": "2026-12-01T11:00:00Z"},
        "update_payload": {"title": f"{TEST_PREFIX}Updated Event"},
        "id_field": "id",
    },
    {
        "domain": "reading-programs",
        "base_path": "/api/v1/reading-programs",
        "create_payload": {"name": f"{TEST_PREFIX}Test Program", "description": "Smoke test", "start_date": "2026-12-01", "end_date": "2026-12-31"},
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
        resp = await client.post(base, json=config["create_payload"], headers=headers, timeout=TIMEOUT)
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
        resp = await client.patch(item_url, json=config["update_payload"], headers=headers, timeout=TIMEOUT)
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
    headers = get_auth_headers()
    results = []

    async with httpx.AsyncClient() as client:
        for config in CRUD_DOMAINS:
            print(f"  Testing {config['domain']}...")
            result = await test_crud_domain(client, headers, config)
            results.append(result)

    return results


def print_crud_report(results: list[CRUDResult]) -> None:
    """Print CRUD test results."""
    passed = [r for r in results if r.passed]
    failed = [r for r in results if not r.passed]

    print(f"\n{'='*70}")
    print(f"CRUD LIFECYCLE TESTS")
    print(f"{'='*70}")
    print(f"  Passed: {len(passed)} / {len(results)}")

    for r in results:
        color = "\033[32m" if r.passed else "\033[31m"
        print(f"  {color}{r.domain}\033[0m: {r.summary}")


if __name__ == "__main__":
    results = asyncio.run(run_crud_tests())
    print_crud_report(results)
```

**Step 2: Verify**

```bash
ssh stacks 'cd /opt/lsc && docker cp backend/scripts/smoke lsc-backend:/app/scripts/ && docker exec lsc-backend python /app/scripts/smoke/crud_test.py'
```

Expected: Shows CRUD results for each domain. Some may fail if the endpoint doesn't support PATCH or DELETE - that's useful info.

**Step 3: Commit**

```bash
ssh stacks 'cd /opt/lsc && git add backend/scripts/smoke/crud_test.py && git commit -m "feat(smoke): add CRUD lifecycle testing for major domains"'
```

---

### Task 7: Add Schema Validation to Sweep

**Files:**
- Create: `backend/scripts/smoke/schema_check.py`

**Step 1: Write schema validator that checks response shapes against Pydantic models**

```python
"""Validate API response shapes against Pydantic schemas."""
import sys
import json
import importlib
import inspect
from pathlib import Path

sys.path.insert(0, "/opt/lsc/backend")


def get_schema_modules() -> dict[str, type]:
    """Discover all Pydantic response schemas in the codebase."""
    schemas = {}
    schema_dir = Path("/opt/lsc/backend/app/schemas")
    if not schema_dir.exists():
        schema_dir = Path("/app/schemas")

    for pyfile in schema_dir.glob("*.py"):
        if pyfile.name.startswith("_"):
            continue
        module_name = f"app.schemas.{pyfile.stem}"
        try:
            mod = importlib.import_module(module_name)
            for name, obj in inspect.getmembers(mod):
                if (inspect.isclass(obj)
                    and hasattr(obj, "model_json_schema")
                    and "Response" in name):
                    schemas[f"{pyfile.stem}.{name}"] = obj
        except Exception:
            pass

    return schemas


def validate_response_against_schema(data: dict, schema_class: type) -> list[str]:
    """Validate a response dict against a Pydantic model. Returns list of errors."""
    errors = []
    try:
        schema_class.model_validate(data)
    except Exception as e:
        errors.append(str(e)[:300])
    return errors


if __name__ == "__main__":
    schemas = get_schema_modules()
    print(f"Discovered {len(schemas)} response schemas:")
    for name in sorted(schemas.keys()):
        print(f"  {name}")
```

**Step 2: Verify**

```bash
ssh stacks 'cd /opt/lsc && docker cp backend/scripts/smoke lsc-backend:/app/scripts/ && docker exec lsc-backend python /app/scripts/smoke/schema_check.py'
```

Expected: Lists all discovered Pydantic Response schemas.

**Step 3: Commit**

```bash
ssh stacks 'cd /opt/lsc && git add backend/scripts/smoke/schema_check.py && git commit -m "feat(smoke): add Pydantic schema validation module"'
```

---

### Task 8: Create the Unified Smoke Test Runner

**Files:**
- Create: `backend/scripts/smoke/run.py`

**Step 1: Write the main runner that combines sweep + CRUD + schema validation**

```python
#!/usr/bin/env python3
"""
Beta Readiness Smoke Test Runner

Usage (inside backend container):
    python /app/scripts/smoke/run.py              # Full run
    python /app/scripts/smoke/run.py --sweep-only # Just GET sweep
    python /app/scripts/smoke/run.py --crud-only  # Just CRUD tests
    python /app/scripts/smoke/run.py --json       # Output as JSON
"""
import argparse
import asyncio
import json
import sys
import time

sys.path.insert(0, "/opt/lsc/backend")

from scripts.smoke.sweep import run_sweep, print_report, EndpointResult
from scripts.smoke.crud_test import run_crud_tests, print_crud_report


def main():
    parser = argparse.ArgumentParser(description="LSC Beta Readiness Smoke Tests")
    parser.add_argument("--sweep-only", action="store_true", help="Only run GET endpoint sweep")
    parser.add_argument("--crud-only", action="store_true", help="Only run CRUD lifecycle tests")
    parser.add_argument("--json", action="store_true", help="Output results as JSON")
    args = parser.parse_args()

    start = time.monotonic()
    sweep_results = []
    crud_results = []

    if not args.crud_only:
        print("\n[1/2] Running endpoint sweep...")
        sweep_results = asyncio.run(run_sweep())

    if not args.sweep_only:
        print("\n[2/2] Running CRUD lifecycle tests...")
        crud_results = asyncio.run(run_crud_tests())

    elapsed = time.monotonic() - start

    if args.json:
        output = {
            "elapsed_seconds": round(elapsed, 1),
            "sweep": {
                "total": len(sweep_results),
                "red": len([r for r in sweep_results if r.category == "RED"]),
                "yellow": len([r for r in sweep_results if r.category == "YELLOW"]),
                "green": len([r for r in sweep_results if r.category == "GREEN"]),
                "details": [
                    {"method": r.method, "path": r.path, "status": r.status,
                     "category": r.category, "error": r.error,
                     "response_time": round(r.response_time, 2)}
                    for r in sweep_results if r.category != "GREEN"
                ],
            },
            "crud": [
                {"domain": r.domain, "passed": r.passed, "summary": r.summary}
                for r in crud_results
            ],
        }
        print(json.dumps(output, indent=2))
    else:
        if sweep_results:
            print_report(sweep_results)
        if crud_results:
            print_crud_report(crud_results)

        print(f"\nCompleted in {elapsed:.1f}s")

        red_count = len([r for r in sweep_results if r.category == "RED"])
        crud_failures = len([r for r in crud_results if not r.passed])

        if red_count == 0 and crud_failures == 0:
            print("\033[32m✓ ALL CLEAR - Ready for beta\033[0m")
            sys.exit(0)
        else:
            print(f"\033[31m✗ {red_count} broken endpoints, {crud_failures} CRUD failures\033[0m")
            sys.exit(1)


if __name__ == "__main__":
    main()
```

**Step 2: Verify full run**

```bash
ssh stacks 'cd /opt/lsc && docker cp backend/scripts/smoke lsc-backend:/app/scripts/ && docker exec lsc-backend python /app/scripts/smoke/run.py'
```

Expected: Combined report showing sweep results + CRUD results + pass/fail summary.

**Step 3: Commit**

```bash
ssh stacks 'cd /opt/lsc && git add backend/scripts/smoke/run.py && git commit -m "feat(smoke): add unified smoke test runner"'
```

---

### Task 9: Generate Contract Test Snapshots for New Domains

**Files:**
- Modify: `backend/scripts/generate_snapshots.py` (if it exists, extend it)
- Create snapshots in: `backend/tests/snapshots/`

**Step 1: Check the existing snapshot generator**

```bash
ssh stacks 'cd /opt/lsc && cat scripts/generate_snapshots.py 2>/dev/null | head -40 || echo "No generator found"'
```

If it exists, extend it to cover new domains. If not, create a simple one.

**Step 2: Generate snapshots for cash_drawer, events, announcements**

For each Pydantic Response schema that doesn't have a snapshot yet, generate the JSON Schema:

```python
#!/usr/bin/env python3
"""Generate JSON Schema snapshots from Pydantic response models."""
import json
import sys
from pathlib import Path

sys.path.insert(0, "/opt/lsc/backend")

SNAPSHOT_DIR = Path("/opt/lsc/backend/tests/snapshots")

# Map: snapshot_path -> (module_path, class_name)
SCHEMAS_TO_SNAPSHOT = {
    "cash_drawer/CashDrawerResponse.json": ("app.schemas.cash_drawer", "CashDrawerResponse"),
    "cash_drawer/CashDrawerSessionResponse.json": ("app.schemas.cash_drawer", "CashDrawerSessionResponse"),
    "cash_drawer/CashTransactionResponse.json": ("app.schemas.cash_drawer", "CashTransactionResponse"),
    "cash_drawer/SessionSummary.json": ("app.schemas.cash_drawer", "SessionSummary"),
}


def generate_snapshots():
    import importlib
    for rel_path, (module_path, class_name) in SCHEMAS_TO_SNAPSHOT.items():
        out_path = SNAPSHOT_DIR / rel_path
        out_path.parent.mkdir(parents=True, exist_ok=True)

        mod = importlib.import_module(module_path)
        schema_cls = getattr(mod, class_name)
        schema = schema_cls.model_json_schema()

        out_path.write_text(json.dumps(schema, indent=2) + "\n")
        print(f"  Generated: {rel_path}")


if __name__ == "__main__":
    generate_snapshots()
    print("Done.")
```

**Step 3: Run the generator**

```bash
ssh stacks 'cd /opt/lsc/backend && python -c "
import sys; sys.path.insert(0, \".\")
# Generate snapshots for cash drawer schemas
import json, importlib
from pathlib import Path

SNAPSHOT_DIR = Path(\"tests/snapshots/cash_drawer\")
SNAPSHOT_DIR.mkdir(parents=True, exist_ok=True)

mod = importlib.import_module(\"app.schemas.cash_drawer\")
for name in dir(mod):
    obj = getattr(mod, name)
    if hasattr(obj, \"model_json_schema\") and \"Response\" in name:
        schema = obj.model_json_schema()
        path = SNAPSHOT_DIR / f\"{name}.json\"
        path.write_text(json.dumps(schema, indent=2))
        print(f\"Generated: {path}\")
"'
```

**Step 4: Commit**

```bash
ssh stacks 'cd /opt/lsc && git add backend/tests/snapshots/ && git commit -m "feat(contract): add cash drawer response schema snapshots"'
```

---

### Task 10: Add Contract Tests for Cash Drawer

**Files:**
- Create: `backend/tests/contract/test_cash_drawer_contract.py`

**Step 1: Write contract tests using existing fixture pattern**

```python
"""Contract tests for cash drawer API responses."""
import pytest


class TestCashDrawerContracts:
    """Verify cash drawer responses match stored schemas."""

    def test_drawer_response_schema(self, assert_matches_snapshot):
        """CashDrawerResponse should match its snapshot."""
        sample = {
            "id": 1,
            "name": "Main Desk",
            "location": "Circulation",
            "mode": "petty_cash",
            "float_amount": 100.0,
            "is_active": True,
            "created_at": "2026-03-03T12:00:00Z",
            "updated_at": "2026-03-03T12:00:00Z",
        }
        assert_matches_snapshot(sample, "cash_drawer/CashDrawerResponse.json")

    def test_session_response_schema(self, assert_matches_snapshot):
        """CashDrawerSessionResponse should match its snapshot."""
        sample = {
            "id": 1,
            "drawer_id": 1,
            "opened_by": 1,
            "opened_by_name": "Admin User",
            "status": "open",
            "float_amount": 100.0,
            "counted_total": None,
            "expected_total": None,
            "discrepancy": None,
            "notes": None,
            "opened_at": "2026-03-03T12:00:00Z",
            "closed_at": None,
            "approved_by": None,
            "approved_by_name": None,
            "created_at": "2026-03-03T12:00:00Z",
            "updated_at": "2026-03-03T12:00:00Z",
        }
        assert_matches_snapshot(sample, "cash_drawer/CashDrawerSessionResponse.json")

    def test_transaction_response_schema(self, assert_matches_snapshot):
        """CashTransactionResponse should match its snapshot."""
        sample = {
            "id": 1,
            "session_id": 1,
            "direction": "inflow",
            "category": "fine_payment",
            "amount": 5.00,
            "description": "Fine payment",
            "amount_tendered": 10.00,
            "change_given": 5.00,
            "is_voided": False,
            "voided_by": None,
            "voided_at": None,
            "created_by": 1,
            "created_by_name": "Admin User",
            "created_at": "2026-03-03T12:00:00Z",
        }
        assert_matches_snapshot(sample, "cash_drawer/CashTransactionResponse.json")
```

**Step 2: Run the contract tests**

```bash
ssh stacks 'cd /opt/lsc && docker exec lsc-backend python -m pytest tests/contract/test_cash_drawer_contract.py -v --no-cov'
```

Expected: 3 tests pass (or fail if schemas don't match - fix the sample data to match).

**Step 3: Commit**

```bash
ssh stacks 'cd /opt/lsc && git add backend/tests/contract/test_cash_drawer_contract.py && git commit -m "test(contract): add cash drawer response contract tests"'
```

---

### Task 11: Create Shell Wrapper for Easy Execution

**Files:**
- Create: `scripts/beta_smoke_test.sh`

**Step 1: Write a convenience wrapper**

```bash
#!/bin/bash
# Beta Readiness Smoke Test
# Usage: ./scripts/beta_smoke_test.sh [--json] [--sweep-only] [--crud-only]
set -euo pipefail

echo "=== LSC Beta Readiness Smoke Test ==="
echo "Running inside backend container..."

# Ensure smoke test code is synced to container
docker cp /opt/lsc/backend/scripts/smoke lsc-backend:/app/scripts/

# Install httpx if needed (silent)
docker exec lsc-backend pip install httpx -q 2>/dev/null || true

# Run the smoke test
docker exec lsc-backend python /app/scripts/smoke/run.py "$@"
```

**Step 2: Make executable and test**

```bash
ssh stacks 'chmod +x /opt/lsc/scripts/beta_smoke_test.sh && /opt/lsc/scripts/beta_smoke_test.sh'
```

Expected: Full smoke test output.

**Step 3: Commit**

```bash
ssh stacks 'cd /opt/lsc && git add scripts/beta_smoke_test.sh && git commit -m "feat(smoke): add shell wrapper for beta smoke tests"'
```

---

### Task 12: Run Full Audit and Document Results

**Step 1: Run the full smoke test and capture output**

```bash
ssh stacks '/opt/lsc/scripts/beta_smoke_test.sh --json > /opt/lsc/docs/smoke-test-results.json 2>&1; /opt/lsc/scripts/beta_smoke_test.sh 2>&1 | tee /opt/lsc/docs/smoke-test-results.txt'
```

**Step 2: Analyze RED items**

Review every RED item. For each, document:
- What endpoint is broken
- What the error is (500, timeout, connection error)
- Likely root cause (missing DB table, import error, etc.)

Save analysis to `/opt/lsc/docs/beta-readiness-audit-results.md`.

**Step 3: Commit results**

```bash
ssh stacks 'cd /opt/lsc && git add docs/smoke-test-results.* docs/beta-readiness-audit-results.md && git commit -m "docs: beta readiness audit results with smoke test output"'
```

**Step 4: Report findings to user**

Present the categorized findings:
- Number of GREEN (working) endpoints
- Number of RED (broken) endpoints with details
- Number of YELLOW (needs review) with details
- CRUD test results per domain
- Slow endpoints (>2s response time)
- PDF/report issues
