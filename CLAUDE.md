<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# L30 — L30 Library

> **⚠️ BE CAREFUL — WE ARE LIVE ON PROD**

## Access

- Working dir: `/opt/l30`
- Domains: l30.org, librarians.cloud
- Live URL: https://l30.org
- Local: http://localhost:8081

## Stack

- Backend: FastAPI + Python
- Frontend: React + TypeScript
- DB: PostgreSQL + pgvector
- Cache: Redis
- Proxy: Nginx
- Orchestration: Docker Compose (`docker-compose.prod.yml`)

## Docker — NEVER change these values

| Name | Type | Port |
|------|------|------|
| l30-backend | container | 127.0.0.1:8804->8000 |
| l30-frontend | container | 80 (internal) |
| l30-nginx | container | 127.0.0.1:8081->80, 443 |
| l30-database | container | 127.0.0.1:5434->5432 |
| l30-redis | container | 127.0.0.1:6379->6379 |
| l30_postgres_data | volume | — |
| l30_redis_data | volume | — |
| l30_nginx_cache | volume | — |
| l30_uploads | volume | — |

Changing container names, ports, or volume names breaks host nginx.
Host nginx config: `/etc/nginx/sites-available/l30` → proxies to `127.0.0.1:8081`

## Docker / Network Gotchas

