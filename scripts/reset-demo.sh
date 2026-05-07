#!/bin/bash
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
# Reset demo data for setup.l30.org
# Cron: 0 4 * * * /opt/l30/scripts/reset-demo.sh >> /var/log/l30-demo-reset.log 2>&1
set -e

cd /opt/l30

echo "[$(date -Iseconds)] Starting demo reset..."

# Truncate all public tables
docker compose -f docker-compose.dist.yml exec -T database psql -U l30 -d l30 -c "
DO \$\$
DECLARE r RECORD;
BEGIN
  FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP
    EXECUTE 'TRUNCATE TABLE ' || quote_ident(r.tablename) || ' CASCADE';
  END LOOP;
END \$\$;
"

# Reload demo seed
docker compose -f docker-compose.dist.yml exec -T database psql -U l30 -d l30 -f /app/demo/seed.sql

echo "[$(date -Iseconds)] Demo reset complete."
