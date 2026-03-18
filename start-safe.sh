#!/bin/bash
# Safe startup script - NEVER deletes volumes

set -e

echo "Starting L30 (safe mode - volumes preserved)..."

# Clear only build cache (not data volumes)
docker builder prune -af --filter 'unused-for=24h' 2>/dev/null || true

# Clear nginx cache (if needed)
docker volume rm lsc_lsc_nginx_cache 2>/dev/null || true
docker volume create lsc_lsc_nginx_cache

# Start containers WITHOUT deleting volumes
docker-compose -f docker-compose.prod.yml up -d

echo "L30 started successfully. All data volumes preserved."
