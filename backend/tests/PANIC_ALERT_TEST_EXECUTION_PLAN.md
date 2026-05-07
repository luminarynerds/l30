<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Panic Alert Integration Test Execution Plan

## Overview
Comprehensive integration tests for the Little Schitt Creek Library panic alert system, covering all critical paths from alert creation through resolution.

## Test File Location
**File:** `/opt/l30/backend/tests/integration/test_panic_alert_system.py`

## Test Coverage Summary

### Test Classes and Test Count

#### 1. TestPanicAlertCreation (5 tests)
- `test_create_basic_panic_alert` - Basic alert creation with notes
- `test_alert_has_timestamps` - Verify automatic timestamp population
- `test_alert_with_all_sources` - Test all 4 activation sources
- `test_alert_without_notes` - Optional situation notes
- `test_alert_with_branch` - Branch association

#### 2. TestPanicAlertStatusTransitions (4 tests)
- `test_acknowledge_alert` - Active → Acknowledged transition
- `test_resolve_alert` - Active → Resolved transition
- `test_cancel_alert` - Active → Cancelled transition
- `test_acknowledge_then_resolve` - Full lifecycle (Active → Acknowledged → Resolved)

#### 3. TestNotificationIntegration (3 tests)
- `test_notification_type_exists` - Verify PANIC_ALERT notification type
- `test_create_panic_notification` - Create notification for alert
- `test_multiple_notifications_for_alert` - Multiple recipients

#### 4. TestPanicAlertMetadata (2 tests)
- `test_alert_metadata_storage` - Store GPS, device info
- `test_alert_without_metadata` - Optional metadata

#### 5. TestNotificationPreferences (3 tests)
- `test_create_notification_preferences` - Create preferences
- `test_branch_specific_preferences` - Branch filtering
- `test_default_notification_preferences` - Default values

#### 6. TestPanicAlertRelationships (3 tests)
- `test_triggered_by_relationship` - User who triggered alert
- `test_acknowledged_by_relationship` - User who acknowledged
- `test_branch_relationship` - Branch location

#### 7. TestPanicAlertQuerying (3 tests)
- `test_query_active_alerts` - Filter by status
- `test_query_by_user` - Filter by user
- `test_query_recent_alerts` - Time-based filtering

**Total Integration Tests: 23**

## Activation Sources Tested
1. `KEYBOARD_SHORTCUT` - Ctrl+Shift+H
2. `PHYSICAL_BUTTON` - Desk panic button
3. `MOBILE_GESTURE` - Shake gesture (future)
4. `HIDDEN_UI_BUTTON` - Discreet UI element

## Alert Status Lifecycle
```
ACTIVE
  ↓
ACKNOWLEDGED (optional)
  ↓
RESOLVED or CANCELLED
```

## Running the Tests

### Run All Panic Alert Tests
```bash
cd /opt/l30/backend
pytest tests/integration/test_panic_alert_system.py -v
```

### Run Specific Test Class
```bash
# Test only creation
pytest tests/integration/test_panic_alert_system.py::TestPanicAlertCreation -v

# Test only status transitions
pytest tests/integration/test_panic_alert_system.py::TestPanicAlertStatusTransitions -v

# Test only notifications
pytest tests/integration/test_panic_alert_system.py::TestNotificationIntegration -v
```

### Run Single Test
```bash
pytest tests/integration/test_panic_alert_system.py::TestPanicAlertCreation::test_create_basic_panic_alert -v
```

### Run with Coverage
```bash
pytest tests/integration/test_panic_alert_system.py \
  --cov=app.models.panic_alert \
  --cov-report=html \
  --cov-report=term-missing
```

### Run with Verbose Output
```bash
pytest tests/integration/test_panic_alert_system.py -vv -s
```

## Test Database Configuration

Tests use the configuration from `/opt/l30/backend/tests/conftest.py`:
- **Primary:** PostgreSQL test database (`lsc_test`)
- **Fallback:** SQLite file-based database (`/tmp/lsc_test.db`)
- **Isolation:** Each test gets a clean database state
- **Cleanup:** Automatic rollback and cleanup between tests

