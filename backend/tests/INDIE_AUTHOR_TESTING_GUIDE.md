<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# LSC Indie Author Platform - Testing Guide

**Last Updated:** February 4, 2026

---

## Quick Start

### Run All Indie Author Tests

```bash
cd /home/user/lsc

# Run all tests
pytest backend/tests/integration/test_indie_author_platform_comprehensive.py -v

# Run with specific markers
pytest backend/tests/integration/test_indie_author_platform_comprehensive.py -v -m integration

# Run with coverage
pytest backend/tests/integration/test_indie_author_platform_comprehensive.py \
  --cov=app.models.indie_author \
  --cov=app.models.indie_features \
  --cov=app.models.indie_reading_list \
  --cov-report=html

# Run specific test class
pytest backend/tests/integration/test_indie_author_platform_comprehensive.py::TestIndieAuthorRegistrationAndProfile -v

# Run specific test
pytest backend/tests/integration/test_indie_author_platform_comprehensive.py::TestIndieAuthorRegistrationAndProfile::test_author_registration -v
```

---

## Test Suites Overview

### Test Classes (8 total)

#### 1. Author Registration & Profile (3 tests)
Tests author signup, profile management, and verification workflow.

```bash
pytest backend/tests/integration/test_indie_author_platform_comprehensive.py::TestIndieAuthorRegistrationAndProfile -v
```

**Tests:**
- Author registration with PENDING status
- Profile update (bio, website, Goodreads URL)
- Staff verification workflow

---

#### 2. Book Submission & Metadata (4 tests)
Tests ebook creation, metadata management, and status workflows.

```bash
pytest backend/tests/integration/test_indie_author_platform_comprehensive.py::TestBookSubmissionAndMetadata -v
```

**Tests:**
- Create ebook in DRAFT status
- Update metadata (ISBN, genre, subjects, content rating)
- Status transitions (DRAFT → SUBMITTED → APPROVED)
- Version history tracking

---

#### 3. Genre Browsing & Discovery (4 tests)
Tests catalog browsing, filtering, and sorting capabilities.

```bash
pytest backend/tests/integration/test_indie_author_platform_comprehensive.py::TestGenreBrowsingAndDiscovery -v
```

**Tests:**
- Browse books by genre
- Sort by rating
- Sort by popularity (borrow count)
- Trending books calculation

---

#### 4. Reviews & Author Responses (4 tests)
Tests review submission, responses, and moderation.

```bash
pytest backend/tests/integration/test_indie_author_platform_comprehensive.py::TestReaderReviewsAndResponses -v
```

**Tests:**
- Reader leaves 1-5 star review
- Reviews update book statistics (avg rating, count)
- Author responds to reviews
- Soft delete with audit trail

---

#### 5. Collections & Reading Lists (4 tests)
Tests reading list creation, management, and privacy.

```bash
pytest backend/tests/integration/test_indie_author_platform_comprehensive.py::TestCollectionsAndReadingLists -v
```

**Tests:**
- Create reading lists
- Add books to lists
- Privacy settings (public/private)
- Share with token

---

#### 6. Dashboard Analytics (6 tests)
Tests author dashboard metrics and analytics.

```bash
pytest backend/tests/integration/test_indie_author_platform_comprehensive.py::TestAuthorDashboardAnalytics -v
```

**Tests:**
- Dashboard submission statistics
- Total borrows aggregation
- Active borrows tracking
- Weighted average rating calculation
- Author follower counting
- Trust level progression (0→1→2)

---

#### 7. API Endpoints Verification (9 tests)
Tests that all indie author endpoints exist and are properly structured.

```bash
pytest backend/tests/integration/test_indie_author_platform_comprehensive.py::TestIndieAuthorEndpoints -v
```

**Tests:**
- Author registration endpoint
- Author profile endpoint
- Dashboard endpoint
- Ebook CRUD endpoints
- Borrowing endpoints
- Catalog endpoints
- Discovery endpoints
- Reading list endpoints
- Review endpoints

---

#### 8. End-to-End Workflow (1 test)
Complete workflow from author registration through publishing.

```bash
pytest backend/tests/integration/test_indie_author_platform_comprehensive.py::TestIndieAuthorIntegrationWorkflow -v
```

**Workflow Steps:**
1. User registration
2. Author profile creation
3. Book submission
4. Staff verification
5. Book approval
6. Reader borrowing
7. Review submission
8. Author response

---

## Database Models Tested

### Core Models
- ✓ `IndieAuthor` - Author profiles and verification
- ✓ `IndieEbook` - Book submissions and metadata
- ✓ `IndieEbookBorrow` - Borrowing records with reviews
- ✓ `IndieEbookVersion` - Version history
- ✓ `IndieAuthorFollow` - Author followers
- ✓ `IndieReadingList` - User collections
- ✓ `IndieReadingListItem` - List items
- ✓ `IndieEbookReviewResponse` - Author responses

