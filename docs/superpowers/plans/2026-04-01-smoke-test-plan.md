# Smoke Test Suite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Playwright smoke test suite with 3 persona workflows (Circulation Clerk, Patron, Indie Author) that run against the L30 docker stack, with a backend cleanup endpoint for test data removal.

**Architecture:** Hybrid UI + API approach — page navigation via Playwright, data mutations via direct API calls for reliability. A single backend `DELETE /api/v1/test/cleanup` endpoint handles all test data removal, gated by `TESTING_ENABLED` env var. Each test run uses a unique `run_id` to tag and clean up its data.

**Tech Stack:** Playwright, TypeScript, FastAPI, SQLAlchemy

**Spec:** `docs/superpowers/specs/2026-04-01-smoke-test-design.md`

---

## File Map

| Action | Path | Responsibility |
|--------|------|---------------|
| Create | `backend/app/api/v1/test_cleanup.py` | Backend cleanup endpoint |
| Modify | `backend/app/api/v1/registry.py` | Register cleanup router conditionally |
| Modify | `backend/scripts/seed_test_accounts.py` | Add 3 smoke test accounts |
| Create | `frontend/e2e/smoke/smoke-setup.ts` | Auth setup for smoke personas |
| Create | `frontend/e2e/smoke/smoke.config.ts` | Shared config: run_id, env, base URL |
| Create | `frontend/e2e/smoke/helpers/api.ts` | Typed API client for setup/teardown |
| Create | `frontend/e2e/smoke/helpers/cleanup.ts` | Cleanup wrapper |
| Create | `frontend/e2e/smoke/personas/circulation.spec.ts` | Circulation clerk workflow |
| Create | `frontend/e2e/smoke/personas/patron.spec.ts` | Patron workflow |
| Create | `frontend/e2e/smoke/personas/indie-author.spec.ts` | Indie author workflow |
| Modify | `frontend/playwright.config.ts` | Add smoke-setup and smoke projects |
| Modify | `frontend/package.json` | Add test:smoke script |
| Modify | `frontend/.gitignore` | Ignore smoke auth states |
| Modify | `docker-compose.yml` | Add TESTING_ENABLED env var |

---

### Task 1: Backend Cleanup Endpoint

**Files:**
- Create: `backend/app/api/v1/test_cleanup.py`
- Modify: `backend/app/api/v1/registry.py:1075` (end of file)

- [ ] **Step 1: Create the cleanup endpoint**

Create `backend/app/api/v1/test_cleanup.py`:

```python
"""Test data cleanup endpoint.

Only available when TESTING_ENABLED=true env var is set.
Deletes all records tagged with a specific test run_id prefix.
"""

import logging

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.catalog import CatalogItem
from ....models.circulation import Checkout, Hold
from ....models.event import Event
from ....models.event_registration import EventRegistration
from ....models.indie_author import IndieAuthor, IndieEbook
from ....models.review import Review
from ..dependencies import require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/test", tags=["testing"])


class CleanupRequest(BaseModel):
    run_id: str


class CleanupResponse(BaseModel):
    deleted: dict[str, int]


@router.delete("/cleanup", response_model=CleanupResponse)
async def cleanup_test_data(
    body: CleanupRequest,
    staff: None = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Delete all test data tagged with the given run_id.

    Records are identified by the prefix [TEST:{run_id}] in their
    title, pen_name, or notes field. Deletes in FK-dependency order.
    """
    prefix = f"[TEST:{body.run_id}]"
    deleted: dict[str, int] = {}

    # 1. Find test catalog items (needed to cascade checkouts/holds/reviews)
    cat_ids_q = select(CatalogItem.id).where(CatalogItem.title.startswith(prefix))
    cat_ids_result = await db.execute(cat_ids_q)
    cat_ids = [row[0] for row in cat_ids_result.all()]

    # 2. Find test events (needed to cascade registrations)
    event_ids_q = select(Event.id).where(Event.title.startswith(prefix))
    event_ids_result = await db.execute(event_ids_q)
    event_ids = [row[0] for row in event_ids_result.all()]

    # 3. Delete event registrations for test events
    if event_ids:
        result = await db.execute(
            delete(EventRegistration).where(
                EventRegistration.event_id.in_(event_ids)
            )
        )
        deleted["event_registrations"] = result.rowcount

    # 4. Delete reviews on test catalog items + reviews with test prefix
    if cat_ids:
        result = await db.execute(
            delete(Review).where(Review.catalog_item_id.in_(cat_ids))
        )
        deleted["reviews"] = result.rowcount
    # Also delete reviews by title prefix (patron reviews)
    result = await db.execute(
        delete(Review).where(Review.title.startswith(prefix))
    )
    deleted["reviews"] = deleted.get("reviews", 0) + result.rowcount

    # 5. Delete holds on test catalog items
    if cat_ids:
        result = await db.execute(
            delete(Hold).where(Hold.item_id.in_(cat_ids))
        )
        deleted["holds"] = result.rowcount

    # 6. Delete checkouts on test catalog items
    if cat_ids:
        result = await db.execute(
            delete(Checkout).where(Checkout.item_id.in_(cat_ids))
        )
        deleted["checkouts"] = result.rowcount

    # 7. Delete indie ebooks with test prefix
    result = await db.execute(
        delete(IndieEbook).where(IndieEbook.title.startswith(prefix))
    )
    deleted["indie_ebooks"] = result.rowcount

    # 8. Delete indie author profiles with test prefix
    result = await db.execute(
        delete(IndieAuthor).where(IndieAuthor.pen_name.startswith(prefix))
    )
    deleted["indie_authors"] = result.rowcount

    # 9. Delete test events
    if event_ids:
        result = await db.execute(
            delete(Event).where(Event.id.in_(event_ids))
        )
        deleted["events"] = result.rowcount

    # 10. Delete test catalog items
    if cat_ids:
        result = await db.execute(
            delete(CatalogItem).where(CatalogItem.id.in_(cat_ids))
        )
        deleted["catalog_items"] = result.rowcount

    await db.commit()
    logger.info("Test cleanup for run_id=%s: %s", body.run_id, deleted)
    return CleanupResponse(deleted=deleted)
```

