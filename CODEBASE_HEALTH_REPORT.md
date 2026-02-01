# Codebase Health Report

**Generated:** 2026-02-01
**Repository:** Little Schitt Creek Library System (LSC)

---

## Executive Summary

| Category | Status | Summary |
|----------|--------|---------|
| Static Analysis | :warning: Warning | TypeScript checks fail due to missing node_modules (deps not installed) |
| TODO/FIXME Comments | :white_check_mark: Good | Only 1 actionable TODO found in production code |
| Code Formatting | :warning: Warning | No Prettier configuration for frontend, no Python formatters configured |
| Code Duplication | :warning: Warning | Significant duplication patterns identified in 8+ areas |
| Circular Dependencies | :white_check_mark: Good | No circular dependencies detected |
| Function Complexity | :x: Critical | 907 functions with high complexity (10+ cyclomatic) |

---

## 1. Static Analysis Results

### Frontend (TypeScript/React)

**ESLint Status:** Could not run - missing `@eslint/js` package (node_modules not installed)

**TypeScript Compiler Check:** Dependency errors - npm dependencies are not installed in the development environment.

**ESLint Configuration:** Well-configured at `frontend/eslint.config.js`
- TypeScript ESLint integration
- React Hooks rules enabled
- JSX accessibility rules (jsx-a11y) enabled with sensible defaults

### Backend (Python/FastAPI)

**Linting Tools:** No linting tools (flake8, ruff, pylint, black) installed in the environment.

**Configuration:** `pyproject.toml` includes pytest configuration but no linting tool configuration.

---

## 2. TODO/FIXME/HACK Comments

### Production Code

| File | Line | Comment | Priority |
|------|------|---------|----------|
| `backend/app/api/v1/sms.py` | 394 | `TODO: Implement proper signature verification` | **HIGH - Security Risk** |

### Analysis

- **Excellent:** Only 1 TODO found in 200+ production Python files
- **Excellent:** No TODO/FIXME comments in frontend source code
- **Critical Issue:** The single TODO is a security concern - SMS webhook signature verification returns `True` unconditionally

### Test/Development Files (Informational)

Multiple `BUG:` comments in test files (`backend/tests/integration/test_business_logic_edge_cases.py`) documenting intentional bug detection tests - these are informational markers, not action items.

---

## 3. Code Formatting Consistency

### Frontend

| Tool | Configured | Status |
|------|------------|--------|
| Prettier | :x: No | No `.prettierrc` or `prettier.config.js` found |
| ESLint | :white_check_mark: Yes | Flat config at `eslint.config.js` |
| TypeScript | :white_check_mark: Yes | Configured with strict mode |

**Recommendation:** Add Prettier configuration for consistent formatting:
```bash
# Create .prettierrc in frontend/
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5"
}
```

### Backend

| Tool | Configured | Status |
|------|------------|--------|
| Black | :x: No | No black configuration in pyproject.toml |
| Ruff | :x: No | No ruff configuration |
| isort | :x: No | No import sorting configuration |

**Recommendation:** Add to `pyproject.toml`:
```toml
[tool.black]
line-length = 88
target-version = ['py311']

[tool.ruff]
line-length = 88
select = ["E", "F", "W", "I", "UP", "B"]
ignore = ["E501"]
```

---

## 4. Code Duplication Analysis

### Summary

8 significant duplication patterns identified across the codebase:

### Backend Duplications

#### 4.1 Authorization Checks (HIGH Priority)
**Pattern:** Multiple variations of admin/staff role checking functions

**Files affected:**
- `backend/app/api/v1/learning_paths.py:31-37` - `_ensure_admin()`
- `backend/app/api/v1/ai_tools.py:132-138` - `require_admin()`
- `backend/app/api/v1/announcements.py:80` - `require_admin()`
- `backend/app/api/v1/knowledge_base.py:107` - `require_admin()`
- `backend/app/api/v1/strategic.py:361` - `require_admin()`
- 6+ other files

**Solution:** Consolidate all into `backend/app/api/v1/dependencies.py` which already has a `require_admin()` at line 63.