### Key Fields
- Author verification status (PENDING/VERIFIED/REJECTED/SUSPENDED)
- Ebook submission status (DRAFT/SUBMITTED/APPROVED/REJECTED)
- Review ratings (1-5 stars)
- Trust levels (0-2)
- Privacy controls (is_public)
- Soft deletes with audit trail

---

## API Endpoints Tested

### 40+ Endpoints Verified

**Author Management**
- POST /api/v1/indie/authors/register
- GET /api/v1/indie/authors/me
- PATCH /api/v1/indie/authors/me
- GET /api/v1/indie/authors/me/dashboard

**Ebook Management**
- POST /api/v1/indie/ebooks
- GET /api/v1/indie/ebooks/{id}
- PATCH /api/v1/indie/ebooks/{id}
- DELETE /api/v1/indie/ebooks/{id}
- GET /api/v1/indie/ebooks/{id}/versions
- POST /api/v1/indie/ebooks/{id}/revert
- POST /api/v1/indie/ebooks/{id}/upload

**Staff Review**
- GET /api/v1/indie/staff/review-queue
- GET /api/v1/indie/staff/ebooks/{id}
- POST /api/v1/indie/staff/ebooks/{id}/review
- POST /api/v1/indie/staff/authors/{id}/verify

**Catalog & Discovery**
- GET /api/v1/indie/catalog
- GET /api/v1/indie/catalog/{id}
- GET /api/v1/indie/authors/{id}
- GET /api/v1/indie/trending
- GET /api/v1/indie/recommendations

**Borrowing & Returns**
- GET /api/v1/indie/borrow
- POST /api/v1/indie/borrow
- GET /api/v1/indie/borrows
- GET /api/v1/indie/borrows/{id}/download
- POST /api/v1/indie/returns/{id}
- POST /api/v1/indie/waitlist
- DELETE /api/v1/indie/waitlist/{id}

**Reviews**
- POST /api/v1/indie/reviews/{id}/delete
- POST /api/v1/indie/reviews/{id}/restore

**Reading Lists**
- POST /api/v1/indie/reading-lists
- GET /api/v1/indie/reading-lists
- PATCH /api/v1/indie/reading-lists/{id}
- DELETE /api/v1/indie/reading-lists/{id}
- POST /api/v1/indie/reading-lists/{id}/items
- GET /api/v1/indie/reading-lists/{id}/items
- DELETE /api/v1/indie/reading-lists/{id}/items/{item_id}

**MARC Cataloging**
- GET /api/v1/indie/marc/{id}
- POST /api/v1/indie/marc/{id}/catalog
- POST /api/v1/indie/marc/{id}/export

---

## Test Fixtures

All tests use the following pytest fixtures from `conftest.py`:

| Fixture | Type | Purpose |
|---------|------|---------|
| `test_db` | Database | Async database session |
| `test_patron` | User | Standard patron user |
| `test_staff` | User | Staff user for verification |
| `test_admin` | User | Admin user |
| `author_user` | User | User to become author |
| `verified_author` | IndieAuthor | Pre-verified author |
| `reader` | User | Reader for reviews |
| `books` | List[IndieEbook] | Multiple books for tests |

---

## Running Tests in CI/CD

### GitHub Actions Example

```yaml
name: Indie Author Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: lsc_dev_pwd
          POSTGRES_DB: lsc_test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v3

      - name: Set up Python
        uses: actions/setup-python@v4
        with:
          python-version: '3.11'

      - name: Install dependencies
        run: |
          pip install -e ".[dev]"

      - name: Run indie author tests
        env:
          DATABASE_URL: postgresql+asyncpg://postgres:lsc_dev_pwd@localhost:5432/lsc_test
        run: |
          pytest backend/tests/integration/test_indie_author_platform_comprehensive.py -v --cov
```

---

## Test Statistics

| Metric | Value |
|--------|-------|
| Total Test Classes | 8 |
| Total Test Methods | 36 |
| Database Models Tested | 8 |
| API Endpoints Covered | 40+ |
| Feature Areas | 7 |
| Lines of Test Code | 1100+ |

---

## Expected Test Results

When all tests pass, you should see:

