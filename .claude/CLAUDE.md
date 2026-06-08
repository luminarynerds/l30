# L30 — Library Management System

This is a deployment of **L30**, a full-stack library management system (ILS) for public libraries. Each deployment serves one library and is **production for a public institution** — treat downtime and patron-data loss as unacceptable.

This file auto-loads when you open Claude Code in `/opt/l30/`. It is your orientation. For deploy/troubleshooting work, use the **`l30-ops` agent** (`.claude/agents/l30-ops.md`) — it carries the full deploy workflows, the 502 trap, and post-deploy verification.

## Stack

- **Backend**: Python / FastAPI. Container `l30-backend`, internal port 8000.
- **Frontend**: React + Vite. Built static assets served by nginx (`l30-nginx`).
- **Database**: PostgreSQL. Container `l30-database` (`docker exec -it l30-database psql -U l30 l30`).
- **Cache / feature flags**: Redis. Container `l30-redis`. Feature flags are Redis-backed and live-toggleable (`feature_flag:*` keys).
- **Migrations**: Alembic, **manual** post-deploy (run only if a migration shipped).
- **Compose network**: `l30_l30_network` (canonical). The backend service/container is `l30-backend` — never bare `backend`.

## Your library's specifics

Branding, domain, feature flags, integrations, patron categories, and loan rules are **per-library and runtime-configured** — mostly in the Admin UI, some in env/Redis. Do not assume this library's identity from prior context. Read the live config first:

```bash
docker exec l30-backend python -c "from app.core.config import get_settings; s=get_settings(); print(s.PROJECT_NAME, s.ENVIRONMENT)"
docker compose ps
docker exec l30-backend alembic current && docker exec l30-backend alembic heads
```

For patron-facing or board-facing drafts, check for `.claude/library-context.md` (gitignored, per-library). If it's missing, copy `.claude/library-context.example.md` and fill it in — otherwise drafts use generic placeholders.

## Library-work skills

For book challenges, public records, board packets, policy drafting, weeding, programs, and reporting, install the **samchada/library-skills** plugin pack once per machine:

```
/plugin marketplace add samchada/library-skills
/plugin install public-library-skills
/reload-plugins
```

These bring ALA-aligned, equity-default library-worker judgment a general LLM doesn't have. See `.claude/SETUP-CLAUDE.md` for the full setup.

## Load-bearing guardrails (read before any prod action)

- **`docker compose down` is FORBIDDEN on prod** — it destroys named volumes and wipes data. Use `stop`/`start`, `network connect`, or targeted `up -d --no-deps <service>`.
- **`scripts/deploy_updates.sh` is STALE** (pre-Docker, systemctl-era). Do not use it. Use the `l30-ops` agent's deploy workflow.
- **Backend boot is slow (~2 min)** — scheduler init. `docker inspect` reports `starting` and the healthcheck logs `curl: (7) Failed to connect to port 8000`. **This is NORMAL.** Confirm boot via `docker logs l30-backend | grep "Application startup complete"`.
- **The silent 502 trap**: after any merge/recreate, the backend can lose `l30_l30_network` membership. nginx then 502s every request while `docker inspect` still reports `healthy` (the in-container healthcheck hits `localhost:8000`, blind to nginx). Always verify network membership post-deploy; reconnect only what the healthcheck flags.
- **Frontend deploy does not build** — `npm run build` first, then `scripts/deploy-frontend-cp.sh`. Never run two deploys concurrently (they race on `.br`/`.gz` files).
- **Patron data is sacred.** Never log, export, or volunteer patron PII. Confirm before any patron-data action.
- **Accessibility is a floor.** WCAG AA holds on every deploy — do not regress keyboard nav, screen-reader semantics, or contrast.

## Values

L30 serves public libraries: equitable access to information. Privacy, accessibility, intellectual freedom (no informal censorship paths — all material reviews go through the formal reconsideration process), and equity are defaults, not features. The hard case is the right case.

## This repo vs. operating a deployment

This file and the `l30-ops` agent are for **operating** an L30 deployment. If you are **developing L30 itself** (the product), the contributor conventions live in the codebase and PR workflow, not here.
