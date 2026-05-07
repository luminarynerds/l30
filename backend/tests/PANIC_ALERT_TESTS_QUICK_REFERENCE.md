<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Panic Alert Tests - Quick Reference Card

## 📍 Location
```
/opt/l30/backend/tests/integration/test_panic_alert_system.py
```

## 📊 Test Statistics
- **568 lines of code**
- **7 test classes**
- **24 test methods**
- **4 fixtures (3 reused, 1 custom)**

---

## 🚀 Quick Run Commands

### Run All Tests
```bash
cd /opt/l30/backend
pytest tests/integration/test_panic_alert_system.py -v
```

### Run Specific Class
```bash
# Creation tests
pytest tests/integration/test_panic_alert_system.py::TestPanicAlertCreation -v

# Status transition tests
pytest tests/integration/test_panic_alert_system.py::TestPanicAlertStatusTransitions -v

# Notification tests
pytest tests/integration/test_panic_alert_system.py::TestNotificationIntegration -v

# Metadata tests
pytest tests/integration/test_panic_alert_system.py::TestPanicAlertMetadata -v

# Preference tests
pytest tests/integration/test_panic_alert_system.py::TestNotificationPreferences -v

# Relationship tests
pytest tests/integration/test_panic_alert_system.py::TestPanicAlertRelationships -v

# Query tests
pytest tests/integration/test_panic_alert_system.py::TestPanicAlertQuerying -v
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

---

## 📋 Test Classes

| # | Class | Tests | Purpose |
|---|-------|-------|---------|
| 1 | `TestPanicAlertCreation` | 5 | Alert creation, timestamps, sources |
| 2 | `TestPanicAlertStatusTransitions` | 4 | Status lifecycle |
| 3 | `TestNotificationIntegration` | 3 | Notification system |
| 4 | `TestPanicAlertMetadata` | 2 | JSON metadata |
| 5 | `TestNotificationPreferences` | 3 | User preferences |
| 6 | `TestPanicAlertRelationships` | 3 | Database relationships |
| 7 | `TestPanicAlertQuerying` | 3 | Filtering queries |

---

## 🎯 What's Tested

### ✅ Activation Sources (4)
- `KEYBOARD_SHORTCUT` - Ctrl+Shift+H
- `PHYSICAL_BUTTON` - Desk panic button
- `MOBILE_GESTURE` - Shake gesture
- `HIDDEN_UI_BUTTON` - Discreet UI

### ✅ Status Transitions
- ACTIVE → ACKNOWLEDGED
- ACTIVE → RESOLVED
- ACTIVE → CANCELLED
- ACTIVE → ACKNOWLEDGED → RESOLVED

### ✅ Notification Channels
- Email (opt-in)
- SMS (opt-in)
- In-app (default on)
- Sound/vibration settings

### ✅ Data Storage
- Timestamps (auto)
- Situation notes (optional)
- Resolution notes
- JSON metadata (GPS, device info)
- Branch association

### ✅ Relationships
- triggered_by → User
- acknowledged_by → User
- branch → Branch

### ✅ Querying
- By status
- By user
- By time range

---

## 🔧 Fixtures Available

```python
test_db       # Async database session
test_staff    # Staff user
test_admin    # Admin user
test_branch   # Library branch (custom)
```

---

## 📈 Coverage Goals

| Component | Target |
|-----------|--------|
| Models | 95%+ |
| Services | 90%+ |
| API Endpoints | 90%+ |

---

## 🐛 Troubleshooting

### Database Not Available
Tests auto-fallback to SQLite:
```
⚠️  PostgreSQL unavailable, falling back to SQLite
```

### Clean Test Database
```bash
# PostgreSQL
psql -U lsc -d lsc_test -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
alembic upgrade head

# SQLite
rm /tmp/lsc_test.db
```

### Run Migrations
```bash
cd /opt/l30/backend
alembic upgrade head
```

---

## 📚 Related Files

| File | Purpose |
|------|---------|
| `/opt/l30/backend/tests/integration/test_panic_alert_system.py` | Test file |
| `/opt/l30/backend/tests/PANIC_ALERT_TEST_EXECUTION_PLAN.md` | Detailed plan |
| `/opt/l30/backend/tests/PANIC_ALERT_INTEGRATION_TESTS_REPORT.md` | Full report |
| `/opt/l30/backend/app/models/panic_alert.py` | Models |
| `/opt/l30/backend/tests/conftest.py` | Test config |

---

## ✨ Next Steps

1. **Run tests:** `pytest tests/integration/test_panic_alert_system.py -v`
2. **Check coverage:** Add `--cov` flag
3. **Fix failures:** Review error messages
4. **Add API tests:** Test REST endpoints
5. **Add email tests:** Test notifications

---

## 💡 Quick Tips

- Use `-v` for verbose output
- Use `-vv` for extra verbose
- Use `-s` to see print statements
- Use `-k <pattern>` to filter tests by name
- Use `--tb=short` for shorter tracebacks

---

**Last Updated:** 2026-02-13
