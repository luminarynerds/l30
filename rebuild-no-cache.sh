#!/bin/bash
################################################################################
# Script to rebuild and restart LSC containers without cache
#
# NOTE: This script uses 'docker compose down' WITHOUT the -v flag,
# which means your database volume (and seeded data) will be preserved.
#
# If you need to reset the database completely, manually run:
#   docker compose down -v  # WARNING: Destroys all data!
#   docker compose up -d
#   python scripts/seed_comprehensive.py
################################################################################

echo "[*] Rebuilding LSC containers without cache..."
echo "[!] Note: Database volume will be preserved (no -v flag)"

# Change to LSC directory
cd /opt/lsc

# Stop all containers
echo "[.] Stopping containers..."
docker compose down

# Remove old images (optional - uncomment if needed)
# echo "[.] Removing old images..."
# docker compose down --rmi local

# Clear Docker build cache (optional - aggressive)
# echo "[.] Clearing Docker build cache..."
# docker builder prune -f

# Rebuild without cache
echo "[.] Building without cache..."
docker compose build --no-cache --pull

# Start containers
echo "[.] Starting containers..."
docker compose up -d

# Show status
echo "[+] Containers rebuilt and started!"
docker compose ps

# Follow logs (optional)
echo ""
echo "[.] Following logs (Ctrl+C to exit)..."
docker compose logs -f --tail=50