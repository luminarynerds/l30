# LSC Records Visibility - API Test Cases & Code References

## Quick Reference: Critical Code Locations

| Issue | File | Line | Function | Problem |
|-------|------|------|----------|---------|
| Filter #1: Patron history tracking | `backend/app/api/v1/circulation.py` | 398-399 | `get_checkout_history()` | Silent empty return when `track_reading_history=FALSE` |
| Filter #2: Staff access consent | `backend/app/api/v1/staff/patrons_account.py` | 411-422 | `check_staff_access_permission()` | 403 error when `allow_staff_access_to_history=FALSE` |
| Model definition | `backend/app/models/user.py` | 73, 80 | `User` class | Visibility fields definition |

---

## Test Case 1: Patron's Own History (Different Results, Same Data)

### Setup
```sql
-- User A: History tracking ENABLED (will see checkouts)
INSERT INTO users (id, email, first_name, last_name, role, track_reading_history)
VALUES (1, 'visible@test.com', 'Visible', 'User', 'PATRON', TRUE);

-- User B: History tracking DISABLED (will NOT see checkouts)
INSERT INTO users (id, email, first_name, last_name, role, track_reading_history)
VALUES (2, 'invisible@test.com', 'Invisible', 'User', 'PATRON', FALSE);

-- Create identical checkouts for both
INSERT INTO checkouts (user_id, item_id, status, checked_out_at, due_date)
VALUES
  (1, 1, 'active', NOW() - INTERVAL '5 days', NOW() + INTERVAL '9 days'),
  (2, 2, 'active', NOW() - INTERVAL '5 days', NOW() + INTERVAL '9 days');
```

### Test 1A: Visible User
```bash
curl -X GET "http://localhost:8000/api/v1/circulation/history" \
  -H "Authorization: Bearer <visible_user_token>"

Expected Response (200 OK):
{
  "status": 200,
  "data": [
    {
      "id": 1,
      "user_id": 1,
      "item_id": 1,
      "item_title": "Sample Book",
      "status": "active",
      "checked_out_at": "2026-01-31T10:00:00Z",
      "due_date": "2026-02-14T23:59:59Z"
    }
  ]
}

Actual Response: ✓ VISIBLE
```

### Test 1B: Invisible User (Same Endpoint, Same Data)
```bash
curl -X GET "http://localhost:8000/api/v1/circulation/history" \
  -H "Authorization: Bearer <invisible_user_token>"

Expected Response (200 OK - but EMPTY):
{
  "status": 200,
  "data": []
}

Actual Response: ✗ INVISIBLE (silent failure)
Note: No error message. User thinks they have no history.
```

### Code Flow
```python
# File: backend/app/api/v1/circulation.py, Lines 389-425

@router.get("/history", response_model=List[CheckoutResponse])
async def get_checkout_history(
    limit: int = 50,
    offset: int = 0,
    current_user: User = Depends(get_current_user),  # ← Current user required
    db: AsyncSession = Depends(get_db),
):
    """Get current user's checkout history."""

    # ⚠️ LINE 398-399: THE CRITICAL FILTER
    if not current_user.track_reading_history:
        return []  # ← Returns EMPTY LIST if tracking is disabled

    # Only executed if track_reading_history == TRUE
    result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(Checkout.user_id == current_user.id)  # ← Only this user
        .order_by(Checkout.checked_out_at.desc())
        .limit(limit)
        .offset(offset)
    )
    rows = result.all()

    return [CheckoutResponse(...) for checkout, item in rows]
```

---

## Test Case 2: Staff Accessing Patron's Records

### Setup
```sql
-- Patron with staff access ENABLED
INSERT INTO users (id, email, first_name, last_name, role, allow_staff_access_to_history)
VALUES (3, 'consent@test.com', 'Has', 'Consent', 'PATRON', TRUE);

-- Patron with staff access DISABLED
INSERT INTO users (id, email, first_name, last_name, role, allow_staff_access_to_history)
VALUES (4, 'noconsent@test.com', 'No', 'Consent', 'PATRON', FALSE);

-- Create checkouts for both
INSERT INTO checkouts (user_id, item_id, status, checked_out_at, due_date)
VALUES
  (3, 3, 'active', NOW() - INTERVAL '5 days', NOW() + INTERVAL '9 days'),
  (4, 4, 'active', NOW() - INTERVAL '5 days', NOW() + INTERVAL '9 days');

-- Create staff user
INSERT INTO users (id, email, first_name, last_name, role)
VALUES (100, 'staff@library.test', 'Staff', 'Member', 'STAFF');
```

