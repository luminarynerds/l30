# Week 1 Implementation Guide - Quick Wins

**Branch**: `claude/opus-prompts-improvement-37J9N`
**Timeline**: Week 1 (5 business days)
**Team**: Backend + Frontend + Ops teams

---

## Week 1 Focus: Foundation & Dependencies

### Priority 1: Dependency Audit & Security Scan (3 days)

**Objective**: Remove unused dependencies, patch vulnerabilities, reduce bundle size

#### Backend (Python)

1. **Run Dependency Audit**
```bash
# Remove unused dependencies
pip list | sort
pip install pipdeptree
pipdeptree -p <package>  # Check what uses each

# Security check
pip install bandit safety
safety check
bandit -r /home/user/lsc/backend/app
```

2. **Identify Candidates for Removal**
- Use `pipdeptree` to find unused direct dependencies
- Check `pyproject.toml` - verify each dependency is actually used
- Search codebase: `grep -r "^import/from" | grep <package>`

3. **Update Critical Packages**
- FastAPI: Update to latest 0.x
- SQLAlchemy: Verify 2.0+ usage is optimized
- Pydantic: 2.5+ is current version
- Sentry: Update to latest for best integrations

**Expected Effort**: 1-2 days
**Success**: Zero high-severity CVEs, -10% dependency count

---

#### Frontend (Node)

1. **Run Security & Size Audit**
```bash
cd frontend
npm audit                    # Find vulnerabilities
npm list --all              # Show duplicate packages
npm ls react@*              # Check for version conflicts
```

2. **Identify Bundle Impact**
```bash
npm install -g webpack-bundle-analyzer
# Build with analysis
```

3. **Remove Unused Packages**
- Search codebase for actual imports
- Check `package.json` vs `package-lock.json` sizes
- Remove test-only dependencies from production bundle

**Expected Effort**: 1-2 days
**Success**: Zero high-severity CVEs, bundle size -5-10%, clear duplicate detection

---

### Priority 2: Logging Standardization (3 days)

**Objective**: 100% structured JSON logging, zero PII, better observability

#### Backend Logging Implementation

1. **Create Logging Configuration**

```python
# app/core/logging_config.py
import json
import logging
from pythonjsonlogger import jsonlogger

class PIIFilter(logging.Filter):
    """Remove PII from logs"""
    PII_PATTERNS = {
        'patron_name': r'\b[A-Z][a-z]+ [A-Z][a-z]+\b',
        'email': r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b',
        'ssn': r'\b\d{3}-\d{2}-\d{4}\b',
        'phone': r'\b\d{3}-\d{3}-\d{4}\b'
    }

    def filter(self, record):
        # Redact PII from message
        msg = record.getMessage()
        for pattern in self.PII_PATTERNS.values():
            msg = re.sub(pattern, '[REDACTED]', msg)
        record.msg = msg
        return True

def setup_logging():
    root_logger = logging.getLogger()
    root_logger.setLevel(logging.INFO)

    # Console handler with JSON formatter
    handler = logging.StreamHandler()
    formatter = jsonlogger.JsonFormatter(
        '%(timestamp)s %(level)s %(name)s %(message)s'
    )
    handler.setFormatter(formatter)
    handler.addFilter(PIIFilter())

    root_logger.addHandler(handler)
```

2. **Update Service Logging** (sample for 3-5 key services)

```python
# app/services/circulation_service.py
import logging
from contextvars import ContextVar

# Context for request tracking
request_id = ContextVar('request_id', default='unknown')

logger = logging.getLogger(__name__)

class CirculationService:
    async def checkout_book(self, patron_id: int, book_id: int):
        rid = request_id.get()
        logger.info(
            "checkout_initiated",
            extra={
                "request_id": rid,
                "patron_id": patron_id,
                "book_id": book_id,
                "operation": "checkout",
                "timestamp": datetime.utcnow().isoformat()
            }
        )
        # ... checkout logic
        logger.info("checkout_completed", extra={
            "request_id": rid,
            "patron_id": patron_id,
            "book_id": book_id,
            "duration_ms": elapsed_ms
        })
```

