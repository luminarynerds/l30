#!/bin/sh
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
#
# Guarded backend deploy: freshness -> build (outside lock) -> lock ->
# re-check freshness -> snapshot rollback -> recreate + network/nginx (mutations
# under lock) -> release -> boot poll + health (read-only, outside lock).
set -eu
SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
. "$SCRIPT_DIR/lib/deploy-freshness.sh"
. "$SCRIPT_DIR/lib/deploy-lock.sh"
. "$SCRIPT_DIR/lib/load-guard.sh"

TREE=/opt/l30
ALLOW_STALE=
DRY_RUN=
ENV_FILE=/opt/l30/.env
CRITICAL_NET=l30_l30_network
while [ $# -gt 0 ]; do
    case "$1" in
        --tree) TREE="$2"; shift 2 ;;
        --allow-stale) ALLOW_STALE="--allow-stale"; shift ;;
        --dry-run) DRY_RUN=1; shift ;;
        *) echo "usage: deploy-backend.sh [--tree DIR] [--allow-stale] [--dry-run]" >&2; exit 2 ;;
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

# 3. acquire lock for the cutover
acquire_deploy_lock 180
trap 'release_deploy_lock' EXIT

# 4. re-check freshness under the lock
assert_fresh "$TREE" "$ALLOW_STALE"

# 5. snapshot the single rollback tag, then recreate (MUTATIONS, under lock)
if [ -n "$DRY_RUN" ]; then
    echo "[dry-run] would: docker tag l30-l30-backend:latest l30-l30-backend:rollback-prev"
    echo "[dry-run] would: $COMPOSE up -d --no-deps l30-backend"
    echo "[dry-run] would: ensure l30-backend on $CRITICAL_NET, ensure l30-nginx up"
else
    docker tag l30-l30-backend:latest l30-l30-backend:rollback-prev 2>/dev/null || \
        echo "deploy-backend: no existing :latest to snapshot (first deploy?)"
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
    SITE_URL="${SITE_URL:-https://${DOMAIN:-localhost}}"
    code=$(curl -s -o /dev/null -w '%{http_code}' "$SITE_URL/api/v1/health" || echo 000)
    echo "deploy-backend: $SITE_URL/api/v1/health -> $code"
fi
echo "deploy-backend: done (tree=$TREE${DRY_RUN:+ [dry-run]})"

# Non-blocking: warn (never fail the deploy) if live host nginx vhosts have
# drifted from deployment-local copies. Deployments that keep their host
# nginx configs under nginx/host/ (untracked) get drift detection for free;
# an unsaved /etc/nginx edit can otherwise silently revert on next apply.
if [ -f "$SCRIPT_DIR/../nginx/host/check-drift.sh" ]; then
    sh "$SCRIPT_DIR/../nginx/host/check-drift.sh" || echo ">> host nginx drift detected (non-blocking) -- reconcile nginx/host/ vs /etc/nginx; see above"
fi
