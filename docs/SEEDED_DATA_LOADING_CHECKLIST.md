# Seeded Data Loading Checklist

Complete tracking of seeded data across the LSC Library System to ensure data loads everywhere needed.

**Last Updated:** 2024
**Purpose:** Verify that all seeded data is accessible through APIs and displays correctly in frontend components

---

## Overview

This document provides a comprehensive checklist for seeded data loading across:
- ✅ **Database Tables** - Seed scripts create data in PostgreSQL
- ✅ **API Endpoints** - Backend exposes data via REST APIs
- ✅ **Frontend Components** - Frontend displays data from APIs
- ✅ **Integration Tests** - Automated tests verify end-to-end flow

---

## Quick Start: Verification Commands

### 1. Verify Database & Database Counts
```bash
cd backend
python scripts/verify_seed_data.py
```

### 2. Verify API Endpoints & Data Accessibility (Comprehensive)
```bash
cd backend
python scripts/verify_seeded_data_endpoints.py
python scripts/verify_seeded_data_endpoints.py --verbose
python scripts/verify_seeded_data_endpoints.py --test-db        # Database only
python scripts/verify_seeded_data_endpoints.py --test-endpoints # Endpoints only
```

### 3. Run Seeded Data Tests (Backend)
```bash
cd backend
pytest tests/test_seeded_data_loading.py -v
pytest tests/test_seeded_data_loading.py::TestSeedDataLoading -v
```

### 4. Run Seeded Data Tests (Frontend)
```bash
cd frontend
npm run test -- src/__tests__/integration/seeded-data-display.test.tsx
```

---

## Seeded Data Checklist

### 📚 Catalog Items

| Aspect | Status | Details |
|--------|--------|---------|
| **Seed Script** | ✓ | `backend/scripts/seed_comprehensive.py` |
| **Database Table** | ✓ | `catalog_items` (20+ items expected) |
| **API Endpoint** | ✓ | `GET /api/v1/catalog` |
| **Frontend Component** | ✓ | `CatalogPage`, `CatalogBrowser` |
| **Sample Data** | ✓ | Books, audiobooks, DVDs, e-books |
| **Test Coverage (Backend)** | ✓ | `test_seeded_data_loading.py::TestSeedDataLoading::test_catalog_items_loaded` |
| **Test Coverage (Frontend)** | ✓ | `seeded-data-display.test.tsx::Catalog Page - Seeded Items Display` |
| **Data Integrity** | ✓ | No duplicate ISBNs, valid item types |
| **Fields Verified** | ✓ | id, title, author, isbn, item_type, status, description |

**What to Test:**
- [ ] Database has 20+ catalog items
- [ ] API `/catalog` returns items with pagination
- [ ] Each item has required fields (title, isbn, item_type, status)
- [ ] CatalogPage displays items from API
- [ ] Items are filterable by type, status, availability
- [ ] Item detail page loads individual item data

**Troubleshooting:**
```bash
# Check database count
psql -U lsc -d lsc_library -c "SELECT COUNT(*) FROM catalog_items;"

# Re-seed if missing
python scripts/seed_comprehensive.py
```

---

### 📅 Events

| Aspect | Status | Details |
|--------|--------|---------|
| **Seed Script** | ✓ | `backend/scripts/seed_events.py`, `seed_comprehensive.py` |
| **Database Table** | ✓ | `events` (5+ items expected) |
| **API Endpoint** | ✓ | `GET /api/v1/events` |
| **Frontend Component** | ✓ | `EventsPage`, `UpcomingEventCard`, `EventDetail` |
| **Sample Data** | ✓ | Library events, book clubs, author talks, workshops |
| **Test Coverage (Backend)** | ✓ | `test_seeded_data_loading.py::TestSeedDataLoading::test_events_loaded` |
| **Test Coverage (Frontend)** | ✓ | `seeded-data-display.test.tsx::Events Page - Seeded Events Display` |
| **Data Integrity** | ✓ | Future dates, valid times, descriptions |
| **Fields Verified** | ✓ | id, title, start_time, end_time, description, location |