3. **Middleware for Request Context**

```python
# app/middleware/request_context.py
import uuid
from contextvars import ContextVar

request_id = ContextVar('request_id')

@app.middleware("http")
async def add_request_context(request: Request, call_next):
    rid = str(uuid.uuid4())
    request_id.set(rid)
    request.state.request_id = rid

    response = await call_next(request)
    response.headers["X-Request-ID"] = rid
    return response
```

4. **Sentry Integration Update**

```python
# app/core/config.py
import sentry_sdk
from sentry_sdk.integrations.fastapi import FastApiIntegration
from sentry_sdk.integrations.sqlalchemy import SqlalchemyIntegration

sentry_sdk.init(
    dsn=settings.SENTRY_DSN,
    integrations=[
        FastApiIntegration(),
        SqlalchemyIntegration(),
    ],
    before_send=lambda event, hint: filter_pii(event),  # Custom PII filter
    traces_sample_rate=0.1,
)
```

**Expected Effort**: 2-3 days
**Success**:
- 100% JSON structured logging
- Zero PII in logs (automated checking)
- All errors go through Sentry with context
- Request IDs tracked end-to-end

---

### Priority 3: Error Handling Standardization (2-3 days)

**Objective**: Consistent error responses across 227 endpoints

#### 1. Exception Hierarchy

```python
# app/core/exceptions.py
from fastapi import HTTPException, status

class LSCException(Exception):
    """Base LSC exception"""
    def __init__(self, code: str, message: str, status_code: int = 500):
        self.code = code
        self.message = message
        self.status_code = status_code

class ValidationException(LSCException):
    def __init__(self, message: str, field: str = None):
        super().__init__("VALIDATION_ERROR", message, status.HTTP_400_BAD_REQUEST)
        self.field = field

class AuthenticationException(LSCException):
    def __init__(self, message: str = "Authentication failed"):
        super().__init__("AUTH_ERROR", message, status.HTTP_401_UNAUTHORIZED)

class AuthorizationException(LSCException):
    def __init__(self, message: str = "Insufficient permissions"):
        super().__init__("PERMISSION_ERROR", message, status.HTTP_403_FORBIDDEN)

class ResourceNotFoundException(LSCException):
    def __init__(self, resource_type: str, resource_id):
        msg = f"{resource_type} not found: {resource_id}"
        super().__init__("NOT_FOUND", msg, status.HTTP_404_NOT_FOUND)

class ConflictException(LSCException):
    def __init__(self, message: str):
        super().__init__("CONFLICT", message, status.HTTP_409_CONFLICT)

class ExternalServiceException(LSCException):
    def __init__(self, service: str, message: str):
        super().__init__(
            "EXTERNAL_SERVICE_ERROR",
            f"{service}: {message}",
            status.HTTP_503_SERVICE_UNAVAILABLE
        )
```

#### 2. Standard Error Response

```python
# app/schemas/error.py
from pydantic import BaseModel
from typing import Optional

class ErrorResponse(BaseModel):
    error_code: str          # e.g., "VALIDATION_ERROR"
    message: str             # Human-readable message
    status_code: int         # HTTP status code
    request_id: str          # For tracking
    details: Optional[dict] = None  # Additional context
    timestamp: str           # ISO 8601 timestamp

    # Example:
    # {
    #   "error_code": "VALIDATION_ERROR",
    #   "message": "Patron ID must be positive",
    #   "status_code": 400,
    #   "request_id": "abc-123",
    #   "details": {"field": "patron_id"},
    #   "timestamp": "2026-02-08T01:40:00Z"
    # }
```

#### 3. Global Exception Handler

