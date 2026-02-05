# LSC Permissions Testing Guide

## Quick Test: Same Endpoint, Different Roles

### Example: Testing GET /api/v1/roles

This endpoint requires ADMIN role. Test with different users:

```bash
# 1. PATRON User (Should fail with 403)
TOKEN_PATRON=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"patron@example.com","password":"Password123!"}' \
  | jq -r '.access_token')

curl -X GET http://localhost:8000/api/v1/roles \
  -H "Authorization: Bearer $TOKEN_PATRON"
# Expected: 403 Forbidden

# 2. STAFF User (Should fail with 403)
TOKEN_STAFF=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"staff@example.com","password":"Password123!"}' \
  | jq -r '.access_token')

curl -X GET http://localhost:8000/api/v1/roles \
  -H "Authorization: Bearer $TOKEN_STAFF"
# Expected: 403 Forbidden

# 3. ADMIN User (Should succeed with 200)
TOKEN_ADMIN=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"Password123!"}' \
  | jq -r '.access_token')

curl -X GET http://localhost:8000/api/v1/roles \
  -H "Authorization: Bearer $TOKEN_ADMIN"
# Expected: 200 OK with role list
```

---

## Test Case 1: User Data Scoping (Patron's Own Checkouts)

### Endpoint: GET /api/v1/circulation/checkouts

Two patrons should only see their own checkouts, not others' checkouts.

```python
# Pseudo-code test

# Setup:
patron1_token = create_login_token("patron1@lib.local")
patron2_token = create_login_token("patron2@lib.local")

# Patron 1 checks out an item
checkout_resp = client.post(
    "/api/v1/circulation/checkout",
    json={"item_id": 123},
    headers={"Authorization": f"Bearer {patron1_token}"}
)
checkout_id = checkout_resp.json()["id"]

# Patron 1 gets their checkouts
resp1 = client.get(
    "/api/v1/circulation/checkouts",
    headers={"Authorization": f"Bearer {patron1_token}"}
)
assert any(c["id"] == checkout_id for c in resp1.json())  # ✅ Can see own

# Patron 2 gets their checkouts
resp2 = client.get(
    "/api/v1/circulation/checkouts",
    headers={"Authorization": f"Bearer {patron2_token}"}
)
assert not any(c["id"] == checkout_id for c in resp2.json())  # ✅ Cannot see others

# Expected database query in endpoint:
# SELECT Checkout.* FROM Checkout WHERE Checkout.user_id = {current_user.id}
#                                                 ↑
#                                    User scoping filter
```

**WHERE FILTERING HAPPENS**: `backend/app/api/v1/circulation.py`

---

## Test Case 2: Role-Based Circulation Limits

### Role Settings Enforcement

```python
# Setup: Role settings in database

# PATRON: max_checkouts=10
# STAFF:  max_checkouts=50
# CHILD:  max_checkouts=5

# Test: Patron can checkout more than child
patron_token = create_login_token("patron@lib.local", role="PATRON")
child_token = create_login_token("child@lib.local", role="CHILD")

# Get patron's max checkouts from RoleSettings
patron_settings = RoleSettings.query.filter_by(role=UserRole.PATRON).first()
assert patron_settings.max_checkouts == 10  # ✅ Patron limit

# Get child's max checkouts from RoleSettings
child_settings = RoleSettings.query.filter_by(role=UserRole.CHILD).first()
assert child_settings.max_checkouts == 5  # ✅ Child limit (more restricted)

# Verify limit is enforced in checkout endpoint
for i in range(6):
    resp = client.post(
        "/api/v1/circulation/checkout",
        json={"item_id": items[i]},
        headers={"Authorization": f"Bearer {child_token}"}
    )
    if i < 5:
        assert resp.status_code == 201  # ✅ Success
    else:
        assert resp.status_code == 400  # ✅ Limit exceeded

# Expected query in endpoint:
# SELECT max_checkouts FROM role_settings WHERE role = current_user.role
# SELECT COUNT(*) FROM checkouts WHERE user_id = current_user.id AND status = "active"
# IF count >= max_checkouts: RAISE 400 BadRequest
```

**WHERE ENFORCEMENT HAPPENS**: `backend/app/api/v1/circulation.py:check_hold_limit()`

---

## Test Case 3: Staff-Only Operations

### Endpoint Requires Staff Role

