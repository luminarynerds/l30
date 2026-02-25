# LSC Backend Code Duplication Analysis Report

## Executive Summary
The LSC backend codebase contains **multiple categories of duplications** across 1,134 Python files that present maintainability, consistency, and bug propagation risks. This analysis identifies **7 major duplication patterns** with concrete examples and recommended consolidation strategies.

---

## 1. DUPLICATE API ENDPOINT FILES (Architectural Duplication)

### Issue: Old and New Module Structure Coexist
The backend has parallel file structures where route files exist both in the root `/api/v1/` directory AND in organized subdirectories (e.g., `/api/v1/acquisition/`). This creates maintenance nightmares as code must be updated in multiple places.

### Files Affected:
```
Acquisition Module:
  - /opt/lsc/backend/app/api/v1/acquisition_external.py (215 lines)
  - /opt/lsc/backend/app/api/v1/acquisition/external.py
  
  - /opt/lsc/backend/app/api/v1/acquisition_po.py (769 lines)
  - /opt/lsc/backend/app/api/v1/acquisition/po.py (790 lines) ← Nearly identical
  
  - /opt/lsc/backend/app/api/v1/acquisition_selection.py
  - /opt/lsc/backend/app/api/v1/acquisition/selection.py
  
  - /opt/lsc/backend/app/api/v1/acquisition_vendors.py
  - /opt/lsc/backend/app/api/v1/acquisition/vendors.py

Board Module:
  - /opt/lsc/backend/app/api/v1/board_committees.py
  - /opt/lsc/backend/app/api/v1/board/committees.py
  
  - /opt/lsc/backend/app/api/v1/board_motions.py
  - /opt/lsc/backend/app/api/v1/board/motions.py
  
  + 15+ more board files

Strategic Module:
  - /opt/lsc/backend/app/api/v1/strategic_admin.py
  - /opt/lsc/backend/app/api/v1/strategic/admin.py (implied structure)
  
  + Similar for goals, plans, milestones, board

Indie Module:
  - /opt/lsc/backend/app/api/v1/indie_authors.py
  - /opt/lsc/backend/app/api/v1/indie/authors.py
  
  + 14 more indie files

Staff Module:
  - /opt/lsc/backend/app/api/v1/staff_patrons_account.py (7 lines - shim)
  - /opt/lsc/backend/app/api/v1/staff/patrons_account.py
  
  - /opt/lsc/backend/app/api/v1/staff_catalog.py
  - /opt/lsc/backend/app/api/v1/staff/catalog.py
  
  + 13 more staff files
```

### Example: Acquisition PO Files
**File 1:** `/opt/lsc/backend/app/api/v1/acquisition_po.py` (lines 1-150)
```python
# Same imports (with 3 vs 4 dots for relative paths)
from ...core.database import get_db
from ...models.user import User, UserRole

# Same endpoint handler structure
@router.post("/purchase-orders", response_model=PurchaseOrderResponse)
async def create_purchase_order(...):
    try:
        require_staff(current_user)
        facade = POFacadeService(db)
        po = await facade.create_purchase_order(po_in, current_user)
        return po
    except HTTPException:
        raise
    except Exception as e:
        raise InternalServerError(code=ErrorCode.DATABASE_ERROR)
```

**File 2:** `/opt/lsc/backend/app/api/v1/acquisition/po.py` (lines 1-150)
```python
# Identical logic, just paths differ: .... instead of ...
from ....core.database import get_db
# One variant has: except (HTTPException, APIError):
```

### Impact
- **Maintenance Burden:** Bug fixes must be applied in 2 places or 10+ for some modules
- **Inconsistency Risk:** Files drift as developers update one but forget the other
- **File Proliferation:** ~60+ redundant files add noise to the codebase
- **Unclear Dependencies:** The `__init__.py` in `/api/v1/` doesn't clearly export which module is canonical

### Suggested Consolidation Approach
```
1. Establish clear "canonical location" - recommend organized subdirectories:
   ✓ /api/v1/acquisition/, /api/v1/board/, /api/v1/strategic/, etc.
   
2. Convert old root-level files to shims (like staff_patrons_account.py):
   /opt/lsc/backend/app/api/v1/acquisition_po.py →
   from .acquisition.po import *  # noqa: F401, F403
   
3. Update __init__.py to import from subdirectories

4. Run over 3 sprints to avoid merge conflicts:
   - Sprint 1: acquisition module consolidation
   - Sprint 2: board, strategic, indie modules
   - Sprint 3: staff module and cleanup
```