```python
# app/api/exception_handlers.py
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from app.core.exceptions import LSCException
import logging

logger = logging.getLogger(__name__)

async def lsc_exception_handler(request: Request, exc: LSCException):
    logger.error(
        "lsc_exception",
        extra={
            "error_code": exc.code,
            "message": exc.message,
            "path": request.url.path,
            "request_id": getattr(request.state, 'request_id', 'unknown')
        }
    )

    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error_code": exc.code,
            "message": exc.message,
            "status_code": exc.status_code,
            "request_id": getattr(request.state, 'request_id', 'unknown'),
            "timestamp": datetime.utcnow().isoformat() + 'Z'
        }
    )

async def generic_exception_handler(request: Request, exc: Exception):
    logger.exception("unexpected_error")

    return JSONResponse(
        status_code=500,
        content={
            "error_code": "INTERNAL_SERVER_ERROR",
            "message": "An unexpected error occurred",
            "status_code": 500,
            "request_id": getattr(request.state, 'request_id', 'unknown'),
            "timestamp": datetime.utcnow().isoformat() + 'Z'
        }
    )

def register_exception_handlers(app: FastAPI):
    app.add_exception_handler(LSCException, lsc_exception_handler)
    app.add_exception_handler(Exception, generic_exception_handler)
```

#### 4. Migration Strategy

| Week | Task | Endpoints |
|------|------|-----------|
| 1 | Domain: Circulation (checkout, checkin, holds) | 20 |
| 2 | Domain: Acquisition (PO, vendors) | 14 |
| 2 | Domain: Patron (search, profiles, messages) | 30 |
| 3 | Domain: Catalog (search, browse, items) | 25 |
| 3 | Domain: Finance (fines, payments) | 15 |
| 4 | Domain: Admin (settings, reports, users) | 40 |
| 4 | Domain: Other (board, genealogy, etc.) | 83 |

**Expected Effort**: 2-3 days
**Success**:
- 95%+ consistent error responses
- All errors logged with context
- Sentry properly groups errors
- Clear error documentation per endpoint

---

## Week 1 Daily Checklist

### Day 1: Setup & Dependencies
- [ ] Backend dependency audit complete
- [ ] Frontend dependency audit complete
- [ ] Security vulnerabilities identified
- [ ] Removal candidates documented

### Day 2-3: Logging Implementation
- [ ] Logging configuration created
- [ ] PII filter implemented
- [ ] Request context middleware working
- [ ] Sentry integration updated
- [ ] 10 sample services updated (circulation, patron, catalog, etc.)

### Day 3-4: Error Handling Setup
- [ ] Exception hierarchy created
- [ ] Global exception handlers registered
- [ ] Standard error response schema deployed
- [ ] First 20 endpoints migrated (Circulation domain)
- [ ] Tests updated for new error format

### Day 5: Testing & Documentation
- [ ] All Week 1 changes tested
- [ ] Documentation updated
- [ ] Team training on new patterns
- [ ] Ready for Week 2 continuation

---

## Success Criteria

By end of Week 1:
- ✅ Zero high-severity security vulnerabilities
- ✅ Dependency count reduced by 10-15%
- ✅ 100% JSON structured logging in new code
- ✅ Zero PII in logs (automated verification)
- ✅ 40+ endpoints migrated to new error handling
- ✅ All critical errors in Sentry with context
- ✅ Team confident in new patterns

---

## Files to Create/Modify

### New Files
- `backend/app/core/logging_config.py`
- `backend/app/core/exceptions.py`
- `backend/app/middleware/request_context.py`
- `backend/app/api/exception_handlers.py`
- `backend/app/schemas/error.py`

### Modified Files
- `backend/pyproject.toml` (remove unused deps)
- `frontend/package.json` (remove unused packages)
- `backend/app/main.py` (register handlers, setup logging)
- First 20 endpoint files in `backend/app/api/v1/`

---

## Resources

- **Team**: 2 backend engineers (1 lead, 1 supporting) + 1 frontend engineer
- **Estimated Hours**: 40-50 hours total (distributed across week)
- **Risk**: Low (isolated changes, good testing coverage)
- **Rollback**: Easy (revert configuration, old error formats still work)

---

## Next Steps

1. Assign team members
2. Create branches for each initiative
3. Set up pair programming for logging implementation
4. Daily standups to track progress
5. Code reviews before merging to main branch

**Goal**: Enter Week 2 with solid foundation for performance optimizations.
