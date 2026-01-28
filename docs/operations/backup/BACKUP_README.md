# LSC Library Backup System

## Overview
Automated backup system for the LSC Library application, backing up the PostgreSQL database and configuration files daily.

## Backup Schedule
- **Frequency:** Daily at 2:00 AM UTC
- **Retention:** 7 days (older backups automatically deleted)
- **Location:** `/opt/lsc/backups/database/`
- **Log file:** `/var/log/lsc-backup.log`

## What Gets Backed Up
1. **PostgreSQL Database** - Complete dump of `lsc_library` database
2. **Configuration Files** - docker-compose, .env, nginx config

## Backup Files
- Database: `lsc_database_YYYYMMDD_HHMMSS.sql.gz`
- Config: `config_YYYYMMDD_HHMMSS.tar.gz`

## Manual Backup
To create a backup manually:
```bash
/opt/lsc/backup.sh
```

## Restore from Backup

### Restore Database
```bash
# 1. Find the backup you want to restore
ls -lh /opt/lsc/backups/database/

# 2. Stop the application
cd /opt/lsc
docker-compose -f docker-compose.prod.yml down

# 3. Restore the database
gunzip -c /opt/lsc/backups/database/lsc_database_YYYYMMDD_HHMMSS.sql.gz | \
  docker exec -i lsc-database psql -U lsc -d lsc_library

# 4. Restart the application
docker-compose -f docker-compose.prod.yml up -d
```

### Restore Configuration
```bash
# Extract config backup
tar -xzf /opt/lsc/backups/database/config_YYYYMMDD_HHMMSS.tar.gz -C /opt/lsc/

# Review changes before restarting containers
docker-compose -f docker-compose.prod.yml restart
```

## Monitoring
Check backup status:
```bash
# View recent backup log
tail -50 /var/log/lsc-backup.log

# Check backup sizes
ls -lh /opt/lsc/backups/database/

# Verify backup integrity
gunzip -t /opt/lsc/backups/database/lsc_database_*.sql.gz
```

## Troubleshooting

### Backup file too small
If database backup is < 1MB, something went wrong:
```bash
# Check if database container is running
docker ps | grep lsc-database

# Test manual backup
/opt/lsc/backup.sh

# Check backup log for errors
tail -100 /var/log/lsc-backup.log
```

### Disk space full
Backups automatically clean up files older than 7 days. If disk is still full:
```bash
# Check backup directory size
du -sh /opt/lsc/backups/

# Manually remove old backups if needed
find /opt/lsc/backups/database/ -name "*.sql.gz" -mtime +7 -delete
```

## Cron Configuration
Current cron job (runs as root):
```
0 2 * * * /opt/lsc/backup.sh >> /var/log/lsc-backup.log 2>&1
```

To modify:
```bash
crontab -e
```

## Security Notes
- Backup files contain sensitive data (user info, passwords, etc.)
- Keep `/opt/lsc/backups/` restricted to root only
- Consider encrypting backups if storing off-site
- .env file contains database credentials - protect it

## Off-site Backup (Recommended)
For disaster recovery, consider copying backups to another server:
```bash
# Example: Daily rsync to backup server
0 3 * * * rsync -az /opt/lsc/backups/ backup-server:/backups/lsc/
```

---
*Backup system updated: 2026-01-27*
