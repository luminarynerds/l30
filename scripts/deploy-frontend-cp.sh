#!/bin/sh
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
#
# Hot-deploy frontend/dist into the running l30-frontend container, then
# regenerate brotli/gzip pre-compressed pairs so `brotli_static`/`gzip_static`
# stop serving stale HTML referencing dead chunk hashes.
#
# Usage: scripts/deploy-frontend-cp.sh
#
# Assumes you already ran `npm run build` in frontend/.

set -eu

CONTAINER=l30-frontend
DIST=/opt/l30/frontend/dist
while [ $# -gt 0 ]; do
    case "$1" in
        --dist) DIST="$2"; shift 2 ;;
        *) echo "deploy-frontend-cp.sh: unknown arg '$1'" >&2; exit 2 ;;
    esac
done
HTML=/usr/share/nginx/html

if [ ! -d "$DIST" ]; then
    echo "No dist at $DIST -- run 'npm run build' first" >&2
    exit 1
fi

echo "Copying dist -> $CONTAINER:$HTML"
docker cp "$DIST/." "$CONTAINER:$HTML/"

echo "Pruning orphan chunks in $CONTAINER:$HTML/assets/"
# docker cp adds new files but doesn't remove ones no longer in $DIST. Without
# this step every prior build's hashed chunks accumulate forever in
# $HTML/assets/. Scoped to assets/ on purpose: top-level files (index.html,
# favicons, robots.txt, sw.js) are stable and named non-uniquely, and the
# Alpine image ships a baseline 50x.html at the top level that we must NOT
# remove. The .br/.gz companions ARE pruned here too: they ship from the Vite
# build (vite-plugin-compression2) and are copied in by `docker cp` above, so
# an orphan chunk's .br/.gz must be removed alongside the chunk itself. The
# fresh build's compressed pairs are in the expected list, so they're kept.
# Note: container runs busybox, so this avoids GNU-only find features.
if [ -d "$DIST/assets" ]; then
    (cd "$DIST/assets" && find . -type f | sed 's|^\./||' | sort) > /tmp/deploy-expected.txt
    docker cp /tmp/deploy-expected.txt "$CONTAINER:/tmp/deploy-expected.txt"
    docker exec "$CONTAINER" sh -ec '
        cd /usr/share/nginx/html/assets
        find . -type f | sed "s|^\./||" | sort > /tmp/deploy-actual.txt
        comm -23 /tmp/deploy-actual.txt /tmp/deploy-expected.txt > /tmp/deploy-orphans.txt
        n=$(wc -l < /tmp/deploy-orphans.txt)
        if [ "$n" -gt 0 ]; then
            echo "  removing $n orphan chunk(s) from assets/"
            tr "\n" "\0" < /tmp/deploy-orphans.txt | xargs -0 -r rm -f
        else
            echo "  no orphan chunks"
        fi
        rm -f /tmp/deploy-expected.txt /tmp/deploy-actual.txt /tmp/deploy-orphans.txt
    '
    rm -f /tmp/deploy-expected.txt
fi

# Brotli/gzip pairs are produced at BUILD time by vite-plugin-compression2
# (brotli q11 + gzip -9 for assets >1KB; see vite.config.ts) and copied into
# the container by the `docker cp` above. We deliberately do NOT regenerate
# them in-container: the frontend image has no brotli binary, so the old regen
# did `apk add brotli`, which depends on a reachable Alpine mirror. When the
# mirror was unreachable it wiped the build-time pairs (find ... -delete) and
# then failed to recreate them, leaving every chunk served uncompressed. The
# build output is complete and optimal, so trust it -- this is more reliable
# and removes per-deploy CPU. The freshness check below still guards against a
# stale served .br, and will WARN/exit if compression is missing entirely.
echo "Compression: serving build-time .br/.gz from dist (no in-container regen)"

echo "Reloading nginx in $CONTAINER"
docker exec "$CONTAINER" nginx -s reload

# Verify with Accept-Encoding: br -- plain curl gets the uncompressed file
# (which is usually fresh after docker cp) and lies. Real browsers always
# negotiate br, so if the .br on disk is stale we won't notice without
# explicitly asking for it. See feedback_l30_stale_compressed_index.md.
echo "Verifying brotli response against expected last-modified..."
EXPECTED=$(stat -c "%Y" "$DIST/index.html")
ACTUAL_LAST_MOD=$(curl -sI -H "Accept-Encoding: br" https://l30.org/ \
    | awk -F': ' 'tolower($1) == "last-modified" {print $2}' \
    | tr -d "\r")
ACTUAL_ENC=$(curl -sI -H "Accept-Encoding: br" https://l30.org/ \
    | awk -F': ' 'tolower($1) == "content-encoding" {print $2}' \
    | tr -d "\r")
EXPECTED_ISO=$(date -u -d "@$EXPECTED" +"%Y-%m-%dT%H:%M:%SZ")
ACTUAL_TS=$(date -u -d "$ACTUAL_LAST_MOD" +%s 2>/dev/null || echo 0)
if [ "$ACTUAL_ENC" != "br" ]; then
    echo "  WARN: brotli not negotiated (content-encoding=$ACTUAL_ENC); brotli_static may have failed silently" >&2
    exit 2
fi
DELTA=$(( EXPECTED - ACTUAL_TS ))
ABS_DELTA=${DELTA#-}
if [ "$ABS_DELTA" -gt 120 ]; then
    echo "  FAIL: served brotli is stale" >&2
    echo "    expected: $EXPECTED_ISO (dist/index.html mtime)" >&2
    echo "    actual:   $ACTUAL_LAST_MOD (Last-Modified header)" >&2
    echo "    delta:    ${DELTA}s -- stale .br/.gz still on disk somewhere" >&2
    exit 3
fi
echo "  OK: serving last-modified=$ACTUAL_LAST_MOD (delta ${DELTA}s within tolerance)"
echo "Done."

# Run the post-deploy infra healthcheck (network/DNS/nginx/chunks/brotli/logs).
# Non-fatal here: deploy already succeeded; surface issues for follow-up.
bash "$(dirname "$0")/post-deploy-healthcheck.sh" || echo "[deploy-frontend-cp] healthcheck reported issues; see above"
