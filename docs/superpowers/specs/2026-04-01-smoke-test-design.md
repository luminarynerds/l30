# L30 Smoke Test Suite — Design Spec

**Date:** 2026-04-01
**Target:** Phase 1 coded Playwright tests. Phase 2 (AI exploratory agents) is out of scope.

## Goal

Catch regressions in critical library workflows by running persona-based smoke tests against the running docker stack. Each test logs in as a specific user, performs a real workflow, asserts outcomes, and cleans up after itself.

## Approach

### Start with 3 personas, expand later

| Phase | Personas | Why |
|-------|----------|-----|
| **Now** | Circulation Clerk, Patron, Indie Author | Covers the three most critical user journeys: staff circulation, patron self-service, and the indie platform pipeline |
| **Next** | Cataloger, Youth Services | Adds catalog CRUD and events management |
| **Later** | Acquisitions, Reference | Lower-risk workflows, mostly page-load verification |

Each persona is added only after the previous batch is green and stable.

### Run against the docker stack, not production

Tests target `BASE_URL` (default `http://localhost:8081` — the docker stack). Override with `BASE_URL=https://littleschitt.com` to run against production, but only do this deliberately. The cleanup endpoint is disabled in production by default.

### Backend cleanup endpoint

A single `DELETE /api/v1/test/cleanup` endpoint handles all test data removal. Gated behind `TESTING_ENABLED=true` env var — disabled by default, never enabled in production.

Request:
```json
{
  "run_id": "smoke-2026-04-01-abc123"
}
```

All test-created records are tagged with `run_id` in a `test_run_id` metadata field (or `[TEST:run_id]` prefix in title/notes fields). The cleanup endpoint deletes everything matching that `run_id`.

This replaces per-resource cleanup logic in the test suite. One endpoint to maintain, not six.

## File Structure

```
frontend/e2e/smoke/
  smoke-setup.ts                  # auth setup for smoke personas
  smoke.config.ts                 # run_id generation, env loading
  .auth/                          # persona storage states (gitignored)
  helpers/
    api.ts                        # typed API client for setup/teardown/assertions
    cleanup.ts                    # calls DELETE /test/cleanup with run_id
  personas/
    circulation.spec.ts           # Phase 1
    patron.spec.ts                # Phase 1
    indie-author.spec.ts          # Phase 1
    cataloger.spec.ts             # Phase 2
    youth-services.spec.ts        # Phase 2
    acquisitions.spec.ts          # Phase 3
    reference.spec.ts             # Phase 3
```

No separate playwright config. Tests run under the existing config via:
```bash
npm run test:smoke   # → npx playwright test e2e/smoke/personas/ --project=smoke
```

## Test Accounts

Extend the existing `seed_test_accounts.py` to add 3 accounts (Phase 1) with `staff_role` set:

| Persona | Email | Role | staff_role |
|---------|-------|------|------------|
| Circulation Clerk | `test-circ@littleschitt.com` | STAFF | `front_desk` |
| Patron | `test-patron@littleschitt.com` | PATRON | -- |
| Indie Author | `test-indie@littleschitt.com` | PATRON | -- |

All accounts share one password from `SMOKE_TEST_PASSWORD` env var (default: `SmokeTest123!`).

The seed script is idempotent — skips existing accounts, sets `email_verified=True` and `patron_status=ACTIVE`.

## Auth Setup

`smoke-setup.ts` runs as a Playwright setup project. For each persona:

1. `POST /api/v1/auth/login` with email + password
2. Extract access token + refresh cookie from response
3. Save storage state to `e2e/smoke/.auth/{persona}.json`

Each spec file declares its storage state:
```ts
test.use({ storageState: 'e2e/smoke/.auth/circulation.json' });
```

## Persona Workflows

### Circulation Clerk (`circulation.spec.ts`)

**Precondition (API setup in `beforeAll`):**
- Create a `[TEST:{run_id}]` catalog item via `POST /api/v1/staff/catalog`
- Ensure test-patron account exists

**Workflow:**
1. Navigate to `/staff/circulation`
2. Assert page loads (main content visible, no error state)
3. Check out the test item to test-patron via `POST /api/v1/staff/patrons/{patron_id}/quick-checkout` (takes `{ barcode }`)
4. Verify checkout via `GET /api/v1/staff/patrons/{patron_id}/checkouts`
5. Check in the item via `POST /api/v1/circulation/checkin?checkout_id={id}`
6. Navigate to `/staff/book-drop`
7. Assert book-drop page loads
8. Verify item status is returned

**Teardown (`afterAll`):**
- Call `DELETE /api/v1/test/cleanup` with `run_id`

**Why hybrid UI + API:** Checkout/checkin are exercised via API for reliability (UI selectors are fragile for form workflows). Page navigation and content verification are done via Playwright to catch rendering regressions. This is the standard pattern for all specs.

**Note:** The quick-checkout endpoint requires a barcode, so the test catalog item must have a barcode set. The `createCatalogItem` helper generates a unique barcode per run.

### Patron (`patron.spec.ts`)

**Precondition (API setup in `beforeAll`):**
- Create a `[TEST:{run_id}]` catalog item (via staff API, using circ clerk credentials)
- Create a `[TEST:{run_id}]` event with `registration_required: true` (via staff API)

