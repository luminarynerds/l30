<!--
Title: Rollback and Git Procedures
Purpose: Emergency rollback and git procedures
Owner: Operations Team
Last-Reviewed: 2026-02-05
Status: current
Category: deployment
-->

# 🔄 Code Rollback and Git Procedures for LSC

## Proper Way to Clean Rebuild (Without Losing Data)

**NEVER use `-v` flag** with `docker-compose down` in production!

### ✅ Correct Procedure (Preserves Data)

```bash
# 1. Stop containers (keeps data in volumes)
docker-compose stop

# 2. Remove containers (but NOT volumes with -v)
docker-compose rm

# 3. Remove old images (forces rebuild)
docker rmi lsc-backend lsc-frontend lsc-nginx

# 4. Clean pip/npm caches
docker system prune -f

# 5. Make your code changes
# ... edit files ...

# 6. Rebuild images WITHOUT cache
docker-compose build --no-cache

# 7. Start fresh containers (with old data!)
docker-compose up -d
```

### ❌ Wrong Procedure (Loses Data - DON'T USE)

```bash
# This DELETES database and Redis data!
docker-compose down -v  # ❌ The -v flag removes volumes!

# Result: All your seeded data is gone!
```

---

## Git Rollback Procedures

### Scenario 1: Revert Last Commit (Keep History)

```bash
# View recent commits
git log --oneline -5

# Revert the last commit (creates a new "undo" commit)
git revert HEAD

# This is safe - keeps full history
git push origin main
```

### Scenario 2: Undo Uncommitted Changes

```bash
# Revert a single file
git checkout -- path/to/file.py

# Revert all uncommitted changes
git reset --hard HEAD

# Unstage staged changes
git reset HEAD path/to/file.py
```

### Scenario 3: Go Back to Previous Commit (Destructive)

```bash
# CAUTION: This rewrites history!
git log --oneline -10

# Hard reset to specific commit
git reset --hard abc1234  # Replace with commit hash

# Force push (only if repo is yours!)
git push origin main --force
```

### Scenario 4: Revert Specific Files to Previous Commit

```bash
# View file history
git log --oneline -- path/to/file.py

# Restore file from specific commit
git checkout abc1234 -- path/to/file.py

# Commit the restoration
git commit -m "Restore file.py from commit abc1234"
```

---

## Docker Image Caching Issues

### The Problem

When you edit source code and rebuild:

1. **Source file** on disk is updated ✅
2. **Docker layer cache** might still have old wheel file ❌
3. **Wheel is built** from source (or pulled from cache)
4. **Old code** gets installed into container 🔴

### The Solution

```bash
# Full clean rebuild:
docker system prune -f              # Clear all unused images/volumes
docker rmi image-name               # Remove specific image
docker-compose build --no-cache     # Rebuild without layer cache

# Or in one command:
docker system prune -f && docker rmi lsc-backend && docker-compose build --no-cache backend
```

### What is a Wheel?

A Python **wheel** (.whl file) is:
- **Pre-compiled binary package** for Python
- Like a JAR file for Java
- Contains all Python source code + metadata
- Cached during builds for speed
- Must be **rebuilt** when source code changes

---

## Database Backup & Restore

### Create Backup

```bash
# Backup current database
docker exec lsc-database pg_dump -U lsc -d lsc_library > backup.sql

# Backup compressed
docker exec lsc-database pg_dump -U lsc -d lsc_library | gzip > backup.sql.gz
```

### Restore from Backup

```bash
# Simple restore
docker exec -i lsc-database psql -U lsc -d lsc_library < backup.sql

# From compressed backup
gunzip < backup.sql.gz | docker exec -i lsc-database psql -U lsc -d lsc_library
```

### List Available Backups

```bash
ls -lh /opt/lsc/backups/
```

---

## Quick Reference

| Task | Command |
|------|---------|
| Safe rebuild | `docker-compose stop && docker-compose rm && docker-compose build --no-cache && docker-compose up -d` |
| View recent commits | `git log --oneline -10` |
| Undo last commit | `git revert HEAD` |
| Discard changes | `git reset --hard HEAD` |
| Backup database | `docker exec lsc-database pg_dump -U lsc -d lsc_library > backup.sql` |
| Restore database | `docker exec -i lsc-database psql -U lsc -d lsc_library < backup.sql` |
| Clean Docker | `docker system prune -f` |
| Rebuild backend | `docker rmi lsc-backend && docker-compose build --no-cache backend` |

---

## Important Rules

1. **NEVER** use `docker-compose down -v` on production
2. **ALWAYS** backup before major changes
3. **Git revert** is safer than `git reset --hard` for shared repos
4. **Always test** changes locally before pushing
5. **Keep daily backups** in `/opt/lsc/backups/`

---

## Emergency Recovery

If data was accidentally deleted:

```bash
# 1. Check for backups
ls -lh /opt/lsc/backups/

# 2. Restore most recent backup
docker exec -i lsc-database psql -U lsc -d lsc_library < /opt/lsc/backups/pre-restore-20260131-213639.sql

# 3. Verify data
docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT COUNT(*) FROM users;"
```

---

**Last Updated:** February 2, 2026
**Status:** PRODUCTION SAFE
