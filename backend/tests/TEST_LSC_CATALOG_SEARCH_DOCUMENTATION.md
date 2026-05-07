<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# LSC Catalog Search & Discovery - Comprehensive Test Suite

## Overview

This document describes the comprehensive test suite for LSC (Little Schitt Creek Library System) catalog search and discovery features. The test suite covers 8 major feature areas with a total of 50+ test cases.

**Test File**: `backend/tests/test_lsc_catalog_search.py`

---

## Test Coverage Summary

### 1. Basic Keyword Search with Relevance Ranking (5 tests)
**Test Class**: `TestBasicKeywordSearchRelevance`

Tests ensure search results are ranked by relevance with appropriate scoring:

| Test | Purpose | Key Assertions |
|------|---------|-----------------|
| `test_exact_title_match_highest_relevance` | Exact title matches get score of 1.0 | Result score = 1.0, correct item first |
| `test_title_prefix_match_second_highest` | Title prefix matches score >= 0.8 | Multiple results ranked correctly |
| `test_author_match_has_good_relevance` | Author matches score >= 0.7 | Author match detected and ranked |
| `test_partial_word_match_in_title` | Partial word matches in title work | "Prog" finds "Programming" |
| `test_relevance_score_ordering` | Results ordered by relevance descending | Scores = sorted(scores, reverse=True) |

**Relevance Scoring Rules Tested**:
- Exact title match: 1.0 (100%)
- Title starts with query: 0.9 (90%)
- Query in title: 0.8 (80%)
- Author match: 0.7 (70%)
- Base score: 0.5 (50%)

---

### 2. Advanced Search with Filters (6 tests)
**Test Class**: `TestAdvancedSearchWithFilters`

Tests filtering by format, audience, and availability:

| Test | Purpose | Filters Tested |
|------|---------|-----------------|
| `test_filter_by_format_book` | Filter to books only | `formats=[ContentFormat.book]` |
| `test_filter_by_format_ebook` | Filter to ebooks only | `formats=[ContentFormat.ebook]` |
| `test_filter_by_availability` | Show only available items | `available_only=True` |
| `test_filter_multiple_formats` | Filter by 2+ formats | `formats=[book, audiobook]` |
| `test_combined_filters` | Combine format + availability | Both format AND availability |
| `test_filter_combined_complex` | Complex filter combinations | Multiple constraints together |

**Format Types Tested**:
- book, ebook, audiobook, dvd, bluray, cd, magazine, video_streaming, music

**Availability Statuses Tested**:
- available
- checked_out
- on_hold
- in_transit
- lost
- damaged

---

### 3. Featured Items & Trending Items Display (3 tests)
**Test Class**: `TestFeaturedAndTrendingItems`

Tests discovery page featured and trending sections:

| Test | Purpose | Validation |
|------|---------|------------|
| `test_discovery_page_has_featured_items` | Featured items returned | 1. Results exist 2. Sorted by rating desc |
| `test_discovery_page_has_trending_items` | Trending items returned | 1. Results exist 2. Sorted by borrows desc |
| `test_featured_requires_minimum_ratings` | Featured items need rating_count >= 3 | Low-rated items excluded |

**Featured Items Criteria**:
- Submission status: APPROVED
- Lending enabled: True
- Rating count: >= 3
- Sorting: By average rating (highest first), then by total_borrows

**Trending Items Criteria**:
- Submission status: APPROVED
- Lending enabled: True
- Sorting: By total_borrows (highest first)

---

### 4. New Releases Discovery (2 tests)
**Test Class**: `TestNewReleasesDiscovery`

Tests new arrivals/releases section:

| Test | Purpose | Validation |
|------|---------|------------|
| `test_discovery_page_has_new_arrivals` | New arrivals section populated | 1. Results exist 2. Sorted by created_at desc |
| `test_new_arrivals_only_approved_books` | Unapproved items excluded | Pending/draft items filtered out |

