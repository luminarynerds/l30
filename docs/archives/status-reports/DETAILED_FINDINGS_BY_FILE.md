# LSC Library System - Detailed Findings by File

## Critical Issues by File

### /opt/lsc/backend/app/api/v1/z3950_cataloging.py

**Issue:** Error details leaking to API responses

**Line 94-96:**
```python
except Exception as e:
    raise HTTPException(
        status_code=500,
        detail=f"Z39.50 search failed: {str(e)}",  # CRITICAL: Exposes internal error
    )
```

**Line 157-159:**
```python
except Exception as e:
    raise HTTPException(
        status_code=400,
        detail=f"Failed to retrieve record: {str(e)}"  # CRITICAL: Exception details exposed
    )
```

**Severity:** CRITICAL
**Type:** Information Disclosure
**Fix:** Replace with generic message and log full error internally
```python
except Exception as e:
    logger.error(f"Z39.50 search failed: {e}", exc_info=True)
    raise HTTPException(
        status_code=500,
        detail="Failed to search external catalog. Please try again later."
    )
```

---

### /opt/lsc/backend/app/api/v1/auth.py

**Issue 1:** Error details in validation failure

**Line 194-196:**
```python
try:
    validate_password(user_in.password)
except PasswordValidationError as e:
    raise HTTPException(status_code=400, detail=str(e))  # CRITICAL: Validation error details
```

**Severity:** CRITICAL
**Type:** Information Disclosure
**Fix:**
```python
except PasswordValidationError as e:
    logger.warning(f"Password validation failed during registration: {e}")
    raise HTTPException(
        status_code=400,
        detail="Password does not meet security requirements. Use 8+ characters with uppercase, lowercase, number, and symbol."
    )
```

**Issue 2:** PII Logging - Email addresses

**Line 223:**
```python
except Exception as e:
    logger.warning(f"Failed to send verification email to {user.email}: {e}")  # CRITICAL: PII logged
```

**Line 518:**
```python
except Exception as e:
    logger.warning(f"Failed to send password reset email to {user.email}: {e}")  # CRITICAL: PII logged
```

**Line 706:**
```python
except Exception as e:
    logger.warning(f"Failed to resend verification email to {user.email}: {e}")  # CRITICAL: PII logged
```

**Severity:** CRITICAL
**Type:** Privacy Violation / GDPR/CCPA Risk
**Fix:**
```python
except Exception as e:
    logger.warning(f"Failed to send verification email to user_id={user.id}: {e}")
```

**Issue 3:** Error details in password reset

**Line 588, 792:**
```python
raise HTTPException(status_code=400, detail=str(e))  # CRITICAL: Exception details exposed
```

**Severity:** CRITICAL
**Type:** Information Disclosure
**Fix:** Use generic error messages

---

### /opt/lsc/backend/app/api/v1/health.py

**Issue:** Infrastructure details exposed in health check

**Lines 95-100:**
```python
except Exception as e:
    logger.error(f"Database health check failed: {e}")
    health_status["checks"]["database"] = {
        "status": "unhealthy",
        "error": str(e)  # CRITICAL: Database error details exposed
    }
```

**Example Response:**
```json
{
  "status": "unhealthy",
  "checks": {
    "database": {
      "status": "unhealthy",
      "error": "could not translate host name \"database\" to address: Temporary failure in name resolution"
    }
  }
}
```

**Lines 119-125:**
```python
except Exception as e:
    logger.error(f"Redis health check failed: {e}")
    health_status["checks"]["redis"] = {
        "status": "unhealthy",
        "error": str(e)  # CRITICAL: Redis service exposed
    }
```

**Lines 173-181:**
```python
except Exception as e:
    logger.error(f"Cache health check failed: {e}")
    response["cache"] = {
        "status": "unhealthy",
        "error": str(e)  # CRITICAL: Cache internals exposed
    }
```

**Severity:** CRITICAL
**Type:** Information Disclosure
**Fix:**
```python
except Exception as e:
    logger.error(f"Database health check failed: {e}", exc_info=True)
    health_status["checks"]["database"] = {
        "status": "unhealthy"
        # Do NOT include error details
    }
```

---

### /opt/lsc/backend/app/api/v1/acquisition_selection.py

