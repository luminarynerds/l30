#!/bin/bash
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
#
# post-deploy-healthcheck.sh
#
# Catches the recurring L30 infra-glue failures that pass shallow checks but
# break prod: docker network drift, stale brotli/gzip referencing dead chunk
# hashes, baked-in nginx config staleness, database DNS not resolving inside
# app containers, and silent backend errors right after deploy.
#
# Complements (does not duplicate):
#   - scripts/reconnect-network.sh     (fixes drift; this script *detects* it)
#   - scripts/deploy-frontend-cp.sh    (publishes dist + brotli verify)
#   - scripts/post-deploy-check.sh     (backup/seed/8801 healthcheck)
#
# Usage:
#   bash scripts/post-deploy-healthcheck.sh
#
# Exit codes:
#   0  all checks passed
#   1  one or more checks failed (see stderr for which + remediation hint)

set -uo pipefail

NETWORK="l30_l30_network"
CONTAINERS=(l30-backend l30-frontend l30-nginx l30-database l30-redis)
APP_CONTAINERS=(l30-backend l30-frontend l30-nginx)
FAIL=0

red()   { printf '\033[31m%s\033[0m\n' "$*"; }
green() { printf '\033[32m%s\033[0m\n' "$*"; }
yellow(){ printf '\033[33m%s\033[0m\n' "$*"; }

fail() {
    red "  FAIL: $1" >&2
    [ -n "${2:-}" ] && yellow "    fix: $2" >&2
    FAIL=1
}

ok() { green "  OK: $1"; }

step() { printf '\n\033[1m[%s]\033[0m %s\n' "$1" "$2"; }

# ---------------------------------------------------------------------------
# 1. Network membership
# ---------------------------------------------------------------------------
step 1 "network membership ($NETWORK)"
NET_MEMBERS=$(docker network inspect "$NETWORK" \
    --format '{{range .Containers}}{{.Name}} {{end}}' 2>/dev/null || true)
if [ -z "$NET_MEMBERS" ]; then
    fail "network $NETWORK not found or empty" \
         "docker network create $NETWORK; bash scripts/reconnect-network.sh"
else
    for c in "${CONTAINERS[@]}"; do
        if echo " $NET_MEMBERS " | grep -q " $c "; then
            ok "$c on $NETWORK"
        else
            fail "$c NOT on $NETWORK" \
                 "bash scripts/reconnect-network.sh"
        fi
    done
fi

# ---------------------------------------------------------------------------
# 2. DNS: `database` resolves from each app container
# ---------------------------------------------------------------------------
step 2 "database DNS resolution from app containers"
CANONICAL_DB_IP=$(docker inspect l30-database \
    --format "{{.NetworkSettings.Networks.${NETWORK}.IPAddress}}" 2>/dev/null || true)
if [ -z "$CANONICAL_DB_IP" ]; then
    fail "could not read canonical IP of l30-database on $NETWORK" \
         "ensure l30-database is attached to $NETWORK"
else
    ok "canonical database IP = $CANONICAL_DB_IP"
    for c in "${APP_CONTAINERS[@]}"; do
        # getent is in glibc images; fall back to python which is in backend.
        RESOLVED=$(docker exec "$c" sh -c \
            'getent hosts database 2>/dev/null | awk "{print \$1; exit}" \
             || python3 -c "import socket; print(socket.gethostbyname(\"database\"))" 2>/dev/null \
             || node -e "require(\"dns\").lookup(\"database\",(e,a)=>console.log(a||\"\"))" 2>/dev/null' \
            2>/dev/null | tr -d '\r' | head -1)
        if [ "$RESOLVED" = "$CANONICAL_DB_IP" ]; then
            ok "$c resolves database -> $RESOLVED"
        elif [ -z "$RESOLVED" ]; then
            fail "$c cannot resolve 'database' DNS" \
                 "container not on $NETWORK or stale DNS cache; restart $c"
        else
            fail "$c resolves database -> $RESOLVED (expected $CANONICAL_DB_IP)" \
                 "stale alias; bash scripts/reconnect-network.sh"
        fi
    done
fi

# ---------------------------------------------------------------------------
# 2b. Redis: container running + DNS resolves from backend + authed PING
#
# 2026-07-04 incident: a neighboring compose op recreated l30-redis and left it
# in Created state (never started). Every login failed (token checks hit redis)
# while this script passed green three times: gate 1 only checks network
# *membership* (a Created container still counts), gate 2 only resolves the
# database hostname, and gate 3's /api/v1/health is liveness-only by design.
# ---------------------------------------------------------------------------
step "2b" "redis reachability (l30-redis)"

REDIS_STATE=$(docker inspect -f '{{.State.Status}}' l30-redis 2>/dev/null || true)
if [ "$REDIS_STATE" = "running" ]; then
    ok "l30-redis container state = running"
