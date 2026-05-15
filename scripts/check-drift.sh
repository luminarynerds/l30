#!/bin/bash
# Daily drift detection for L30. Runs check_drift.py --mode full,
# logs the report, and emails on errors (warnings are silent).
set -u
LOGFILE=/opt/l30/logs/drift-check.log
ALERT_TO="${DRIFT_ALERT_TO:-sam@luminarynerds.com}"
TS=$(date -u +%Y-%m-%dT%H:%M:%SZ)
JSON_OUT=$(docker exec l30-backend python scripts/check_drift.py --mode full --json 2>/dev/null)
EXIT_CODE=$?
echo "--- $TS exit=$EXIT_CODE ---" >> $LOGFILE
echo "$JSON_OUT" | python3 -c 'import json,sys; d=json.load(sys.stdin); print(f"findings={d["total_findings"]} errors={d["total_errors"]}"); [print(" ", r["check"], len(r["findings"])) for r in d["results"]]' >> $LOGFILE 2>&1
if [ $EXIT_CODE -ne 0 ]; then
  BODY=$(echo "$JSON_OUT" | python3 -c 'import json,sys; d=json.load(sys.stdin); errs=[f for r in d["results"] for f in r["findings"] if f.get("level")=="error"]; print(f"L30 drift check found {len(errs)} error(s) at $TS.\n"); [print(f"  - {e[\"msg\"]}") for e in errs]')
  echo "$BODY" | mail -s '[L30] Drift errors detected' $ALERT_TO 2>>$LOGFILE
  echo "  alert sent to $ALERT_TO" >> $LOGFILE
fi
exit $EXIT_CODE
