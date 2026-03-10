# Database Backups

## Latest Backup
**File:** `lsc_library_backup_20260206_041416.dump`  
**Date:** February 6, 2026 04:14:16 UTC  
**Size:** 2.0 MB  
**Format:** PostgreSQL Custom Format (compressed with gzip)  
**Database Version:** PostgreSQL 16.11  

## What's Included

This backup contains the complete Little Schitt Creek Library database including:

### Core Data (85+ records enriched on 2026-02-06)
- **27 event registrations** - Across 14 events (book clubs, tech help, story time, etc.)
- **8 shift swap listings** - Staff shift exchanges with varied statuses
- **8 makerspace reservations** - Projects: Arduino, LED displays, soldering
- **4 teen volunteers** - Active volunteers with service hours (Bronze/Silver/Gold)
- **8 fines** - Overdue, lost items, damaged items ($1.50 - $25.00)
- **10 patron notes** - Staff communication tools with priorities
- **8 focus time blocks** - Staff productivity time management
- **12 indie ebook borrows** - Active borrows with reviews and ratings

### Complete Schema (553 tables)
- All database tables, indexes, constraints
- All enum types
- All sequences
- All functions and triggers
- User accounts (28 users)
- Events (14 events)
- Catalog items, collections, reading programs
- Staff scheduling, board meetings, branches
- And much more...

## How to Restore

### Full Database Restore
```bash
# Drop and recreate database (WARNING: destructive)
docker exec lsc-database dropdb -U postgres lsc_library
docker exec lsc-database createdb -U postgres lsc_library

# Restore from backup
docker cp /opt/lsc/backups/lsc_library_backup_20260206_041416.dump lsc-database:/tmp/
docker exec lsc-database pg_restore -U postgres -d lsc_library -v /tmp/lsc_library_backup_20260206_041416.dump
```

### Partial Restore (specific tables)
```bash
# List all tables in backup
docker exec lsc-database pg_restore --list /tmp/lsc_library_backup_20260206_041416.dump

# Restore only specific tables
docker exec lsc-database pg_restore -U postgres -d lsc_library -t event_registrations -t fines /tmp/lsc_library_backup_20260206_041416.dump
```

### Restore on Different Server
```bash
# Copy backup file to new server
scp /opt/lsc/backups/lsc_library_backup_20260206_041416.dump user@newserver:/path/to/backup/

# On new server, restore
pg_restore -U postgres -d lsc_library -v /path/to/backup/lsc_library_backup_20260206_041416.dump
```

## Backup Contents Summary

**Total TOC Entries:** 5,096  
**Compression:** gzip  
**Dump Version:** 1.15-0  
**Integer Size:** 4 bytes  
**Offset Size:** 8 bytes  

## Previous Backups

- `lsc_library_20260127_112832.sql.gz` - 46K - Pre-enrichment (Jan 27)
- `pre-migration-20260127.sql` - 301K - Before migration
- `pre-migration-recovery-20260204-120525.sql` - 1.5M - Recovery point

## Notes

- Backup format is PostgreSQL Custom Format (most flexible)
- Supports parallel restore for large databases
- Includes all data, schema, and database objects
- Compatible with PostgreSQL 16.x and later
- Compressed with gzip for efficient storage

---
Generated: 2026-02-06 04:14:16 UTC