**What to Test:**
- [ ] Database has 5+ events
- [ ] API `/events` returns upcoming events
- [ ] EventsPage displays events with dates and titles
- [ ] Events are sorted chronologically
- [ ] Event registration/RSVP works with seeded data
- [ ] Event detail page shows full information

**Troubleshooting:**
```bash
# Re-seed events
python scripts/seed_events.py
python scripts/seed_comprehensive.py
```

---

### 🎯 Reading Programs

| Aspect | Status | Details |
|--------|--------|---------|
| **Seed Script** | ✓ | `backend/scripts/seed_reading_programs.py` |
| **Database Table** | ✓ | `reading_programs` (3+ items expected) |
| **API Endpoint** | ✓ | `GET /api/v1/reading-programs` |
| **Frontend Component** | ✓ | `ProgramRegistrationModal`, `ReadingProgramCard` |
| **Sample Data** | ✓ | Summer reading, book challenges, monthly goals |
| **Test Coverage (Backend)** | ✓ | `test_seeded_data_loading.py::TestSeedDataLoading::test_reading_programs_loaded` |
| **Test Coverage (Frontend)** | ✓ | `seeded-data-display.test.tsx::Reading Programs Page - Seeded Programs Display` |
| **Data Integrity** | ✓ | Valid program names, descriptions |
| **Fields Verified** | ✓ | id, name, description, start_date, end_date |

**What to Test:**
- [ ] Database has 3+ reading programs
- [ ] API `/reading-programs` returns programs
- [ ] User can register for programs
- [ ] Program details display correctly
- [ ] Program progress tracking works

**Troubleshooting:**
```bash
# Re-seed reading programs
python scripts/seed_reading_programs.py
```

---

### 🏛️ Rooms & Meeting Spaces

| Aspect | Status | Details |
|--------|--------|---------|
| **Seed Script** | ✓ | `backend/app/services/room_seed_data.py` |
| **Database Tables** | ✓ | `rooms` (4+ items), `room_amenities`, `room_availability` |
| **API Endpoint** | ✓ | `GET /api/v1/rooms` |
| **Frontend Component** | ✓ | `RoomBookingPage`, `RoomCard`, `RoomCalendar` |
| **Sample Data** | ✓ | Study rooms, meeting rooms, computer labs, event spaces |
| **Types** | ✓ | study, meeting, lab, event |
| **Test Coverage (Backend)** | ✓ | `test_seeded_data_loading.py::TestSeedDataLoading::test_rooms_loaded` |
| **Test Coverage (Frontend)** | ✓ | `seeded-data-display.test.tsx::Rooms Page - Seeded Rooms Display` |
| **Amenities** | ✓ | Projectors, whiteboards, video conferencing, laptops |
| **Operating Hours** | ✓ | Monday-Sunday availability configured |
| **Fields Verified** | ✓ | id, name, capacity, room_type, amenities, operating_hours |

**What to Test:**
- [ ] Database has 4+ rooms of different types
- [ ] Each room type present (study, meeting, lab, event)
- [ ] Rooms have capacity configured
- [ ] API `/rooms` returns all rooms with amenities
- [ ] Room booking calendar displays availability
- [ ] Operating hours are correctly enforced
- [ ] Amenities display for each room

**Troubleshooting:**
```bash
# Check room count by type
psql -U lsc -d lsc_library -c "SELECT room_type, COUNT(*) FROM rooms GROUP BY room_type;"

# Re-seed rooms (from Python)
python -c "from app.services.room_seed_data import seed_rooms; asyncio.run(seed_rooms(session))"
```

---

### 👥 Staff Bios