```python
# Setup: Create test users with different roles
patron_token = create_login_token("patron@lib.local", role="PATRON")
staff_token = create_login_token("staff@lib.local", role="STAFF")

# Test: Creating catalog item (staff-only operation)
new_item = {
    "title": "Test Book",
    "author": "Test Author",
    "isbn": "123-456-789",
    "item_type": "BOOK"
}

# Patron tries to create catalog item
resp = client.post(
    "/api/v1/catalog",
    json=new_item,
    headers={"Authorization": f"Bearer {patron_token}"}
)
assert resp.status_code == 403  # ✅ Forbidden - patron cannot create items

# Staff creates catalog item
resp = client.post(
    "/api/v1/catalog",
    json=new_item,
    headers={"Authorization": f"Bearer {staff_token}"}
)
assert resp.status_code == 201  # ✅ Created - staff can create items

# Expected dependency in endpoint:
# async def require_staff_role(current_user: User = Depends(get_current_user)) -> User:
#     if current_user.role not in [UserRole.STAFF, UserRole.ADMIN]:
#         raise HTTPException(403)
#     return current_user
#
# @router.post("/catalog")
# async def create_catalog_item(
#     ...,
#     staff: User = Depends(require_staff_role)  # ← Applied here
# ):
```

**WHERE ENFORCEMENT HAPPENS**: `backend/app/api/v1/catalog.py:require_staff_role()`

---

## Test Case 4: Public vs Private Data

### Board Documents (Public vs Staff-Only)

```python
# Setup: Create board documents with different visibility

# Create public document
doc1 = BoardDocument(
    title="Public Minutes",
    is_public=True,        # ← Public visibility
    status="published"
)
db.add(doc1)

# Create private document
doc2 = BoardDocument(
    title="Board Financial Report",
    is_public=False,       # ← Staff only
    status="draft"
)
db.add(doc2)
db.commit()

# Test: Anonymous user (no token)
resp = client.get("/api/v1/board/documents")
docs = resp.json()
assert any(d["title"] == "Public Minutes" for d in docs)  # ✅ Can see public
assert not any(d["title"] == "Board Financial Report" for d in docs)  # ✅ Cannot see private

# Expected query for public endpoint:
# SELECT BoardDocument.* FROM BoardDocument
# WHERE BoardDocument.is_public = True AND BoardDocument.status = "published"
#       ↑ VISIBILITY FILTER                 ↑ STATUS FILTER

# Test: Staff user (with token)
staff_token = create_login_token("staff@lib.local", role="STAFF")
resp = client.get(
    "/api/v1/board/documents",
    headers={"Authorization": f"Bearer {staff_token}"}
)
docs = resp.json()
# Staff endpoint might show both public and private docs
# depending on endpoint implementation
```

**WHERE FILTERING HAPPENS**: `backend/app/api/v1/board.py:get_public_documents()`

---

## Test Case 5: Status-Based Filtering

### Hold Status Filter

```python
# Setup: Create holds with different statuses

hold1 = Hold(user_id=patron.id, item_id=item.id, status="pending")
hold2 = Hold(user_id=patron.id, item_id=item.id, status="ready")
hold3 = Hold(user_id=patron.id, item_id=item.id, status="cancelled")
hold4 = Hold(user_id=patron.id, item_id=item.id, status="expired")

# Test: Get active holds only
resp = client.get(
    "/api/v1/circulation/holds",
    headers={"Authorization": f"Bearer {patron_token}"}
)
holds = resp.json()

# Expected behavior:
assert any(h["status"] == "pending" for h in holds)   # ✅ Pending shown
assert any(h["status"] == "ready" for h in holds)     # ✅ Ready shown
assert not any(h["status"] == "cancelled" for h in holds)  # ✅ Cancelled hidden
assert not any(h["status"] == "expired" for h in holds)    # ✅ Expired hidden

# Expected query in endpoint:
# SELECT Hold.* FROM Hold
# WHERE Hold.user_id = {current_user.id}
#   AND Hold.status IN ("pending", "ready")  # ← STATUS FILTER
```

**WHERE FILTERING HAPPENS**: `backend/app/api/v1/circulation.py`

---

## Test Case 6: Age Verification (Cannabis Content)

### Endpoint Requires Age Verification

```python
# Setup: Two users - one verified, one not

verified_user_token = create_login_token("verified@lib.local")
unverified_user_token = create_login_token("unverified@lib.local")

# Verify first user's age
client.post(
    "/api/v1/cannabis/verify-age",
    json={"age_verified": True},
    headers={"Authorization": f"Bearer {verified_user_token}"}
)

# Test: Access cannabis strains

# Unverified user tries
resp = client.get(
    "/api/v1/cannabis/strains",
    headers={"Authorization": f"Bearer {unverified_user_token}"}
)
assert resp.status_code == 403  # ✅ Forbidden - not age verified

# Verified user tries
resp = client.get(
    "/api/v1/cannabis/strains",
    headers={"Authorization": f"Bearer {verified_user_token}"}
)
assert resp.status_code == 200  # ✅ Success - age verified

# Expected dependency in endpoint:
# @router.get("/strains")
# async def list_strains(
#     verified_user: User = Depends(get_age_verified_user)  # ← Special dependency
# ):
#     # Guaranteed to be 21+ verified
```

