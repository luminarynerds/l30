# 🚨 Quick Troubleshooting Guide

## **When Something Breaks...**

### **Step 1: Check Backend Logs**
```bash
# Last 50 lines
docker logs lsc-backend --tail 50

# Follow logs in real-time
docker logs lsc-backend -f

# Search for errors
docker logs lsc-backend | grep -i error
```

---

### **Step 2: Identify the Pattern**

| Error Type | Look For | Common Cause |
|------------|----------|--------------|
| **500 Internal Error** | `Traceback`, `Exception` | Unhandled exception in code |
| **422 Validation Error** | `VALIDATION_ERROR` | Frontend sending wrong data format |
| **404 Not Found** | `404`, endpoint path | Route not registered or wrong URL |
| **401 Unauthorized** | `Could not validate credentials` | Token expired or invalid |
| **Redis errors** | `AUTH <password>`, `Connection refused` | Redis config mismatch |
| **SQL errors** | `asyncpg.exceptions`, `sqlalchemy.exc` | Database query problem |

---

### **Step 3: Common Fixes**

#### **Redis Issues**
```bash
# Check Redis is running
docker ps --filter "name=lsc-redis"

# Test Redis connection (no password)
docker exec lsc-redis redis-cli ping

# Check .env.prod Redis config
grep REDIS /opt/lsc/.env.prod

# Fix: Remove password if Redis has no auth
# Edit .env.prod: REDIS_URL=redis://redis:6379/0
```

#### **SQL/Database Issues**
```bash
# Check database is running
docker ps --filter "name=lsc-database"

# Check database connection
docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT 1"

# Common SQL patterns to avoid:
# ❌ func.count().with_for_update()  <- This breaks!
# ✅ select(Model.id).with_for_update() then count in Python
```

#### **Code Changes Not Appearing**
```bash
# Rebuild Docker image
docker-compose -f docker-compose.prod.yml build backend

# Restart with new image
docker stop lsc-backend && docker rm lsc-backend
docker run -d --name lsc-backend --network lsc_lsc_network \
  --restart unless-stopped --env-file /opt/lsc/.env.prod lsc-backend:latest

# Verify new code is loaded
docker exec lsc-backend cat /app/app/main.py | head -20
```

#### **Frontend Not Loading**
```bash
# Check all containers
docker ps

# Restart frontend
docker restart lsc-frontend

# Check nginx logs
docker logs lsc-nginx --tail 20

# Test frontend from server
curl -k https://littleschitt.com
```

---

### **Step 4: Test the Fix**

```bash
# Get fresh auth token
TOKEN=$(docker exec lsc-backend curl -s -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=admin@lsc.org&password=Admin123!" | python3 -c "import json, sys; print(json.load(sys.stdin)['access_token'])")

# Test an endpoint
docker exec lsc-backend curl -s -X GET "http://localhost:8000/api/v1/catalog/items?skip=0&limit=1" \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool
```

---

## **Quick Commands Reference**

### **Container Management**
```bash
# See all containers
docker ps

# Restart a service
docker restart lsc-backend

# View logs
docker logs lsc-backend --tail 50

# Get into container shell
docker exec -it lsc-backend bash
```

### **Database Queries**
```bash
# Connect to database
docker exec -it lsc-database psql -U lsc -d lsc_library

# Quick queries
docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT COUNT(*) FROM users"
docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT email, role FROM users LIMIT 5"
```

### **Code Checks**
```bash
# Find pattern in code
grep -rn "pattern" /opt/lsc/backend/app --include="*.py"

# Run anti-pattern scanner
python3 /tmp/find_sql_antipatterns.py

# Check file in container matches host
md5sum /opt/lsc/backend/app/main.py
docker exec lsc-backend md5sum /app/app/main.py
```

---

## **The Two Issues We Fixed**

### **Issue 1: Redis Authentication** ✅ FIXED
**Problem:** Backend configured with password, Redis had no password

**Fix:**
```bash
# Edit /opt/lsc/.env.prod
REDIS_URL=redis://redis:6379/0  # No password

# Restart backend
docker restart lsc-backend
```

**How to detect:** Logs show `AUTH <password> called without any password configured`

---

### **Issue 2: SQL FOR UPDATE with COUNT()** ✅ FIXED
**Problem:** PostgreSQL doesn't allow `FOR UPDATE` with aggregate functions

**Fix:**
```python
# Changed in /opt/lsc/backend/app/api/v1/circulation.py line 170

# OLD (broken):
result = await db.execute(
    select(func.count()).with_for_update()
)

# NEW (working):
result = await db.execute(
    select(Hold.id).with_for_update()
)
holds = result.scalars().all()
current_count = len(holds)
```

**How to detect:** Error message says `FOR UPDATE is not allowed with aggregate functions`

---

## **Prevention Checklist**

Before deploying changes:
- [ ] Run anti-pattern scanner: `python3 /tmp/find_sql_antipatterns.py`
- [ ] Check backend logs: `docker logs lsc-backend --tail 50`
- [ ] Verify containers running: `docker ps`
- [ ] Test in browser with real workflows
- [ ] Check .env.prod matches container configs

---

## **Resources**

- **Anti-patterns guide:** `/opt/lsc/COMMON_ANTIPATTERNS.md`
- **Anti-pattern scanner:** `/tmp/find_sql_antipatterns.py`
- **Tiger team reports:** `/opt/lsc/READ_ME_FIRST_TIGER_TEAM_REPORTS.md`
- **100% completion report:** `/opt/lsc/SYSTEM_100_PERCENT_COMPLETE.md`

---

**Last Updated:** January 27, 2026 (after fixing Redis + FOR UPDATE issues)