else
    fail "l30-redis container state = '${REDIS_STATE:-not found}' (expected running)" \
         "docker start l30-redis  # if it crash-loops, check AOF: docker logs --tail 50 l30-redis"
fi

REDIS_DNS=$(docker exec l30-backend sh -c \
    'getent hosts redis 2>/dev/null | awk "{print \$1; exit}"' 2>/dev/null | tr -d '\r')
if [ -n "$REDIS_DNS" ]; then
    ok "l30-backend resolves redis -> $REDIS_DNS"
else
    fail "l30-backend cannot resolve 'redis' DNS" \
         "l30-redis not on $NETWORK with the backend; bash scripts/reconnect-network.sh"
fi

if [ "$REDIS_STATE" = "running" ]; then
    # requirepass is set in prod: a bare `redis-cli ping` returns NOAUTH and
    # would false-fail on a healthy redis. Auth via REDISCLI_AUTH (env, not
    # argv) so the password never appears in a process list.
    ENV_FILE="${ENV_FILE:-/opt/l30/.env.prod}"
    REDIS_PASS=$(grep -m1 '^REDIS_PASSWORD=' "$ENV_FILE" 2>/dev/null | cut -d= -f2-)
    REDIS_PING=$(docker exec -e REDISCLI_AUTH="$REDIS_PASS" l30-redis \
        redis-cli --no-auth-warning ping 2>/dev/null | tr -d '\r')
    if [ "$REDIS_PING" = "PONG" ]; then
        ok "redis-cli ping -> PONG"
    else
        fail "redis-cli ping did not return PONG (got: '${REDIS_PING:-no response}')" \
             "docker logs --tail 100 l30-redis"
    fi
fi

# ---------------------------------------------------------------------------
# 3. Backend /api/v1/health (via in-network DNS)
# ---------------------------------------------------------------------------
step 3 "backend health endpoint"
HEALTH_CODE=$(docker exec l30-nginx sh -c \
    'wget -q -O /dev/null -S "http://l30-backend:8000/api/v1/health" 2>&1 \
     | awk "/HTTP\\//{print \$2; exit}"' 2>/dev/null || echo "")
if [ "$HEALTH_CODE" = "200" ]; then
    ok "http://l30-backend:8000/api/v1/health -> 200"
else
    fail "backend /api/v1/health did not return 200 (got: '${HEALTH_CODE:-no response}')" \
         "docker logs --tail 100 l30-backend"
fi

# ---------------------------------------------------------------------------
# 4. nginx config syntax
# ---------------------------------------------------------------------------
step 4 "nginx config syntax (l30-nginx)"
if docker exec l30-nginx nginx -t >/dev/null 2>&1; then
    ok "nginx -t passes"
else
    fail "nginx -t failed inside l30-nginx" \
         "docker exec l30-nginx nginx -t  # nginx config is image-baked, edit + docker cp + reload"
fi

