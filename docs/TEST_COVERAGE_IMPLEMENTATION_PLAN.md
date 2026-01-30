# Test Coverage Implementation Plan

This document outlines the plan to improve test coverage across the LSC library system codebase.

## Executive Summary

- **Current State**: ~2,412 tests (1,326 backend, 1,086 frontend)
- **Target State**: ~4,000+ tests with 70%+ coverage enforced across both stacks
- **Critical Gap**: Frontend API services have **0% coverage** (37 service files)

---

## Phase 1: Frontend API Services (CRITICAL - Week 1)

**Priority**: HIGHEST
**Current Coverage**: 0%
**Target Coverage**: 90%+

### Services to Test (in priority order)

| Service File | Functions | Priority | Est. Tests |
|-------------|-----------|----------|------------|
| `auth-api.ts` | 13 | P0 | 40-50 |
| `circulation-api.ts` | 11 | P0 | 35-45 |
| `catalog-api.ts` | 2 | P0 | 10-15 |
| `reports-api.ts` | 10 | P1 | 30-40 |
| `staff-api.ts` | TBD | P1 | 20-30 |
| `events-api.ts` | TBD | P1 | 15-20 |
| `board-api.ts` | TBD | P1 | 15-20 |
| `collections-api.ts` | TBD | P2 | 10-15 |
| `notifications-api.ts` | TBD | P2 | 10-15 |
| `acquisition-api.ts` | TBD | P2 | 20-30 |
| `analytics-api.ts` | TBD | P2 | 15-20 |
| `learning-paths-api.ts` | TBD | P2 | 15-20 |
| `reading-programs-api.ts` | TBD | P2 | 15-20 |
| `makerspace-api.ts` | TBD | P2 | 15-20 |
| `edi-api.ts` | TBD | P3 | 15-20 |
| `indie-api.ts` | TBD | P3 | 15-20 |
| `overdrive-api.ts` | TBD | P3 | 10-15 |
| `cataloging-api.ts` | TBD | P3 | 10-15 |
| `community-api.ts` | TBD | P3 | 10-15 |
| `knowledge-base-api.ts` | TBD | P3 | 10-15 |
| `ai-tools-api.ts` | TBD | P3 | 10-15 |
| `inventory-api.ts` | TBD | P3 | 10-15 |
| `announcements-api.ts` | TBD | P3 | 10-15 |
| `training-api.ts` | TBD | P3 | 10-15 |
| `reading-gamification-api.ts` | TBD | P3 | 15-20 |
| `certificates-api.ts` | TBD | P3 | 10-15 |
| `patron-segmentation-api.ts` | TBD | P3 | 10-15 |
| `library-agents-api.ts` | TBD | P3 | 10-15 |
| `linked-data-api.ts` | TBD | P3 | 10-15 |
| `lifecycle-api.ts` | TBD | P3 | 10-15 |
| `patron-communication-api.ts` | TBD | P3 | 10-15 |
| `privacy-api.ts` | TBD | P3 | 10-15 |
| `streaming-api.ts` | TBD | P3 | 10-15 |
| `homeboundApi.ts` | TBD | P3 | 10-15 |

### Test Pattern for Frontend Services

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { functionName } from '@/services/service-api'
import * as apiClient from '@/lib/api-client'

vi.mock('@/lib/api-client')

