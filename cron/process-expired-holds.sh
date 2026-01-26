#!/bin/bash
#
# process-expired-holds.sh
#
# Cron script to process expired holds in the library system.
# This script calls the API endpoint to expire holds that have passed
# their 7-day pickup window and advance the hold queue.
#
# Recommended crontab entry (run every hour):
#   0 * * * * /path/to/lsc/cron/process-expired-holds.sh >> /var/log/lsc/expired-holds.log 2>&1
#
# For more frequent processing (every 15 minutes):
#   */15 * * * * /path/to/lsc/cron/process-expired-holds.sh >> /var/log/lsc/expired-holds.log 2>&1

set -euo pipefail

# Configuration
API_BASE_URL="${LSC_API_URL:-http://localhost:8000}"
API_ENDPOINT="/api/v1/circulation/holds/process-expired"
SERVICE_TOKEN="${LSC_SERVICE_TOKEN:-}"

# Log with timestamp
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"
}

log "Starting expired holds processing..."

# Check if service token is configured
if [ -z "$SERVICE_TOKEN" ]; then
    log "ERROR: LSC_SERVICE_TOKEN environment variable not set"
    log "Please set a valid staff/admin JWT token for authentication"
    exit 1
fi

# Call the API endpoint
RESPONSE=$(curl -s -w "\n%{http_code}" \
    -X POST \
    -H "Authorization: Bearer ${SERVICE_TOKEN}" \
    -H "Content-Type: application/json" \
    "${API_BASE_URL}${API_ENDPOINT}" 2>&1) || {
    log "ERROR: Failed to connect to API at ${API_BASE_URL}"
    exit 1
}

# Extract HTTP status code (last line)
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | sed '$d')

# Check response
if [ "$HTTP_CODE" -eq 200 ]; then
    EXPIRED_COUNT=$(echo "$BODY" | grep -o '"expired_count":[0-9]*' | cut -d':' -f2 || echo "0")
    log "SUCCESS: Processed ${EXPIRED_COUNT} expired hold(s)"
elif [ "$HTTP_CODE" -eq 401 ] || [ "$HTTP_CODE" -eq 403 ]; then
    log "ERROR: Authentication failed (HTTP ${HTTP_CODE})"
    log "Response: $BODY"
    exit 1
else
    log "ERROR: API returned HTTP ${HTTP_CODE}"
    log "Response: $BODY"
    exit 1
fi

log "Expired holds processing complete"
