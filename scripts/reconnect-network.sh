#!/usr/bin/env bash
# Reconnect L30 service containers to the canonical l30_l30_network and reload nginx.
#
# Why this exists: L30 has two Docker networks both labeled l30_network
# (l30_network and the legacy l30_l30_network from a pre-2026-05-03 compose
# layout). When `docker compose up -d` recreates a container, it can land
# on the legacy network instead of l30_network, leaving nginx unable to
# resolve its upstream and every API/SPA request returning 502.
#
# Run this as a POST-DEPLOY step after any compose recreate (--force-recreate,
# --build, anything that destroys+recreates a container). Idempotent: safe to
# run repeatedly. Picks up only containers currently missing from l30_network.
#
# Usage:
#   /opt/l30/scripts/reconnect-network.sh
#
# See feedback_l30_compose_network.md in memory for full context.

set -euo pipefail

NET="l30_l30_network"
SERVICES=(l30-backend l30-frontend l30-nginx l30-database l30-redis)
# Containers that resolve `database` for app-layer work and must land on the
# l30_l30_network database IP (not metislib's `database` host on a co-tenant
# network). 2026-05-17 incident: l30-backend was on l30_l30_network AND
# metislib_default; Docker DNS resolved `database` to metislib's 172.21.0.2,
# pg_hba rejected the connection, site 502'd.
DNS_CHECK_SERVICES=(l30-backend l30-frontend l30-nginx)
reconnected=0

for c in "${SERVICES[@]}"; do
    if ! docker inspect "$c" >/dev/null 2>&1; then
        echo "skip: $c not running"
        continue
    fi
    on_net=$(docker inspect "$c" --format "{{range \$k, \$v := .NetworkSettings.Networks}}{{\$k}}{{println}}{{end}}" | grep -Fx "$NET" || true)
    if [[ -n "$on_net" ]]; then
        echo "ok:   $c already on $NET"
        continue
    fi
    short="${c#l30-}"
    # l30-database has an additional compose-declared alias ("l30-db")
    # that the legacy backend DATABASE_URL points at; preserve it on reconnect.
    extra_aliases=()
    if [[ "$c" == "l30-database" ]]; then
        extra_aliases=(--alias l30-db)
    fi
    echo "fix:  $c -> connecting to $NET with aliases [$short, $c${extra_aliases:+, l30-db}]"
    docker network connect --alias "$short" --alias "$c" "${extra_aliases[@]}" "$NET" "$c"
    reconnected=$((reconnected + 1))
done

if [[ "$reconnected" -gt 0 ]]; then
    echo "reload: $reconnected container(s) reconnected; reloading nginx"
    # Use exit code as source of truth. The previous `nginx -t 2>&1 | grep -q`
    # form race-failed under `set -o pipefail`: grep -q closes stdin on first
    # match, and nginx -t intermittently took SIGPIPE writing its second line,
    # making the pipeline return 141 even on valid config. Capture output for
    # diagnostics, then branch on the exit code directly.
    if nginx_test_output=$(docker exec l30-nginx nginx -t 2>&1); then
        docker exec l30-nginx nginx -s reload
        echo "nginx: reloaded"
    else
        echo "nginx: config test failed, NOT reloading" >&2
        echo "$nginx_test_output" >&2
        exit 1
    fi
else
    echo "done: nothing to reconnect"
fi

# --- Post-loop assertion ---------------------------------------------------
# Membership is necessary but not sufficient: a container can sit on
# l30_l30_network AND a co-tenant network (e.g. metislib_default) that also
# defines a `database` host. Docker DNS then picks the wrong subnet and the
# backend connects from the wrong IP (pg_hba rejection, 502s). This block
# verifies every L30 container is on l30_l30_network AND that app containers
# resolve `database` to l30-database's IP on l30_l30_network.

echo "assert: verifying l30_l30_network membership and database DNS"
fail=0

expected_db_ip=$(docker inspect l30-database \
    --format "{{(index .NetworkSettings.Networks \"$NET\").IPAddress}}" 2>/dev/null || true)
if [[ -z "$expected_db_ip" ]]; then
    echo "assert FAIL: cannot read l30-database IP on $NET" >&2
    exit 1
fi
echo "assert: expected database IP on $NET = $expected_db_ip"

for c in "${SERVICES[@]}"; do
    if ! docker inspect "$c" >/dev/null 2>&1; then
        continue
    fi
    if ! docker inspect "$c" --format "{{range \$k, \$v := .NetworkSettings.Networks}}{{\$k}}{{println}}{{end}}" \
            | grep -Fxq "$NET"; then
        echo "assert FAIL: $c is not on $NET" >&2
        fail=1
    fi
done

for c in "${DNS_CHECK_SERVICES[@]}"; do
    if ! docker inspect "$c" >/dev/null 2>&1; then
        continue
    fi
    resolved=$(docker exec "$c" getent hosts database 2>/dev/null | awk '{print $1}' | head -n1 || true)
    if [[ -z "$resolved" ]]; then
        echo "assert FAIL: $c could not resolve 'database'" >&2
        fail=1
        continue
    fi
    if [[ "$resolved" != "$expected_db_ip" ]]; then
        echo "assert FAIL: $c resolved 'database' to $resolved, expected $expected_db_ip ($NET)" >&2
        fail=1
        continue
    fi
    echo "assert: $c resolves database -> $resolved (ok)"
done

if [[ "$fail" -ne 0 ]]; then
    echo "assert: one or more L30 containers failed network/DNS assertion" >&2
    exit 1
fi
echo "assert: all L30 containers on $NET and resolving database correctly"