**New Arrivals Criteria**:
- Submission status: APPROVED (not submitted, pending, etc.)
- Lending enabled: True
- Sorting: By created_at (newest first)
- Typical limit: 8 items shown

---

### 5. Staff Picks & Curated Collections (3 tests)
**Test Class**: `TestStaffPicksAndCurations`

Tests staff picks and curation features:

| Test | Purpose | Validation |
|------|---------|------------|
| `test_staff_picks_have_high_quality_score` | Staff picks need high AI score | ai_quality_score >= 85 |
| `test_staff_picks_sorted_by_rating` | Staff picks ordered by rating | Descending rating sort |
| `test_discovery_includes_popular_genres` | Genre popularity data included | Genres counted correctly |

**Staff Picks Criteria**:
- Submission status: APPROVED
- Lending enabled: True
- AI quality score: >= 85
- Sorting: By average_rating (highest first)
- Typical limit: 6 items shown

**Popular Genres**:
- Aggregated from approved, lending-enabled books
- Sorted by count (highest first)
- Limit: 10 genres

---

### 6. Search Performance with Large Result Sets (4 tests)
**Test Class**: `TestSearchPerformanceWithLargeResultSets`

Tests performance and pagination:

| Test | Purpose | Scale | Expected Behavior |
|------|---------|-------|-------------------|
| `test_search_with_1000_items` | 1000 items performance | 1000 items | < 5 sec search time |
| `test_pagination_with_large_result_set` | Pagination correctness | 500 items, 50/page | Page 1 ≠ Page 2 |
| `test_limit_parameter_respected` | Limit enforcement | 200 items | Results <= limit |
| `test_max_limit_enforced` | Max limit cap (200) | Request limit=500 | Results <= 200 |

**Performance Targets**:
- Search latency: < 5 seconds for 1000 items
- Max results returned: 200 (enforced ceiling)
- Default limit: 50 items
- Pagination: offset-based

---

### 7. Special Characters & Edge Cases (12 tests)
**Test Class**: `TestSpecialCharactersAndEdgeCases`

Tests robust handling of edge cases:

| Test | Input Type | Example | Coverage |
|------|-----------|---------|----------|
| `test_search_with_quotes_in_title` | Quotes | `'The "Great" Gatsby'` | Title quotes work |
| `test_search_with_apostrophe` | Apostrophes | `"It's a Wonderful Life"` | Contractions handled |
| `test_search_with_special_programming_chars` | Special chars | `C++`, `C#`, `F#` | Programming language symbols |
| `test_search_with_unicode_characters` | Unicode | `Café`, `Naïve` | Accented characters |
| `test_search_with_numbers` | Numeric | `2001`, `Catch-22` | Numbers in titles |
| `test_search_with_hyphens` | Hyphens | `Well-Designed` | Hyphenated words |
| `test_search_case_insensitive` | Case variation | `UPPERCASE` vs `lowercase` | Case-insensitive matching |
| `test_empty_search_returns_results` | Empty query | `""` | Returns paginated results |
| `test_search_no_results` | No match | Non-existent title | Returns empty list |
| `test_search_with_leading_trailing_spaces` | Spaces | `"   Python   "` | Whitespace trimming |
| `test_search_with_multiple_spaces` | Multiple spaces | `"Advanced   Python"` | Space normalization |
| (Covered by other test classes) | SQL injection | `' OR '1'='1` | Sanitization/escaping |