| Aspect | Status | Details |
|--------|--------|---------|
| **Seed Script** | ✓ | `backend/scripts/seed_comprehensive.py` |
| **Database Table** | ✓ | `staff_bios` (1+ items expected) |
| **API Endpoint** | ✓ | `GET /api/v1/staff` |
| **Frontend Component** | ✓ | `StaffDirectory`, `StaffBioCard` |
| **Sample Data** | ✓ | Librarians, staff with bios and photos |
| **Test Coverage (Backend)** | ✓ | `test_seeded_data_loading.py::TestSeedDataLoading::test_staff_bios_loaded` |
| **Test Coverage (Frontend)** | ✓ | `seeded-data-display.test.tsx::Staff Page - Seeded Staff Display` |
| **Fields Verified** | ✓ | id, name, title, bio, photo_url, email |

**What to Test:**
- [ ] Database has 1+ staff bios
- [ ] API `/staff` returns staff members with bios
- [ ] Staff directory displays staff information
- [ ] Staff photos load correctly
- [ ] Contact information is accessible

**Troubleshooting:**
```bash
# Re-seed staff
python scripts/seed_comprehensive.py
```

---

### 🏛️ Board Members

| Aspect | Status | Details |
|--------|--------|---------|
| **Seed Script** | ✓ | `backend/scripts/seed_board_members.py` |
| **Database Table** | ✓ | `board_members` (3+ items expected) |
| **API Endpoint** | ✓ | `GET /api/v1/board` (if exposed) |
| **Frontend Component** | ✓ | `BoardPage`, `BoardMemberCard` (if exists) |
| **Sample Data** | ✓ | Board members with names, titles, terms |
| **Test Coverage (Backend)** | ✓ | `test_seeded_data_loading.py::TestSeedDataLoading::test_board_members_loaded` |
| **Fields Verified** | ✓ | id, name, title, position, term_start, term_end |

**What to Test:**
- [ ] Database has 3+ board members
- [ ] Board information displays (if public page exists)
- [ ] Board member details are correct

**Troubleshooting:**
```bash
# Re-seed board members
python scripts/seed_board_members.py
```

---

### 📚 Collections

| Aspect | Status | Details |
|--------|--------|---------|
| **Seed Script** | ✓ | `backend/scripts/seed_collections.py` |
| **Database Table** | ✓ | `collections` (3+ items expected) |
| **API Endpoint** | ✓ | `GET /api/v1/collections` |
| **Frontend Component** | ✓ | `CollectionsPage`, `CollectionBrowser` |
| **Sample Data** | ✓ | Curated collections by genre, theme, etc. |
| **Test Coverage (Backend)** | ✓ | `test_seeded_data_loading.py::TestSeedDataLoading::test_collections_loaded` |
| **Fields Verified** | ✓ | id, name, description, items (relationship) |

**What to Test:**
- [ ] Database has 3+ collections
- [ ] API `/collections` returns collections
- [ ] Collections display in UI
- [ ] Collection items are accessible
- [ ] Users can browse collections

**Troubleshooting:**
```bash
# Re-seed collections
python scripts/seed_collections.py
```

---

### 🔗 Database Subscriptions

| Aspect | Status | Details |
|--------|--------|---------|
| **Seed Script** | ✓ | `backend/scripts/seed_databases_new.py` |
| **Database Table** | ✓ | `database_subscriptions` (5+ items expected) |
| **API Endpoint** | ✓ | `GET /api/v1/databases` |
| **Frontend Component** | ✓ | `DatabasesPage`, `DatabaseCard` |
| **Sample Data** | ✓ | Research databases, academic resources |
| **Test Coverage (Backend)** | ✓ | `test_seeded_data_loading.py::TestSeedDataLoading::test_database_subscriptions_loaded` |
| **Fields Verified** | ✓ | id, name, description, url, access_level |

**What to Test:**
- [ ] Database has 5+ subscriptions
- [ ] API `/databases` returns subscriptions
- [ ] Database listing page displays all available databases
- [ ] Access links work correctly
- [ ] Access control properly restricts/allows access

**Troubleshooting:**
```bash
# Re-seed databases
python scripts/seed_databases_new.py
```