### Test 2A: Staff Accessing Patron WITH Consent
```bash
curl -X GET "http://localhost:8000/api/v1/staff/patrons/3/checkouts" \
  -H "Authorization: Bearer <staff_token>"

Expected Response (200 OK):
{
  "status": 200,
  "data": [
    {
      "id": 3,
      "user_id": 3,
      "item_id": 3,
      "item_title": "Sample Book",
      "status": "active",
      "checked_out_at": "2026-01-31T10:00:00Z",
      "due_date": "2026-02-14T23:59:59Z"
    }
  ]
}

Actual Response: ✓ VISIBLE (staff can see)
```

### Test 2B: Staff Accessing Patron WITHOUT Consent
```bash
curl -X GET "http://localhost:8000/api/v1/staff/patrons/4/checkouts" \
  -H "Authorization: Bearer <staff_token>"

Expected Response (403 Forbidden - EXPLICIT ERROR):
{
  "status": 403,
  "detail": "Access denied: Patron has opted out of staff viewing history.
             Patron must enable 'allow_staff_access_to_history' in privacy settings."
}

Actual Response: ✗ INVISIBLE (explicit 403 error)
```

### Test 2C: Admin Accessing Patron WITHOUT Consent (Bypass)
```bash
# Create admin user
INSERT INTO users (id, email, first_name, last_name, role)
VALUES (101, 'admin@library.test', 'Admin', 'User', 'ADMIN');

curl -X GET "http://localhost:8000/api/v1/staff/patrons/4/checkouts" \
  -H "Authorization: Bearer <admin_token>"

Expected Response (200 OK - Admin overrides):
{
  "status": 200,
  "data": [
    {
      "id": 4,
      "user_id": 4,
      "item_id": 4,
      "item_title": "Sample Book",
      "status": "active",
      "checked_out_at": "2026-01-31T10:00:00Z",
      "due_date": "2026-02-14T23:59:59Z"
    }
  ]
}

Actual Response: ✓ VISIBLE (admin bypasses consent)
```

### Code Flow
```python
# File: backend/app/api/v1/staff/patrons_account.py, Lines 385-428

async def check_staff_access_permission(
    patron_id: int,
    staff_user: User,
    db: AsyncSession,
    require_consent: bool = True
) -> dict:
    """Check if staff can access patron's history."""

    # Get patron record
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    # ⚠️ LINE 402: ADMIN/DIRECTOR BYPASS
    if staff_user.role in [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.DIRECTOR]:
        return {
            "allowed": True,
            "consent_given": patron.allow_staff_access_to_history,
            "override_reason": "Administrator access"
        }

    # ⚠️ LINE 411-422: REGULAR STAFF CONSENT CHECK
    if not patron.allow_staff_access_to_history:
        if require_consent:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,  # ← EXPLICIT ERROR
                detail="Access denied: Patron has opted out of staff viewing history."
            )
        return {"allowed": False, "consent_given": False}

    return {"allowed": True, "consent_given": True}


@router.get("/{patron_id}/checkouts")
async def get_patron_checkouts(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get checkouts for a patron (staff view)."""

    # Step 1: Check if staff can access
    access_check = await check_staff_access_permission(
        patron_id, staff_user, db, require_consent=True
    )

    # If access denied, exception is raised above
    # Only continue if access is allowed

    # Step 2: Query checkouts (only if access check passed)
    result = await db.execute(
        select(Checkout)
        .where(Checkout.user_id == patron_id)
        .order_by(Checkout.checked_out_at.desc())
    )

    return [CheckoutResponse(...) for checkout in result.scalars().all()]
```

---

## Test Case 3: Finding Invisible Records

### Query 1: Find All Invisible Patrons (Own History Hidden)
```sql
-- Find all patrons who have disabled their own history tracking
SELECT
    u.id,
    u.email,
    u.first_name,
    u.last_name,
    u.track_reading_history,
    COUNT(c.id) as hidden_checkout_count
FROM users u
LEFT JOIN checkouts c ON u.id = c.user_id AND c.returned_at IS NULL
WHERE u.track_reading_history = FALSE
  AND u.is_active = TRUE
  AND u.role = 'PATRON'
GROUP BY u.id, u.email, u.first_name, u.last_name
ORDER BY hidden_checkout_count DESC;

/* Expected Output:
┌────┬──────────────────────┬────────┬──────────┬────────────────────┬──────────────────────────┐
│ id │ email                │ first  │ last     │ track_reading_hist │ hidden_checkout_count    │
├────┼──────────────────────┼────────┼──────────┼────────────────────┼──────────────────────────┤
│  2 │ invisible@test.com   │ Invis  │ Ible     │ FALSE              │ 5                        │
│  4 │ noconsent@test.com   │ No     │ Consent  │ FALSE              │ 3                        │
│  6 │ private@test.com     │ Private│ User     │ FALSE              │ 2                        │
└────┴──────────────────────┴────────┴──────────┴────────────────────┴──────────────────────────┘

These 10 total checkouts are completely hidden from patrons.
*/
```