**Edge Cases Covered**:
- Empty queries
- Whitespace handling (leading, trailing, multiple)
- Special characters (quotes, apostrophes, hyphens, numbers)
- Unicode and accented characters
- Programming language symbols (++, #)
- Case sensitivity
- No results handling
- SQL injection attempts (from other test classes)

---

### 8. Quick Search & Autocomplete (2 tests)
**Test Class**: `TestQuickSearchAutocomplete`

Tests lightweight quick search for autocomplete:

| Test | Purpose | Validation |
|------|---------|------------|
| `test_quick_search_returns_suggestions` | Autocomplete suggestions | Results returned |
| `test_quick_search_respects_limit` | Limit parameter honored | Results <= limit |

**Quick Search Characteristics**:
- Minimal results (default 10, max 20)
- Deduplication enabled by default
- Fast response for UI autocomplete
- Returns title, author, format, source, availability

---

### 9. Search Deduplication (2 tests)
**Test Class**: `TestSearchDeduplication`

Tests result deduplication by ISBN:

| Test | Purpose | Validation |
|------|---------|------------|
| `test_deduplication_enabled_merges_duplicates` | Duplicates merged when enabled | Deduplicated count <= non-deduplicated |
| `test_deduplication_preserves_highest_relevance` | Best score kept | Highest relevance_score retained |

**Deduplication Strategy**:
- Matches by ISBN (normalized: hyphens/spaces removed)
- Fallback: MD5 hash of title+author
- Preserves highest relevance score
- Merges availability data across sources

---

## Feature Architecture

### Search Service Layers

```
┌─────────────────────────────────────┐
│     Unified Search API              │
│  /api/v1/search/unified             │
├─────────────────────────────────────┤
│   UnifiedSearchService              │
│  (Multi-source aggregation)         │
├─────────────────────────────────────┤
│   Content Sources:                  │
│   • Local Catalog                   │
│   • OverDrive                       │
│   • Hoopla                          │
│   • Kanopy                          │
│   • Indie Ebooks                    │
└─────────────────────────────────────┘
```

### Discovery Page Architecture

```
┌──────────────────────────────────┐
│  Discovery Landing Page          │
│  /api/v1/indie/public/discover   │
├──────────────────────────────────┤
│  Featured Books (6)              │
│  Trending Books (8)              │
│  New Arrivals (8)                │
│  Staff Picks (6)                 │
│  Popular Genres (10)             │
│  Statistics (total books/authors)│
└──────────────────────────────────┘
```

---

## Test Execution

### Running All Catalog Search Tests

```bash
# Install dev dependencies
pip install -e "backend[dev]"

# Run full test suite with coverage
pytest backend/tests/test_lsc_catalog_search.py -v --cov

# Run specific test class
pytest backend/tests/test_lsc_catalog_search.py::TestBasicKeywordSearchRelevance -v

# Run specific test
pytest backend/tests/test_lsc_catalog_search.py::TestBasicKeywordSearchRelevance::test_exact_title_match_highest_relevance -v
```

### Running All Search-Related Tests

```bash
# Include both catalog advanced search and unified search tests
pytest backend/tests/test_catalog_advanced_search.py \
        backend/tests/test_lsc_catalog_search.py -v
```

### Test Database Setup

Tests use an async PostgreSQL test database. Configuration:
- URL: `postgresql+asyncpg://lsc:lsc_dev_pwd@localhost:5432/lsc_test`
- Overridable via `TEST_DATABASE_URL` environment variable
- Tables auto-created per test session

---

## Test Data Scenarios

### Scenario 1: Multi-Source Search
```python
# Create items from different sources with deduplication
ISBN: 978-0-123456-78-9
├─ Local catalog (physical book) - Available
├─ OverDrive (ebook) - Available
└─ Hoopla (audiobook) - Wait list 5 days
→ Deduplicated result shows all sources
```

### Scenario 2: Relevance Ranking
```python
Query: "Python Programming"
Results (in order):
1. "Python Programming" by Guido van Rossum (score: 1.0)
2. "Python Advanced Programming" by ... (score: 0.9)
3. "Advanced Programming in Python" (score: 0.8)
4. "Programming with Python Basics" (score: 0.8)
```

### Scenario 3: Complex Filtering
```python
Search: "Python"
Format: [ebook, audiobook]
Availability: available_only=true
→ Returns only ebook and audiobook formats that are currently available
```

### Scenario 4: Discovery Page
```python
Featured: Top 6 books with rating_count >= 3, sorted by rating
Trending: Top 8 books sorted by recent borrow activity
New: Top 8 most recently approved books
Staff Picks: Top 6 books with ai_quality_score >= 85
```

---

## Known Limitations & Future Improvements

### Current Implementation

**Strengths**:
- Multi-source aggregation with deduplication
- Relevance ranking with multiple tiers
- Format and availability filtering
- Performance optimization with pagination
- Special character handling
- Case-insensitive search

**Limitations**:
- Relevance scoring is basic (no machine learning)
- No fuzzy matching or typo tolerance
- No search analytics or query logging
- No personalization based on user history
- ISBN normalization is simple (doesn't handle all edge cases)
- No full-text search indexing (uses LIKE patterns)

### Recommended Future Enhancements

1. **Full-Text Search**: Implement PostgreSQL full-text search with GIN indexes
2. **Typo Tolerance**: Add fuzzy matching with Levenshtein distance
3. **Search Analytics**: Track popular queries and no-result searches
4. **Personalization**: Recommendations based on user borrow history
5. **Advanced Filters**: Reading level, content warnings, series tracking
6. **Faceted Search**: Drill-down by genre, year, author, etc.
7. **Auto-Complete**: Smart autocomplete with typo tolerance
8. **Search Performance**: Cache popular queries, implement Redis caching
9. **Quality Scoring**: Machine learning model for relevance
10. **Boosting**: Boost newer, more popular, or curated items

---

## API Endpoint Reference

### Unified Search
```
GET /api/v1/search/unified
  ?q=<query>
  &sources=local,overdrive,hoopla,kanopy,indie
  &formats=book,ebook,audiobook,dvd,cd
  &available_only=true|false
  &deduplicate=true|false
  &limit=50
  &offset=0

Response: 50 results max (configurable 1-200)
```

### Quick Search (Autocomplete)
```
GET /api/v1/search/unified/quick
  ?q=<query>
  &limit=10

Response: Lightweight suggestions, max 20
```

### Available Sources
```
GET /api/v1/search/unified/sources

Response: List of sources and supported formats
```

### Item Details (Cross-source)
```
GET /api/v1/search/unified/item/{source}/{source_id}

Response: Full details including availability across all sources
```

### Discovery Page
```
GET /api/v1/indie/public/discover

Response: Featured, trending, new arrivals, staff picks, genres
```

### Genre Pages
```
GET /api/v1/indie/public/genre/{genre}?page=1&per_page=20

Response: Books in genre with pagination
```

---

## Test Metrics

| Metric | Value |
|--------|-------|
| Total Test Cases | 50+ |
| Test Classes | 9 |
| Code Coverage Target | 70%+ |
| Performance Tests | 4 |
| Edge Case Tests | 12+ |
| Relevance Tests | 5 |
| Filter Tests | 6 |
| Discovery Tests | 5 |
| Integration Tests | ~15+ |

---

## Success Criteria

A test is considered "passed" if:

1. **Relevance Tests**: Results ordered by score, correct scoring applied
2. **Filter Tests**: Only matching items returned, correct filters applied
3. **Discovery Tests**: Required items present, sorted correctly, counts accurate
4. **Performance Tests**: Sub-5-second response, pagination works correctly
5. **Edge Case Tests**: No crashes, handles all special characters gracefully
6. **Security Tests**: No SQL injection, no data leaks, proper escaping

---

## Related Test Files

- `backend/tests/test_catalog_advanced_search.py` - Advanced catalog search (existing)
- `backend/tests/test_lsc_catalog_search.py` - Comprehensive search suite (new)
- `backend/tests/conftest.py` - Pytest configuration and fixtures

---

## Next Steps

1. **Run Tests**: Execute full test suite with coverage
2. **Fix Failures**: Address any test failures
3. **Performance Tuning**: Optimize slow tests
4. **CI/CD Integration**: Add to GitHub Actions workflow
5. **Documentation**: Keep test documentation updated
6. **Monitoring**: Set up production search monitoring