---

## 2. DUPLICATE ROLE-BASED AUTHORIZATION FUNCTIONS

### Issue: `require_staff()`, `require_admin()` Implemented Multiple Times
Authorization checks are defined **locally in almost every route file** instead of using the centralized `dependencies.py` module. This creates consistency issues and increases bug surface area.

### Examples Found (43 duplicate implementations):
```
/opt/lsc/backend/app/api/v1/acquisition_external.py:182  def require_staff(user: User):
/opt/lsc/backend/app/api/v1/acquisition_po.py:48          def require_staff(user: User) -> None:
/opt/lsc/backend/app/api/v1/acquisition_selection.py:35   def require_staff(user: User):
/opt/lsc/backend/app/api/v1/acquisition_vendors.py:22     def require_staff(user: User):
/opt/lsc/backend/app/api/v1/announcements.py:80           def require_admin(user: User) -> User:
/opt/lsc/backend/app/api/v1/attendance.py:46              async def require_staff_role(current_user):
/opt/lsc/backend/app/api/v1/cannabis_strains.py:114       def require_staff(user: User):
/opt/lsc/backend/app/api/v1/cannabis_strains.py:120       def require_admin(user: User):
... (35 more)
```

### Canonical Version (Should Be Used Everywhere):
**File:** `/opt/lsc/backend/app/api/v1/dependencies.py` (lines 70-128)
```python
async def require_staff(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that requires STAFF, ADMIN, or SUPER_ADMIN role."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Staff or admin role required",
        )
    return current_user

async def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that requires ADMIN or SUPER_ADMIN role."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
    return current_user

async def require_director(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that requires DIRECTOR, ADMIN, or SUPER_ADMIN role."""
    if current_user.role not in [UserRole.DIRECTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Director access required")
    return current_user
```

### Inconsistencies in Duplicate Implementations
```python
# Some are synchronous, some async:
def require_staff(user: User):  # acquisition_external.py
async def require_staff_role(current_user: User = Depends(get_current_user)):  # attendance.py

# Different error messages:
"Staff access required"  # acquisition_external.py
"Staff or admin role required"  # dependencies.py (canonical)

# Some return User, some return None:
def require_staff(user: User) -> None:  # acquisition_po.py - doesn't return!
async def require_staff(user: User = ...) -> User:  # candabis_strains.py
```

### Impact
- **Inconsistency:** 10+ different implementations means different error messages and behaviors
- **Bug Propagation:** If a role check bug is fixed in `dependencies.py`, 42 other files still have the old bug
- **Merge Conflicts:** Every endpoint file modifying auth creates potential conflicts
- **Test Burden:** Each file's auth needs testing separately

### Suggested Consolidation Approach
```python
# Step 1: Audit all 43 usages
grep -rn "def require_\|def check_.*role" /opt/lsc/backend/app/api/v1/*.py

# Step 2: Update all route files to use centralized dependencies:
# BEFORE:
from .auth import get_current_user
def require_staff(user: User):
    if user.role not in [UserRole.STAFF, ...]:
        raise HTTPException(...)

@router.post("/items")
async def create_item(..., current_user: User = Depends(get_current_user)):
    require_staff(current_user)  # Manual call

# AFTER:
from .dependencies import require_staff

@router.post("/items")
async def create_item(..., current_user: User = Depends(require_staff)):
    # Authorization check is automatic, cleaner

# Step 3: Remove local implementations (40+ functions removed)
```

---

## 3. DUPLICATE EXCEPTION HANDLING BLOCKS

### Issue: Try-Catch Pattern Repeated 40+ Times
Every endpoint wraps its entire logic in identical try-except blocks instead of using middleware or decorators.

### Pattern Found:
```python
# Repeated 40+ times across /opt/lsc/backend/app/api/v1/acquisition*.py
try:
    require_staff(current_user)
    facade = POFacadeService(db)
    po = await facade.create_purchase_order(po_in, current_user)
    logger.info(f"...")
    return po
except HTTPException:
    raise
except Exception as e:
    logger.exception("Failed to ...")
    raise InternalServerError(code=ErrorCode.DATABASE_ERROR)
```

