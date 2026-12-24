#!/bin/sh
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
#
# Guarded backend deploy: freshness -> build (outside lock) -> pytest gate
# (outside lock) -> lock -> re-check freshness -> snapshot rollback ->
# recreate + network/nginx (mutations under lock) -> release -> boot poll +
# health (read-only, outside lock).
set -eu
SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
. "$SCRIPT_DIR/lib/deploy-freshness.sh"
. "$SCRIPT_DIR/lib/deploy-lock.sh"
. "$SCRIPT_DIR/lib/load-guard.sh"
. "$SCRIPT_DIR/lib/deploy-rollback.sh"

TREE=/opt/l30
ALLOW_STALE=
DRY_RUN=
SKIP_TESTS=
ENV_FILE=/opt/l30/.env
CRITICAL_NET=l30_l30_network
UV=${UV:-/root/.local/bin/uv}
while [ $# -gt 0 ]; do
    case "$1" in
        --tree) TREE="$2"; shift 2 ;;
        --allow-stale) ALLOW_STALE="--allow-stale"; shift ;;
        --dry-run) DRY_RUN=1; shift ;;
        --skip-tests) SKIP_TESTS=1; shift ;;
        *) echo "usage: deploy-backend.sh [--tree DIR] [--allow-stale] [--dry-run] [--skip-tests]" >&2; exit 2 ;;
    esac
done
export DEPLOY_TREE="$TREE"
COMPOSE="docker compose -p l30 --env-file $ENV_FILE -f $TREE/docker-compose.yml --project-directory $TREE"

# 1. fail-fast freshness
assert_fresh "$TREE" "$ALLOW_STALE"

# 2. build OUTSIDE the lock (produces an image, not a working-tree artifact)
if [ -n "$DRY_RUN" ]; then
    echo "[dry-run] would: $COMPOSE build l30-backend"
else
    guard_build_load
    $COMPOSE build l30-backend
fi

# 2b. pytest gate, OUTSIDE the lock (mirrors the vitest gate in
# deploy-frontend.sh). Deploys happen from the VPS regardless of GitHub CI,
# so this is the last line between a red backend suite and prod. Serial run:
# pytest workers would collide on the shared l30_test DB (conftest hardcodes
# it); the flock serializes against other agents' test runs. --skip-tests is
# an emergency hatch only -- a skipped gate must be named in the PR/handoff.
if [ -n "$DRY_RUN" ]; then
    if [ -n "$SKIP_TESTS" ]; then
        echo "[dry-run] would: SKIP pytest gate (--skip-tests)"
    else
        echo "[dry-run] would: uv sync --frozen into $TREE/.gate-venv, then full pytest suite in $TREE/backend (l30_test, serial)"
    fi
elif [ -n "$SKIP_TESTS" ]; then
    echo "deploy-backend: WARNING -- pytest gate SKIPPED (--skip-tests)" >&2
else
    echo "deploy-backend: running backend pytest suite (gate; expect ~1-2h serial on this host)"
    # Read the DB password from the env file, NOT from the database
    # container's env. POSTGRES_PASSWORD is only consumed at initdb, so
    # after a password rotation the container keeps reporting the OLD
    # value indefinitely (the container is deliberately not recreated for
    # a rotation) and this gate fails every chunk on auth. .env is the
    # source of truth that the running backend itself is configured from.
    _PGPW=$(grep '^DB_PASSWORD=' "$ENV_FILE" | cut -d= -f2-)
    _RPW=$(docker exec l30-backend sh -c 'echo $REDIS_URL' | sed -E 's#redis://[^:]*:([^@]*)@.*#\1#')
    _ENC=$(python3 -c 'import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1],safe=""))' "$_RPW")
    # Redis host port moves with compose changes (was 6381, now 6379) --
    # derive it from the live container instead of hardcoding.
    _RPORT=$(docker port l30-redis 6379/tcp 2>/dev/null | head -1 | awk -F: '{print $NF}')
    _RPORT=${_RPORT:-6379}
    if [ -z "$_PGPW" ] || [ -z "$_ENC" ]; then
        echo "deploy-backend: could not derive test DB/redis creds; refusing to deploy ungated." >&2
        echo "Verify the suite another way, then use --skip-tests if genuinely necessary." >&2
        exit 1
    fi
    # Test with the package versions the image installs (backend/uv.lock), not
    # the long-lived host venv, which had drifted months behind the image when
    # the image pulled sentry-sdk 3.x that the gate never saw (2026-12-24).
    # The venv sits at the tree root, outside the backend/ build context, and
    # is not named .venv (worktrees symlink .venv to the shared host venv).
    # The rerank extra (torch) is left out, as it was in the host venv.
    GATE_VENV="$TREE/.gate-venv"
    if ! UV_PROJECT_ENVIRONMENT="$GATE_VENV" "$UV" sync --frozen --quiet \
            --project "$TREE/backend" --python 3.12; then
        echo "deploy-backend: could not build the gate venv from backend/uv.lock; refusing to deploy ungated." >&2
        exit 1
    fi
    # PYTHONPATH pins `app` to the tree under deploy (matters for --tree
    # worktree deploys); PII_ENCRYPTION_ENABLED=false lets a worktree without
    # .env import Settings. Chunked (not one big invocation): a single
    # whole-suite pytest run was confirmed (2026-07-09 re-baseline) to wedge
    # the host indefinitely on certain slow/heavy files (e.g. the ~140-case
    # off-button contract matrix) even with --timeout=120 on individual
    # tests -- the CHUNK, not any one test, blew past any reasonable
    # ceiling. run-pytest-chunked.sh bounds the damage to one chunk's
    # timeout instead of the whole gate.
    ( cd "$TREE/backend" && \
      flock -w 7200 /tmp/l30_test_db.lock \
      env PYTHONPATH="$TREE/backend" PII_ENCRYPTION_ENABLED=false \
          L30_PYTEST="$GATE_VENV/bin/pytest" \
          DATABASE_URL="postgresql+asyncpg://l30:${_PGPW}@127.0.0.1:5435/l30_library" \
          REDIS_URL="redis://:${_ENC}@127.0.0.1:${_RPORT}/1" \
          sh "$SCRIPT_DIR/lib/run-pytest-chunked.sh" \
    ) || {
        echo "deploy-backend: TEST SUITE FAILED -- refusing to deploy a red tree." >&2
        echo "Fix the failures; --skip-tests exists for genuine emergencies only." >&2
        exit 1
    }
