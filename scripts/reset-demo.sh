#!/bin/bash
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
# Reset demo data for a demo instance.
# Cron: 0 4 * * * /opt/l30/scripts/reset-demo.sh >> /var/log/l30-demo-reset.log 2>&1
set -e

cd /opt/l30

# Demo-instance guard: this script TRUNCATES EVERY TABLE, which is correct
# for a demo catalog and catastrophic data loss for a real library. It only
# runs when the operator has explicitly marked the install as a demo
# (touch /opt/l30/.demo_mode). Delete the marker at go-live.
if [ ! -f /opt/l30/.demo_mode ]; then
    echo "[$(date -Iseconds)] /opt/l30/.demo_mode not found; not a demo instance, refusing to reset"
    exit 0
fi

echo "[$(date -Iseconds)] Starting demo reset..."

# Truncate all public tables. Use the container's own POSTGRES_USER/POSTGRES_DB
# so the script works regardless of how the deployment named its database.
TRUNCATE_SQL=$(cat <<'SQL'
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP
    EXECUTE 'TRUNCATE TABLE ' || quote_ident(r.tablename) || ' CASCADE';
  END LOOP;
END $$;
SQL
)

docker compose -f docker-compose.dist.yml exec -T -e SQL="$TRUNCATE_SQL" database \
    sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "$SQL"'

# Reload demo seed
docker compose -f docker-compose.dist.yml exec -T database \
    sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f /app/demo/seed.sql'

echo "[$(date -Iseconds)] Demo reset complete."
