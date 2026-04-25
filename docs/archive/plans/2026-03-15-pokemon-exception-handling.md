# Pokemon Exception Handling Fix — Phase 1: Add Logging

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add proper logging to all silent `except Exception` and bare `except:` blocks in the backend. Phase 1 only adds logging — no exception type changes yet.

**Architecture:** Find every bare `except:` and `except Exception:` block that has `pass`, `continue`, or a bare `return` with no logging. Add `logger.warning()` or `logger.debug()` as appropriate. Ensure each file has `logger = logging.getLogger(__name__)` defined.

**Tech Stack:** Python 3.12, FastAPI, SQLAlchemy

**Severity tiers:**
- **Auth/security flows** → `logger.warning()` (security-relevant silent failures)
- **Job/task processing** → `logger.warning()` (operational visibility)
- **Health checks** → `logger.debug()` (expected transient failures, high frequency)
- **Cache operations** → `logger.debug()` (expected transient failures)
- **Metrics emission** → `logger.warning()` (should know when metrics are lost)

---

### Task 1: Fix `app/api/v1/auth.py` (4 silent handlers)

**Files:**
- Modify: `backend/app/api/v1/auth.py`

**Logger status:** Already defined at line 40: `logger = logging.getLogger(__name__)`

**Step 1: Fix line 63 — Redis cache get failure**

Change:
```python
    except Exception:
        return None
```
To:
```python
    except Exception:
        logger.debug("Redis known-device cache miss (error)", exc_info=True)
        return None
```

**Step 2: Fix line 81 — Redis cache set failure**

Change:
```python
    except Exception:
        pass  # Redis down — no-op, DB remains source of truth
```
To:
```python
    except Exception:
        logger.debug("Redis known-device cache write failed", exc_info=True)
```

**Step 3: Fix line 91 — Redis cache invalidation failure**

Change:
```python
    except Exception:
        pass
```
To:
```python
    except Exception:
        logger.debug("Redis known-device cache invalidation failed", exc_info=True)
```

**Step 4: Fix line 253 — Optional user auth swallowing all errors**

Change:
```python
    except Exception:
        return None
```
To:
```python
    except Exception:
        logger.warning("get_optional_user failed unexpectedly", exc_info=True)
        return None
```

**Step 5: Verify**

```bash
cd /opt/l30/backend && python -c "import app.api.v1.auth" 2>&1
```

**Step 6: Commit**

```bash
git add backend/app/api/v1/auth.py
git commit -m "fix: add logging to 4 silent exception handlers in auth.py"
```

---

### Task 2: Fix `app/services/job_executor.py` (2 under-logged handlers)

**Files:**
- Modify: `backend/app/services/job_executor.py`

**Logger status:** Already defined at line 42: `logger = get_logger(__name__)`

**Step 1: Fix line 407-409 — Overdue notification metrics failure**

Change:
```python
        except Exception:
            logger.debug("Failed to emit overdue notification metrics")
            pass
```
To:
```python
        except Exception:
            logger.warning("Failed to emit overdue notification metrics", exc_info=True)
```

**Step 2: Fix line 1558-1560 — Account transition metrics failure**

Change:
```python
        except Exception:
            logger.debug("Failed to emit account transition metrics")
            pass
```
To:
```python
        except Exception:
            logger.warning("Failed to emit account transition metrics", exc_info=True)
```

**Step 3: Verify**

```bash
cd /opt/l30/backend && python -c "import app.services.job_executor" 2>&1
```

**Step 4: Commit**

```bash
git add backend/app/services/job_executor.py
git commit -m "fix: upgrade metrics exception logging from debug to warning in job_executor.py"
```

---

### Task 3: Fix `app/api/v1/health.py` (6 silent handlers)

**Files:**
- Modify: `backend/app/api/v1/health.py`

**Logger status:** Already defined at line 27: `logger = get_logger(__name__)`

Health checks should use `logger.debug()` since they run frequently and transient failures are expected.

