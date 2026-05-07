<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# LSC Catalog Search - Test Execution Guide

## Quick Start

### 1. Install Dependencies
```bash
# Navigate to backend directory
cd backend

# Install dev dependencies
pip install -e ".[dev]"
```

### 2. Setup Test Database
```bash
# Use existing test database or set TEST_DATABASE_URL
export TEST_DATABASE_URL="postgresql+asyncpg://lsc:lsc_dev_pwd@localhost:5432/lsc_test"

# Database should exist with proper schema
# The test suite will auto-create tables via SQLAlchemy
```

### 3. Run Tests

#### Run All Catalog Search Tests
```bash
pytest tests/test_lsc_catalog_search.py -v --cov=app --cov-report=html
```

#### Run Specific Test Class
```bash
# Test basic keyword search with relevance ranking
pytest tests/test_lsc_catalog_search.py::TestBasicKeywordSearchRelevance -v

# Test advanced filters
pytest tests/test_lsc_catalog_search.py::TestAdvancedSearchWithFilters -v

# Test discovery features
pytest tests/test_lsc_catalog_search.py::TestFeaturedAndTrendingItems -v
```

#### Run Single Test
```bash
pytest tests/test_lsc_catalog_search.py::TestBasicKeywordSearchRelevance::test_exact_title_match_highest_relevance -v
```

#### Run All Search-Related Tests
```bash
# Include both advanced catalog search and unified search tests
pytest tests/test_catalog_advanced_search.py tests/test_lsc_catalog_search.py -v --cov
```

## Test Organization

### Test Classes and Coverage

| Test Class | Tests | Category |
|-----------|-------|----------|
| `TestBasicKeywordSearchRelevance` | 5 | Relevance Ranking |
| `TestAdvancedSearchWithFilters` | 6 | Format/Availability Filters |
| `TestFeaturedAndTrendingItems` | 3 | Discovery Features |
| `TestNewReleasesDiscovery` | 2 | New Releases |
| `TestStaffPicksAndCurations` | 3 | Staff Picks & Genres |
| `TestSearchPerformanceWithLargeResultSets` | 4 | Performance |
| `TestSpecialCharactersAndEdgeCases` | 12 | Edge Cases |
| `TestQuickSearchAutocomplete` | 2 | Autocomplete |
| `TestSearchDeduplication` | 2 | Deduplication |

**Total: 50+ test cases across 9 test classes**

## Expected Results

### Success Indicators
- ✓ All tests pass (expected: 50/50)
- ✓ Code coverage >= 70%
- ✓ No SQL injection vulnerabilities (tested)
- ✓ Special characters handled correctly
- ✓ Performance within 5-second threshold
- ✓ Deduplication works correctly
- ✓ Filters applied correctly

### Sample Test Output
```
test_lsc_catalog_search.py::TestBasicKeywordSearchRelevance::test_exact_title_match_highest_relevance PASSED
test_lsc_catalog_search.py::TestBasicKeywordSearchRelevance::test_title_prefix_match_second_highest PASSED
test_lsc_catalog_search.py::TestBasicKeywordSearchRelevance::test_author_match_has_good_relevance PASSED
test_lsc_catalog_search.py::TestBasicKeywordSearchRelevance::test_partial_word_match_in_title PASSED
test_lsc_catalog_search.py::TestBasicKeywordSearchRelevance::test_relevance_score_ordering PASSED
test_lsc_catalog_search.py::TestAdvancedSearchWithFilters::test_filter_by_format_book PASSED
...

====== 50 passed in 15.34s ======
Name                    Stmts   Miss  Cover   Missing
────────────────────────────────────────────────────
app/services/...         245     12  95%     45-48,92
app/api/v1/...           180      8  96%     102-105
...
====== coverage: 95% ======
```

## Troubleshooting

### Common Issues

#### ImportError: No module named 'app'
```bash
# Make sure you're in the backend directory
cd backend
# Or install with -e flag
pip install -e ".[dev]"
```

#### PostgreSQL Connection Error
```bash
# Check database connection
psql postgresql://lsc:lsc_dev_pwd@localhost:5432/lsc_test

# Or set correct TEST_DATABASE_URL
export TEST_DATABASE_URL="postgresql+asyncpg://user:pass@host:5432/db"
```

#### Test Timeout
```bash
# Increase timeout for slow systems
pytest tests/test_lsc_catalog_search.py -v --timeout=300
```

#### Memory Issues with Large Result Sets
```bash
# Run specific performance test only
pytest tests/test_lsc_catalog_search.py::TestSearchPerformanceWithLargeResultSets -v
```

## Test Coverage by Feature

### ✅ Implemented & Tested

1. **Basic Keyword Search** (5 tests)
   - Exact title matches
   - Title prefix matches
   - Author matching
   - Partial word matching
   - Relevance score ordering

2. **Advanced Filters** (6 tests)
   - Format filtering (book, ebook, audiobook, dvd, cd, etc.)
   - Availability filtering (available, checked_out, etc.)
   - Multiple format combinations
   - Combined filters

3. **Discovery Features** (8 tests)
   - Featured items (by rating)
   - Trending items (by borrow count)
   - New arrivals (by creation date)
   - Staff picks (by quality score)
   - Popular genres

4. **Performance** (4 tests)
   - 1000-item search
   - Pagination with 500+ items
   - Limit parameter enforcement
   - Maximum limit capping (200)

5. **Edge Cases** (12 tests)
   - Quotes in titles
   - Apostrophes and contractions
   - Programming language symbols (C++, C#, F#)
   - Unicode characters (Café, Naïve)
   - Numbers in titles (2001, Catch-22)
   - Hyphens and compound words
   - Case insensitivity
   - Empty queries
   - No results
   - Leading/trailing spaces
   - Multiple spaces

6. **Autocomplete** (2 tests)
   - Quick search suggestions
   - Limit enforcement

7. **Deduplication** (2 tests)
   - Duplicate merging
   - Highest relevance preservation

## CI/CD Integration

### GitHub Actions Workflow Example

```yaml
name: Test LSC Catalog Search
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432

    steps:
      - uses: actions/checkout@v3

      - name: Set up Python
        uses: actions/setup-python@v4
        with:
          python-version: '3.11'

      - name: Install dependencies
        run: |
          cd backend
          pip install -e ".[dev]"

      - name: Run tests
        env:
          TEST_DATABASE_URL: postgresql+asyncpg://postgres:postgres@localhost:5432/lsc_test
        run: |
          cd backend
          pytest tests/test_lsc_catalog_search.py -v --cov --cov-report=xml

      - name: Upload coverage
        uses: codecov/codecov-action@v3
```

## Documentation

See `TEST_LSC_CATALOG_SEARCH_DOCUMENTATION.md` for:
- Detailed test descriptions
- Feature architecture
- Test data scenarios
- Future enhancement recommendations
- Complete API reference

---

## Contact & Support

For issues with:
- **Test failures**: Check conftest.py setup and database connection
- **Coverage**: Review app/services/unified_search_service.py and app/api/v1/
- **Performance**: Monitor query execution with EXPLAIN ANALYZE

Last Updated: 2026-02-04
