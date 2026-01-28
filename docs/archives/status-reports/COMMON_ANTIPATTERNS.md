# Common Code Anti-Patterns to Watch For

## **Database/SQL Patterns**

### 🔴 HIGH RISK

1. **Aggregate Functions with FOR UPDATE**
   ```python
   # ❌ WRONG - PostgreSQL doesn't allow this
   select(func.count()).with_for_update()

   # ✅ CORRECT - Select rows first, then count in Python
   result = select(Model.id).with_for_update()
   count = len(result.scalars().all())
   ```

2. **GROUP BY with FOR UPDATE**
   ```python
   # ❌ WRONG
   select(Model.status, func.count()).group_by(Model.status).with_for_update()

   # ✅ CORRECT - Don't use FOR UPDATE with aggregates
   select(Model.status, func.count()).group_by(Model.status)
   ```

3. **N+1 Query Problem**
   ```python
   # ❌ WRONG - Makes 100+ queries
   for user in users:
       checkouts = await db.execute(select(Checkout).where(Checkout.user_id == user.id))

   # ✅ CORRECT - Single query with join
   users_with_checkouts = await db.execute(
       select(User).options(selectinload(User.checkouts))
   )
   ```

---

## **Redis/Cache Patterns**

### 🟠 MEDIUM RISK

4. **Redis Operations Without Error Handling**
   ```python
   # ❌ RISKY - Redis might be down
   cache_value = redis.get(key)

   # ✅ CORRECT - Handle Redis failures gracefully
   try:
       cache_value = redis.get(key)
   except Exception:
       logger.warning("Redis unavailable, proceeding without cache")
       cache_value = None
   ```

5. **Wrong Redis URL Format**
   ```python
   # ❌ WRONG - Password when Redis has no auth
   REDIS_URL = "redis://:password@redis:6379"

   # ✅ CORRECT - No password for internal Docker network
   REDIS_URL = "redis://redis:6379/0"
   ```

---

## **Async/Concurrency Patterns**

### 🟡 MEDIUM RISK

6. **Blocking Sleep in Async Function**
   ```python
   # ❌ WRONG - Blocks entire event loop
   async def my_function():
       time.sleep(5)

   # ✅ CORRECT - Non-blocking async sleep
   async def my_function():
       await asyncio.sleep(5)
   ```

7. **Synchronous Database Calls in Async Functions**
   ```python
   # ❌ WRONG
   async def get_user(db):
       user = db.query(User).first()  # Synchronous!

   # ✅ CORRECT
   async def get_user(db):
       result = await db.execute(select(User))
       user = result.scalar_one_or_none()
   ```

---

## **Security Patterns**

### 🔴 CRITICAL RISK

8. **Hardcoded Secrets**
   ```python
   # ❌ WRONG - Never commit secrets
   SECRET_KEY = "my-secret-key-12345"

   # ✅ CORRECT - Use environment variables
   SECRET_KEY = os.getenv("SECRET_KEY")
   ```

9. **SQL Injection (rare with ORM but possible)**
   ```python
   # ❌ WRONG - Raw SQL with string formatting
   db.execute(f"SELECT * FROM users WHERE email = '{email}'")

   # ✅ CORRECT - Use parameterized queries
   db.execute(text("SELECT * FROM users WHERE email = :email"), {"email": email})
   ```

10. **Missing Authentication**
    ```python
    # ❌ WRONG - No auth check
    @router.delete("/admin/delete-all")
    async def delete_everything():
        ...

    # ✅ CORRECT - Require auth and role check
    @router.delete("/admin/delete-all")
    async def delete_everything(
        current_user: User = Depends(require_admin_role)
    ):
        ...
    ```

---

## **Configuration Patterns**

### 🟡 MEDIUM RISK

11. **Environment/Container Mismatch**
    ```bash
    # ❌ WRONG - .env.prod has password, Redis container doesn't
    REDIS_URL=redis://:password@redis:6379

    # ✅ CORRECT - Match container configuration
    REDIS_URL=redis://redis:6379/0
    ```

12. **Docker Volume Not Mounted**
    ```yaml
    # ❌ WRONG - Code changes don't appear in container
    backend:
      image: lsc-backend:latest
      # No volumes!

    # ✅ CORRECT (development) - Mount code
    backend:
      image: lsc-backend:latest
      volumes:
        - ./backend:/app

    # ✅ CORRECT (production) - Rebuild image
    docker-compose build backend
    docker-compose up -d backend
    ```

---

## **API/HTTP Patterns**

### 🟢 LOW RISK (but good to fix)

13. **Missing Error Messages**
    ```python
    # ❌ POOR UX
    raise HTTPException(status_code=400)

    # ✅ GOOD UX
    raise HTTPException(
        status_code=400,
        detail="You have reached your hold limit (5). Cancel a hold to place a new one."
    )
    ```

14. **Returning Internal Errors**
    ```python
    # ❌ WRONG - Leaks implementation details
    except Exception as e:
        return {"error": str(e)}

    # ✅ CORRECT - Generic error to user, log details internally
    except Exception as e:
        logger.error(f"Internal error: {e}", exc_info=True)
        return {"error": "An unexpected error occurred"}
    ```

---

## **How to Check Your Code**

### **Quick Checks**
```bash
# 1. Find dangerous SQL patterns
python3 /tmp/find_sql_antipatterns.py

# 2. Check for hardcoded secrets
grep -rni "password\|secret\|key" /opt/lsc/backend --include="*.py" | grep "=" | grep -v "settings\|config\|getenv"

# 3. Find synchronous operations in async functions
grep -rn "time.sleep" /opt/lsc/backend --include="*.py"

# 4. Check Redis operations
grep -rn "redis\." /opt/lsc/backend --include="*.py"
```

### **Before Deploying**
1. Run anti-pattern scanner
2. Check backend logs for errors
3. Test critical workflows in browser
4. Verify environment variables match containers

---

## **When You See an Error**

1. **Check backend logs:**
   ```bash
   docker logs lsc-backend --tail 50
   ```

2. **Look for the pattern:**
   - SQL error? Check for aggregate + FOR UPDATE
   - Redis error? Check authentication config
   - 500 error? Check for unhandled exceptions

3. **Search for similar code:**
   ```bash
   grep -rn "pattern_from_error" /opt/lsc/backend
   ```

---

**Generated:** January 27, 2026
**Last Updated:** After Redis + FOR UPDATE fixes