**Issue:** Error details leaking

**Line 198:**
```python
status_code=500, detail=f"Failed to convert to purchase order: {str(e)}"  # CRITICAL
```

**Severity:** CRITICAL
**Type:** Information Disclosure
**Fix:** Use generic message

---

### /opt/lsc/backend/app/api/v1/ai_tools.py

**Issue:** Error details in chat response

**Line 351:**
```python
return ChatResponse(success=False, tool_id=tool_id, error=f"Error: {str(e)}")  # CRITICAL
```

**Severity:** CRITICAL
**Type:** Information Disclosure
**Fix:**
```python
logger.error(f"AI tool chat failed for tool {tool_id}: {e}", exc_info=True)
return ChatResponse(success=False, tool_id=tool_id, error="Failed to process request. Please try again.")
```

---

### /opt/lsc/backend/app/api/v1/privacy.py

**Issue:** Error details leaking

**Line 124:**
```python
raise HTTPException(status_code=400, detail=str(e))  # CRITICAL
```

**Severity:** CRITICAL
**Type:** Information Disclosure
**Fix:** Use generic message

---

### /opt/lsc/backend/app/api/v1/acquisition_po.py

**Issue:** PII Logging - Email addresses

**Line 457:**
```python
logger.error(f"Failed to notify director {email}: {result}")  # CRITICAL: Email logged
```

**Line 881:**
```python
logger.error(f"Failed to email PO {po.po_number} to vendor: {e}")  # Could contain email in error
```

**Severity:** CRITICAL
**Type:** Privacy Violation
**Fix:**
```python
# Use user/entity IDs instead of email addresses
logger.error(f"Failed to notify director (user_id={director_id}): {result}")
```

---

### /opt/lsc/backend/app/services/learning_path_service.py

**Issue:** PII Logging - Email address

**Line 42:**
```python
logger.info(f"Learning path created: {path.title} by {created_by.email}")  # CRITICAL: Email logged
```

**Severity:** CRITICAL
**Type:** Privacy Violation
**Fix:**
```python
logger.info(f"Learning path created: {path.title} by user_id={created_by.id}")
```

---

### /opt/lsc/backend/app/core/config.py

**Issue 1:** SSL Configuration Not Validated

**Line 17:**
```python
database_require_ssl: bool = Field(default=True, alias="DATABASE_REQUIRE_SSL")
```

**Problem:** Default is True but not verified at startup. Connection could silently downgrade.

**Severity:** HIGH
**Type:** Security Configuration
**Fix:** Add validation
```python
@model_validator(mode="after")
def validate_database_ssl(self) -> "Settings":
    """Ensure SSL is actually configured if required."""
    if self.database_require_ssl:
        if "sslmode=require" not in self.database_url.lower():
            logger.warning(
                "DATABASE_REQUIRE_SSL is True but URL doesn't specify sslmode=require. "
                "Adding sslmode=require for security."
            )
            # Or raise error in production
            if self.is_production:
                raise ValueError(
                    "DATABASE_REQUIRE_SSL=True requires sslmode=require in DATABASE_URL"
                )
    return self
```

**Issue 2:** Missing Production Monitoring Warning

**Lines 83, 87-91:**
```python
sendgrid_api_key: str = Field(default="", alias="SENDGRID_API_KEY")
sentry_dsn: str = Field(default="", alias="SENTRY_DSN")  # Empty in production = no monitoring!
```

**Severity:** MEDIUM
**Type:** Configuration
**Fix:**
```python
@model_validator(mode="after")
def validate_production_monitoring(self) -> "Settings":
    if self.is_production and not self.sentry_dsn:
        logger.warning(
            "SENTRY_DSN is not configured in production. "
            "Error tracking is disabled - errors will not be reported!"
        )
    return self
```

---

### /opt/lsc/backend/app/core/cache.py

**Issue:** Generic Exception Handler

**Lines 63-71:**
```python
async def get_cached(key: str) -> Optional[Any]:
    try:
        client = await get_redis()
        value = await client.get(key)
        if value:
            return json.loads(value)
        return None
    except Exception as e:  # TOO BROAD - catches all errors
        logger.warning(f"Cache get error for key {key}: {str(e)}")
        return None
```

