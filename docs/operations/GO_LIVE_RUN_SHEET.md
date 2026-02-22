# LSC Go-Live Readiness Run Sheet

Use this run sheet to prove production readiness before launch. It converts the longer operations docs into a strict go/no-go process with clear evidence.

## 0) Ownership and launch window

- Assign a **Release Lead** (runs commands and records results).
- Assign an **Ops Observer** (independent verifier).
- Assign a **Rollback Owner** (executes rollback if required).
- Freeze merges to `main` during validation window.

## 1) Pre-flight (T-24h)

### 1.1 Repository and branch state

```bash
git fetch origin
git checkout main
git pull --ff-only
git status --porcelain
```

**Pass criteria:** `git status --porcelain` returns no output.

### 1.2 Secrets and environment file validation

```bash
cp .env.example .env.production
# Fill values before continuing
rg -n "CHANGE_ME|TODO|FIXME" .env.production
chmod 600 .env.production
```

**Pass criteria:** no placeholder output and strict file permission applied.

### 1.3 Dependency and image build verification

```bash
docker compose build --no-cache
docker compose config >/tmp/lsc.compose.rendered.yaml
```

**Pass criteria:** compose renders successfully and all images build.

### 1.4 Migration and data safety rehearsal

```bash
# verify migrations are coherent
bash scripts/migrations/verify-migrations.sh

# create pre-launch backup
mkdir -p backups
docker exec lsc-database pg_dump -U "${DB_USER:-lsc}" "${DB_NAME:-lsc_library}" > backups/pre_go_live_$(date +%Y%m%d_%H%M%S).sql
```

**Pass criteria:** migration verification succeeds and a new backup snapshot exists.

## 2) Launch-candidate validation (T-2h)

### 2.1 Start stack and verify service state

```bash
docker compose up -d
docker compose ps
```

**Pass criteria:** `backend`, `frontend`, `nginx`, `database`, and `redis` are running/healthy.

### 2.2 Health checks

```bash
curl -fsS http://localhost:8000/health
curl -fsSI http://localhost:8080/
curl -fsSI http://localhost:8000/docs
```

**Pass criteria:** all commands return success status.

### 2.3 Automated gate script (required)

```bash
bash scripts/verification/go-live-gate.sh \
  --strict-log-scan \
  --json-report reports/go-live/gate-report.json
```

**Pass criteria:** script exits with code `0`, prints `GO-LIVE GATE: PASS`, and writes JSON evidence.

## 3) Critical-path smoke test (manual)

Run these with real launch credentials in a production-like environment:

1. Patron login and account page
2. Catalog search and item detail view
3. Checkout + return flow
4. Staff dashboard access and one operational action
5. Admin access to restricted route

**Pass criteria:** all five flows complete with no 5xx responses and no role leakage.

## 4) Observability and incident readiness

### 4.1 Logging and errors

- Confirm backend logs are flowing: `docker compose logs --tail=200 backend`
- Confirm error tracking integration is active (e.g., Sentry DSN configured).

### 4.2 Alerting

- Ensure alert rules for error spikes, latency, and service-down are enabled.
- Confirm on-call contact and escalation channel are active.

### 4.3 Synthetic checks

- Configure a periodic synthetic probe for:
  - `GET /health`
  - `GET /` (via nginx)
  - at least one authenticated critical endpoint
- Ensure probe failures alert on-call within SLA response window.

## 5) Post-launch stabilization window (T+0 to T+60m)

- Watch logs continuously for uncaught exceptions.
- Track error rate and latency every 5 minutes.
- Run one full patron and one full staff transaction again at T+30m.

**No-Go during stabilization:** If severe errors persist longer than 10 minutes, execute rollback.

## 6) Go/No-Go decision

Ship only if all are true:

- Automated gate script passed.
- Critical-path manual smoke checks passed.
- Monitoring and alerts confirmed active.
- Rollback backup captured and verified.
- Release Lead and Ops Observer both sign off.

If any item fails, declare **NO-GO**, remediate, and rerun from Section 2.

## 7) Evidence artifacts to archive

Archive these for every launch:

- `reports/go-live/gate-report.json`
- `docker compose ps` output snapshot
- last 200 lines of backend logs
- release SHA and tag
- signoff note from Release Lead + Ops Observer

## Related docs

- `docs/operations/PRODUCTION_CHECKLIST.md`
- `docs/operations/DEPLOYMENT.md`
- `docs/operations/RUNBOOKS.md`
- `docs/operations/monitoring/MONITORING.md`
