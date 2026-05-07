#!/bin/bash
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
# Post-deployment gate checks. Fails fast on critical verification errors.
set -euo pipefail

SCRIPTS_DIR="/opt/l30/scripts"

echo "[post-deploy] Running backup restore verification..."
bash "$SCRIPTS_DIR/verify-backup-restore.sh"

echo "[post-deploy] Running seed data verification..."
docker exec lsc-backend python /app/scripts/verify_seed_data.py

echo "[post-deploy] Running backend health check..."
curl -sSf http://127.0.0.1:8801/health >/dev/null

echo "[post-deploy] PASS"