**Workflow:**
1. Navigate to `/catalog`, search for the test item title
2. Assert item appears in results
3. Place a hold via `POST /api/v1/circulation/holds` with the item ID
4. Navigate to `/account`, verify hold appears in holds tab
5. Cancel the hold via `DELETE /api/v1/circulation/holds/{hold_id}`
6. Write a review via `PUT /api/v1/reviews/{item_id}` with `[TEST:{run_id}]` in title
7. Navigate to `/events`, find the test event
8. Register via `POST /api/v1/events/{event_id}/register`
9. Navigate to `/rooms`, assert page loads (don't create a reservation — needs a room to exist)

**Teardown (`afterAll`):**
- Call `DELETE /api/v1/test/cleanup` with `run_id`

### Indie Author (`indie-author.spec.ts`)

**Precondition (API setup in `beforeAll`):**
- Ensure test-indie account exists and is logged in

**Workflow:**
1. Navigate to `/indie/author/register`
2. Register as author via `POST /api/v1/indie/authors/register` with pen_name `[TEST:{run_id}] Author`
3. Navigate to `/indie/dashboard`, assert it loads
4. Submit a book via `POST /api/v1/indie/ebooks` with title `[TEST:{run_id}] Book`
5. Submit for review via `POST /api/v1/indie/ebooks/mine/{ebook_id}/submit`
6. **(Staff side)** Log in as circ clerk, navigate to `/staff/indie-review`
7. Assert the submission appears in the review queue
8. Approve via API (if endpoint exists) or verify it's visible for manual approval

**Teardown (`afterAll`):**
- Call `DELETE /api/v1/test/cleanup` with `run_id`

**Note:** The indie author workflow is the most complex because it spans two personas (author submits, staff approves). The spec uses the circ clerk's auth state for the staff-side verification to avoid needing a 4th account.

## API Helper (`helpers/api.ts`)

Typed wrapper around `fetch` for direct API calls:

```ts
class SmokeApiClient {
  constructor(private baseUrl: string, private token: string) {}

  async createCatalogItem(title: string): Promise<CatalogItem>
  async checkout(itemId: number): Promise<Checkout>
  async checkin(checkoutId: number): Promise<Checkout>
  async placeHold(itemId: number): Promise<Hold>
  async cancelHold(holdId: number): Promise<void>
  async createEvent(title: string, startTime: string): Promise<Event>
  async registerForEvent(eventId: number, name: string, email: string): Promise<Registration>
  async writeReview(itemId: number, title: string, body: string): Promise<Review>
  async registerIndieAuthor(penName: string): Promise<IndieAuthor>
  async createIndieEbook(title: string): Promise<IndieEbook>
  async submitIndieEbook(ebookId: number): Promise<IndieEbook>
  async cleanup(runId: string): Promise<void>
}
```

Each method includes the `run_id` in the relevant field (`[TEST:{run_id}]` prefix in titles, or `test_run_id` metadata where supported).

## Cleanup Strategy

Bidirectional — clean before AND after:

1. **`beforeAll`**: Call cleanup with `run_id` to purge stale data from a prior failed run
2. Run the workflow
3. **`afterAll`**: Call cleanup with `run_id` to remove this run's data

The cleanup endpoint handles: catalog items, checkouts, holds, reviews, events, registrations, indie ebooks, indie author profiles — anything with a matching `run_id` in the title prefix.

If cleanup fails, it logs a warning but does not fail the test. Stale `[TEST:...]` records are identifiable and harmless.

## Backend Cleanup Endpoint

`DELETE /api/v1/test/cleanup`

**Location:** New file `backend/app/api/v1/test_cleanup.py`

**Guard:** Only registered in the router when `TESTING_ENABLED=true` env var is set. Returns 404 otherwise.

**Auth:** Requires STAFF or ADMIN role.

**Logic:**
```python
async def cleanup_test_data(run_id: str, db: AsyncSession):
    prefix = f"[TEST:{run_id}]"
    # Delete in dependency order:
    # 1. Event registrations for test events
    # 2. Reviews with test prefix in title
    # 3. Holds on test catalog items
    # 4. Checkouts on test catalog items
    # 5. Indie ebooks with test prefix in title
    # 6. Indie author profiles with test prefix in pen_name
    # 7. Events with test prefix in title
    # 8. Catalog items with test prefix in title
```

Deletes cascade in dependency order to avoid FK violations. Returns count of deleted records per table.

## Config Changes

### `playwright.config.ts`

Add two projects:

```ts
{
  name: 'smoke-setup',
  testMatch: /smoke\/smoke-setup\.ts/,
},
{
  name: 'smoke',
  testDir: './e2e/smoke/personas',
  dependencies: ['smoke-setup'],
  use: { ...devices['Desktop Chrome'] },
},
```

### `package.json`

Add script:
```json
"test:smoke": "playwright test --project=smoke"
```

### `docker-compose.yml`

Add to backend service environment:
```yaml
TESTING_ENABLED: "${TESTING_ENABLED:-false}"
```

## Assertions Philosophy

- **UI assertions**: Page loads, content visible, no error states, navigation works. Use `navigateAndWait` and `assertPageResponsive` from existing helpers.
- **API assertions**: Data created/modified correctly, status codes correct. These are the source of truth for workflow correctness.
- **No visual regression**: That's Phase 2's job.
- **No performance assertions**: Out of scope.

## What's NOT Included

- Phase 2 AI exploratory agents
- Scheduled/cron execution
- Report generation beyond Playwright's built-in HTML report
- Multi-browser or mobile viewport testing (Chromium desktop only)
- Personas beyond the initial 3 (added incrementally)
- CI/CD integration
