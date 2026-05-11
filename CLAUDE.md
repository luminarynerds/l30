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
| l30-database | container | 127.0.0.1:5435->5432 |
| l30-redis | container | 127.0.0.1:6381->6379 |
| l30_postgres_data | volume | — |
| l30_redis_data | volume | — |
| l30_nginx_cache | volume | — |
| l30_uploads | volume | — |

Changing container names, ports, or volume names breaks host nginx.
Host nginx config: `/etc/nginx/sites-available/l30` → proxies to `127.0.0.1:8081`

## Database

- User: `l30`
- Database: `l30_library`

## Rules

- Rate limiting is intentionally disabled for testing — do not re-enable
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
- `docker compose exec backend sed -i ...` = applies to container but **lost on next rebuild**
- `docker compose up -d --build backend` = the correct way to deploy backend changes
- `docker compose up -d --build frontend` = the correct way to deploy frontend changes

```bash
# Frontend: rebuild image, then recreate container
cd /opt/l30 && docker compose up -d --build frontend

# Backend: same pattern
cd /opt/l30 && docker compose up -d --build backend

# Verify
docker compose ps
curl -s http://localhost:8081/api/health
docker compose logs --tail=50 frontend
```

**Use `docker compose up -d`** (not individual service restart) to avoid network issues.

**Rollback:** `git revert <bad-commit>`, then rebuild and redeploy.

<!-- Git rules, denies, deploy sequence, and rollback are in the global CLAUDE.md -->