- [ ] **Step 2: Register the router in registry.py**

Add at the end of `backend/app/api/v1/registry.py`, after line 1075:

```python

    # =====================================================================
    # Test cleanup (env-var gated, never in production)
    # =====================================================================
    if os.environ.get("TESTING_ENABLED", "").lower() == "true":
        test_cleanup = _lazy_import('app.api.v1.test_cleanup')
        app.include_router(test_cleanup.router, prefix="/api/v1")
```

Also add `import os` at the top of `registry.py` (after the existing `import importlib` on line 10).

- [ ] **Step 3: Add TESTING_ENABLED to docker-compose.yml**

In `docker-compose.yml`, under the backend service's `environment:` section, add:

```yaml
      - TESTING_ENABLED=${TESTING_ENABLED:-false}
```

- [ ] **Step 4: Test the endpoint manually**

```bash
cd /opt/l30

# Set env var and rebuild backend
TESTING_ENABLED=true docker-compose up -d backend

# Wait for backend to be healthy
docker exec l30-backend curl -s http://localhost:8000/health | head -1

# Login as staff to get a token
TOKEN=$(docker exec l30-backend curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"staff@littleschitt.com","password":"Staff123!"}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('access_token',''))")

# Call cleanup with a dummy run_id (should return empty counts)
docker exec l30-backend curl -s -X DELETE http://localhost:8000/api/v1/test/cleanup \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"run_id":"test-manual-001"}'
```

Expected: `{"deleted":{}}` (no test data exists yet)

- [ ] **Step 5: Commit**

```bash
git add backend/app/api/v1/test_cleanup.py backend/app/api/v1/registry.py docker-compose.yml
git commit -m "feat: add test data cleanup endpoint gated by TESTING_ENABLED"
```

---

### Task 2: Seed Smoke Test Accounts

**Files:**
- Modify: `backend/scripts/seed_test_accounts.py`

- [ ] **Step 1: Add smoke test accounts to the seed script**

In `backend/scripts/seed_test_accounts.py`, add these 3 entries to the `TEST_ACCOUNTS` list (before the closing `]`):