---

### 📢 Announcements

| Aspect | Status | Details |
|--------|--------|---------|
| **Seed Script** | ✓ | `backend/scripts/seed_comprehensive.py` |
| **Database Table** | ✓ | `announcement_banners` (1+ items expected) |
| **API Endpoint** | ✓ | `GET /api/v1/announcements` |
| **Frontend Component** | ✓ | `AnnouncementBanner`, `HomePage` (displays banners) |
| **Sample Data** | ✓ | Library hours, maintenance, special events |
| **Test Coverage (Backend)** | ✓ | `test_seeded_data_loading.py::TestSeedDataLoading::test_announcements_loaded` |
| **Fields Verified** | ✓ | id, title, message, type, is_active, created_at |

**What to Test:**
- [ ] Database has 1+ announcements
- [ ] API `/announcements` returns active announcements
- [ ] Banners display on homepage/key pages
- [ ] Dismissible announcements work correctly
- [ ] Expired announcements don't display

**Troubleshooting:**
```bash
# Re-seed announcements
python scripts/seed_comprehensive.py
```

---

### 👤 Test User Accounts

| Aspect | Status | Details |
|--------|--------|---------|
| **Seed Script** | ✓ | `backend/scripts/seed_test_accounts.py` |
| **Database Table** | ✓ | `users` (5+ test accounts expected) |
| **API Endpoint** | ✓ | `POST /api/v1/login` (authentication) |
| **Test Accounts** | ✓ | admin@library.test, patron@library.test, staff@library.test |
| **Sample Data** | ✓ | Multiple roles: admin, staff, patron |
| **Test Coverage (Backend)** | ✓ | `test_seeded_data_loading.py::TestSeedDataLoading::test_test_accounts_created` |
| **Fields Verified** | ✓ | id, email, password_hash, first_name, role, is_active |

**What to Test:**
- [ ] Database has 5+ test accounts
- [ ] Test admin account exists and has correct role
- [ ] Login endpoint works with seeded accounts
- [ ] Authentication/session management works
- [ ] User profiles load with seeded data

**Available Test Credentials:**
```
Email: admin@library.test          | Role: admin
Email: patron@library.test         | Role: patron
Email: staff@library.test          | Role: staff
Email: alice.wilson@test.com       | Role: patron
Email: bob.johnson@test.com        | Role: patron
```

**Troubleshooting:**
```bash
# Re-seed test accounts
python scripts/seed_test_accounts.py

# Reset a password (if needed)
python -c "from app.security import hash_password; print(hash_password('NewPassword123!'))"
```

---

### ⚙️ Edge Case Data

| Aspect | Status | Details |
|--------|--------|---------|
| **Seed Script** | ✓ | `backend/seed_edge_case_data.sql` |
| **Database Tables** | ✓ | `checkouts`, `holds`, `fines` |
| **Scenario 1** | ✓ | Overdue items (7+ days late) |
| **Scenario 2** | ✓ | Items in transit between branches |
| **Scenario 3** | ✓ | Multiple holds on single item |
| **Scenario 4** | ✓ | Staff with different permission levels |
| **Scenario 5** | ✓ | Cancelled and archived events |
| **Test Coverage (Backend)** | ✓ | `test_seeded_data_loading.py::TestEdgeCaseDataLoading` |

**What to Test:**
- [ ] Overdue items display in reports
- [ ] Overdue notices/fines are calculated correctly
- [ ] Transit items show proper status
- [ ] Multiple holds queue correctly
- [ ] Staff permissions are enforced
- [ ] Archived events don't display in active listings

**Troubleshooting:**
```bash
# Re-seed edge cases
psql -U lsc -d lsc_library -f seed_edge_case_data.sql
```

---

## Integration Testing Matrix

### Backend Tests