**Step 1: Fix line 57 — Pool info failure**

Change:
```python
    except Exception:
        pass
```
To:
```python
    except Exception:
        logger.debug("Could not retrieve connection pool info", exc_info=True)
```

**Step 2: Fix line 99 — Redis info failure**

Change:
```python
    except Exception:
        pass
```
To:
```python
    except Exception:
        logger.debug("Could not retrieve Redis info", exc_info=True)
```

**Step 3: Fix line 398 — DB version query failure**

Change:
```python
    except Exception:
        pass
```
To:
```python
    except Exception:
        logger.debug("Could not retrieve PostgreSQL version", exc_info=True)
```

**Step 4: Fix line 464 — Active connections query failure**

Change:
```python
    except Exception:
        pass
```
To:
```python
    except Exception:
        logger.debug("Could not retrieve active connection stats", exc_info=True)
```

**Step 5: Fix line 487 — Scheduler job listing failure**

Change:
```python
    except Exception:
        pass
```
To:
```python
    except Exception:
        logger.debug("Could not retrieve scheduler job info", exc_info=True)
```

**Step 6: Fix line 500 — WebSocket stats failure**

Change:
```python
    except Exception:
        pass
```
To:
```python
    except Exception:
        logger.debug("Could not retrieve WebSocket stats", exc_info=True)
```

**Step 7: Verify**

```bash
cd /opt/l30/backend && python -c "import app.api.v1.health" 2>&1
```

**Step 8: Commit**

```bash
git add backend/app/api/v1/health.py
git commit -m "fix: add debug logging to 6 silent exception handlers in health.py"
```

---

### Task 4: Bulk fix remaining files

After the priority files above, sweep the entire backend for remaining silent handlers.

**Step 1: Find all remaining silent handlers**

```bash
cd /opt/l30/backend
# Find bare except with pass
grep -rn "except:" app/ --include='*.py' -A1 | grep "pass\|continue\|return" | head -50

# Find except Exception with pass
grep -rn "except Exception" app/ --include='*.py' -A1 | grep "pass\|continue\|return" | head -50
```

**Step 2: For each file found, add appropriate logging**

Rules:
- If file has no logger, add `logger = logging.getLogger(__name__)` after imports
- Security/auth paths: `logger.warning(..., exc_info=True)`
- Data processing: `logger.warning(..., exc_info=True)`
- Health/cache/metrics: `logger.debug(..., exc_info=True)`
- Always include `exc_info=True` for stack traces
- Always include a descriptive message about WHAT failed
- Remove redundant `pass` after a logging statement

**Step 3: Verify all modified files import correctly**

```bash
cd /opt/l30/backend
python -c "
import importlib
import pkgutil
import app
for importer, modname, ispkg in pkgutil.walk_packages(app.__path__, prefix='app.'):
    try:
        importlib.import_module(modname)
    except Exception as e:
        print(f'FAIL: {modname}: {e}')
" 2>&1 | grep FAIL
```

**Step 4: Run existing tests**

```bash
cd /opt/l30/backend && python -m pytest tests/ -x -q --tb=short 2>&1 | tail -20
```

**Step 5: Commit**

```bash
git add -A
git commit -m "fix: add logging to all remaining silent exception handlers in backend"
```

---

### Task 5: Summary audit

**Step 1: Verify no silent handlers remain**

```bash
cd /opt/l30/backend

echo "=== Bare except with pass ==="
grep -rn "except:" app/ --include='*.py' -A1 | grep -B1 "pass$" | grep "except:" | wc -l

echo "=== except Exception with pass ==="
grep -rn "except Exception" app/ --include='*.py' -A1 | grep -B1 "pass$" | grep "except" | wc -l
```

Expected: 0 for both counts (or near-zero with justified exceptions).

**Step 2: Commit final**

```bash
git add -A
git commit -m "chore: verify no silent exception handlers remain"
```
