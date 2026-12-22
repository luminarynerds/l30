#!/bin/bash
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
# roll_demo_dates.sh - Keeps demo data fresh by rolling expired dates forward
# Runs weekly via cron. The SQL lives in roll_demo_dates.sql beside this file
# and runs in a single transaction: either every table rolls or none does.

set -euo pipefail

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
SQL_FILE="$SCRIPT_DIR/roll_demo_dates.sql"
CONTAINER="l30-database"
DB_USER="l30"
DB_NAME="l30_library"
LOG_FILE="/opt/l30/logs/roll_demo_dates.log"

# Demo-instance guard: this script resurrects past events forever, which is
# correct for a demo catalog and data corruption for a real library. It only
# runs when the operator has explicitly marked the install as a demo
# (touch /opt/l30/.demo_mode). Delete the marker at go-live.
DEMO_MARKER="/opt/l30/.demo_mode"
mkdir -p "$(dirname "$LOG_FILE")"
if [ ! -f "$DEMO_MARKER" ]; then
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $DEMO_MARKER not found; not a demo instance, refusing to roll dates" >> "$LOG_FILE"
    exit 0
fi

log() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1" >> "$LOG_FILE"
}

log "Starting demo date roll-forward"
if OUT=$(docker exec -i "$CONTAINER" psql -X -v ON_ERROR_STOP=1 --single-transaction \
        -U "$DB_USER" -d "$DB_NAME" -f - < "$SQL_FILE" 2>&1); then
    ROWS=$(printf '%s\n' "$OUT" | awk '/^(UPDATE|INSERT)/ { n += $NF } END { print n + 0 }')
    log "Done. Rows changed: $ROWS"
else
    log "FAILED, nothing changed: $(printf '%s' "$OUT" | tr '\n' ' ')"
    exit 1
fi