| Test Suite | File | Tests | Coverage |
|-----------|------|-------|----------|
| Seed Data Loading | `test_seeded_data_loading.py` | 20+ | DB table counts, data existence |
| Completeness | `TestSeedDataCompletenessCoverage` | 5+ | Diverse data, future dates |
| Integrity | `TestSeedDataIntegrity` | 3+ | Duplicates, foreign keys, format |
| Edge Cases | `TestEdgeCaseDataLoading` | 3+ | Overdue, transit, holds |

**Run All Seed Tests:**
```bash
cd backend
pytest tests/test_seeded_data_loading.py -v --tb=short
pytest tests/test_seeded_data_loading.py -v --tb=short -k "TestSeedDataLoading"
```

### Frontend Tests

| Test File | Tests | Coverage |
|-----------|-------|----------|
| `seeded-data-display.test.tsx` | 20+ | Component display, API integration |
| Catalog Page | 3 | Item display, types, minimum counts |
| Events Page | 2 | Event display, minimum counts |
| Reading Programs | 2 | Program display, minimum counts |
| Rooms Page | 3 | Room display, types, capacity |
| Staff Page | 2 | Staff display, titles |
| Error Handling | 2 | Graceful failures |

**Run Frontend Tests:**
```bash
cd frontend
npm run test -- src/__tests__/integration/seeded-data-display.test.tsx -v
npm run test:coverage
```

---

## Verification Scripts

### Automated Verification

Two scripts automate seeded data verification:

#### 1. Basic Verification (`verify_seed_data.py`)
Checks database table counts and warns of missing data.

```bash
cd backend
python scripts/verify_seed_data.py

# With auto-fix
python scripts/verify_seed_data.py --fix
```

**Output:**
- ✅ Table counts vs. minimums
- ⚠️ Warnings for low counts
- ❌ Critical issues (empty tables)
- Recommendations to re-seed

#### 2. Comprehensive Verification (`verify_seeded_data_endpoints.py`)
Tests database + API endpoints + data integrity.

```bash
cd backend

# Full verification
python scripts/verify_seeded_data_endpoints.py

# With detailed output
python scripts/verify_seeded_data_endpoints.py --verbose

# Database only
python scripts/verify_seeded_data_endpoints.py --test-db

# Endpoints only (requires API running)
python scripts/verify_seeded_data_endpoints.py --test-endpoints
```

**Output:**
- Database table counts
- API endpoint responses
- Required field validation
- Data integrity checks
- Detailed report with pass/fail status

---

## Manual Verification Checklist

Use this checklist for manual testing:

### 1. Database Level
- [ ] `psql -U lsc -d lsc_library` - Connect to database
- [ ] `SELECT COUNT(*) FROM catalog_items;` - Verify 20+ items
- [ ] `SELECT COUNT(*) FROM events;` - Verify 5+ events
- [ ] `SELECT COUNT(*) FROM rooms;` - Verify 4+ rooms
- [ ] `SELECT COUNT(*) FROM users;` - Verify 5+ users
- [ ] `SELECT COUNT(*) FROM reading_programs;` - Verify 3+ programs

### 2. API Level
- [ ] Postman/curl: `GET http://localhost:8000/api/v1/catalog?limit=50`
- [ ] Check response has `items` array with 20+ items
- [ ] Verify each item has: id, title, isbn, item_type, status
- [ ] Repeat for all endpoints: /events, /reading-programs, /rooms, /staff, /databases

### 3. Frontend Level
- [ ] Open http://localhost:3000/catalog → See seeded books
- [ ] Open http://localhost:3000/events → See seeded events
- [ ] Open http://localhost:3000/rooms → See study rooms available
- [ ] Navigate to staff page → See staff bios
- [ ] Check home page → See announcements/banners
- [ ] Try login with test@example.com / password → Works

### 4. Data Consistency
- [ ] Catalog items are all `available` or have valid status
- [ ] Events have future start_time
- [ ] Rooms have capacity > 0
- [ ] All foreign keys are valid
- [ ] No 404 errors when loading seeded data

---

## Common Issues & Solutions