describe('ServiceName API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('functionName', () => {
    it('should return data on successful request', async () => {
      vi.mocked(apiClient.fetchApi).mockResolvedValue({ data: 'test' })
      const result = await functionName('token')
      expect(result).toEqual({ data: 'test' })
      expect(apiClient.fetchApi).toHaveBeenCalledWith('/endpoint', { token: 'token' })
    })

    it('should throw user-friendly error on API error', async () => {
      const apiError = new Error('Not found') as apiClient.ApiError
      apiError.status = 404
      apiError.detail = 'Not found'
      vi.mocked(apiClient.fetchApi).mockRejectedValue(apiError)
      vi.mocked(apiClient.isApiError).mockReturnValue(true)

      await expect(functionName('token')).rejects.toThrow('Not found')
    })

    it('should re-throw non-API errors', async () => {
      vi.mocked(apiClient.fetchApi).mockRejectedValue(new Error('Network error'))
      vi.mocked(apiClient.isApiError).mockReturnValue(false)

      await expect(functionName('token')).rejects.toThrow('Network error')
    })
  })
})
```

### What to Test

For each API function:
1. **Happy path**: Successful request returns expected data
2. **API errors**: 400, 401, 403, 404, 500 responses throw appropriate errors
3. **Network errors**: Connection failures are handled
4. **Input validation**: Query params, body data are correctly formatted
5. **Token handling**: Authorization header is properly included
6. **Edge cases**: Empty responses, null values, malformed data

---

## Phase 2: Backend Services (HIGH - Week 2)

**Priority**: HIGH
**Current Coverage**: 35%
**Target Coverage**: 80%+

### Untested Services (Priority Order)

#### P0 - Critical Business Logic
- `acquisition_service.py` (if exists)
- `vendor_service.py` (if exists)
- `po_facade_service.py`
- `analytics_service.py`
- `strategic_service.py`

#### P1 - Integration Services
- `federated_search/base_client.py`
- `federated_search/sru_client.py`
- `federated_search/deduplication.py`
- `federated_search/config_manager.py`
- `edi/edi_generator.py`
- `edi/edi_parser.py`
- `edi/edi_processor.py`
- `edi/edi_reconciliation.py`
- `edi/edi_transport.py`

#### P2 - Feature Services
- `equipment_service.py`
- `equipment_reports_service.py`
- `room_service.py`
- `makerspace_service.py`
- `recommendation_service.py`
- `cannabis_strain_service.py`
- `schema_org_service.py`

#### P3 - Supporting Services
- `branch_reporting_service.py`
- `meeting_prep_service.py`
- `consortium_service.py`
- `consortium_billing_service.py`
- `cover_service.py`
- `trending_service.py`
- `usage_statistics_service.py`
- `virus_scanner.py`

### Test Pattern for Backend Services

```python
import pytest
from unittest.mock import Mock, patch, AsyncMock
from app.services.service_name import ServiceName

@pytest.fixture
def mock_db():
    return AsyncMock()

@pytest.fixture
def service(mock_db):
    return ServiceName(mock_db)

class TestServiceName:
    @pytest.mark.asyncio
    async def test_method_returns_expected_result(self, service, mock_db):
        # Arrange
        mock_db.query.return_value = [{"id": 1, "name": "Test"}]

        # Act
        result = await service.method()

        # Assert
        assert result == [{"id": 1, "name": "Test"}]
        mock_db.query.assert_called_once()

    @pytest.mark.asyncio
    async def test_method_handles_not_found(self, service, mock_db):
        mock_db.query.return_value = None

        with pytest.raises(NotFoundException):
            await service.method(id=999)

    @pytest.mark.asyncio
    async def test_method_handles_database_error(self, service, mock_db):
        mock_db.query.side_effect = DatabaseError("Connection failed")

        with pytest.raises(ServiceError):
            await service.method()
```

---

## Phase 3: Frontend Pages & Components (MEDIUM - Week 3)

**Priority**: MEDIUM
**Current Coverage**: Pages 8%, Components 10%
**Target Coverage**: 60%+ pages, 50%+ components

### Priority Pages to Test

1. **Staff Dashboard** - Core staff functionality
2. **Admin Settings** - System configuration
3. **Patron Management** - User administration
4. **Checkout/Checkin** - Core circulation
5. **Reports Dashboard** - Analytics views
6. **Board Governance** - Meeting management
7. **Acquisition/Ordering** - Collection development

### Priority Components to Test

1. **Form components** - Input, Select, Checkbox, etc.
2. **Data tables** - Sorting, filtering, pagination
3. **Modal dialogs** - Confirmation, forms
4. **Navigation** - Menus, tabs, breadcrumbs
5. **Search components** - Autocomplete, filters
6. **Card components** - Item cards, user cards

---

## Phase 4: E2E Tests (MEDIUM - Week 4)

**Priority**: MEDIUM
**Current Coverage**: 19 tests (public pages only)
**Target Coverage**: 50+ tests covering critical workflows

### Critical User Flows to Test

1. **Patron Journey**
   - Register → Login → Browse catalog → Place hold → Checkout
   - View account → Renew items → Pay fines

2. **Staff Journey**
   - Login → Check in items → Process holds → Manage patron accounts
   - Generate reports → Handle fines/waivers

3. **Admin Journey**
   - System settings → User management → Role/permission configuration
   - Branch management → Policy configuration

### E2E Test Pattern (Playwright)

```typescript
import { test, expect } from '@playwright/test'