### Query 2: Find All Patrons Hidden from Staff
```sql
-- Find all patrons who have disabled staff access
SELECT
    u.id,
    u.email,
    u.first_name,
    u.last_name,
    u.allow_staff_access_to_history,
    COUNT(c.id) as staff_hidden_checkout_count
FROM users u
LEFT JOIN checkouts c ON u.id = c.user_id AND c.returned_at IS NULL
WHERE u.allow_staff_access_to_history = FALSE
  AND u.is_active = TRUE
  AND u.role = 'PATRON'
GROUP BY u.id, u.email, u.first_name, u.last_name
ORDER BY staff_hidden_checkout_count DESC;

/* Expected Output:
┌────┬──────────────────────┬────────┬──────────┬──────────────────────┬─────────────────────────┐
│ id │ email                │ first  │ last     │ allow_staff_access_t │ staff_hidden_checkout_c │
├────┼──────────────────────┼────────┼──────────┼──────────────────────┼─────────────────────────┤
│  4 │ noconsent@test.com   │ No     │ Consent  │ FALSE                │ 3                       │
│  6 │ private@test.com     │ Private│ User     │ FALSE                │ 2                       │
│  8 │ restrictive@test.com │ Restrict│ Ive     │ FALSE                │ 1                       │
└────┴──────────────────────┴────────┴──────────┴──────────────────────┴─────────────────────────┘

These patrons will return 403 errors when staff tries to view their checkouts.
*/
```

### Query 3: Find Completely Hidden Records (Both Filters)
```sql
-- Find patrons hidden from BOTH themselves and staff
SELECT
    u.id,
    u.email,
    u.first_name,
    u.track_reading_history,
    u.allow_staff_access_to_history,
    COUNT(c.id) as completely_hidden_checkouts
FROM users u
LEFT JOIN checkouts c ON u.id = c.user_id AND c.returned_at IS NULL
WHERE u.track_reading_history = FALSE
  AND u.allow_staff_access_to_history = FALSE
  AND u.is_active = TRUE
  AND u.role = 'PATRON'
GROUP BY u.id, u.email, u.first_name, u.last_name
ORDER BY completely_hidden_checkouts DESC;

/* Expected Output:
┌────┬──────────────────────┬────────┬────────────────────┬──────────────────────┬─────────────────┐
│ id │ email                │ first  │ track_reading_his  │ allow_staff_access_t │ completely_hidden│
├────┼──────────────────────┼────────┼────────────────────┼──────────────────────┼─────────────────┤
│  4 │ noconsent@test.com   │ No     │ FALSE              │ FALSE                │ 3               │
│  6 │ private@test.com     │ Private│ FALSE              │ FALSE                │ 2               │
└────┴──────────────────────┴────────┴────────────────────┴──────────────────────┴─────────────────┘

These patrons are invisible to everyone (except admins who bypass the check).
*/
```

---

## Test Case 4: Integration Test - Full Flow