### Issue: "Empty Tables" Error
```
❌ catalog_items: EMPTY (DATA LOST?)
```
**Solution:**
```bash
cd backend/scripts
python seed_comprehensive.py
python seed_test_accounts.py
```

### Issue: API Returns 404 for Endpoint
```
✗ CONNECT ERROR (API not running at http://localhost:8000)
```
**Solution:**
```bash
# Make sure API is running
docker-compose up backend
# Or for local development
cd backend && python -m uvicorn app.main:app --reload
```

### Issue: Frontend Shows "No items found"
1. Verify API is running and accessible
2. Check browser console for API errors
3. Verify mock data in integration tests if using mocks
4. Run: `python scripts/verify_seeded_data_endpoints.py --verbose`

### Issue: Duplicate ISBN Warnings
```
✗ Found X duplicate ISBNs
```
**Solution:**
- Check `seed_comprehensive.py` for accidental duplicates
- Add `ON CONFLICT DO NOTHING` to upsert logic
- Manually delete duplicates: `DELETE FROM catalog_items WHERE isbn IN (...)`

### Issue: Room Amenities Not Loading
```
⚠️ Could not check amenities
```
**Solution:**
```bash
# Check if room_amenities table exists
psql -U lsc -d lsc_library -c "\dt room_amenities"

# Reseed rooms
python -c "from app.services.room_seed_data import seed_rooms; await seed_rooms(db_session)"
```

---

## Seed Scripts Reference

All seed scripts in `/backend/scripts/`:

| Script | Purpose | Min Output | Run Frequency |
|--------|---------|-----------|----------------|
| `seed_comprehensive.py` | Books, events, staff, announcements | 20+ items each | On deployment |
| `seed_test_accounts.py` | Test user accounts | 5+ users | On deployment |
| `seed_events.py` | Library events | 5+ events | On deployment |
| `seed_reading_programs.py` | Reading programs | 3+ programs | On deployment |
| `seed_board_members.py` | Board members | 3+ members | Quarterly |
| `seed_collections.py` | Curated collections | 3+ collections | As needed |
| `seed_databases_new.py` | Database subscriptions | 5+ databases | As needed |
| `room_seed_data.py` | Study rooms, amenities | 4+ rooms | On deployment |
| `verify_seed_data.py` | Data verification | Report only | Daily/On-demand |
| `verify_seeded_data_endpoints.py` | Full API verification | Report only | Daily/On-demand |

---

## Best Practices

1. **Run Verification After Deployment**
   ```bash
   python scripts/verify_seeded_data_endpoints.py
   ```

2. **Run Tests in CI/CD Pipeline**
   ```bash
   pytest tests/test_seeded_data_loading.py
   npm run test -- seeded-data-display.test.tsx
   ```

3. **Include Seed Scripts in Docker Entrypoint**
   - Ensures data exists when containers start
   - Uses idempotent seeding (safe to re-run)

4. **Monitor Data Integrity**
   - Schedule daily verification
   - Alert on missing data
   - Auto-reseed on failures (with caution)

5. **Update Tests When Adding Features**
   - Add to seed scripts
   - Add database test assertions
   - Add frontend component tests
   - Update this checklist

---

## Maintenance

### Monthly
- [ ] Review seed data coverage
- [ ] Update sample data (e.g., events with future dates)
- [ ] Check for new features requiring seed data

### Quarterly
- [ ] Audit all API endpoints for seeded data
- [ ] Verify frontend pages display seeded data
- [ ] Update test assertions with new minimums
- [ ] Clean up obsolete test data

### As Needed
- [ ] Add new seed scripts for new features
- [ ] Update existing seeds with better sample data
- [ ] Fix test failures
- [ ] Improve verification scripts

---

## Contact & Support

For issues with seeded data loading:
1. Check this checklist
2. Run verification scripts
3. Review test failures
4. Check GitHub issues
5. Contact development team

---

**Document Version:** 1.0
**Last Updated:** 2024
**Maintained By:** Development Team
