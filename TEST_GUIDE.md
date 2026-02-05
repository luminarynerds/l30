# Closure Management System - Testing Guide

Complete testing guide for the comprehensive closure management system.

## Quick Start

```bash
# Backend tests
cd backend
pytest tests/test_closure_management_service.py -v
pytest tests/test_closure_api.py -v

# Frontend tests
cd frontend
npm test -- closure-management

# All tests with coverage
pytest --cov=app/services/closure_management_service --cov-report=html
```

---

## Test Structure

### Backend Tests

#### 1. Service Tests (`test_closure_management_service.py`)
- **Close Today Tests** (6 tests)
  - ✅ Creates closure for today
  - ✅ Handles documentation
  - ✅ Manages notifications
  - ✅ Cancels events
  - ✅ Raises error for invalid branch

- **Patron Notification Tests** (2 tests)
  - ✅ Returns patron list with holds
  - ✅ Shows patron details (name, email, item)

- **Staff Notification Tests** (1 test)
  - ✅ Returns staff member list

- **Event Management Tests** (1 test)
  - ✅ Returns affected events list

- **External Services Tests** (2 tests)
  - ✅ Updates service status
  - ✅ Handles Google/Apple Maps

- **Partner Notifications Tests** (2 tests)
  - ✅ Notifies specific partners
  - ✅ Notifies all partners

- **Reopening Tests** (1 test)
  - ✅ Schedules reopening with announcement

- **Status Query Tests** (4 tests)
  - ✅ Gets comprehensive closure status
  - ✅ Gets completion percentage
  - ✅ Gets active closures
  - ✅ Tracks all required fields

- **Update Tests** (2 tests)
  - ✅ Updates documentation
  - ✅ Updates notification flags

**Total Backend Tests: 23**

---

#### 2. API Tests (`test_closure_api.py`)
- **Close Today Endpoint** (4 tests)
  - ✅ Successful closure creation
  - ✅ Validates required fields
  - ✅ Requires admin authentication
  - ✅ Handles notification flags

- **Closure Status Endpoints** (2 tests)
  - ✅ Gets closure status
  - ✅ Handles nonexistent closure

- **Completion Endpoint** (2 tests)
  - ✅ Gets completion status
  - ✅ Tracks all required fields

- **Affected Patrons Endpoint** (2 tests)
  - ✅ Returns patron list
  - ✅ Includes contact information

- **Affected Events Endpoint** (2 tests)
  - ✅ Returns event list
  - ✅ Includes event details

- **Staff Notifications Endpoint** (2 tests)
  - ✅ Returns staff list
  - ✅ Includes contact information

- **External Services Endpoint** (3 tests)
  - ✅ Updates all services
  - ✅ Updates partial services
  - ✅ Updates maps only

- **Partner Notifications Endpoint** (2 tests)
  - ✅ Notifies specific partners
  - ✅ Notifies all partners

- **Reopening Endpoint** (2 tests)
  - ✅ Schedules reopening
  - ✅ Validates required fields

- **Active Closures Endpoint** (2 tests)
  - ✅ Returns active closures
  - ✅ Includes all details

**Total API Tests: 22**

---

### Frontend Tests

#### 1. Component Tests
- **ClosureTodayButton** (6 tests)
  - ✅ Renders button
  - ✅ Opens modal
  - ✅ Validates required fields
  - ✅ Enables submit with input
  - ✅ Shows notification options
  - ✅ Closes on cancel

- **ClosuresList** (6 tests)
  - ✅ Shows empty state
  - ✅ Shows loading state
  - ✅ Displays active closure
  - ✅ Shows completion percentage
  - ✅ Shows status indicators
  - ✅ Has manage button

**Total Frontend Tests: 12**

---

## Manual Testing Scenarios

### Scenario 1: Emergency Closure (5 minutes)

**Goal:** Test one-click closure with all notifications

**Steps:**
1. Navigate to Closure Management Page
2. Click "Close Today" button
3. Enter reason: "Emergency"
4. Check all notification options
5. Submit
6. **Verify:**
   - ✅ Closure created for today
   - ✅ Patrons with holds notified
   - ✅ Staff notified
   - ✅ Events canceled
   - ✅ Management panel opens