test.describe('Patron Checkout Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login')
    await page.fill('[name="email"]', 'patron@test.com')
    await page.fill('[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await page.waitForURL('/account')
  })

  test('can search and place hold on item', async ({ page }) => {
    await page.goto('/catalog')
    await page.fill('[name="search"]', 'Harry Potter')
    await page.click('button[type="submit"]')

    await expect(page.locator('.search-results')).toBeVisible()
    await page.click('.item-card >> text=Place Hold')

    await expect(page.locator('.toast-success')).toContainText('Hold placed')
  })
})
```

---

## Implementation Schedule

### Week 1: Frontend API Services
- Day 1-2: auth-api, circulation-api, catalog-api tests
- Day 3-4: reports-api, staff-api, events-api tests
- Day 5: board-api, collections-api, notifications-api tests

### Week 2: Backend Services
- Day 1-2: EDI services tests
- Day 3-4: Federated search services tests
- Day 5: Analytics, equipment, room services tests

### Week 3: Frontend Pages & Components
- Day 1-2: Staff dashboard, admin pages tests
- Day 3-4: Form and data table component tests
- Day 5: Modal and navigation component tests

### Week 4: E2E & Integration
- Day 1-2: Patron journey E2E tests
- Day 3-4: Staff journey E2E tests
- Day 5: Coverage enforcement, CI/CD integration

---

## CI/CD Integration

### Add Coverage Threshold to Frontend

```javascript
// vitest.config.ts
export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      thresholds: {
        statements: 70,
        branches: 70,
        functions: 70,
        lines: 70,
      },
    },
  },
})
```

### GitHub Actions Workflow

```yaml
# .github/workflows/test.yml
- name: Run Frontend Tests with Coverage
  run: npm run test:coverage
  working-directory: frontend

- name: Check Coverage Threshold
  run: |
    COVERAGE=$(cat coverage/coverage-summary.json | jq '.total.lines.pct')
    if (( $(echo "$COVERAGE < 70" | bc -l) )); then
      echo "Coverage $COVERAGE% is below threshold of 70%"
      exit 1
    fi
```

---

## Quick Wins (Can do immediately)

1. **Enable coverage reporting** - Add `--coverage` to test scripts
2. **Add coverage badge** - Show coverage status in README
3. **Create test file stubs** - Generate empty test files for all services
4. **Add snapshot tests** - Quick coverage for complex component outputs

---

## Success Metrics

| Metric | Current | Target | Stretch |
|--------|---------|--------|---------|
| Total Tests | 2,412 | 4,000+ | 5,000+ |
| Frontend Service Coverage | 0% | 70% | 90% |
| Backend Service Coverage | 35% | 70% | 85% |
| Page Coverage | 8% | 50% | 70% |
| Component Coverage | 10% | 40% | 60% |
| E2E Test Count | 19 | 50 | 100 |

---

## File Naming Conventions

- Frontend: `frontend/src/__tests__/services/{service-name}.test.ts`
- Backend: `backend/tests/unit/test_{service_name}.py`
- E2E: `frontend/e2e/{feature-name}.spec.ts`

---

## Next Steps

1. Review and approve this plan
2. Begin Phase 1 implementation (frontend API services)
3. Set up coverage reporting in CI/CD
4. Track progress weekly