## Required Fixtures

The tests use these fixtures (from `conftest.py`):
- `test_db` - Async database session
- `test_staff` - Staff user
- `test_admin` - Admin user
- `test_branch` - Library branch (custom fixture in test file)

## Expected Test Results

All 23 tests should **PASS** with the following validations:

### Alert Creation
- ✅ Alerts created with all required fields
- ✅ Timestamps (created_at, updated_at) auto-populated
- ✅ All 4 activation sources accepted
- ✅ Optional fields (notes, metadata) handled correctly
- ✅ Branch association works

### Status Transitions
- ✅ Active → Acknowledged with acknowledger tracking
- ✅ Active → Resolved with resolution notes
- ✅ Active → Cancelled for false alarms
- ✅ Full lifecycle (Active → Acknowledged → Resolved)

### Notifications
- ✅ PANIC_ALERT notification type exists
- ✅ Notifications created with alert context
- ✅ Multiple recipients receive notifications

### Metadata
- ✅ JSON metadata stored and retrieved
- ✅ GPS coordinates, device info preserved
- ✅ Alerts work without metadata

### Preferences
- ✅ Notification preferences created
- ✅ Branch-specific filtering works
- ✅ Reasonable defaults applied

### Relationships
- ✅ triggered_by user relationship
- ✅ acknowledged_by user relationship
- ✅ branch relationship

### Querying
- ✅ Filter by status
- ✅ Filter by user
- ✅ Time-based filtering

## Troubleshooting

### Database Connection Issues
If PostgreSQL is unavailable, tests automatically fall back to SQLite:
```
⚠️  PostgreSQL unavailable, falling back to SQLite file-based database
```

### Migration Issues
If you see migration errors:
```bash
cd /opt/l30/backend
alembic upgrade head
```

### Clean Test Database
If tests fail due to stale data:
```bash
# For PostgreSQL
psql -U lsc -d lsc_test -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
alembic upgrade head

# For SQLite
rm /tmp/lsc_test.db
```

## Code Coverage Goals

Target coverage for panic alert system:
- **Models:** 95%+ (panic_alert.py)
- **Services:** 90%+ (panic alert service when implemented)
- **API Endpoints:** 90%+ (panic alert endpoints when implemented)

## Next Steps

### 1. Run Initial Test Suite
```bash
pytest tests/integration/test_panic_alert_system.py -v
```

### 2. Fix Any Failures
Review failures and update models/fixtures as needed.

### 3. Add API Endpoint Tests
Create tests for:
- `POST /api/v1/panic-alerts` - Trigger alert
- `GET /api/v1/panic-alerts` - List alerts
- `PATCH /api/v1/panic-alerts/{id}` - Acknowledge/resolve
- `POST /api/v1/panic-alerts/preferences` - Set notification preferences

### 4. Add Email Notification Tests
Test email sending:
- Email content verification
- Recipient list verification
- Email delivery confirmation

### 5. Add Permission Tests
Test authorization:
- Staff can trigger alerts
- Managers can acknowledge alerts
- Admins can view all alerts
- Patrons cannot access panic alert system

### 6. Performance Testing
- Test concurrent alert creation
- Test notification fanout performance
- Test query performance with large alert history

## Test Maintenance

### Adding New Tests
1. Choose appropriate test class or create new one
2. Use async/await pattern consistently
3. Use existing fixtures when possible
4. Follow naming convention: `test_<description>`
5. Add docstrings explaining test purpose

### Updating Tests
When models change:
1. Update test assertions
2. Update fixture data
3. Run full test suite
4. Update this documentation

## Contact
For questions about these tests, consult:
- **Test File:** `/opt/l30/backend/tests/integration/test_panic_alert_system.py`
- **Models:** `/opt/l30/backend/app/models/panic_alert.py`
- **Test Config:** `/opt/l30/backend/tests/conftest.py`