# ---------------------------------------------------------------------------
# 5. Frontend chunk + .br + .gz coexistence
# ---------------------------------------------------------------------------
step 5 "frontend chunks have matching .br and .gz (stale-compressed-index trap)"
DIST_ROOT=$(docker exec l30-frontend sh -c \
    'for d in /usr/share/nginx/html /app/dist /opt/l30/frontend/dist; do
         [ -f "$d/index.html" ] && { echo "$d"; exit 0; }
     done' 2>/dev/null | tr -d '\r')

if [ -z "$DIST_ROOT" ]; then
    fail "could not locate index.html inside l30-frontend" \
         "verify frontend image build / dist publish"
else
    ok "dist root = $DIST_ROOT"
    # Extract top-level chunk references (src=, href=, modulepreload) from index.html.
    CHUNKS=$(docker exec l30-frontend sh -c "cat $DIST_ROOT/index.html" 2>/dev/null \
        | grep -oE '/assets/[A-Za-z0-9._-]+\.(js|css)' \
        | sort -u)
    if [ -z "$CHUNKS" ]; then
        fail "no /assets/*.{js,css} chunks referenced in index.html" \
             "check vite build output"
    else
        # Race guard: the upstream brotli regen in deploy-frontend-cp.sh runs
        # `xargs -P 4` for parallel compression. We've observed this check
        # firing before the last few .br/.gz writes are flushed (busybox xargs
        # + alpine overlayfs metadata propagation). Retry-with-backoff lets
        # genuine stragglers settle before we declare failure.
        # See feedback_l30_deploy_frontend_healthcheck_race.md.
        MISSING=0
        TOTAL=0
        FAILED_CHUNKS=""
        while IFS= read -r chunk; do
            TOTAL=$((TOTAL+1))
            check=$(docker exec l30-frontend sh -c \
                "[ -f $DIST_ROOT${chunk} ] || { echo MISSING:$DIST_ROOT${chunk}; exit 0; }
                 # vite-plugin-compression2 only emits .br/.gz for assets >1KB
                 # (vite.config.ts threshold); nginx serves smaller files plain.
                 [ \$(wc -c < $DIST_ROOT${chunk}) -le 1024 ] && exit 0
                 for ext in .br .gz; do
                     [ -f $DIST_ROOT${chunk}\$ext ] || echo MISSING:$DIST_ROOT${chunk}\$ext
                 done" 2>/dev/null)
            if [ -n "$check" ]; then
                FAILED_CHUNKS="${FAILED_CHUNKS}${chunk}"$'\n'
            fi
        done <<< "$CHUNKS"

        # Retry only the chunks that failed first pass, with exponential backoff.
        if [ -n "$FAILED_CHUNKS" ]; then
            for attempt in 1 2 3; do
                sleep_s=$((attempt * 2))
                yellow "  $(echo -n "$FAILED_CHUNKS" | grep -c .) chunk(s) missing sibling(s); retry $attempt/3 after ${sleep_s}s..."
                sleep "$sleep_s"
                STILL_FAILED=""
                while IFS= read -r chunk; do
                    [ -z "$chunk" ] && continue
                    check=$(docker exec l30-frontend sh -c \
                        "for ext in '' .br .gz; do
                             [ -f $DIST_ROOT${chunk}\$ext ] || echo MISSING:$DIST_ROOT${chunk}\$ext
                         done" 2>/dev/null)
                    if [ -n "$check" ]; then
                        STILL_FAILED="${STILL_FAILED}${chunk}"$'\n'
                    fi
                done <<< "$FAILED_CHUNKS"
                FAILED_CHUNKS="$STILL_FAILED"
                [ -z "$FAILED_CHUNKS" ] && break
            done
        fi

        # Anything still missing after retries is a real failure.
        if [ -n "$FAILED_CHUNKS" ]; then
            while IFS= read -r chunk; do
                [ -z "$chunk" ] && continue
                MISSING=$((MISSING+1))
                check=$(docker exec l30-frontend sh -c \
                    "for ext in '' .br .gz; do
                         [ -f $DIST_ROOT${chunk}\$ext ] || echo MISSING:$DIST_ROOT${chunk}\$ext
                     done" 2>/dev/null)
                while IFS= read -r line; do
                    fail "$line absent" \
                         "stale compressed sibling for ${chunk}; bash scripts/deploy-frontend-cp.sh (rm stale .br/.gz)"
                done <<< "$check"
            done <<< "$FAILED_CHUNKS"
        fi

        if [ "$MISSING" -eq 0 ]; then
            ok "all $TOTAL chunks have matching .br + .gz"
        fi
    fi

    # Also check index.html itself has fresh .br/.gz (the stale-index trap).
    for ext in .br .gz; do
        if docker exec l30-frontend sh -c "[ -f $DIST_ROOT/index.html$ext ]" 2>/dev/null; then
            HTML_MT=$(docker exec l30-frontend sh -c "stat -c %Y $DIST_ROOT/index.html" 2>/dev/null)
            CMP_MT=$(docker exec l30-frontend sh -c "stat -c %Y $DIST_ROOT/index.html$ext" 2>/dev/null)
            if [ -n "$HTML_MT" ] && [ -n "$CMP_MT" ] && [ "$CMP_MT" -lt "$HTML_MT" ]; then
                fail "index.html$ext is older than index.html (stale compressed index)" \
                     "docker exec l30-frontend rm $DIST_ROOT/index.html.br $DIST_ROOT/index.html.gz; re-run deploy-frontend-cp.sh"
            else
                ok "index.html$ext is fresh"
            fi
        else
            fail "index.html$ext missing (brotli/gzip serving will fall back)" \
                 "pre-compress at build (brotli -k -q 11 dist/index.html)"
        fi
    done
fi

# ---------------------------------------------------------------------------
# 6. Backend logs: no request.failed ERROR in last 60s
# ---------------------------------------------------------------------------
step 6 "backend logs (last 60s) for request.failed ERROR"
LOG_ERRORS=$(docker logs --since 60s l30-backend 2>&1 \
    | grep -E '(request\.failed|ERROR.*request\.failed)' || true)
if [ -z "$LOG_ERRORS" ]; then
    ok "no request.failed ERROR in last 60s"
else
    ERR_COUNT=$(echo "$LOG_ERRORS" | wc -l | tr -d ' ')
    fail "$ERR_COUNT request.failed ERROR line(s) in last 60s" \
         "docker logs --since 60s l30-backend | grep request.failed"
    echo "$LOG_ERRORS" | head -5 | sed 's/^/    > /' >&2
fi

# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------
echo
if [ "$FAIL" -eq 0 ]; then
    green "[post-deploy-healthcheck] PASS -- all checks green"
    exit 0
else
    red   "[post-deploy-healthcheck] FAIL -- see remediation hints above" >&2
    exit 1
fi