- **Canonical compose network is `l30_l30_network`**. After every `docker compose up -d --build`, verify with `docker network inspect l30_l30_network`. If a container drops off, reconnect with `docker network connect --alias <name> l30_l30_network <container>`.
- **Backend recreate drops the `l30-db` DNS alias** on the database container. Before restarting backend after a `db` recreate, run `docker network connect --alias l30-db l30_l30_network l30-database` — that's the alias the backend resolves.
- **Compose service name = container name.** Both are `l30-backend` (renamed from compose service `backend` in 2026-05; the unified name eliminates the cross-project DNS collision with MetisLib's `backend` service on `metislib_default`). Use `l30-backend` for both `docker compose <verb>` and `docker exec`/`docker logs`/`docker network connect`.
- **Never `docker compose down` on prod.** It tears down volumes/networks. Use `docker compose stop`/`start`, or recreate individual services with `docker compose up -d --build <service>`.
- **Two nginx containers coexist.** `l30-nginx` (serves l30.org, `127.0.0.1:8081->80`) vs MetisLib's container literally named `nginx` (`127.0.0.1:8803->80`). `docker exec nginx ...` hits MetisLib, NOT l30. Host nginx proxies l30.org -> `127.0.0.1:8081`; if a manual compose op recreates the stack but omits/fails the `nginx` service, l30.org silently 502s (backend healthy, nothing on 8081). Fix: `docker compose up -d --no-deps nginx`.
- **No automatic deploy.** There is no post-merge auto-deploy hook, cron, systemd timer, or push-triggered CI on this host; `deploy-production.yml` is `workflow_dispatch` (manual) only. Container churn = a human/agent ran compose by hand.
- **Worktree bind-mount shadow.** `docker-compose.prod.yml` uses RELATIVE paths for some bind mounts. Running `docker compose` from a worktree (`/opt/l30-wt-*`) silently swaps the prod container's mount path for the worktree's. Always run compose from `/opt/l30`.
- **Backend image bakes `app/`, no bind mount.** Editing `/opt/l30/backend/` does not affect the running container — that's the #1 mistake. Use `docker cp` for hot-fix iteration, or rebuild for the durable change.
- **`docker run l30-backend` (no compose) ignores CMD overrides** and always runs the bootstrap seeder. Don't spin up parallel backend containers against the prod DB — they create duplicate `library_system` rows.
- **Alembic does NOT auto-run on entrypoint.** After every backend rebuild that includes a migration: `docker exec l30-backend alembic upgrade head`.
- **Nginx config is image-baked**, not bind-mounted. Workflow: edit on host, then `docker cp /opt/l30/nginx/<file> l30-nginx:/etc/nginx/<path>` + `docker exec l30-nginx nginx -s reload`. Bake the change on next image rebuild.

## Database

- User: `l30`
- Database: `l30_library`

## Rules

- Rate limiting: customer testing complete 2026-05-19; the testing hold is lifted. Staged enablement PLAN: docs/superpowers/specs/2026-05-19-l30-rate-limiting-tiered-policy.md
- Rate-limit reality: NOT enforced site-wide. CategoryRateLimitMiddleware (21-tier system) is written but UNMOUNTED; only ~5 catalog files have live @limiter.limit decorators. Do NOT mount the middleware without observe-only mode first (spec Stage 0) or it enforces in prod on the next backend deploy.
- Always check Docker container state before AND after changes
- Never change container/volume names without updating host nginx

## Do Not Touch (delegated to another team)

- API consolidation (4 clients → 1)
- API directory reorg (see `API_REORGANIZATION.md`)
- Pokemon exception handling (bare except clauses)

## Enum Rules (MANDATORY)

Enum drift has caused repeated production issues. These rules are non-negotiable:

1. **Enum VALUES must be lowercase**: `ACTIVE = "active"`, not `ACTIVE = "ACTIVE"`
2. **All new SQLEnum columns** must use `EnumColumn()` from `app.core.enum_helpers`:
   ```python
   from app.core.enum_helpers import EnumColumn
   status = EnumColumn(MyStatus, nullable=False, index=True)
   ```
3. **If editing existing SQLEnum columns**, add `values_callable=lambda x: [e.value for e in x]`
4. **Never use string literals for enum values** in seeds or services:
   ```python
   # BAD:  status="active"
   # GOOD: status=MyStatus.ACTIVE.value
   ```
5. **Unique enum names**: grep first — if your name exists in another model, prefix with domain
6. **After adding/changing enums**: run `python scripts/check_drift.py --check enum_sync`
7. **After changing Pydantic schemas**: run `cd frontend && npm run api:generate`

## Database Conventions (MANDATORY)

### Transaction Boundaries
- **Services use `flush()`, not `commit()`** — let `get_db()` control the transaction lifecycle
- **Only background tasks** (using `get_async_session()`) should commit explicitly
- `get_async_session()` auto-commits on clean exit, matching `get_db()` behavior

### Audit Logging
- **Two audit systems exist** — use both where appropriate:
  - `operations_audit_service` (`ops_audit`): DB-queryable trail, use for all operational events
  - `audit_log_event()`: Tamper-evident file log (HMAC-signed), use for financial + auth events
- Financial operations (deposit/charge/refund) must write to BOTH systems
- Patron status changes and content moderation must write to `ops_audit`
- Auth events already covered via `auth/helpers.py`

### Seeds
- All seed files must be idempotent — use `SELECT COUNT(*)` guard or `ON CONFLICT`
- Seeds run on every startup; assume they will be called repeatedly

### Migrations
- One concern per migration (don't mix schema + data changes)
- Data migrations separate from schema migrations
- Never DROP TABLE without a backup plan

### Relationships
- `cascade="all, delete-orphan"` only for true composites (cart→items, form→sections)
- Use `ondelete="SET NULL"` for entities with independent lifecycle
- Use `ondelete="RESTRICT"` to prevent deletion when children exist

## Backend Pitfalls

- **MissingGreenlet on serialization.** Accessing an ORM relationship through a `@property` or via a `response_model` field triggers lazy-load mid-serialization → `MissingGreenlet`. Eager-load with `selectinload(...)` in the query, or move the relationship out of the response shape.
- **FastAPI router shadowing.** Paired routers mounted at the same prefix shadow each other based on `include_router()` order. A literal route like `/foo` registered AFTER `/{id}` in the other router will never match. Order matters; put literal routes first.
- **Pytest is NOT in the backend image.** Run tests on the host: `PII_ENCRYPTION_ENABLED=false /opt/l30/backend/.venv/bin/python -m pytest <args>`. Image rebuilds don't restore pytest.

## Frontend Design Mandates (MANDATORY)

The L/30 experience must feel Nordic, institutional, and ergonomically comfortable.

### Design Philosophy
- **Sensory Goal**: The site should feel like it is "humming in the background"—comfortable and reliable, like "wearing a glove."
- **Aesthetic Intent**: Strictly adhere to the **Nordic Clean Heritage** style. Warm neutrals only (Earth/Sage palettes). **NO AI SLOP** (no generic purple gradients, no Inter/Roboto).

### Motion & Interaction
- **Easing**: Always use **Exponential Ease-Out** for all transitions: `cubic-bezier(0.16, 1, 0.3, 1)`.
- **Feedback**: Use "Magnetic Hover" feedback (subtle scale 1.01-1.05 and shadow shifts) on interactive cards and buttons.
- **Rhythm**: Break 3-column grid monotony with asymmetric editorial layouts.

### Implementation Rules
- **Typography**: DM Serif Display for storytelling/headings; Instrument Sans for UI/interface.
- **Hierarchy**: Distill information by urgency and context. Avoid boxing content into fragmented cards when a unified "Pulse" flow is possible.
- **Color Tokens**: Never use Tailwind grays. Use `lsc-dark`, `lsc-cream`, `earth-*`, and `sage-*` tokens.

## Frontend Style Guide (MANDATORY)

Staff portal has accumulated inconsistent patterns. These are the canonical choices.
When editing staff portal components, follow these rules. When building new components, use these as the baseline.

### Color Tokens (never use raw Tailwind grays)
| Purpose | Light | Dark |
|---------|-------|------|
| Body text | `text-lsc-dark` | `dark:text-lsc-cream` |
| Muted text | `text-lsc-dark/70` | `dark:text-lsc-cream/70` |
| Card bg | `bg-lsc-white` | `dark:bg-earth-800` |
| Input bg | `bg-lsc-white` | `dark:bg-earth-900` |
| Borders | `border-lsc-border` | `dark:border-earth-700` |
| Primary accent | `bg-lsc-rose` | `hover:bg-lsc-rose/90` |
| Success | `bg-status-success-600` | (not raw Tailwind colors) |
| Danger | `bg-status-danger-600` | `hover:bg-status-danger-700` |

**Banned tokens**: `text-gray-*`, `text-slate-*`, `dark:text-white` (use `dark:text-lsc-cream`), `bg-white` (use `bg-lsc-white`), `bg-indigo-*`, `bg-lsc-gold` for buttons, raw `red-*` (use `status-danger-*`), raw `green-*` (use `status-success-*`), raw `amber-*`/`orange-*`/`yellow-*` (use `status-warning-*`), raw `blue-*` (use `status-info-*`), raw `purple-*` (use `category-*`)

### Typography
- Page titles: `text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream`
- Section headings: `font-serif text-lg font-semibold`
- Modal titles: `text-xl font-serif font-semibold`

### Components
- Border radius: `rounded-xl` for cards/modals, `rounded-lg` for buttons/inputs
- Spinners: always `motion-safe:animate-spin` (never bare `animate-spin`)
- Focus rings: all inputs must have `focus:ring-2 focus:ring-lsc-rose focus:border-transparent`
- Status badges: `rounded-full` with `px-2.5 py-1 text-xs font-medium`
- Modals: use `<Modal>` component for standard dialogs, hand-rolled only for custom layouts
- Cancel buttons: `text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg`
- Empty states: centered icon (`w-12 h-12 opacity-50`) + heading + description text

## Frontend Build & Serve Gotchas

- **Vite inlines small wrappers into the central chunk.** When verifying that a migration has propagated through the bundle, check (a) ABSENCE in the page chunk you migrated AND (b) PRESENCE in the central chunk — don't expect a dedicated wrapper chunk.
- **Don't remove transitive deps from `package.json`.** Even if a package is only pulled in transitively, Vite emits bare specifiers that break at runtime. Verify by grepping `dist/*.js` for the specifier after build.
- **Stale React.lazy chunk = generic error boundary.** "Something unexpected happened" with no specific error after a frontend rebuild is almost always a stale lazy chunk in the user's browser. Hard-refresh before deep debugging.
- **Stale compressed index after `docker cp dist`.** When copying frontend dist into the nginx container, REMOVE stale `.br` and `.gz` files (`docker exec l30-nginx rm -f /usr/share/nginx/html/index.html.br /usr/share/nginx/html/index.html.gz`). Otherwise nginx serves old compressed HTML referencing dead chunk hashes.
- **Brotli without pre-compressed `.br` files makes perf worse.** Always pre-compress at build (`brotli -q 11`) so `brotli_static` serves directly. Runtime brotli compression slows requests.
- **Frontend tooling lives on the stacks host**, not in the frontend image. `node`, `npm`, `vitest`, `tsc` all run from `/opt/l30/frontend/`. For worktree work, symlink `/opt/l30/frontend/node_modules` into the worktree to avoid `npm ci` overhead.

## OpenAPI Codegen (Frontend Types)

Backend Pydantic schemas are the source of truth for any TypeScript type that mirrors a request/response shape. Generated types live in `frontend/src/api/generated/schema.d.ts` and are committed to the repo (treat like a lockfile).

### Workflow

- **Refresh generated types:** `cd frontend && npm run codegen` (alias for `npm run api:generate`). Runs `backend/scripts/generate_openapi.py` against a stub-env backend, then pipes through `openapi-typescript` into `src/api/generated/schema.d.ts`.
- **No running backend required.** The generator imports the FastAPI app directly with `DATABASE_URL=sqlite+aiosqlite:///./test.db SECRET_KEY=openapi-generation PII_ENCRYPTION_ENABLED=false`.
- **Run after every backend Pydantic schema change** (`backend/app/schemas/**.py`) and commit the regenerated file in the same PR.

### Where types belong

- `frontend/src/api/generated/*` — generated, do not edit by hand
- `frontend/src/types/*` — hand-written UI state, form intermediates, derived view-models
- Backend-mirrored types in feature folders should import from `components['schemas']`:
  ```ts
  import type { components } from '@/api/generated/schema'
  type VoteItem = components['schemas']['BoardVoteResponse']
  ```

### Known limitation

`npm run codegen` is currently **non-deterministic** — two back-to-back runs produce different `schema.d.ts` output. Traced to the backend `openapi.json` itself (dict ordering in the OpenAPI emission). Until stabilized, automated pre-push drift detection is blocked; the convention is "regenerate in the same PR as backend schema changes" enforced by review.

## i18n (custom `t()`)

The custom `t()` helper has three traps:
- It does NOT support `{ defaultValue }`. Always provide a literal English fallback as the second arg or via the dictionary.
- Placeholders use double-brace `{{name}}` only; single-brace `{name}` does nothing.
- No runtime warning on key drift. A component requesting `staff.foo` while the locale only has `staff.bar` silently renders the raw key. Verify locale entries when introducing keys.

## Tech Debt (non-blocking backlog)

- ~99 `any` TypeScript types remaining
- 318 cascade="all, delete-orphan" definitions need review (Flag 7 from DB review)
- SoftDeleteMixin exists but only 1 model uses it — needs design decision
- Raw SQL schema init diverges from Alembic — consider retiring
- Multi-tenancy partial (library_system_id only on 2 of 220 models)

## Deploy / Rebuild

**IMPORTANT: Both backend and frontend code are BAKED INTO Docker images at build time.**
Editing files on the host (`/opt/l30/backend/`, `/opt/l30/frontend/`) does NOT affect
running containers. The containers have their own copy at `/app/`. You MUST rebuild
to pick up changes:

- Editing host files + restarting containers = **changes not applied** (this is the #1 mistake)
- `docker compose exec l30-backend sed -i ...` = applies to container but **lost on next rebuild**
- `docker compose up -d --build l30-backend` = the correct way to deploy backend changes
- `docker compose up -d --build frontend` = the correct way to deploy frontend changes

```bash
# Frontend: rebuild image, then recreate container
cd /opt/l30 && docker compose up -d --build frontend

# Backend: same pattern
cd /opt/l30 && docker compose up -d --build l30-backend

# Verify
docker compose ps
curl -s http://localhost:8081/api/health
docker compose logs --tail=50 frontend
```

**Use `docker compose up -d`** (not individual service restart) to avoid network issues.

**Rollback:** `git revert <bad-commit>`, then rebuild and redeploy.

## Testing & Verification

- **Post-deploy verification is two-phase.** First scan logs for new errors; SECOND, sanity-check that traffic is actually flowing (`docker logs l30-nginx --since 1m | grep -E " (200|3..) "`). An empty error log is meaningless if no requests hit.
- **AI-generated backend-only drops MUST NOT merge to main.** If a feature lands in the API, the same PR must ship the UI surface AND tests, OR be explicitly external-integration-only with integration tests covering the integration. No orphan endpoints.

## Git & PR Workflow

- **Squash-merge only.** `gh pr merge <n> --squash`. Linear history, one commit per PR on main.
- **Adjacent-line squash collision.** Two PRs that add adjacent lines to the same file can both squash-merge cleanly with no conflict and silently drop one of the additions. After sequential merges to the same file, verify the lines you expected are actually in main.
- **Git signing override.** The default git identity on `stacks` has no GPG secret key. For commits, override per-invocation: `git -c user.email=sam@... -c user.name=Sam commit ...`. Don't disable signing globally.
- **CI is disabled** (workflow_dispatch only) due to compute cost. Don't suggest triggering it. Use inline validation: targeted `tsc --noEmit`, `eslint <changed-files>`, `pytest <changed-tests>` on the host before pushing.
- **Pre-commit a11y hook OOMs the host.** Use `git commit --no-verify` after running the targeted `tsc`/`eslint` checks above. Don't run the full hook chain on the live host.

## Working With Co-Agents

- **Cap concurrent agents at ~4.** 8 OOM'd the host previously. Heavy parallel builds (tsc, webpack, docker) compound the problem.
- **Parallel agents must use worktrees** (`/opt/l30-wt-*`) or sequential edits to avoid stomping each other in the shared working tree. Never run two agents in the same checkout.
- **Re-check authoritative DB state immediately before any write** when co-agents share the prod DB. Diagnosis from 5 minutes ago can be stale.
- **`/opt/l30` may not be on `main`.** Some deploys pin a feature branch. Always `git -C /opt/l30 branch --show-current` before reasoning about divergence vs. main.

## Feature Work

- **8 touchpoints to add a boolean feature flag.** Miss any and the toggle silently no-ops: model, schemas, service, guard, alembic migration, context, admin UI, setup wizard.
- **EssentialsMode is opt-in calm-mode**, not the accessible/WCAG layer. The default page must independently meet WCAG AA — Essentials is for users who want a stripped-down view, not the accessibility floor.
- **Dead-code sweeps delete unrouted pages.** When adding a new page, add the page AND the route in the same PR. Otherwise the next sweep agent will (correctly) flag it as orphaned and remove it.
- **Orphan UI components are ~90% superseded by later refactors**, not half-built. Default to verify-then-delete on audit findings; the working version is usually elsewhere in the tree.

## Operational State

- **Patron AI agents run on the rule-based fallback** (`DISABLE_AGENT_LLM=1`) until GPU hardware lands. Don't enable LLM mode without confirming the hardware is in place.

<!-- Git rules, denies, deploy sequence, and rollback are in the global CLAUDE.md -->