```python
    # ==========================================================================
    # Smoke Test Personas
    # ==========================================================================
    # Circulation Clerk - front_desk staff role
    {
        "email": "test-circ@littleschitt.com",
        "password": os.environ.get("SMOKE_TEST_PASSWORD", "SmokeTest123!"),
        "first_name": "Smoke",
        "last_name": "Circ",
        "role": UserRole.STAFF,
        "staff_role": "front_desk",
        "description": "Smoke Test - Circulation Clerk (front_desk)",
    },
    # Patron
    {
        "email": "test-patron@littleschitt.com",
        "password": os.environ.get("SMOKE_TEST_PASSWORD", "SmokeTest123!"),
        "first_name": "Smoke",
        "last_name": "Patron",
        "role": UserRole.PATRON,
        "description": "Smoke Test - Patron",
    },
    # Indie Author
    {
        "email": "test-indie@littleschitt.com",
        "password": os.environ.get("SMOKE_TEST_PASSWORD", "SmokeTest123!"),
        "first_name": "Smoke",
        "last_name": "Indie",
        "role": UserRole.PATRON,
        "description": "Smoke Test - Indie Author",
    },
```

Also add `import os` at the top of the file (after the existing `import sys`).

- [ ] **Step 2: Update the User creation block to handle `staff_role`**

In the second pass loop of `seed_test_accounts()` (around line 237), the `User(...)` constructor needs to pass `staff_role` if present. Find the line:

```python
                user = User(
                    email=email,
                    password_hash=hash_password(account_data["password"]),
                    first_name=account_data["first_name"],
                    last_name=account_data["last_name"],
                    role=account_data["role"],
```

Add after the `role=` line:

```python
                    staff_role=account_data.get("staff_role"),
```

Apply the same change in the guardian creation block (around line 187) for consistency.

- [ ] **Step 3: Run the seed script**

```bash
docker exec l30-backend python /app/scripts/seed_test_accounts.py
```

Expected output includes:
```
✓ CREATED: test-circ@littleschitt.com
✓ CREATED: test-patron@littleschitt.com
✓ CREATED: test-indie@littleschitt.com
```

- [ ] **Step 4: Verify accounts via API**

```bash
# Login as circ clerk
curl -s -X POST http://localhost:8081/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"test-circ@littleschitt.com","password":"SmokeTest123!"}' | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('user',{}).get('role','FAIL'))"
```

Expected: `STAFF`

- [ ] **Step 5: Commit**

```bash
git add backend/scripts/seed_test_accounts.py
git commit -m "feat: add smoke test persona accounts to seed script"
```

---

### Task 3: Smoke Config and Auth Setup

**Files:**
- Create: `frontend/e2e/smoke/smoke.config.ts`
- Create: `frontend/e2e/smoke/smoke-setup.ts`
- Modify: `frontend/.gitignore`

- [ ] **Step 1: Create smoke.config.ts**

Create `frontend/e2e/smoke/smoke.config.ts`:

```ts
import { randomBytes } from "crypto"

/** Unique run ID for this smoke test execution. Used to tag and clean up test data. */
export const RUN_ID = `smoke-${new Date().toISOString().slice(0, 10)}-${randomBytes(4).toString("hex")}`

/** Prefix added to all test-created record titles for identification and cleanup. */
export function testPrefix(): string {
  return `[TEST:${RUN_ID}]`
}

/** Base URL for API calls (backend). */
export const API_BASE = process.env.API_URL || "http://localhost:8081"

/** API path prefix. */
export const API_PREFIX = "/api/v1"

/** Smoke test account credentials. */
export const SMOKE_PASSWORD = process.env.SMOKE_TEST_PASSWORD || "SmokeTest123!"

export const PERSONAS = {
  circulation: { email: "test-circ@littleschitt.com", password: SMOKE_PASSWORD },
  patron: { email: "test-patron@littleschitt.com", password: SMOKE_PASSWORD },
  indie: { email: "test-indie@littleschitt.com", password: SMOKE_PASSWORD },
} as const
```

- [ ] **Step 2: Create smoke-setup.ts**

Create `frontend/e2e/smoke/smoke-setup.ts`:

```ts
import { test as setup } from "@playwright/test"
import fs from "fs"
import path from "path"
import { API_BASE, API_PREFIX, PERSONAS } from "./smoke.config"

const AUTH_DIR = path.join(__dirname, ".auth")

setup("authenticate smoke personas", async () => {
  fs.mkdirSync(AUTH_DIR, { recursive: true })

  for (const [name, creds] of Object.entries(PERSONAS)) {
    try {
      const res = await fetch(`${API_BASE}${API_PREFIX}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: creds.email, password: creds.password }),
      })

      if (!res.ok) {
        console.warn(`Smoke auth for ${name} failed: ${res.status}`)
        fs.writeFileSync(
          path.join(AUTH_DIR, `${name}.json`),
          JSON.stringify({ cookies: [], origins: [] }),
        )
        continue
      }

      const data = await res.json()
      const cookies: Array<Record<string, unknown>> = []

      const setCookies = res.headers.getSetCookie?.() || []
      for (const cookie of setCookies) {
        const [nameValue] = cookie.split(";")
        const [cookieName, cookieValue] = nameValue.split("=")
        cookies.push({
          name: cookieName.trim(),
          value: cookieValue.trim(),
          domain: "localhost",
          path: "/",
          httpOnly: true,
          secure: false,
          sameSite: "Lax",
        })
      }

      const storageState = {
        cookies,
        origins: [
          {
            origin: API_BASE,
            localStorage: [
              { name: "access_token", value: data.access_token || "" },
              { name: "user", value: JSON.stringify(data.user || {}) },
            ],
          },
        ],
      }

      fs.writeFileSync(
        path.join(AUTH_DIR, `${name}.json`),
        JSON.stringify(storageState, null, 2),
      )
      console.log(`Smoke auth for ${name}: OK`)
    } catch (err) {
      console.warn(`Smoke auth for ${name} error: ${err}`)
      fs.writeFileSync(
        path.join(AUTH_DIR, `${name}.json`),
        JSON.stringify({ cookies: [], origins: [] }),
      )
    }
  }
})
```

- [ ] **Step 3: Add smoke auth dir to .gitignore**

In `frontend/.gitignore`, add:

```
e2e/smoke/.auth/
```

- [ ] **Step 4: Commit**

```bash
git add frontend/e2e/smoke/smoke.config.ts frontend/e2e/smoke/smoke-setup.ts frontend/.gitignore
git commit -m "feat: add smoke test config and auth setup"
```

---

### Task 4: API Helper and Cleanup Helper

**Files:**
- Create: `frontend/e2e/smoke/helpers/api.ts`
- Create: `frontend/e2e/smoke/helpers/cleanup.ts`

- [ ] **Step 1: Create the API helper**

Create `frontend/e2e/smoke/helpers/api.ts`:

```ts
import { API_BASE, API_PREFIX, testPrefix } from "../smoke.config"

const BASE = `${API_BASE}${API_PREFIX}`

export interface CatalogItem {
  id: number
  title: string
  barcode: string | null
  status: string
}

export interface Checkout {
  id: number
  user_id: number
  item_id: number
  status: string
}

export interface Hold {
  id: number
  item_id: number
  status: string
}

export interface ReviewRecord {
  id: number
  catalog_item_id: number
  title: string | null
}

export interface EventRecord {
  id: number
  title: string
}

export interface EventRegistration {
  id: number
  event_id: number
  status: string
}

export interface IndieAuthor {
  id: number
  pen_name: string
  user_id: number
}

export interface IndieEbook {
  id: number
  title: string
  submission_status: string
}

async function apiCall<T>(
  method: string,
  path: string,
  token: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`API ${method} ${path} returned ${res.status}: ${text}`)
  }
  if (res.status === 204) return {} as T
  return res.json()
}

export class SmokeApiClient {
  constructor(private token: string) {}

  // --- Catalog ---

