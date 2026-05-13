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
    echo "fix:  $c -> connecting to $NET with aliases [$short, $c]"
    docker network connect --alias "$short" --alias "$c" "$NET" "$c"
    reconnected=$((reconnected + 1))
done

if [[ "$reconnected" -gt 0 ]]; then
    echo "reload: $reconnected container(s) reconnected; reloading nginx"
    if docker exec l30-nginx nginx -t 2>&1 | grep -q "syntax is ok"; then
        docker exec l30-nginx nginx -s reload
        echo "nginx: reloaded"
    else
        echo "nginx: config test failed, NOT reloading" >&2
        exit 1
    fi
else
    echo "done: nothing to reconnect"
fi