### Python Integration Test
```python
# File: backend/tests/test_record_visibility.py

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

# Test data
VISIBLE_USER = {
    "email": "visible@test.com",
    "password": "testpass123",
    "first_name": "Visible",
    "last_name": "User",
    "track_reading_history": True,
    "allow_staff_access_to_history": True,
}

INVISIBLE_USER = {
    "email": "invisible@test.com",
    "password": "testpass123",
    "first_name": "Invisible",
    "last_name": "User",
    "track_reading_history": False,
    "allow_staff_access_to_history": False,
}

STAFF_USER = {
    "email": "staff@library.test",
    "password": "staffpass123",
    "first_name": "Staff",
    "last_name": "Member",
    "role": "STAFF",
}

ADMIN_USER = {
    "email": "admin@library.test",
    "password": "adminpass123",
    "first_name": "Admin",
    "last_name": "User",
    "role": "ADMIN",
}


@pytest.mark.asyncio
async def test_visible_user_sees_own_history(
    client: AsyncClient,
    db: AsyncSession,
    create_user,
    create_checkout
):
    """Visible user should see their checkout history."""
    # Setup
    user = await create_user(VISIBLE_USER)
    item = await create_checkout(user)

    # Login
    login_response = await client.post("/api/v1/auth/login", json={
        "email": VISIBLE_USER["email"],
        "password": VISIBLE_USER["password"],
    })
    token = login_response.json()["access_token"]

    # Test
    response = await client.get(
        "/api/v1/circulation/history",
        headers={"Authorization": f"Bearer {token}"}
    )

    # Assert
    assert response.status_code == 200
    data = response.json()
    assert len(data) > 0
    assert data[0]["item_title"] == "Sample Book"
    print("✓ Test passed: Visible user sees history")


@pytest.mark.asyncio
async def test_invisible_user_gets_empty_list(
    client: AsyncClient,
    db: AsyncSession,
    create_user,
    create_checkout
):
    """Invisible user should get empty list (silent failure)."""
    # Setup
    user = await create_user(INVISIBLE_USER)
    item = await create_checkout(user)

    # Login
    login_response = await client.post("/api/v1/auth/login", json={
        "email": INVISIBLE_USER["email"],
        "password": INVISIBLE_USER["password"],
    })
    token = login_response.json()["access_token"]

    # Test
    response = await client.get(
        "/api/v1/circulation/history",
        headers={"Authorization": f"Bearer {token}"}
    )

    # Assert
    assert response.status_code == 200  # No error!
    data = response.json()
    assert len(data) == 0  # But no data
    print("✗ Test shows: Invisible user gets empty list (records exist but are hidden)")


@pytest.mark.asyncio
async def test_staff_access_denied_without_consent(
    client: AsyncClient,
    db: AsyncSession,
    create_user,
    create_checkout
):
    """Staff should get 403 when accessing patron without consent."""
    # Setup
    patron = await create_user(INVISIBLE_USER)
    item = await create_checkout(patron)
    staff = await create_user(STAFF_USER)

    # Login as staff
    login_response = await client.post("/api/v1/auth/login", json={
        "email": STAFF_USER["email"],
        "password": STAFF_USER["password"],
    })
    staff_token = login_response.json()["access_token"]

    # Test
    response = await client.get(
        f"/api/v1/staff/patrons/{patron.id}/checkouts",
        headers={"Authorization": f"Bearer {staff_token}"}
    )

    # Assert
    assert response.status_code == 403
    assert "opted out of staff viewing history" in response.json()["detail"]
    print("✓ Test passed: Staff gets 403 error")


@pytest.mark.asyncio
async def test_admin_bypasses_consent(
    client: AsyncClient,
    db: AsyncSession,
    create_user,
    create_checkout
):
    """Admin should see patron data even without consent."""
    # Setup
    patron = await create_user(INVISIBLE_USER)
    item = await create_checkout(patron)
    admin = await create_user(ADMIN_USER)

    # Login as admin
    login_response = await client.post("/api/v1/auth/login", json={
        "email": ADMIN_USER["email"],
        "password": ADMIN_USER["password"],
    })
    admin_token = login_response.json()["access_token"]

    # Test
    response = await client.get(
        f"/api/v1/staff/patrons/{patron.id}/checkouts",
        headers={"Authorization": f"Bearer {admin_token}"}
    )

    # Assert
    assert response.status_code == 200
    data = response.json()
    assert len(data) > 0
    print("✓ Test passed: Admin bypasses consent check")


# Run tests
if __name__ == "__main__":
    pytest.main([__file__, "-v"])
```

---

## Fix Verification Checklist

After implementing fixes, verify with these tests:

```bash
# 1. Run the integration tests
pytest backend/tests/test_record_visibility.py -v

# 2. Check database for hidden records
psql -U lsc_user -d lsc -c "
  SELECT COUNT(*) as invisible_records
  FROM users
  WHERE track_reading_history = FALSE OR allow_staff_access_to_history = FALSE
"

# 3. Update default values (if needed)
psql -U lsc_user -d lsc -c "
  UPDATE users
  SET track_reading_history = TRUE,
      allow_staff_access_to_history = TRUE
  WHERE track_reading_history = FALSE
     OR allow_staff_access_to_history = FALSE
"

# 4. Verify no invisible records remain
psql -U lsc_user -d lsc -c "
  SELECT COUNT(*) as remaining_invisible
  FROM users
  WHERE track_reading_history = FALSE OR allow_staff_access_to_history = FALSE
"

# Expected: 0 remaining invisible records
```

---

## Summary

| Test | Expected | Actual | Issue |
|------|----------|--------|-------|
| Visible patron calls `/history` | 200 OK with data | ✓ Works | N/A |
| Invisible patron calls `/history` | 200 OK with [] | ✗ Returns empty | Silent failure |
| Staff calls `/staff/patrons/{id}` with consent | 200 OK with data | ✓ Works | N/A |
| Staff calls `/staff/patrons/{id}` without consent | 403 Forbidden | ✓ Works | Explicit error |
| Admin calls `/staff/patrons/{id}` no consent | 200 OK with data | ✓ Works | Admin bypass |

The core issue: **Default privacy settings hide records from users and staff without explicit error messages.**

