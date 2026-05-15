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