fi

# 3. acquire lock for the cutover
acquire_deploy_lock 180
trap 'release_deploy_lock' EXIT

# 4. re-check freshness under the lock
assert_fresh "$TREE" "$ALLOW_STALE"

# 5. snapshot the single rollback tag, then recreate (MUTATIONS, under lock)
if [ -n "$DRY_RUN" ]; then
    echo "[dry-run] would: tag the image l30-backend is running as l30-l30-backend:rollback-prev"
    echo "[dry-run] would: $COMPOSE up -d --no-deps l30-backend"
    echo "[dry-run] would: ensure l30-backend on $CRITICAL_NET, ensure l30-nginx up"
else
    # snapshot what is LIVE (the container's image), not :latest -- step 2's build already moved :latest
    snapshot_rollback_image l30-backend l30-l30-backend || \
        echo "deploy-backend: WARNING -- rollback snapshot failed; l30-l30-backend:rollback-prev is stale" >&2
    $COMPOSE up -d --no-deps l30-backend
    # ensure the one network whose absence 502s the whole site
    if ! docker inspect l30-backend -f '{{range $k,$v := .NetworkSettings.Networks}}{{$k}} {{end}}' | grep -qw "$CRITICAL_NET"; then
        echo "deploy-backend: reattaching $CRITICAL_NET"
        docker network connect "$CRITICAL_NET" l30-backend || true
    fi
    # ensure site nginx is up (a partial recreate can leave it stopped)
    if ! docker ps --filter name=l30-nginx --filter status=running --format '{{.Names}}' | grep -qw l30-nginx; then
        echo "deploy-backend: bringing l30-nginx up"
        $COMPOSE up -d --no-deps nginx
    fi
fi

# 6. release lock BEFORE the slow read-only verification
release_deploy_lock
trap - EXIT

# 7. verification OUTSIDE the lock (read-only): boot poll + health
if [ -n "$DRY_RUN" ]; then
    echo "[dry-run] would: poll up to 180s for 'Application startup complete'"
    echo "[dry-run] would: bash $SCRIPT_DIR/post-deploy-healthcheck.sh"
    echo "[dry-run] would: curl https://l30.org/api/v1/health (expect 200)"
else
    echo "deploy-backend: waiting for backend startup (up to 180s)..."
    i=0; started=
    while [ "$i" -lt 36 ]; do
        if docker logs l30-backend --since 5m 2>&1 | grep -q "Application startup complete"; then
            echo "deploy-backend: startup complete"; started=1; break
        fi
        i=$((i + 1)); sleep 5
    done
    [ -n "$started" ] || echo "deploy-backend: WARNING -- 'Application startup complete' not seen after 180s; check 'docker logs l30-backend'" >&2
    bash "$SCRIPT_DIR/post-deploy-healthcheck.sh" || echo "deploy-backend: healthcheck reported issues; see above"
    code=$(curl -s -o /dev/null -w '%{http_code}' https://l30.org/api/v1/health || echo 000)
    echo "deploy-backend: https://l30.org/api/v1/health -> $code"
fi
echo "deploy-backend: done (tree=$TREE${DRY_RUN:+ [dry-run]})"

# Non-blocking: warn (never fail the deploy) if live host nginx vhosts have
# drifted from the copies tracked in nginx/host/. An unsaved /etc/nginx edit
# silently reverted l30.org Umami analytics on 2026-05-12; this surfaces it.
sh "$SCRIPT_DIR/../nginx/host/check-drift.sh" || echo ">> host nginx drift detected (non-blocking) -- reconcile nginx/host/ vs /etc/nginx; see above"