---

### Scenario 2: Maintenance Closure with Services Update (8 minutes)

**Goal:** Test full workflow including external service updates

**Steps:**
1. Click "Close Today"
2. Select "Maintenance" template
3. Enter: "Emergency maintenance - HVAC repair"
4. Submit
5. View management panel
6. Click on "External Services" tab
7. Open each service:
   - Website
   - Phone system
   - Social media
   - Google Maps
   - Apple Maps
8. Mark each as complete
9. **Verify:**
   - ✅ Progress bar updates
   - ✅ All services marked complete
   - ✅ Summary shows 100% for external services

---

### Scenario 3: Event Cancellation (6 minutes)

**Goal:** Test event cancellation with attendee notifications

**Steps:**
1. Create closure for today
2. View closure panel
3. Click "Events" tab
4. See list of affected events
5. Select events to cancel
6. Review cancellation message
7. Click "Cancel Events"
8. **Verify:**
   - ✅ Events listed with times/locations
   - ✅ Can select/deselect
   - ✅ Email preview shows
   - ✅ Events marked as canceled
   - ✅ Attendees notified flag updates

---

### Scenario 4: Patron Notifications (4 minutes)

**Goal:** Test patron hold notifications

**Steps:**
1. Create closure
2. View closure panel
3. Click "Notifications" tab
4. See patron list with holds
5. Review message preview
6. Toggle email/SMS
7. Click "Send Notifications"
8. **Verify:**
   - ✅ Patrons listed with items
   - ✅ Message variations shown
   - ✅ Character count accurate
   - ✅ Notification flag updates

---

### Scenario 5: Reopening Announcement (7 minutes)

**Goal:** Test reopening wizard

**Steps:**
1. Create closure
2. View closure panel
3. Click "Reopening" tab
4. Start reopening wizard
5. Select announcement template
6. Customize message
7. Review timing (should be closure end date)
8. Preview email & SMS
9. Confirm and schedule
10. **Verify:**
   - ✅ Templates load
   - ✅ Message editable
   - ✅ Preview accurate
   - ✅ Success message shown
   - ✅ Reopening announced to patrons

---

### Scenario 6: Closure History (5 minutes)

**Goal:** Test historical closure browser

**Steps:**
1. View closure history
2. Search for "weather"
3. Filter by "high" impact
4. Sort by "success rating"
5. Click on a historical closure
6. Click "Reuse" button
7. **Verify:**
   - ✅ Search works
   - ✅ Filters apply
   - ✅ Sorting correct
   - ✅ Details expand
   - ✅ Reason pre-fills new closure

---

### Scenario 7: Multi-Service Closure (10 minutes)

**Goal:** Complete closure workflow

**Steps:**
1. **Close Today**
   - Reason: "Severe Weather"
   - Documentation: "Winter storm warning"
   - All options checked

2. **Notify Patrons**
   - Review holds list
   - Send email notifications

3. **Manage Events**
   - Cancel affected events
   - Notify attendees

4. **Update Services**
   - Update website
   - Update phone message
   - Update social media
   - Update Google Maps
   - Update Apple Maps

5. **Notify Partners**
   - Select partner list
   - Send notifications

6. **Schedule Reopening**
   - Create announcement
   - Schedule for next day 9 AM
   - Confirm broadcast

7. **Verify:**
   - ✅ All flags set to true
   - ✅ Completion shows 100%
   - ✅ Patrons notified
   - ✅ Staff informed
   - ✅ Events canceled
   - ✅ Services updated
   - ✅ Partners notified
   - ✅ Reopening scheduled

---

## Automated Testing

### Run All Tests
```bash
# Backend
pytest backend/tests/test_closure_*.py -v --tb=short

# Frontend
npm test -- closure-management --coverage
```