### Files with This Pattern:
- `/opt/lsc/backend/app/api/v1/acquisition_po.py`: 10+ endpoints × 8 lines = 80+ duplicated lines
- `/opt/lsc/backend/app/api/v1/acquisition/po.py`: Identical, different exception variants
- `/opt/lsc/backend/app/api/v1/acquisition_external.py`: 15+ endpoints
- 40+ more files across the API

### Example Duplication:
**File:** `/opt/lsc/backend/app/api/v1/acquisition_po.py` (lines 103-115)
```python
@router.post("/purchase-orders", response_model=PurchaseOrderResponse)
async def create_purchase_order(...):
    try:
        require_staff(current_user)
        facade = POFacadeService(db)
        po = await facade.create_purchase_order(po_in, current_user)
        logger.info(f"Created PO {po.po_number} by user {current_user.id}")
        return po
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Failed to create purchase order")
        raise InternalServerError(code=ErrorCode.DATABASE_ERROR)
```

**File:** `/opt/lsc/backend/app/api/v1/acquisition_po.py` (lines 124-135)
```python
@router.get("/purchase-orders/{po_id}", response_model=PurchaseOrderDetail)
async def get_purchase_order(...):
    try:
        require_staff(current_user)
        facade = POFacadeService(db)

        po = await facade.get_purchase_order(po_id, current_user)
        return po
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Failed to retrieve purchase order")
        raise InternalServerError(code=ErrorCode.DATABASE_ERROR)
```

### Different Variants:
**File:** `/opt/lsc/backend/app/api/v1/acquisition/po.py` (uses `APIError`)
```python
except (HTTPException, APIError):
    raise
```

**File:** `/opt/lsc/backend/app/api/v1/acquisition_po.py` (uses only `HTTPException`)
```python
except HTTPException:
    raise
```

