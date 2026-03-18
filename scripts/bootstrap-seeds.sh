#!/bin/bash
# Bootstrap seeding script for L30 Database
# Runs on first database initialization to populate core data
# This script is called by docker-compose on container startup

set -e

echo "=========================================="
echo "L30 Library - Bootstrap Seeding"
echo "=========================================="

# Wait for database to be ready
echo "Waiting for database..."
sleep 10

# Run the master seeding script
echo "Running comprehensive seed scripts..."
cd /app
python scripts/run_all_seeds.py

echo ""
echo "=========================================="
echo "Bootstrap seeding complete!"
echo "=========================================="