#### 4.2 404 Error Handling (HIGH Priority)
**Pattern:** Repeated HTTPException raising for "not found" errors

**Locations:** 50+ occurrences across:
- `backend/app/api/v1/learning_paths.py` (7 occurrences)
- `backend/app/api/v1/staff_picks.py` (5 occurrences)
- `backend/app/api/v1/makerspace.py` (12 occurrences)
- `backend/app/api/v1/strategic.py` (15+ occurrences)

**Solution:** Create helper function:
```python
# dependencies.py
def get_or_404(obj: T | None, resource: str = "Resource") -> T:
    if obj is None:
        raise HTTPException(status_code=404, detail=f"{resource} not found")
    return obj
```

#### 4.3 Pagination Logic (MEDIUM Priority)
**Pattern:** Manual pagination calculation repeated 10+ times

**Solution:** Create reusable pagination builder in `dependencies.py`

### Frontend Duplications

#### 4.4 Data Fetching Pattern (HIGH Priority)
**Pattern:** Identical `useEffect` + `useState` + try/catch for API calls

**Files affected:**
- `frontend/src/pages/AdminCoursesPage.tsx:107-129`
- `frontend/src/pages/CourseDetailPage.tsx:69-211`
- Most other page components

**Solution:** Create custom hook `useAsyncOperation<T>()`

#### 4.5 Delete Confirmation Pattern (MEDIUM Priority)
**Pattern:** Repeated delete confirmation dialog state management

**Solution:** Create `useDeleteWithConfirmation()` hook

#### 4.6 API Service CRUD Pattern (HIGH Priority)
**Pattern:** Identical list/get/create/update/delete functions

**Files affected:**
- `frontend/src/services/courses-api.ts:184-370`
- `frontend/src/services/makerspace-api.ts:245-497`
- Most service files

**Solution:** Create generic CRUD service factory

---

## 5. Circular Dependencies

:white_check_mark: **No circular dependencies detected** in Python backend imports.

Analysis method: AST-based import graph traversal with cycle detection.

---

## 6. Function Complexity Analysis

### Critical Findings

**Total high-complexity functions:** 907

**Breakdown:**
- Complexity >= 50: 6 functions
- Complexity 30-49: 8 functions
- Complexity 20-29: 20+ functions
- Complexity 10-19: 870+ functions

### Top 20 Most Complex Functions

| Rank | File | Function | Lines | Complexity |
|------|------|----------|-------|------------|
| 1 | `app/services/edi/edi_parser.py:548` | `parse_invoic()` | 168 | 76 |
| 2 | `app/services/catalog_marc_service.py:162` | `create_marc_record()` | 391 | 72 |
| 3 | `app/services/edi/edi_parser.py:406` | `parse_desadv()` | 141 | 58 |
| 4 | `app/services/bibframe_rdf_service.py:384` | `instance_to_jsonld()` | 201 | 50 |
| 5 | `app/services/edi/edi_parser.py:276` | `parse_ordrsp()` | 129 | 49 |
| 6 | `app/services/bibframe_rdf_service.py:208` | `work_to_jsonld()` | 175 | 46 |
| 7 | `app/services/schema_org_service.py:114` | `work_to_schema_org()` | 135 | 34 |
| 8 | `app/services/indie_ebook_service.py:285` | `cleanup_ebook_files()` | 193 | 33 |
| 9 | `app/services/analytics_service.py:544` | `get_stats()` | 182 | 32 |
| 10 | `app/services/statistics_export_service.py:316` | `_export_xlsx()` | 230 | 31 |
| 11 | `app/services/analytics_service.py:202` | `get_stats()` | 156 | 30 |
| 12 | `app/api/v1/strategic_board.py:230` | `get_analytics()` | 168 | 29 |
| 13 | `app/api/v1/strategic.py:1915` | `get_analytics()` | 168 | 29 |
| 14 | `app/api/v1/staff.py:393` | `list_patrons()` | 237 | 28 |
| 15 | `app/api/v1/library_agents.py:354` | `generate_agent_response()` | 98 | 28 |
| 16 | `app/api/v1/reading.py:172` | `check_and_award_badges()` | 83 | 28 |
| 17 | `app/services/streaming_service.py:1127` | `get_collection_development_report()` | 126 | 27 |
| 18 | `app/services/bibframe_rdf_service.py:710` | `contributor_to_jsonld()` | 74 | 27 |
| 19 | `app/api/v1/learning_quizzes.py:223` | `submit_quiz_attempt()` | 163 | 26 |
| 20 | `app/services/schema_org_service.py:250` | `instance_to_schema_org()` | 120 | 26 |