**WHERE ENFORCEMENT HAPPENS**: `backend/app/api/v1/dependencies.py:get_age_verified_user()`

---

## Test Case 7: JWT Token Claims

### Verify Token Contents

```python
import jwt
import json

# Create a token
token = create_access_token(subject=user.id, email=user.email)

# Decode without verification to see claims
decoded = jwt.decode(token, options={"verify_signature": False})
print(json.dumps(decoded, indent=2))

# Expected output:
{
    "sub": "123",                          # User ID
    "email": "user@lib.local",             # User email
    "exp": 1707123456,                     # Expiry timestamp
    "type": "access",                      # Token type
    "iat": 1707122756                      # Issued at
}

# Key insight: Role is NOT in token
# User role must be looked up from database each request
```

**TOKEN CREATION**: `backend/app/core/security.py:create_access_token()`
**TOKEN VERIFICATION**: `backend/app/core/security.py:verify_token()`

---

## Test Case 8: Multiple Sessions Per User

### Device Tracking and Token Revocation

```python
# Setup: User logs in from multiple devices

# Login from Device 1
resp1 = client.post(
    "/api/v1/auth/login",
    json={"email": "user@lib.local", "password": "Password123!"},
    headers={"User-Agent": "Mozilla/5.0... (iPhone)"}
)
token1 = resp1.json()["access_token"]

# Login from Device 2
resp2 = client.post(
    "/api/v1/auth/login",
    json={"email": "user@lib.local", "password": "Password123!"},
    headers={"User-Agent": "Mozilla/5.0... (Windows)"}
)
token2 = resp2.json()["access_token"]

# Both tokens are valid
assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token1}"}).status_code == 200
assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token2}"}).status_code == 200

# Logout from Device 1 (revokes that token)
client.post(
    "/api/v1/auth/logout",
    headers={"Authorization": f"Bearer {token1}"}
)

# Token 1 now blacklisted
assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token1}"}).status_code == 401
# Token 2 still valid
assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token2}"}).status_code == 200

# Expected behavior:
# 1. RefreshToken stored in DB with device_info and ip_address
# 2. Logout adds token to Redis blacklist: "token_blacklist:{token}"
# 3. Future requests check blacklist before processing
```

**STORAGE**: `backend/app/models/user.py:RefreshToken`
**BLACKLIST**: `backend/app/core/security.py:blacklist_token()`

---

## Debugging SQL Queries

### Enable Query Logging

Add to FastAPI startup to see actual SQL queries:

```python
# backend/app/main.py

import logging
logging.getLogger('sqlalchemy.engine').setLevel(logging.INFO)

# Outputs:
# SELECT checkouts.id, checkouts.user_id, checkouts.item_id, checkouts.status
# FROM checkouts
# WHERE checkouts.user_id = $1 AND checkouts.status = $2
# [123, 'ACTIVE']
```

---

## Checklist: Permission Debugging

- [ ] **Authentication**: Does endpoint return 401 without token?
- [ ] **Role Check**: Does endpoint return 403 for wrong role?
- [ ] **User Scoping**: Does patron see only their own data?
- [ ] **Limits**: Does patron hit max_checkouts limit?
- [ ] **Status Filter**: Are cancelled/inactive items hidden?
- [ ] **Visibility**: Are private documents hidden from public?
- [ ] **Token Claims**: Does JWT contain sub, email, exp, type?
- [ ] **Token Refresh**: Can user refresh with refresh_token cookie?
- [ ] **Logout**: Does token blacklist prevent reuse?
- [ ] **Cache**: Is RoleSettings cache working (5min TTL)?

---

## Common Commands for Testing

```bash
# Decode JWT token (online tool)
# https://jwt.io/

# Pretty-print JSON response
curl ... | jq .

# Extract access token
TOKEN=$(curl ... | jq -r '.access_token')

# Use token in header
curl -H "Authorization: Bearer $TOKEN" ...

# Check database directly (if you have access)
psql -d lsc_db -c "SELECT id, email, role, is_active FROM users LIMIT 5;"

# View permission cache metrics
curl -H "Authorization: Bearer $ADMIN_TOKEN" \
  http://localhost:8000/api/v1/debug/permission-cache-metrics
```

---

**Last Updated**: 2025-02-05
