<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Digital Resources Comprehensive Test Suite

## Overview

This document describes the comprehensive test suite for LSC digital resource features, including OverDrive integration, streaming services, and related functionality.

## Test File Location

Main test file: `tests/integration/test_digital_resources_comprehensive.py`

## Test Coverage

### 1. OverDrive Integration and Patron Tokens (Deprecated)

> **Deprecated:** OverDrive integration has been replaced by Palace Project. These tests are retained for legacy compatibility. See "Palace Project Integration" below for the current approach.

Tests in: `TestOverDrivePatronTokens`

- **test_patron_token_storage**: Verifies patron tokens are securely stored and retrieved from the database
- **test_patron_token_expiration**: Tests token expiration tracking and validation
- **test_patron_authentication_creates_token**: Confirms authentication endpoint creates token records
- **test_patron_token_refresh**: Validates token refresh mechanism before expiration

**Key Features Tested:**
- Token encryption and secure storage (Fernet encryption)
- Token expiration monitoring with 5-minute refresh buffer
- Token refresh before expiry
- Session tracking of valid tokens

### 1a. Palace Project Integration

Palace Project is the replacement for OverDrive. New digital content tests should target the Palace Project API and its corresponding test fixtures. Palace Project handles catalog searching, patron authentication, checkout/return operations, hold management, and availability checking.

### 2. Digital Content Availability Checking

Tests in: `TestDigitalContentAvailability`

- **test_check_overdrive_availability**: Tests real-time availability checking for OverDrive products
- **test_availability_caching**: Verifies availability data caching mechanism
- **test_availability_cache_expiration**: Tests cache expiration and replacement
- **test_bulk_availability_checking**: Tests checking availability for multiple products

**Key Features Tested:**
- Real-time availability queries via OverDrive API
- Copies owned, available, and hold counts
- Estimated wait time calculation
- Cache TTL (configurable, default 300 seconds)
- Bulk availability operations for multiple products

### 3. Streaming Service Management

Tests in: `TestStreamingServiceManagement`

- **test_create_streaming_service_config**: Tests creating streaming service configurations (Palace Project, Kanopy)
- **test_streaming_service_enabling**: Validates enabling/disabling services
- **test_streaming_budget_tracking**: Tests library-wide budget tracking

**Key Features Tested:**
- Service configuration management (API keys, secrets, deep links)
- Service enable/disable functionality
- Budget tracking by service and fiscal period
- Monthly checkout limits
- Cost tracking and budget enforcement

### 4. Usage Analytics Tracking

Tests in: `TestUsageAnalyticsTracking`

- **test_overdrive_circulation_stats**: Tests tracking OverDrive circulation statistics
- **test_streaming_usage_stats**: Tests streaming service usage metrics
- **test_checkout_tracking**: Verifies checkout events are tracked for analytics

**Key Features Tested:**
- Daily circulation statistics by format
- Checkout/return/hold counts
- Format-based breakdowns (ebook, audiobook, video)
- Streaming content type metrics (movie, TV, audiobook, ebook, music, comic)
- Average engagement time tracking
- Cost analysis per service and content type
- Aggregated usage reporting

### 5. Access Permissions by Patron Role

Tests in: `TestAccessPermissionsByRole`

- **test_patron_can_checkout_digital_content**: Confirms patrons can checkout digital items
- **test_patron_cannot_access_admin_endpoints**: Validates patron cannot access admin-only endpoints
- **test_staff_can_access_reports**: Confirms staff can access reporting endpoints
- **test_role_based_digital_access_restriction**: Tests role-based restrictions on digital resources

**Key Features Tested:**
- Role-based permission checks (PATRON, STAFF, ADMIN, SUPER_ADMIN)
- Digital resource access by role
- `can_use_digital_resources` flag enforcement
- Fine-grained permission system
- Endpoint access control by role

### 6. Digital Checkout Limits

Tests in: `TestDigitalCheckoutLimits`

- **test_library_wide_budget_limit**: Tests library-wide monthly budget limits
- **test_patron_monthly_checkout_limit**: Tests per-patron monthly limits
- **test_default_patron_limits_by_role**: Tests default limits vary by user role
- **test_checkout_limit_enforcement**: Validates limit enforcement on checkouts

**Key Features Tested:**
- Library-wide budget enforcement (fiscal year/month)
- Per-patron monthly checkout limits by service
- Default limits by user role
- Separate limits for Palace Project and Kanopy
- Budget tracking and remaining amount calculation
- Checkout limit validation before allowing operations

### 7. Streaming and Digital Resource Endpoints

Tests in: `TestDigitalResourceEndpoints`

#### OverDrive Endpoints
- **test_overdrive_status_endpoint**: `GET /api/v1/overdrive/status`
  - Integration status, configuration, health check

- **test_overdrive_search_endpoint**: `GET /api/v1/overdrive/search?q=query`
  - Catalog search with filters and pagination

- **test_overdrive_availability_endpoint**: `GET /api/v1/overdrive/availability/{id}`
  - Real-time availability checking

- **test_overdrive_checkouts_list_endpoint**: `GET /api/v1/overdrive/checkouts`
  - List patron's active checkouts

- **test_overdrive_holds_list_endpoint**: `GET /api/v1/overdrive/holds`
  - List patron's active holds

- **test_overdrive_auth_status_endpoint**: `GET /api/v1/overdrive/auth/status`
  - Check authentication status

