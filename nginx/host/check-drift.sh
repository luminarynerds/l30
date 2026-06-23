#!/bin/sh
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
#
# Detect drift between the live host nginx vhosts on this box and the copies
# tracked in nginx/host/. Reads manifest.txt (one "live_path|repo_path" per
# line; blank lines and # comments ignored).
#
#   exit 0 = every tracked vhost matches its live file
#   exit 1 = drift, or a tracked/live file is missing
#
# Read-only. Safe to run from the deploy wrappers and from cron.
set -eu

HOST_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
REPO_ROOT=$(CDPATH= cd -- "$HOST_DIR/../.." && pwd)
MANIFEST="$HOST_DIR/manifest.txt"

[ -f "$MANIFEST" ] || { echo "check-drift: no manifest at $MANIFEST" >&2; exit 1; }

drift=0
while IFS='|' read -r live repo; do
    case "$live" in ''|\#*) continue ;; esac
    repo_abs="$REPO_ROOT/$repo"
    if [ ! -f "$live" ]; then
        echo "DRIFT: live vhost missing: $live"; drift=1; continue
    fi
    if [ ! -f "$repo_abs" ]; then
        echo "DRIFT: tracked copy missing: $repo"; drift=1; continue
    fi
    if ! diff -u "$repo_abs" "$live" >/dev/null 2>&1; then
        echo "DRIFT: $live differs from tracked $repo"
        diff -u "$repo_abs" "$live" || true
        drift=1
    fi
done < "$MANIFEST"

if [ "$drift" -eq 0 ]; then
    echo "check-drift: host nginx vhosts in sync with git"
else
    echo ""
    echo "check-drift: host nginx drift detected. Reconcile by EITHER:"
    echo "  - copy the live file back into nginx/host/ and commit (if the live edit is intended), OR"
    echo "  - apply the tracked copy:  sudo cp <repo> <live> && sudo nginx -t && sudo systemctl reload nginx"
fi
exit "$drift"
