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
# remove. The .br/.gz companions are excluded since the regen step below
# wipes and regenerates those unconditionally.
# Note: container runs busybox, so this avoids GNU-only find features.
if [ -d "$DIST/assets" ]; then
    (cd "$DIST/assets" && find . -type f | sed 's|^\./||' | sort) > /tmp/deploy-expected.txt
    docker cp /tmp/deploy-expected.txt "$CONTAINER:/tmp/deploy-expected.txt"
    docker exec "$CONTAINER" sh -ec '
        cd /usr/share/nginx/html/assets
        find . -type f ! -name "*.br" ! -name "*.gz" | sed "s|^\./||" | sort > /tmp/deploy-actual.txt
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

echo "Regenerating brotli/gzip pairs in $CONTAINER"
docker exec "$CONTAINER" sh -ec '
    HTML=/usr/share/nginx/html
    find "$HTML" \( -name "*.br" -o -name "*.gz" \) -delete
    apk add --no-cache --virtual .deploy-compress brotli >/dev/null
    find "$HTML" -type f \
        \( -name "*.js" -o -name "*.css" -o -name "*.json" -o -name "*.svg" -o -name "*.html" -o -name "*.ico" \) \
        -size +1024c -print0 | \
        xargs -0 -P 4 -I {} sh -c "brotli --best -k -- \"\$1\" && gzip -9 -k -- \"\$1\" 2>/dev/null || true" _ {}
    apk del .deploy-compress >/dev/null
'

echo "Reloading nginx in $CONTAINER"
docker exec "$CONTAINER" nginx -s reload

echo "Done."