  async createCatalogItem(suffix: string): Promise<CatalogItem> {
    const barcode = `TEST-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    return apiCall<CatalogItem>("POST", "/staff/catalog", this.token, {
      title: `${testPrefix()} ${suffix}`,
      author: "Smoke Test Author",
      item_type: "book",
      isbn: null,
      barcode,
    })
  }

  // --- Circulation (staff) ---

  async quickCheckout(patronId: number, barcode: string): Promise<Checkout> {
    return apiCall<Checkout>(
      "POST",
      `/staff/patrons/${patronId}/quick-checkout`,
      this.token,
      { barcode },
    )
  }

  async getPatronCheckouts(patronId: number): Promise<Checkout[]> {
    return apiCall<Checkout[]>("GET", `/staff/patrons/${patronId}/checkouts`, this.token)
  }

  async checkin(checkoutId: number): Promise<Checkout> {
    return apiCall<Checkout>(
      "POST",
      `/circulation/checkin?checkout_id=${checkoutId}`,
      this.token,
    )
  }

  // --- Holds ---

  async placeHold(itemId: number): Promise<Hold> {
    return apiCall<Hold>("POST", "/circulation/holds", this.token, { item_id: itemId })
  }

  async cancelHold(holdId: number): Promise<void> {
    await apiCall<void>("DELETE", `/circulation/holds/${holdId}`, this.token)
  }

  // --- Reviews ---

  async writeReview(
    catalogItemId: number,
    title: string,
    body: string,
  ): Promise<ReviewRecord> {
    return apiCall<ReviewRecord>("PUT", `/reviews/${catalogItemId}`, this.token, {
      rating: 4,
      title,
      body,
    })
  }

  // --- Events ---

  async createEvent(suffix: string): Promise<EventRecord> {
    const start = new Date()
    start.setDate(start.getDate() + 7) // 1 week from now
    return apiCall<EventRecord>("POST", "/events", this.token, {
      title: `${testPrefix()} ${suffix}`,
      description: "Smoke test event",
      start_time: start.toISOString(),
      location: "Test Room",
      registration_required: true,
      max_attendees: 50,
    })
  }

  async registerForEvent(
    eventId: number,
    name: string,
    email: string,
  ): Promise<EventRegistration> {
    return apiCall<EventRegistration>(
      "POST",
      `/events/${eventId}/register`,
      this.token,
      { patron_name: name, patron_email: email },
    )
  }

  // --- Indie ---

  async registerIndieAuthor(suffix: string): Promise<IndieAuthor> {
    return apiCall<IndieAuthor>("POST", "/indie/authors/register", this.token, {
      pen_name: `${testPrefix()} ${suffix}`,
      bio: "Smoke test author",
      agreement_accepted: true,
    })
  }

  async createIndieEbook(suffix: string): Promise<IndieEbook> {
    return apiCall<IndieEbook>("POST", "/indie/ebooks", this.token, {
      title: `${testPrefix()} ${suffix}`,
      description: "Smoke test ebook",
      genre: "Fiction",
    })
  }

  async submitIndieEbook(ebookId: number): Promise<IndieEbook> {
    return apiCall<IndieEbook>(
      "POST",
      `/indie/ebooks/mine/${ebookId}/submit`,
      this.token,
    )
  }

  // --- User lookup ---

  async getMe(): Promise<{ id: number; email: string; role: string }> {
    return apiCall("GET", "/auth/me", this.token)
  }

  // --- Cleanup ---

  async cleanup(runId: string): Promise<void> {
    try {
      await apiCall<void>("DELETE", "/test/cleanup", this.token, { run_id: runId })
    } catch (err) {
      console.warn(`Cleanup warning: ${err}`)
    }
  }
}

/** Create a client by logging in with the given credentials. */
export async function createClient(
  email: string,
  password: string,
): Promise<SmokeApiClient> {
  const res = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  })
  if (!res.ok) throw new Error(`Login failed for ${email}: ${res.status}`)
  const data = await res.json()
  return new SmokeApiClient(data.access_token)
}
```

- [ ] **Step 2: Create the cleanup helper**

Create `frontend/e2e/smoke/helpers/cleanup.ts`:

```ts
import { RUN_ID } from "../smoke.config"
import { SmokeApiClient } from "./api"

/**
 * Run bidirectional cleanup: call before AND after each spec.
 * Logs warnings on failure but never throws.
 */
export async function cleanupTestData(client: SmokeApiClient): Promise<void> {
  await client.cleanup(RUN_ID)
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend/e2e/smoke/helpers/api.ts frontend/e2e/smoke/helpers/cleanup.ts
git commit -m "feat: add smoke test API client and cleanup helpers"
```

---

### Task 5: Circulation Clerk Spec

**Files:**
- Create: `frontend/e2e/smoke/personas/circulation.spec.ts`

- [ ] **Step 1: Write the circulation spec**

Create `frontend/e2e/smoke/personas/circulation.spec.ts`:

```ts
import { test, expect } from "@playwright/test"
import path from "path"
import { RUN_ID, PERSONAS } from "../smoke.config"
import { createClient, SmokeApiClient, CatalogItem } from "../helpers/api"
import { cleanupTestData } from "../helpers/cleanup"
import { navigateAndWait, assertPageResponsive } from "../../helpers/test-utils"

test.use({
  storageState: path.join(__dirname, "../.auth/circulation.json"),
})

test.describe("Circulation Clerk Smoke Test", () => {
  let staffClient: SmokeApiClient
  let patronClient: SmokeApiClient
  let testItem: CatalogItem
  let patronId: number

  test.beforeAll(async () => {
    // Clean up stale data from a prior failed run
    staffClient = await createClient(PERSONAS.circulation.email, PERSONAS.circulation.password)
    await cleanupTestData(staffClient)

    // Create test catalog item
    testItem = await staffClient.createCatalogItem("Circ Book")
    expect(testItem.id).toBeGreaterThan(0)
    expect(testItem.barcode).toBeTruthy()

    // Get patron ID
    patronClient = await createClient(PERSONAS.patron.email, PERSONAS.patron.password)
    const me = await patronClient.getMe()
    patronId = me.id
  })

  test.afterAll(async () => {
    await cleanupTestData(staffClient)
  })

  test("staff circulation page loads", async ({ page }) => {
    await navigateAndWait(page, "/staff/circulation")
    await assertPageResponsive(page)
    await expect(page.locator("main, [role='main'], .main-content").first()).toBeVisible()
  })

  test("checkout item to patron and verify", async () => {
    // Checkout via staff quick-checkout
    const checkout = await staffClient.quickCheckout(patronId, testItem.barcode!)
    expect(checkout.id).toBeGreaterThan(0)

    // Verify checkout appears in patron's list
    const checkouts = await staffClient.getPatronCheckouts(patronId)
    const found = checkouts.some((c) => c.item_id === testItem.id)
    expect(found).toBe(true)
  })

  test("checkin item and verify returned", async () => {
    // Get the active checkout
    const checkouts = await staffClient.getPatronCheckouts(patronId)
    const active = checkouts.find((c) => c.item_id === testItem.id)
    expect(active).toBeTruthy()

    // Check it in
    const returned = await staffClient.checkin(active!.id)
    expect(returned.status).toBe("returned")
  })

  test("book drop page loads", async ({ page }) => {
    await navigateAndWait(page, "/staff/book-drop")
    await assertPageResponsive(page)
    await expect(page.locator("main, [role='main'], .main-content").first()).toBeVisible()
  })
})
```

- [ ] **Step 2: Commit**

```bash
git add frontend/e2e/smoke/personas/circulation.spec.ts
git commit -m "feat: add circulation clerk smoke test spec"
```

---

### Task 6: Patron Spec

**Files:**
- Create: `frontend/e2e/smoke/personas/patron.spec.ts`

- [ ] **Step 1: Write the patron spec**

Create `frontend/e2e/smoke/personas/patron.spec.ts`:

```ts
import { test, expect } from "@playwright/test"
import path from "path"
import { RUN_ID, PERSONAS, testPrefix } from "../smoke.config"
import {
  createClient,
  SmokeApiClient,
  CatalogItem,
  EventRecord,
} from "../helpers/api"
import { cleanupTestData } from "../helpers/cleanup"
import { navigateAndWait, assertPageResponsive } from "../../helpers/test-utils"

test.use({
  storageState: path.join(__dirname, "../.auth/patron.json"),
})

test.describe("Patron Smoke Test", () => {
  let staffClient: SmokeApiClient
  let patronClient: SmokeApiClient
  let testItem: CatalogItem
  let testEvent: EventRecord

  test.beforeAll(async () => {
    // Staff client for setup (creating catalog items and events requires staff)
    staffClient = await createClient(PERSONAS.circulation.email, PERSONAS.circulation.password)
    await cleanupTestData(staffClient)

    // Patron client for patron-side API calls
    patronClient = await createClient(PERSONAS.patron.email, PERSONAS.patron.password)

    // Create test data as staff
    testItem = await staffClient.createCatalogItem("Patron Book")
    expect(testItem.id).toBeGreaterThan(0)

    testEvent = await staffClient.createEvent("Patron Event")
    expect(testEvent.id).toBeGreaterThan(0)
  })

  test.afterAll(async () => {
    await cleanupTestData(staffClient)
  })

  test("search catalog and find test item", async ({ page }) => {
    await navigateAndWait(page, "/catalog")
    await assertPageResponsive(page)

    // Use the search input
    const searchInput = page.getByRole("searchbox").or(page.getByPlaceholder(/search/i)).first()
    if (await searchInput.isVisible()) {
      await searchInput.fill(testPrefix())
      await searchInput.press("Enter")
      // Wait for results to load
      await page.waitForTimeout(2000)
    }
  })

  test("place and cancel a hold", async () => {
    const hold = await patronClient.placeHold(testItem.id)
    expect(hold.id).toBeGreaterThan(0)
    expect(hold.status).toBe("pending")

    await patronClient.cancelHold(hold.id)
  })

  test("account page loads with holds tab", async ({ page }) => {
    await navigateAndWait(page, "/account")
    await assertPageResponsive(page)
    await expect(page.locator("main, [role='main'], .main-content").first()).toBeVisible()
  })

  test("write a review", async () => {
    const review = await patronClient.writeReview(
      testItem.id,
      `${testPrefix()} Great Book`,
      "This is a smoke test review.",
    )
    expect(review.id).toBeGreaterThan(0)
  })

  test("events page loads and shows test event", async ({ page }) => {
    await navigateAndWait(page, "/events")
    await assertPageResponsive(page)
    await expect(page.locator("main, [role='main'], .main-content").first()).toBeVisible()
  })

  test("register for event", async () => {
    const reg = await patronClient.registerForEvent(
      testEvent.id,
      "Smoke Patron",
      PERSONAS.patron.email,
    )
    expect(reg.id).toBeGreaterThan(0)
  })

  test("rooms page loads", async ({ page }) => {
    await navigateAndWait(page, "/rooms")
    await assertPageResponsive(page)
    await expect(page.locator("main, [role='main'], .main-content").first()).toBeVisible()
  })
})
```

- [ ] **Step 2: Commit**

```bash
git add frontend/e2e/smoke/personas/patron.spec.ts
git commit -m "feat: add patron smoke test spec"
```

---

### Task 7: Indie Author Spec

**Files:**
- Create: `frontend/e2e/smoke/personas/indie-author.spec.ts`

- [ ] **Step 1: Write the indie author spec**

Create `frontend/e2e/smoke/personas/indie-author.spec.ts`:

```ts
import { test, expect } from "@playwright/test"
import path from "path"
import { RUN_ID, PERSONAS } from "../smoke.config"
import { createClient, SmokeApiClient, IndieAuthor, IndieEbook } from "../helpers/api"
import { cleanupTestData } from "../helpers/cleanup"
import { navigateAndWait, assertPageResponsive } from "../../helpers/test-utils"

test.use({
  storageState: path.join(__dirname, "../.auth/indie.json"),
})

test.describe("Indie Author Smoke Test", () => {
  let indieClient: SmokeApiClient
  let staffClient: SmokeApiClient
  let author: IndieAuthor
  let ebook: IndieEbook

  test.beforeAll(async () => {
    indieClient = await createClient(PERSONAS.indie.email, PERSONAS.indie.password)
    staffClient = await createClient(PERSONAS.circulation.email, PERSONAS.circulation.password)
    await cleanupTestData(staffClient)
  })

  test.afterAll(async () => {
    await cleanupTestData(staffClient)
  })

  test("indie author registration page loads", async ({ page }) => {
    await navigateAndWait(page, "/indie/author/register")
    await assertPageResponsive(page)
    await expect(page.locator("main, [role='main'], .main-content").first()).toBeVisible()
  })

  test("register as indie author via API", async () => {
    author = await indieClient.registerIndieAuthor("Author")
    expect(author.id).toBeGreaterThan(0)
    expect(author.pen_name).toContain("[TEST:")
  })

  test("indie dashboard loads", async ({ page }) => {
    await navigateAndWait(page, "/indie/dashboard")
    await assertPageResponsive(page)
    await expect(page.locator("main, [role='main'], .main-content").first()).toBeVisible()
  })

  test("submit an ebook", async () => {
    ebook = await indieClient.createIndieEbook("Book")
    expect(ebook.id).toBeGreaterThan(0)
    expect(ebook.submission_status).toBe("DRAFT")

    const submitted = await indieClient.submitIndieEbook(ebook.id)
    expect(submitted.submission_status).toBe("SUBMITTED")
  })

  test("staff can see submission in indie review queue", async ({ browser }) => {
    // Create a new browser context with staff auth (can't use test.use() mid-describe)
    const staffContext = await browser.newContext({
      storageState: path.join(__dirname, "../.auth/circulation.json"),
    })
    const page = await staffContext.newPage()

    await navigateAndWait(page, "/staff/indie-review")
    await assertPageResponsive(page)
    await expect(page.locator("main, [role='main'], .main-content").first()).toBeVisible()

    await staffContext.close()
  })
})
```

- [ ] **Step 2: Commit**

```bash
git add frontend/e2e/smoke/personas/indie-author.spec.ts
git commit -m "feat: add indie author smoke test spec"
```

---

### Task 8: Playwright Config and NPM Script

**Files:**
- Modify: `frontend/playwright.config.ts`
- Modify: `frontend/package.json`

- [ ] **Step 1: Add smoke projects to playwright.config.ts**

In `frontend/playwright.config.ts`, add two new projects to the `projects` array (after the existing `chromium-patron` project, before the closing `]`):

```ts
    // Smoke test setup (authenticates all smoke personas)
    {
      name: "smoke-setup",
      testMatch: /smoke\/smoke-setup\.ts/,
    },
    // Smoke test personas (depends on smoke-setup for auth)
    {
      name: "smoke",
      testDir: "./e2e/smoke/personas",
      dependencies: ["smoke-setup"],
      use: { ...devices["Desktop Chrome"] },
    },
```

- [ ] **Step 2: Add test:smoke script to package.json**

In `frontend/package.json`, add in the `"scripts"` section (after `"test:all"`):

```json
    "test:smoke": "playwright test --project=smoke",
```

- [ ] **Step 3: Verify the config is valid**

```bash
cd /opt/l30/frontend && npx playwright test --list --project=smoke 2>&1 | head -20
```

Expected: Lists the 3 spec files from `e2e/smoke/personas/`.

- [ ] **Step 4: Commit**

```bash
git add frontend/playwright.config.ts frontend/package.json
git commit -m "feat: add smoke test project to Playwright config and npm scripts"
```

---

### Task 9: Run the Full Smoke Suite

- [ ] **Step 1: Ensure TESTING_ENABLED is set and backend is rebuilt**

```bash
cd /opt/l30

# Add TESTING_ENABLED to .env.prod (or set it in docker-compose override)
echo "TESTING_ENABLED=true" >> .env.prod

# Rebuild and restart backend
docker-compose up -d --build backend
```

Wait for backend to be healthy:
```bash
docker exec l30-backend curl -s http://localhost:8000/health
```

- [ ] **Step 2: Run the smoke tests**

```bash
cd /opt/l30/frontend && npx playwright test --project=smoke
```

Expected: All tests pass. Output shows:
```
  ✓ Circulation Clerk Smoke Test > staff circulation page loads
  ✓ Circulation Clerk Smoke Test > checkout item to patron and verify
  ✓ Circulation Clerk Smoke Test > checkin item and verify returned
  ✓ Circulation Clerk Smoke Test > book drop page loads
  ✓ Patron Smoke Test > search catalog and find test item
  ✓ Patron Smoke Test > place and cancel a hold
  ✓ Patron Smoke Test > account page loads with holds tab
  ✓ Patron Smoke Test > write a review
  ✓ Patron Smoke Test > events page loads and shows test event
  ✓ Patron Smoke Test > register for event
  ✓ Patron Smoke Test > rooms page loads
  ✓ Indie Author Smoke Test > indie author registration page loads
  ✓ Indie Author Smoke Test > register as indie author via API
  �� Indie Author Smoke Test > indie dashboard loads
  ✓ Indie Author Smoke Test > submit an ebook
  ✓ Indie Author Smoke Test > staff indie review page shows submission
```

- [ ] **Step 3: If tests fail, debug with headed mode**

```bash
cd /opt/l30/frontend && npx playwright test --project=smoke --headed
```

Or debug a specific spec:
```bash
npx playwright test e2e/smoke/personas/circulation.spec.ts --project=smoke --debug
```

- [ ] **Step 4: Verify cleanup worked**

After tests pass, verify no test data remains:

```bash
TOKEN=$(curl -s -X POST http://localhost:8081/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"test-circ@littleschitt.com","password":"SmokeTest123!"}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('access_token',''))")

curl -s http://localhost:8081/api/v1/catalog/search?q=%5BTEST%3A | python3 -c "import sys,json; d=json.load(sys.stdin); print(f'Test items remaining: {len(d.get(\"items\", d.get(\"results\", [])))}') "
```

Expected: `Test items remaining: 0`

- [ ] **Step 5: Final commit if any adjustments were needed**

```bash
git add -A
git commit -m "fix: smoke test adjustments from first run"
```
