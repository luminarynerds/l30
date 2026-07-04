#!/bin/sh
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
#
# Guarded frontend deploy: freshness -> build (outside lock) -> lock ->
# re-check freshness -> cutover -> release.
set -eu
SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
. "$SCRIPT_DIR/lib/deploy-freshness.sh"
. "$SCRIPT_DIR/lib/deploy-lock.sh"
. "$SCRIPT_DIR/lib/load-guard.sh"

TREE=/opt/l30
ALLOW_STALE=
DRY_RUN=
SKIP_TESTS=
while [ $# -gt 0 ]; do
    case "$1" in
        --tree) TREE="$2"; shift 2 ;;
        --allow-stale) ALLOW_STALE="--allow-stale"; shift ;;
        --dry-run) DRY_RUN=1; shift ;;
        --skip-tests) SKIP_TESTS=1; shift ;;
        *) echo "usage: deploy-frontend.sh [--tree DIR] [--allow-stale] [--dry-run] [--skip-tests]" >&2; exit 2 ;;
    esac
done
export DEPLOY_TREE="$TREE"

# 1. fail-fast freshness (before the slow build)
assert_fresh "$TREE" "$ALLOW_STALE"

# 2. ensure node_modules (every fresh worktree needs this)
if [ ! -e "$TREE/frontend/node_modules" ]; then
    echo "deploy-frontend: linking node_modules -> /opt/l30/frontend/node_modules"
    ln -sfn /opt/l30/frontend/node_modules "$TREE/frontend/node_modules"
fi

# 3. build OUTSIDE the lock
if [ -n "$DRY_RUN" ]; then
    echo "[dry-run] would: rm -rf $TREE/frontend/dist && npm --prefix $TREE/frontend run build"
else
    guard_build_load
    rm -rf "$TREE/frontend/dist"
    npm --prefix "$TREE/frontend" run build
fi

# 3b. test gate, still OUTSIDE the lock. GitHub CI is billing-red, so this
# is the only thing standing between a red suite and prod (#1786 took 481
# rotten tests back to zero; this keeps it that way). --skip-tests is an
# emergency hatch only -- a skipped gate must be named in the PR/handoff.
if [ -n "$DRY_RUN" ]; then
    echo "[dry-run] would: vitest run --pool=forks --maxWorkers=1 (in $TREE/frontend)"
elif [ -n "$SKIP_TESTS" ]; then
    echo "deploy-frontend: WARNING -- test gate SKIPPED (--skip-tests)" >&2
else
    echo "deploy-frontend: running frontend test suite (gate; several minutes on this host)"
    # Single forked process: worker threads crash under full-suite load on
    # this 4-core host ("Worker exited unexpectedly"); sequential is slower
    # but stable, and deploys are not latency-critical here.
    # --retry=1: a handful of tests are order/timing-sensitive and wobble
    # once in a few full runs (each passes solo); real breakage fails twice.
    ( cd "$TREE/frontend" && ./node_modules/.bin/vitest run --pool=forks --maxWorkers=1 --retry=1 --silent ) || {
        echo "deploy-frontend: TEST SUITE FAILED -- refusing to deploy a red tree." >&2
        echo "Fix the failures; --skip-tests exists for genuine emergencies only." >&2
        exit 1
    }
fi

# 4. acquire lock for the cutover
acquire_deploy_lock 180
trap 'release_deploy_lock' EXIT

# 5. re-check freshness under the lock (origin/main may have advanced during build)
assert_fresh "$TREE" "$ALLOW_STALE"

# 6. cutover under lock
if [ -n "$DRY_RUN" ]; then
    echo "[dry-run] would: $SCRIPT_DIR/deploy-frontend-cp.sh --dist $TREE/frontend/dist"
else
    sh "$SCRIPT_DIR/deploy-frontend-cp.sh" --dist "$TREE/frontend/dist"
fi

release_deploy_lock
trap - EXIT
echo "deploy-frontend: done (tree=$TREE${DRY_RUN:+ [dry-run]})"

# Non-blocking: warn (never fail the deploy) if live host nginx vhosts have
# drifted from the copies tracked in nginx/host/. An unsaved /etc/nginx edit
# silently reverted l30.org Umami analytics on 2026-05-12; this surfaces it.
sh "$SCRIPT_DIR/../nginx/host/check-drift.sh" || echo ">> host nginx drift detected (non-blocking) -- reconcile nginx/host/ vs /etc/nginx; see above"