- **test_overdrive_unified_checkouts_endpoint**: `GET /api/v1/overdrive/account/checkouts`
  - Unified view of physical + digital checkouts

- **test_overdrive_unified_holds_endpoint**: `GET /api/v1/overdrive/account/holds`
  - Unified view of physical + digital holds

- **test_overdrive_account_summary_endpoint**: `GET /api/v1/overdrive/account/summary`
  - Summary of patron's unified account

#### Streaming Endpoints
- **test_streaming_config_endpoint**: `GET /api/v1/streaming/config`
  - List service configurations (staff access)

- **test_streaming_budgets_endpoint**: `GET /api/v1/streaming/budgets`
  - View budgets and spending (staff access)

- **test_streaming_catalog_search_endpoint**: `GET /api/v1/streaming/catalog/search?q=query`
  - Search streaming catalogs (Palace Project, Kanopy)

- **test_streaming_patron_dashboard_endpoint**: `GET /api/v1/streaming/patron/dashboard`
  - Patron's streaming overview

- **test_streaming_admin_dashboard_endpoint**: `GET /api/v1/streaming/admin/dashboard`
  - Admin analytics and reporting dashboard

### 8. Integration Tests

Tests in: `TestDigitalResourcesIntegration`

- **test_complete_overdrive_checkout_workflow**: Full end-to-end checkout flow
  - Authenticate with library card
  - Check product availability
  - Execute checkout
  - Verify record creation

- **test_streaming_checkout_with_budget_enforcement**: Streaming checkout respects budget
  - Budget creation and tracking
  - Per-patron limit creation
  - Verification of remaining resources

## Test Fixtures

### User Fixtures
- `patron_user`: Creates a patron user for testing
- `patron_token`: JWT token for authenticated patron requests
- `staff_user`: Creates a staff user for testing
- `staff_token`: JWT token for staff requests
- `admin_user`: Creates an admin user for testing
- `admin_token`: JWT token for admin requests

### Configuration Fixtures
- `mock_overdrive_enabled`: Mocks OverDrive integration as enabled

## Running the Tests

### Prerequisites
```bash
cd backend
poetry install -E dev  # Install dev dependencies
```

### Run All Tests
```bash
poetry run pytest tests/integration/test_digital_resources_comprehensive.py -v
```

### Run Specific Test Class
```bash
poetry run pytest tests/integration/test_digital_resources_comprehensive.py::TestOverDrivePatronTokens -v
```

### Run Specific Test
```bash
poetry run pytest tests/integration/test_digital_resources_comprehensive.py::TestOverDrivePatronTokens::test_patron_token_storage -v
```

### Run with Coverage
```bash
poetry run pytest tests/integration/test_digital_resources_comprehensive.py --cov=app --cov-report=html
```

### Run Specific Markers
```bash
poetry run pytest tests/integration/test_digital_resources_comprehensive.py -m integration -v
```

## Database Models Tested

### OverDrive Models (Legacy)

> **Note:** These models are retained for legacy compatibility. New development should use Palace Project models.

- `OverDriveCheckout` - Digital loan tracking
- `OverDriveHold` - Digital hold management
- `OverDriveAvailabilityCache` - Availability caching
- `OverDrivePatronToken` - Patron authentication tokens
- `OverDriveCirculationStat` - Daily circulation statistics
- `OverDriveCatalogLink` - Catalog item linking

### Streaming Models
- `StreamingServiceConfig` - Service configuration
- `StreamingBudget` - Library-wide budget tracking
- `PatronStreamingLimit` - Per-patron limits
- `DefaultPatronStreamingLimit` - Default limits by role
- `StreamingCatalogItem` - Cached streaming content
- `StreamingCheckout` - Patron streaming checkouts
- `StreamingUsageStats` - Aggregated usage metrics

## API Endpoints Verified

### OverDrive APIs
- Status and health checks
- Authentication and token management
- Search and discovery
- Availability checking
- Checkout operations
- Hold management
- Account summaries
- Unified physical + digital views
- Staff reporting endpoints

### Streaming APIs
- Service configuration (admin)
- Budget management (admin/staff)
- Patron limits (admin)
- Catalog search and discovery
- Checkout/return operations
- Patron dashboards
- Admin analytics
- Collection development reports
- Deep link generation

## Security Features Tested

1. **Token Encryption**: Patron tokens encrypted with Fernet
2. **Webhook Verification**: HMAC-SHA256 signature validation
3. **Role-Based Access Control**: Endpoint access by role
4. **PII Encryption**: Sensitive field encryption
5. **Rate Limiting**: OverDrive API rate limit handling
6. **Timeout Protection**: HTTP timeout handling

## Integration Points

- Palace Project API (replaced OverDrive/Libby Marketplace API)
- Kanopy API
- Webhook system for real-time notifications
- User/Role permission system
- Email notification service

## Notes

- Tests use AsyncIO for async operations
- Mock objects used for external API calls
- Database transactions rolled back after each test
- Tests are marked with `@pytest.mark.integration` for filtering
- AsyncClient used for HTTP endpoint testing
- SQLAlchemy AsyncSession for database operations

## Future Enhancements

1. Add performance benchmarking tests
2. Add stress tests for concurrent operations
3. Add webhook integration tests
4. Add email notification verification tests
5. Add more edge case scenarios
6. Add security penetration tests
7. Add load testing for endpoints
8. Add database query optimization tests