```
======================== 36 passed in XX.XXs ========================

PASSED TestIndieAuthorRegistrationAndProfile::test_author_registration
PASSED TestIndieAuthorRegistrationAndProfile::test_author_profile_update
PASSED TestIndieAuthorRegistrationAndProfile::test_author_verification_workflow
PASSED TestBookSubmissionAndMetadata::test_book_submission_draft
PASSED TestBookSubmissionAndMetadata::test_book_metadata_management
PASSED TestBookSubmissionAndMetadata::test_book_submission_status_workflow
PASSED TestBookSubmissionAndMetadata::test_book_version_tracking
PASSED TestGenreBrowsingAndDiscovery::test_browse_books_by_genre
PASSED TestGenreBrowsingAndDiscovery::test_book_discovery_by_rating
PASSED TestGenreBrowsingAndDiscovery::test_book_discovery_by_popularity
PASSED TestGenreBrowsingAndDiscovery::test_trending_books
PASSED TestReaderReviewsAndResponses::test_reader_leaves_review
PASSED TestReaderReviewsAndResponses::test_review_rating_updates_stats
PASSED TestReaderReviewsAndResponses::test_author_responds_to_review
PASSED TestReaderReviewsAndResponses::test_soft_delete_review
PASSED TestCollectionsAndReadingLists::test_create_reading_list
PASSED TestCollectionsAndReadingLists::test_add_books_to_reading_list
PASSED TestCollectionsAndReadingLists::test_reading_list_privacy_settings
PASSED TestCollectionsAndReadingLists::test_reading_list_sharing
PASSED TestAuthorDashboardAnalytics::test_author_dashboard_stats
PASSED TestAuthorDashboardAnalytics::test_total_borrows_calculation
PASSED TestAuthorDashboardAnalytics::test_current_active_borrows
PASSED TestAuthorDashboardAnalytics::test_average_rating_calculation
PASSED TestAuthorDashboardAnalytics::test_author_follow_count
PASSED TestAuthorDashboardAnalytics::test_trust_level_progression
PASSED TestIndieAuthorEndpoints::test_endpoint_author_registration_exists
PASSED TestIndieAuthorEndpoints::test_endpoint_author_profile_exists
PASSED TestIndieAuthorEndpoints::test_endpoint_dashboard_exists
PASSED TestIndieAuthorEndpoints::test_endpoint_ebook_crud_exists
PASSED TestIndieAuthorEndpoints::test_endpoint_borrowing_exists
PASSED TestIndieAuthorEndpoints::test_endpoint_catalog_exists
PASSED TestIndieAuthorEndpoints::test_endpoint_discovery_exists
PASSED TestIndieAuthorEndpoints::test_endpoint_reading_lists_exists
PASSED TestIndieAuthorEndpoints::test_endpoint_reviews_exists
PASSED TestIndieAuthorIntegrationWorkflow::test_complete_author_workflow
```

---

## Documentation Files

| File | Purpose |
|------|---------|
| `test_indie_author_platform_comprehensive.py` | Main test suite (1100+ lines) |
| `INDIE_AUTHOR_TEST_REPORT.md` | Detailed test report with coverage |
| `INDIE_AUTHOR_ENDPOINTS_VALIDATION.md` | Endpoint validation matrix |
| `INDIE_AUTHOR_TESTING_GUIDE.md` | This file - running tests |

---

## Next Steps

1. **Setup Database**: Ensure PostgreSQL test database is running
2. **Run Tests**: Execute pytest with the commands above
3. **Review Results**: Check test output for any failures
4. **Check Coverage**: Review coverage reports in htmlcov/
5. **Integrate to CI/CD**: Add to GitHub Actions workflow

---

## Troubleshooting

### Database Connection Error
```
Error: could not connect to database
```
**Solution:** Ensure PostgreSQL is running and `TEST_DATABASE_URL` is set correctly in conftest.py

### Import Errors
```
ImportError: cannot import name 'IndieAuthor'
```
**Solution:** Verify models are imported from correct modules:
- IndieAuthor, IndieEbook, etc. from `app.models.indie_author`
- IndieAuthorFollow from `app.models.indie_features`
- IndieReadingList from `app.models.indie_reading_list`
- IndieEbookReviewResponse from `app.models.review_response`

### Async Test Issues
```
RuntimeError: Event loop is closed
```
**Solution:** Tests use `pytest-asyncio` with auto mode. Ensure asyncio_mode is set in pyproject.toml

### Coverage Not Calculated
```
Coverage failure: total of 0 is less than fail-under=70
```
**Solution:** Disable coverage requirement temporarily:
```bash
pytest --no-cov backend/tests/integration/test_indie_author_platform_comprehensive.py -v
```

---

## Support

For issues or questions:
1. Check documentation files (INDIE_AUTHOR_TEST_REPORT.md, INDIE_AUTHOR_ENDPOINTS_VALIDATION.md)
2. Review test source code comments
3. Check conftest.py for fixture definitions
4. Review database models in app/models/

---

**Version:** 1.0
**Last Updated:** February 4, 2026
**Status:** ✅ Ready for Integration Testing
