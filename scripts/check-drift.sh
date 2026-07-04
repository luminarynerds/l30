#!/bin/bash
# Daily drift detection for L30. Runs check_drift.py --mode full,
# logs the report, and emails on errors (warnings are silent).
# Also runs preflight-alembic.sh (multi-head migration gate) and surfaces
# its failure into the same alert channel.
set -u
LOGFILE=/opt/l30/logs/drift-check.log
# Set DRIFT_ALERT_TO (e.g. in the cron environment) to receive email alerts.
# When unset, failures are still logged and reflected in the exit code.
ALERT_TO="${DRIFT_ALERT_TO:-}"
TS=$(date -u +%Y-%m-%dT%H:%M:%SZ)

# --- Alembic multi-head preflight ---
PREFLIGHT_OUT=$(bash /opt/l30/scripts/preflight-alembic.sh 2>&1)
PREFLIGHT_EXIT=$?
echo "--- $TS alembic-preflight exit=$PREFLIGHT_EXIT ---" >> $LOGFILE
echo "$PREFLIGHT_OUT" >> $LOGFILE
if [ $PREFLIGHT_EXIT -ne 0 ] && [ -n "$ALERT_TO" ]; then
  { echo "L30 alembic preflight failed at $TS:"; echo "$PREFLIGHT_OUT"; } \
    | mail -s "[L30] Alembic multi-head detected" $ALERT_TO 2>>$LOGFILE
  echo "  alembic alert sent to $ALERT_TO" >> $LOGFILE
fi

# --- Drift check ---
JSON_OUT=$(docker exec l30-backend python scripts/check_drift.py --mode full --json 2>/dev/null)
EXIT_CODE=$?
echo "--- $TS exit=$EXIT_CODE ---" >> $LOGFILE
echo "$JSON_OUT" | python3 -c 'import json,sys; d=json.load(sys.stdin); print(f"findings={d["total_findings"]} errors={d["total_errors"]}"); [print(" ", r["check"], len(r["findings"])) for r in d["results"]]' >> $LOGFILE 2>&1
if [ $EXIT_CODE -ne 0 ] && [ -n "$ALERT_TO" ]; then
  BODY=$(echo "$JSON_OUT" | python3 -c 'import json,sys; d=json.load(sys.stdin); errs=[f for r in d["results"] for f in r["findings"] if f.get("level")=="error"]; print(f"L30 drift check found {len(errs)} error(s) at $TS.\n"); [print(f"  - {e[\"msg\"]}") for e in errs]')
  echo "$BODY" | mail -s '[L30] Drift errors detected' $ALERT_TO 2>>$LOGFILE
  echo "  alert sent to $ALERT_TO" >> $LOGFILE
fi

# Exit nonzero if either check failed (cron alerting + visibility)
if [ $PREFLIGHT_EXIT -ne 0 ] || [ $EXIT_CODE -ne 0 ]; then
  exit 1
fi
exit 0