**Severity:** MEDIUM
**Type:** Error Handling Best Practice
**Fix:**
```python
except (redis.RedisError, json.JSONDecodeError) as e:
    logger.warning(f"Cache get error for key {key}: {e}")
    return None
except Exception as e:
    logger.error(f"Unexpected error in cache get: {e}", exc_info=True)
    return None
```

**Similar Issues:**
- Line 82-87: `set_cached()` function
- Line 99-113: `invalidate_cache()` function

---

### /opt/lsc/backend/app/core/timezone_utils.py

**Issues:** Generic Exception Handlers

**Line 27:**
```python
except Exception:  # TOO BROAD
    return None
```

**Line 53:**
```python
except Exception as e:  # TOO BROAD
    logger.warning(f"Failed to localize datetime: {e}")
```

**Line 81:**
```python
except Exception as e:  # TOO BROAD
    logger.warning(f"Failed to handle timezone offset: {e}")
```

**Line 122:**
```python
except Exception:  # TOO BROAD
    return None
```

**Severity:** MEDIUM
**Type:** Error Handling
**Fix:** Use specific exception types

---

### /opt/lsc/backend/app/core/encryption.py

**Issue:** Generic Exception Handler

**Line 52:**
```python
except Exception as e:  # TOO BROAD
    # error handling
```

**Severity:** MEDIUM
**Type:** Error Handling

---

## Git Security Issue

### /opt/lsc/backups/ - Environment Files with Secrets

**Files Committed to Git History:**
```
/opt/lsc/backups/.env.backup.20260127_112452
/opt/lsc/backups/security-fixes-20260127-110600/.env.backup
/opt/lsc/backups/security-fixes-20260127-112505/.env.backup
/opt/lsc/backups/security-fixes-20260127-112526/.env.backup
```

**Exposed Secrets:**
- DATABASE_PASSWORD
- REDIS_PASSWORD
- SECRET_KEY
- JWT_SECRET
- SENDGRID_API_KEY (if configured)

**Evidence:**
```bash
git ls-files | grep "\.env"
# Shows these files are tracked
```

**Severity:** CRITICAL
**Type:** Secret Exposure
**Fix:**
```bash
# 1. Remove from history
git filter-branch --tree-filter 'rm -f backups/.env.backup.*' -- --all
git filter-branch --tree-filter 'rm -rf backups/security-fixes-*' -- --all

# 2. Force push
git push origin --force --all

# 3. Rotate all secrets
# - DATABASE_PASSWORD
# - REDIS_PASSWORD
# - SECRET_KEY
# - JWT_SECRET
# - Any API keys in .env files

# 4. Audit git log
git log --all --oneline | grep -i env
git log --all --source -S "SECRET_KEY" | head -20
```

---

## Summary Statistics

### Issues by Severity
| Severity | Count | Status |
|----------|-------|--------|
| CRITICAL | 3 main issues (12+ instances) | NOT FIXED |
| HIGH | 3 issues | NOT FIXED |
| MEDIUM | 3+ issues | NOT FIXED |
| **Total** | **~45 instances** | **NOT FIXED** |

### Issues by Type
| Type | Count |
|------|-------|
| Information Disclosure | 8+ |
| Privacy/PII Violation | 6+ |
| Error Handling | 6+ |
| Configuration | 2 |
| Secret Exposure | 4 files |

### Positive Findings
| Area | Status |
|------|--------|
| Async Patterns | ✓ GOOD |
| SQL Injection | ✓ GOOD |
| Authorization | ✓ GOOD |
| Secret Management (code) | ✓ GOOD |
| Input Validation | ✓ GOOD |
| CORS Configuration | ✓ GOOD |

---

## Fix Priority Timeline

### Day 1 (CRITICAL - 2-4 hours)
1. Remove .env files from git history
2. Rotate all secrets
3. Replace error details in API responses
4. Stop logging email addresses

### Day 2-3 (HIGH - 1-2 hours)
1. Add database SSL validation
2. Fix health endpoint
3. Add production monitoring warning

### Day 4-5 (MEDIUM - 1 hour)
1. Replace generic exception handlers
2. Review and test all changes
3. Deploy to production

**Total Estimated Time:** 4-7 hours of development work