### Impact
- **Maintenance:** When error handling logic needs updating (e.g., Sentry integration, retry logic), all 40+ locations must be updated
- **Inconsistency:** Different files handle exceptions differently (some catch `APIError`, some don't)
- **Code Bloat:** ~400-500 lines of pure duplication
- **Testing:** Error handling must be tested 40+ times instead of once

### Suggested Consolidation Approach
```python
# Create a generic exception handler decorator:
from functools import wraps

def handle_service_errors(operation_name: str):
    """Decorator that standardizes error handling across endpoints."""
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            try:
                return await func(*args, **kwargs)
            except HTTPException:
                raise
            except Exception as e:
                logger.exception(f"Failed to {operation_name}")
                raise InternalServerError(code=ErrorCode.DATABASE_ERROR)
        return wrapper
    return decorator

# Usage:
@router.post("/purchase-orders")
@handle_service_errors("create purchase order")
async def create_purchase_order(...):
    require_staff(current_user)
    facade = POFacadeService(db)
    return await facade.create_purchase_order(po_in, current_user)

# Result: Removes 10-15 lines per endpoint × 40+ endpoints = 400-600 lines eliminated
```

---

## 4. DUPLICATE PAGINATION LOGIC

### Issue: Manual Page/Skip Calculation Repeated Multiple Times
Pagination calculations are implemented manually in several places instead of using a shared utility.

### Files Affected:
```
/opt/lsc/backend/app/api/v1/audit_logs.py:270      offset = (page - 1) * page_size
/opt/lsc/backend/app/api/v1/audit_logs.py:362      offset = (page - 1) * page_size
/opt/lsc/backend/app/api/v1/audit_logs.py:451      offset = (page - 1) * page_size
... (7+ more occurrences across 4+ files)
```

### Repeated Pattern:
```python
# Found in 10+ endpoints
page: int = Query(1, ge=1, description="Page number")
page_size: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, 
                       le=PaginationDefaults.MAX_PAGE_SIZE, description="Results per page")
...
offset = (page - 1) * page_size
query = query.offset(offset).limit(page_size)
...
total_pages = (total + page_size - 1) // page_size
```

### Impact
- **Off-by-one Bugs:** Each implementation risks pagination bugs
- **Maintenance:** Pagination defaults must be updated in 10+ places if changed

### Suggested Consolidation Approach
```python
# Create pagination helper in core/pagination_config.py:
from typing import TypeVar, Generic, List

T = TypeVar('T')

class PaginationParams:
    def __init__(self, page: int = 1, page_size: int = 20):
        self.page = max(1, page)
        self.page_size = min(page_size, 100)  # Cap at 100
    
    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size
    
    @property
    def limit(self) -> int:
        return self.page_size

class PaginatedResponse(Generic[T]):
    def __init__(self, items: List[T], total: int, pagination: PaginationParams):
        self.items = items
        self.total = total
        self.page = pagination.page
        self.page_size = pagination.page_size
        self.total_pages = (total + pagination.page_size - 1) // pagination.page_size

# Usage in endpoints:
pagination = PaginationParams(page=page, page_size=page_size)
query = query.offset(pagination.offset).limit(pagination.limit)
return PaginatedResponse(items, total_count, pagination)
```

---

## 5. STAFF MODULE SHIM PATTERN (Partial Consolidation)

### Issue: Some Files Are Already Converted to Shims, Others Aren't
The staff module shows awareness of the duplication problem - some files are shims:

### Example:
**File:** `/opt/lsc/backend/app/api/v1/staff_patrons_account.py` (7 lines)
```python
"""Deprecated compatibility module for staff patrons account endpoints.

TODO(2026-06-30): Remove this shim after import migration completes.
Use `app.api.v1.staff.patrons_account` directly.
"""

from .staff.patrons_account import *  # noqa: F401,F403
```

### But Many Files Haven't Been Converted:
```
/opt/lsc/backend/app/api/v1/staff_catalog.py         (NOT a shim - full implementation)
/opt/lsc/backend/app/api/v1/staff_command_search.py  (NOT a shim - full implementation)
/opt/lsc/backend/app/api/v1/staff_fines.py           (NOT a shim - full implementation)
... (13+ more)
```

### Impact
- **Incomplete Refactor:** Code migration was started but not finished
- **Inconsistent State:** Some files are shims, others are duplicates
- **TODO Debt:** The 2026-06-30 deadline in the shim indicates this is old technical debt

### Suggested Consolidation Approach
```
Complete the refactor that was started:
1. Convert all /api/v1/staff_*.py files to shims like staff_patrons_account.py
2. Remove TODO deadline since this should be done immediately
3. Verify imports in __init__.py point to new locations
4. Run full test suite before cleanup
```

---

## 6. DUPLICATE MODEL MIXINS (Minor Issue)

### Issue: `SoftDeleteMixin` Defined in Version History File Only
While not a major duplication (only one definition found), the placement is suboptimal.

### Current Location:
**File:** `/opt/lsc/backend/app/models/version_history.py` (lines 141-170)
```python
class SoftDeleteMixin:
    """Mixin to add soft delete capabilities to any model."""
    
    is_deleted = Column(Boolean, default=False, index=True)
    deleted_at = Column(DateTime(timezone=True), nullable=True)
    deleted_by_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    deletion_reason = Column(String(500), nullable=True)
    
    def soft_delete(self, user_id: Optional[int] = None, reason: Optional[str] = None) -> None:
        """Mark entity as deleted without removing data."""
        ...
    
    def restore(self) -> None:
        """Restore a soft-deleted entity."""
        ...
    
    def is_soft_deleted(self) -> bool:
        """Check if entity is soft deleted."""
        return self.is_deleted is True
```

### Problem:
- Mixins should be in `/opt/lsc/backend/app/models/mixins.py`, not `version_history.py`
- Hidden in wrong location - developers might create duplicate implementations
- Inconsistent with other mixins (`TimestampMixin`, `AuditMixin`)

### Suggested Consolidation Approach
```python
# Move SoftDeleteMixin to /opt/lsc/backend/app/models/mixins.py
# Update version_history.py to import it:
from .mixins import SoftDeleteMixin  # Add this

# Update docstring referencing instructions to point to canonical location
```

---

## 7. DUPLICATE UTILITY/VALIDATION FUNCTIONS

### Issue: Similar Validation Functions Across Multiple Files
While each validation function is unique, there's a pattern of similar checks repeated.

### Examples:
```
/opt/lsc/backend/app/api/v1/acquisition_external.py:489  async def check_catalog_existence(...)
/opt/lsc/backend/app/api/v1/acquisition_po.py:358        async def check_fund_budget(...)
/opt/lsc/backend/app/api/v1/catalog.py:263               async def check_for_duplicates(...)
/opt/lsc/backend/app/api/v1/events.py:                   (various check_* functions)

Pattern: async def check_* or def validate_* → retrieve entity → validate → raise if invalid
```

### Impact
- **Testing Burden:** Each validation function needs individual tests
- **Inconsistent Error Messages:** Similar checks return different error texts
- **Scattered Logic:** Validation helpers are scattered across 40+ files instead of in services

### Suggested Consolidation Approach
```python
# Create centralized validation service:
# /opt/lsc/backend/app/services/validation_helpers.py

class ValidationHelper:
    """Centralized validation functions for common checks."""
    
    @staticmethod
    async def get_or_404(db: AsyncSession, model: Type[T], id: int, 
                         resource_name: str = "Resource") -> T:
        """Generic get-or-404 helper."""
        item = await db.get(model, id)
        if not item:
            raise HTTPException(status_code=404, detail=f"{resource_name} not found")
        return item
    
    @staticmethod
    async def check_exists(db: AsyncSession, model: Type[T], **filters) -> bool:
        """Check if record exists matching filters."""
        result = await db.execute(select(model).filter_by(**filters).limit(1))
        return result.scalars().first() is not None
    
    @staticmethod
    async def validate_unique(db: AsyncSession, model: Type[T], 
                             field_name: str, value: Any) -> None:
        """Validate field uniqueness."""
        result = await db.execute(
            select(model).filter(getattr(model, field_name) == value)
        )
        if result.scalars().first():
            raise HTTPException(
                status_code=409, 
                detail=f"{field_name} already exists"
            )
```

---

## SUMMARY TABLE

| Duplication Type | Files Affected | Impact | Priority |
|-----------------|-----------------|--------|----------|
| 1. Duplicate route files (old/new structure) | 60+ files | HIGH - Maintenance nightmare | 🔴 CRITICAL |
| 2. Duplicate auth functions (require_staff, etc.) | 43 functions across 40+ files | HIGH - Consistency & bugs | 🔴 CRITICAL |
| 3. Duplicate exception handling | 40+ endpoints | MEDIUM - Code bloat | 🟠 HIGH |
| 4. Duplicate pagination logic | 10 occurrences in 4+ files | LOW - Minimal impact | 🟡 MEDIUM |
| 5. Incomplete staff module shim conversion | 13+ files | MEDIUM - Technical debt | 🟠 HIGH |
| 6. SoftDeleteMixin misplaced | 1 file | LOW - Wrong location only | 🟡 MEDIUM |
| 7. Validation function scatter | 40+ files | MEDIUM - Testing burden | 🟠 HIGH |

---

## RECOMMENDED EXECUTION PLAN

### Phase 1: Critical (Sprints 1-2)
1. **Establish canonical module structure** - decide whether subdirectories or root level
2. **Consolidate auth functions** - remove 40 duplicates, enforce use of `dependencies.py`
3. **Complete staff module shim conversion** - convert remaining 13 files

### Phase 2: High Priority (Sprints 3-4)
4. **Create exception handler decorator** - eliminate 40+ try-except blocks
5. **Create validation service** - centralize common checks
6. **Create pagination helper** - standardize pagination across all endpoints

### Phase 3: Cleanup (Sprint 5)
7. **Move SoftDeleteMixin** to proper location
8. **Comprehensive testing** and documentation
9. **Update code style guide** with patterns

---

## Code Quality Impact

**Current State:**
- 1,134 Python files with significant duplication
- 60+ duplicate route files
- 40+ duplicate auth implementations
- 40+ duplicate exception blocks
- ~1,000+ lines of avoidable duplication

**Post-Consolidation Estimate:**
- Remove 60+ files (convert to shims) → 10% codebase cleanup
- Remove 40+ auth functions → Simpler imports, 1 source of truth
- Remove 40+ exception blocks → 400-600 lines saved
- Centralized validation/pagination → Reduced test burden
- **Total impact:** ~5-10% codebase reduction, 2-3x reduction in subtle bugs

