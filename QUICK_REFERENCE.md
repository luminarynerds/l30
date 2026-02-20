╔══════════════════════════════════════════════════════════════════════════════════════════════╗
║                                  LSC SEED DATA - QUICK REFERENCE                             ║
╚══════════════════════════════════════════════════════════════════════════════════════════════╝

DIAGNOSE THE SYSTEM
═══════════════════════════════════════════════════════════════════════════════════════════════

1. Check if database is running:
   docker ps | grep lsc-database

2. Run automated diagnostic:
   ./diagnose-seeds.sh

3. Check database connection:
   psql -h localhost -p 5434 -U lsc -d lsc_library -c "SELECT 1;"

4. Count seeded records:
   psql -h localhost -p 5434 -U lsc -d lsc_library -c \
     "SELECT COUNT(*) FROM library_system, region, branch;"


SET UP FROM SCRATCH
═══════════════════════════════════════════════════════════════════════════════════════════════

cd /home/user/lsc

# 1. Start database
docker compose up -d database
sleep 15  # Wait for health check

# 2. Apply migrations
cd backend
alembic upgrade head

# 3. Run seed script
python -m app.seeds.cli bootstrap

# 4. Verify
psql -h localhost -p 5434 -U lsc -d lsc_library \
  -c "SELECT COUNT(*) FROM library_system, region, branch;"


VERIFY SEEDED DATA
═══════════════════════════════════════════════════════════════════════════════════════════════

# Count all seeded records
psql -h localhost -p 5434 -U lsc -d lsc_library << 'EOF'
SELECT
  'library_system' as table_name, COUNT(*) FROM library_system
UNION ALL
SELECT 'region', COUNT(*) FROM region
UNION ALL
SELECT 'branch', COUNT(*) FROM branch
UNION ALL
SELECT 'system_settings', COUNT(*) FROM system_settings
UNION ALL
SELECT 'branch_settings', COUNT(*) FROM branch_settings
UNION ALL
SELECT 'branch_hours', COUNT(*) FROM branch_hours
ORDER BY table_name;
EOF

# Expected output:
# branch          | 4
# branch_hours    | 28
# branch_settings | 4
# library_system  | 1
# region          | 3
# system_settings | 1


VIEW SEEDED DATA
═══════════════════════════════════════════════════════════════════════════════════════════════

# Show library system details
psql -h localhost -p 5434 -U lsc -d lsc_library \
  -c "SELECT code, name, location FROM library_system;"

# List all regions
psql -h localhost -p 5434 -U lsc -d lsc_library \
  -c "SELECT id, name FROM region ORDER BY id;"

# List all branches
psql -h localhost -p 5434 -U lsc -d lsc_library \
  -c "SELECT code, name, address FROM branch ORDER BY code;"

# Show main branch hours
psql -h localhost -p 5434 -U lsc -d lsc_library \
  -c "SELECT day_of_week, opening_time, closing_time FROM branch_hours \
      WHERE branch_id = 1 ORDER BY day_of_week;"


TROUBLESHOOTING
═══════════════════════════════════════════════════════════════════════════════════════════════

Problem: Docker daemon not running
  Fix: Start Docker Desktop or: sudo systemctl start docker

Problem: Database container not running
  Fix: docker compose up -d database

Problem: Migrations not applied
  Fix: cd backend && alembic upgrade head

Problem: Seed script not run
  Fix: python -m app.seeds.cli bootstrap

Problem: Connection refused to database
  Fix: Check if container is healthy: docker compose ps database

Problem: "relation does not exist"
  Fix: Migrations not applied - run: alembic upgrade head

Problem: Seeded data shows 0 rows
  Fix: Run seed script: python -m app.seeds.cli bootstrap


SEED SCRIPT OPTIONS
═══════════════════════════════════════════════════════════════════════════════════════════════

# Preview without making changes
python -m app.seeds.cli bootstrap --dry-run

# Show detailed output
python -m app.seeds.cli bootstrap --verbose

# Preview with details
python -m app.seeds.cli bootstrap --dry-run --verbose

# Run for real (after previewing)
python -m app.seeds.cli bootstrap


KEY INFORMATION
═══════════════════════════════════════════════════════════════════════════════════════════════

Database Port:        5434
Database Name:        lsc_library
Database User:        lsc
Database Host:        localhost

Seeded System:        Little Schitt Creek Regional Library (code: LSCRL)
Regions:              3 (Main City, Northern Suburbs, Southern Region)
Branches:             4 (MAIN, NORTH1, NORTH2, SOUTH1)
System Settings:      1 (21-day loan period, $0.25/day fine, etc.)
Branch Settings:      4 (one per branch)
Branch Hours:         28+ (7 days × 4 branches)

Total Initial Rows:   ~40 across 6 tables


DOCUMENTATION
═══════════════════════════════════════════════════════════════════════════════════════════════

Quick Summary:        SEED_DATA_SUMMARY.md
Detailed Debug Guide: SEED_DATA_DEBUG_GUIDE.md
Seed Verification:    seed_verification_report.md
Automated Diagnostic: ./diagnose-seeds.sh


PRODUCTION CHECKLIST
═══════════════════════════════════════════════════════════════════════════════════════════════

Before deploying to production:

☐ Database is running and healthy
☐ All migrations are applied (alembic current shows "head")
☐ Seed script has run successfully
☐ Verified row counts match expected values
☐ No constraint violations exist
☐ psql can connect to database
☐ Application can connect to database
☐ Library system appears in admin panel
☐ Branches are visible in system
☐ No error logs in database or application

═══════════════════════════════════════════════════════════════════════════════════════════════
For complete help, see: SEED_DATA_DEBUG_GUIDE.md
═══════════════════════════════════════════════════════════════════════════════════════════════