### Large Frontend Files

| File | Lines |
|------|-------|
| `frontend/src/services/staff-api.ts` | 3,555 |
| `frontend/src/services/linked-data-api.ts` | 877 |
| `frontend/src/services/streaming-api.ts` | 737 |
| `frontend/src/services/homeboundApi.ts` | 721 |
| `frontend/src/services/patron-segmentation-api.ts` | 695 |
| `frontend/src/services/makerspace-api.ts` | 550 |
| `frontend/src/services/edi-api.ts` | 545 |

### Recommendations

1. **EDI Parser Functions:** These are inherently complex due to EDI format parsing. Consider:
   - Breaking into smaller parsing subroutines
   - Using state machines or parser generators
   - Comprehensive test coverage to guard against bugs

2. **MARC Service:** The `create_marc_record()` function at 391 lines needs refactoring:
   - Split into `create_marc_leader()`, `create_marc_fields()`, etc.
   - Use builder pattern

3. **Analytics Services:** Multiple 150+ line functions should be split:
   - Separate data fetching from processing
   - Extract metric calculations into helper functions

4. **Staff API Service:** At 3,555 lines, this file should be split into:
   - `patron-api.ts`
   - `circulation-api.ts`
   - `reports-api.ts`

---

## 7. Recommendations Priority Matrix

| Priority | Item | Effort | Impact |
|----------|------|--------|--------|
| **Critical** | Fix SMS signature verification TODO | Low | High (Security) |
| **High** | Add Prettier + Black formatting | Medium | Medium |
| **High** | Consolidate authorization helpers | Medium | High |
| **High** | Create useAsyncOperation hook | Low | High |
| **High** | Split staff-api.ts file | Medium | Medium |
| **Medium** | Create 404 helper function | Low | Medium |
| **Medium** | Add Python linting (ruff) | Low | Medium |
| **Medium** | Refactor EDI parser functions | High | Medium |
| **Low** | Create CRUD service factory | Medium | Medium |
| **Low** | Refactor MARC creation | High | Low |

---

## 8. Quick Wins

### Immediate Actions (< 1 hour each)

1. **Fix security TODO:**
```python
# backend/app/api/v1/sms.py:394
# Replace: return True  # TODO: Implement proper signature verification
# With actual Twilio signature verification
```

2. **Add Prettier config:**
```json
// frontend/.prettierrc
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5",
  "printWidth": 100
}
```

3. **Add Ruff config to pyproject.toml:**
```toml
[tool.ruff]
line-length = 88
select = ["E", "F", "W", "I", "UP", "B"]
target-version = "py311"
```

4. **Create get_or_404 helper:**
```python
# backend/app/api/v1/dependencies.py
from typing import TypeVar
T = TypeVar('T')

def get_or_404(obj: T | None, resource: str = "Resource") -> T:
    if obj is None:
        raise HTTPException(status_code=404, detail=f"{resource} not found")
    return obj
```

---

## Appendix: Analysis Methodology

- **Static Analysis:** ESLint (frontend), TypeScript compiler
- **Circular Dependencies:** Python AST-based import graph analysis with DFS cycle detection
- **Code Complexity:** AST-based cyclomatic complexity estimation (branches + 1)
- **Duplication Detection:** Pattern-based search across API routes, pages, and services
- **Comment Scanning:** Regex-based grep for TODO/FIXME/HACK markers

---

*Report generated by automated codebase health analysis*