### Run Specific Test Classes
```bash
# Service tests only
pytest tests/test_closure_management_service.py::TestCloseToday -v

# API tests only
pytest tests/test_closure_api.py::TestCloseTodayEndpoint -v

# Component tests only
npm test -- ClosureTodayButton.test.tsx
```

### Generate Coverage Report
```bash
# Backend coverage
pytest --cov=app/services/closure_management_service \
       --cov=app/api/v1/branches \
       --cov-report=html \
       tests/test_closure_*.py

# Frontend coverage
npm test -- closure-management --coverage --watchAll=false
```

---

## Test Data

### Sample Closure
```json
{
  "id": 1,
  "branch_id": 1,
  "start_date": "2026-02-05",
  "end_date": "2026-02-05",
  "reason": "Emergency Closure",
  "description": "HVAC failure",
  "patrons_with_holds_notified": true,
  "staff_notified": true,
  "website_updated": true,
  "events_canceled": true,
  "closure_documentation": "HVAC system failure..."
}
```

### Sample Patron with Hold
```json
{
  "patron_id": 1,
  "patron_name": "John Doe",
  "patron_email": "john@example.com",
  "item_title": "The Great Gatsby",
  "hold_placed_at": "2026-02-04T10:00:00Z"
}
```

### Sample Event
```json
{
  "event_id": 1,
  "title": "Story Time",
  "start_time": "2026-02-05T10:00:00Z",
  "end_time": "2026-02-05T11:00:00Z",
  "location": "Main Library",
  "category": "Children's",
  "audience": "Ages 3-5"
}
```

---

## Common Issues & Solutions

### Issue: Closure not created
**Solution:**
- Verify branch exists
- Check user has ADMIN role
- Ensure reason is not empty

### Issue: Notifications not sending
**Solution:**
- Check notification service configuration
- Verify email/SMS credentials
- Check patron email addresses are valid

### Issue: Events not appearing
**Solution:**
- Verify events exist for closure dates
- Check event location matches branch name
- Ensure events are not already canceled

### Issue: External service links broken
**Solution:**
- Update service URLs in component
- Verify service is accessible
- Check authentication credentials

---

## Performance Testing

### Load Testing Closure Creation
```bash
# With Apache Bench
ab -n 100 -c 10 \
  -X POST \
  -H "Authorization: Bearer token" \
  -d '{"reason":"Test"}' \
  http://localhost:8000/branches/1/closures/close-today
```

### Memory Leaks
- Monitor component unmounting
- Check for circular references
- Verify event listener cleanup

---

## Accessibility Testing

### Keyboard Navigation
- ✅ Tab through all controls
- ✅ Enter to activate buttons
- ✅ Escape to close modals
- ✅ Arrow keys for selects

### Screen Reader
- ✅ All buttons have accessible names
- ✅ Form labels associated
- ✅ Error messages announced
- ✅ Status updates live-announced

### Color Contrast
- ✅ Meet WCAG AA standards
- ✅ Status indicators use icons + color
- ✅ Text readable on all backgrounds

---

## Regression Testing Checklist

- ✅ Branch hours still work
- ✅ Existing closures not affected
- ✅ User permissions unchanged
- ✅ Database migrations reversible
- ✅ API backwards compatible
- ✅ No breaking changes

---

## Deployment Checklist

- ✅ All tests passing (backend & frontend)
- ✅ Coverage > 80%
- ✅ No console errors/warnings
- ✅ No TypeScript errors
- ✅ Database migration tested
- ✅ Manual scenarios completed
- ✅ Accessibility verified
- ✅ Performance acceptable
- ✅ Documentation complete

---

## Support & Debugging

### Enable Debug Logging
```python
# Backend
import logging
logging.basicConfig(level=logging.DEBUG)

# Frontend
localStorage.setItem('DEBUG', 'closure-management:*')
```

### Inspect API Calls
- Use browser DevTools Network tab
- Check request/response bodies
- Verify headers (Authorization, Content-Type)

### Component Debugging
```javascript
// React DevTools
- Inspect component props
- Watch state changes
- Profile performance
```

---

For questions about specific tests, see the test file comments or documentation.
