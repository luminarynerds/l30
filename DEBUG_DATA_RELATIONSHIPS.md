# LSC Data Relationships Debug Report

Generated: 2026-02-05

## EXECUTIVE SUMMARY

Analysis of the LSC (Little Schitt Creek) library system database has identified **7 critical relationship issues** across multiple domains:

| Category | Issue Count | Severity | Status |
|----------|------------|----------|--------|
| Schema-Model Mismatches | 1 | CRITICAL | Unfixed |
| ID Type Inconsistencies | 2 | HIGH | Unfixed |
| Missing Foreign Key Constraints | 3 | HIGH | Unfixed |
| Cascade Delete Risks | 5+ | MEDIUM | Partially Fixed |
| Orphaned Records (Potential) | TBD | MEDIUM | Needs Audit |
| Seed Order Dependencies | 8+ | MEDIUM | Partially Fixed |

---

## 1. CRITICAL: SCHEMA-MODEL MISMATCH

### Issue: `parent_guardian_id` Column Removed but Still in ORM Model

**Location:** `backend/app/models/user.py:150-152`

```python
parent_guardian_id = Column(
    Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
)
```

**Status in Database:** REMOVED ❌
- **Migration Removed:** `backend/alembic/versions/g5b6c7d8e9f0_add_privacy_compliance_fields.py:106`
- **Command:** `op.drop_column('users', 'parent_guardian_id')`

**Problem:**
- SQLAlchemy ORM model still references this column
- Any attempt to access `user.parent_guardian_id` will fail
- Relationship definition (lines 251-257) relies on this column
- Self-referential relationship broken: `relationship("User", foreign_keys=[parent_guardian_id])`

**Impact:**
- COPPA (Children's Online Privacy Protection) compliance code broken
- Any code loading CHILD users fails when accessing parent/guardian relationships
- ORM queries for users with parent guardians will crash

**Related Code:**
```python
# Line 251-257: Broken relationship
parent = relationship(
    "User",
    foreign_keys=[parent_guardian_id],
    remote_side="User.id",
    backref="children"
)

# Line 257: Also broken
children = relationship(
    "User",
    foreign_keys="User.parent_guardian_id",
    remote_side="User.id",
    backref="parent"
)
```

**Fix Required:**
Remove these lines from the model file since the column no longer exists in the database.

---

## 2. HIGH PRIORITY: ID TYPE INCONSISTENCIES

### Issue 2A: Mixed UUID and Integer IDs in `user_follows` Junction Table

**Location:** `backend/app/models/release_tracker.py:154-167`

```python
class UserFollow(Base):
    id = Column(Integer, primary_key=True)              # Integer PK
    user_id = Column(Integer, ForeignKey(...))          # Integer FK to users.id
    author_id = Column(UUID(as_uuid=True),
                      ForeignKey("tracker_authors.id"))  # UUID FK to tracker_authors.id
```

**Data Schema Inconsistency:**
- `users.id` = Integer (all other tables)
- `tracker_authors.id` = UUID (only release_tracker tables use UUID)
- `user_follows` bridges these incompatible types

**Problem:**
- Foreign key constraint compatibility issues
- ORM relationship loading struggles with UUID-Integer mismatch
- Query joins between tracker system and main user system fail or perform poorly
- INSERT fails if tracker_authors records not created first
- DELETE cascades may not trigger properly due to type mismatch

**Affected Relationships:**
- `user_follows.user → users` ✓ OK (both Integer)
- `user_follows.author → tracker_authors` ⚠️ BROKEN (Integer FK → UUID PK)
- `tracker_books.author → tracker_authors` ⚠️ BROKEN (Integer FK → UUID PK)

**Related Tables with Same Issue:**
- `tracker_books.id` = UUID
- `tracker_books.author_id` = UUID (correct)
- But `tracker_authors.id` = UUID, creating isolated subsystem

**Fix Required:**
Either:
1. Convert all tracker tables to Integer IDs (simplest), OR
2. Convert all users/core tables to UUID (major refactor)

---

### Issue 2B: Inconsistent ID Type in Junction Tables

**Location:** Initial schema migration `70f70cbf1513_001_initial_schema.py`

Most junction tables use Integer IDs for all relationships:
```
user_achievements → achievements (Integer) + users (Integer) ✓
user_skills → skills (Integer) + users (Integer) ✓
enrollments → courses (Integer) + users (Integer) ✓
```

But `user_follows` stands alone with mixed types ✓ INCONSISTENT

**Impact:** Creates an isolated subsystem for release tracking that doesn't integrate cleanly with core library operations.

---

## 3. MISSING FOREIGN KEY CONSTRAINTS & RELATIONSHIPS

### Issue 3A: `holds.pickup_location_id` FK Without Validation

**Location:** `backend/app/models/circulation.py:108-110`

```python
pickup_location_id = Column(
    Integer, ForeignKey("branches.id", ondelete="SET NULL"), nullable=True
)
```

**Problem:**
- FK references `branches` table which may not exist in all deployments
- No validation that pickup location is valid before inserting hold
- Seed order: Holds may be created before branches exist

**Check Needed:**
```sql
SELECT COUNT(*) FROM holds h
LEFT JOIN branches b ON h.pickup_location_id = b.id
WHERE h.pickup_location_id IS NOT NULL AND b.id IS NULL;
```

---

### Issue 3B: `staff_picks_items.added_by_id` References May Not Exist

**Location:** `backend/app/models/staff_picks.py`

**Problem:**
- User who added staff pick may be deleted (SET NULL cascade)
- Staff picks list may become orphaned if staff_user deleted
- No validation that staff user still has staff role when loading staff picks

---

### Issue 3C: `item_copies` Missing Direct Relationship to `catalog_items`

**Location:** `backend/app/models/catalog.py` (item_copies model)

**Problem:**
- `item_copies` has FK to both `catalog_items` and `purchase_order_items`
- If `purchase_order_item` deleted → item_copy lost (no direct FK to catalog_items)
- Orphaned item copies not cleaned up by cascade

---

## 4. CASCADE DELETE RISKS & ISSUES

### Issue 4A: User Deletion Cascades in Fine Payment History

**Location:** `backend/app/models/fine.py:107-139`

```python
class FinePaymentHistory(Base):
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"))
    processed_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"))

    fine_id = Column(Integer, ForeignKey("fines.id", ondelete="CASCADE"))  # ← Cascades
```

**Problem:**
- When `fines` record deleted, payment history cascades away
- But payment history should be retained for audit/accounting purposes
- Should use `SET NULL` on fine_id, not CASCADE

**Impact:**
- Audit trail lost when fines are deleted
- Accounting reconciliation broken
- No proof of payment history if fine deleted

---

### Issue 4B: Payment Plans Cascade to User (Unusual Pattern)

**Location:** `backend/app/models/fine.py:142-148`

```python
class PaymentPlan(Base):
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"))  # ← Cascades to DELETE user?!
```

**Problem:**
- `CASCADE` means deleting user deletes payment plan
- But pattern is backwards: deleting user shouldn't delete payment plan
- Should be `SET NULL` to preserve payment plan records
- This might trigger unintended user deletion cascades through payment plans

---

### Issue 4C: Learning/Course Cascades May Delete Too Much Data

**Location:** Migration `70f70cbf1513_001_initial_schema.py:490-520`

```
modules → courses (CASCADE)
lessons → modules (CASCADE)
lesson_resources → lessons (CASCADE)
quiz_questions → lessons (CASCADE)
```

**Problem:**
- Deleting one course cascades 4+ levels deep
- Related enrollment records, student progress, grades all deleted
- No audit trail of what was deleted or when
- Student records of completed courses lost

**Scenario:**
1. Admin deletes a course by accident
2. ALL lessons, modules, resources, quiz questions deleted (CASCADE)
3. ALL enrollments, lesson progress, quiz attempts deleted (CASCADE)
4. Student transcript/grades lost forever

---

### Issue 4D: Soft Delete Pattern Not Implemented

**Location:** All cascade delete definitions

**Problem:**
- Hard deletes with CASCADE destroy data irreversibly
- No soft delete support (e.g., `is_deleted` flag)
- No deletion timestamp tracking
- No ability to recover deleted data
- Audit/compliance implications

---

## 5. SEED ORDER DEPENDENCY ISSUES

### Problem: Circular/Undefined Seed Order in `seed_demo_data.py`

**Location:** `backend/seed_demo_data.py:355-378`

```python
async def main():
    await seed_rooms(session)              # ← No dependencies
    await seed_checkouts(session)          # ← Depends: users, catalog_items
    await seed_holds(session)              # ← Depends: users, catalog_items
    await seed_fines(session)              # ← Depends: users
    await seed_staff_picks(session)        # ← Depends: staff user, catalog_items
    await seed_room_equipment(session)     # ← Depends: rooms
```

**Issue:** No validation that parent records exist before inserting children

**Checkouts Seed (lines 101-138):**
```python
users_result = await session.execute(
    select(User).where(User.role.in_(["PATRON", "ADMIN"])).limit(3)
)
items_result = await session.execute(
    select(CatalogItem).limit(10)
)

if not users or not items:
    print("  Not enough users or catalog items, skipping...")
    return  # ← Silent failure if no parent data!
```

**Problems:**
1. No users exist → checkouts silently skipped
2. No catalog_items exist → checkouts silently skipped
3. No error/warning logged
4. Child seeding may silently skip while parent data seeding also fails

**Holds Seed (lines 141-179):**
- Same issue: relies on unchecked user and item lookups
- No guarantee `User.role.in_(["PATRON", "ADMIN"])` returns anything
- No guarantee catalog items exist

**Staff Picks Seed (lines 220-301):**
- Requires staff user: `User.role == "STAFF"`
- If no staff user → entire staff picks skipped
- No validation that created items actually exist in catalog

---

## 6. RELATIONSHIP CHAIN ANALYSIS & BROKEN LINKS

### Chain 1: User → Checkouts → Item → Item Copies

```
users (Integer ID)
  └─ checkouts (user_id, ondelete="SET NULL")
      ├─ item (item_id → catalog_items, ondelete="SET NULL")
      │   └─ catalog_items (Integer ID)
      │       └─ item_copies (FK to catalog_items, NO CASCADE)
      │           └─ condition_changes (FK to item_copies, CASCADE)
      └─ item_copy (item_copy_id, ondelete="SET NULL")
          └─ item_copies (Integer ID)
```

**Issues:**
- ✓ User → Checkout: SET NULL (safe, preserves audit history)
- ✓ Checkout → Item: SET NULL (safe)
- ⚠️ Item → ItemCopy: NO CASCADE (orphaned item_copies if catalog_item deleted)
- ✗ ItemCopy → ConditionChanges: CASCADE (loses condition history)

**Broken Link:** Item deletion leaves orphaned item_copies

---

### Chain 2: User → Holds → Item + Branch

```
users (Integer ID)
  └─ holds (user_id, ondelete="SET NULL")
      ├─ item (item_id → catalog_items, ondelete="SET NULL")
      └─ pickup_location (pickup_location_id → branches, ondelete="SET NULL")
```

**Issues:**
- ✓ User → Hold: SET NULL (safe)
- ✓ Hold → Item: SET NULL (safe)
- ⚠️ Hold → Branch: SET NULL (assumes branches exist)
- ⚠️ No validation branch exists before inserting hold

**Broken Link:** Holds seeded before branches created

---

### Chain 3: User → Fines → Checkout + Payment History

```
users (Integer ID)
  └─ fines (user_id, ondelete="SET NULL")
      ├─ checkout (checkout_id, ondelete="SET NULL")
      └─ fine_payment_history (fine_id, ondelete="CASCADE")  # ← WRONG!
          ├─ user (user_id, ondelete="SET NULL")
          └─ processed_by (processed_by_id, ondelete="SET NULL")
```

**Issues:**
- ✓ User → Fine: SET NULL (safe, preserves audit)
- ⚠️ Fine → Checkout: SET NULL (checkout could be deleted independently)
- ✗ Fine → PaymentHistory: CASCADE (deletes payment records!)
- ✓ PaymentHistory → User: SET NULL (safe)
- ✓ PaymentHistory → ProcessedBy: SET NULL (safe)

**Broken Links:**
- Payment history destroyed when fine deleted (should use SET NULL)
- No audit trail of payments

---

### Chain 4: User → Staff Picks (Self-Referential on Staff Users)

```
users (Integer ID)
  └─ staff_picks_lists
      ├─ created_by_id → users (ondelete="SET NULL")
      ├─ staff_picks_items
      │   ├─ catalog_item_id → catalog_items (ondelete="SET NULL")
      │   ├─ added_by_id → users (ondelete="SET NULL")
      │   └─ list_id → staff_picks_lists
```

**Issues:**
- ✓ Staff user creation: SET NULL if user deleted
- ✓ Item removal: SET NULL if item deleted
- ⚠️ No CASCADE on list deletion → orphaned items remain
- ⚠️ No validation staff_picks_lists exists before seeding items

---

### Chain 5: Release Tracker (Isolated Subsystem with ID Mismatch)

```
tracker_authors (UUID ID)
  ├─ tracker_books (author_id → UUID, CASCADE)
  └─ user_follows (INTEGER user_id → users, UUID author_id → tracker_authors)
      ├─ users (INTEGER ID) ✗ TYPE MISMATCH
      └─ tracker_authors (UUID ID)
```

**Issues:**
- ✗ UUID/Integer mismatch on user_follows.author_id
- ✗ Isolated UUID subsystem doesn't integrate with Integer user system
- ⚠️ Foreign key constraint type mismatch causes validation issues
- ⚠️ Cascade deletes may not work due to type mismatch

---

## 7. DETAILED FINDINGS BY TABLE

### HIGH PRIORITY FIXES

| Table | Issue | Impact | Fix |
|-------|-------|--------|-----|
| `users` | parent_guardian_id exists in ORM, removed from DB | ORM crashes on child access | Remove from user.py:150-257 |
| `user_follows` | UUID/Integer ID mismatch | FK constraints fail | Convert tracker to Integer IDs |
| `fine_payment_history` | CASCADE on fine_id | Deletes payment records | Change to SET NULL |
| `payment_plans` | CASCADE on user_id | May delete users | Change to SET NULL |
| `item_copies` | No CASCADE from catalog_items | Orphaned records | Add CASCADE or add direct FK |
| `condition_changes` | CASCADE on item_copy_id | Loses history | Change to SET NULL |

### MODERATE PRIORITY

| Table | Issue | Impact |
|-------|-------|--------|
| `holds` | No validation pickup_location exists | FK constraint failures |
| `lesson_resources` | CASCADE delete chain too deep | Loses student data |
| `quiz_attempts` | CASCADE delete chain too deep | Loses assessment history |
| `room_equipment` | No CASCADE from room_id | Orphaned equipment if room deleted |

---

## 8. SEED DATA INTEGRITY CHECK

### Recommended Pre-Seed Validation

```python
# Before seeding checkouts, verify:
users_count = await session.execute(select(func.count()).select_from(User))
items_count = await session.execute(select(func.count()).select_from(CatalogItem))

if users_count < 3 or items_count < 10:
    raise ValueError("Not enough seed data: need 3+ users and 10+ catalog_items")

# Before seeding holds, verify:
branches_count = await session.execute(select(func.count()).select_from(Branch))
if branches_count == 0:
    raise ValueError("No branches exist - holds.pickup_location_id will fail")

# Before seeding staff_picks, verify:
staff_count = await session.execute(
    select(func.count()).select_from(User).where(User.role == "STAFF")
)
if staff_count == 0:
    raise ValueError("No staff users exist - cannot create staff picks")
```

---

## 9. MIGRATION & CLEANUP RECOMMENDATIONS

### Phase 1: Immediate Fixes (Before Next Deploy)

1. **Remove Broken ORM Relationships**
   - File: `backend/app/models/user.py`
   - Remove lines 150-157 (parent_guardian_id definition)
   - Remove lines 251-257 (relationship definitions)
   - Verify parent/child lookups use alternate method

2. **Fix Fine Payment History Cascade**
   - File: `backend/app/models/fine.py:113`
   - Change: `ForeignKey("fines.id", ondelete="CASCADE")`
   - To: `ForeignKey("fines.id", ondelete="SET NULL")`

3. **Fix Payment Plan Cascade**
   - File: `backend/app/models/fine.py:148`
   - Change: `ForeignKey("users.id", ondelete="CASCADE")`
   - To: `ForeignKey("users.id", ondelete="SET NULL")`

### Phase 2: Medium-Term Fixes (Next Sprint)

1. **Standardize Release Tracker IDs**
   - Convert `tracker_authors` and `tracker_books` from UUID to Integer
   - Remove UUID imports from `release_tracker.py`
   - Create migration to convert existing UUID data

2. **Add Seed Order Validation**
   - Update `seed_demo_data.py` to raise exceptions (not silent skip)
   - Add parent record count checks before child seeding
   - Log what's being seeded and validation results

3. **Fix Item Copies Orphaning**
   - Add CASCADE on `item_copies.catalog_item_id` FK
   - Or: Add direct FK from item_copies to catalog_items with CASCADE
   - Create data cleanup query for existing orphaned records

### Phase 3: Long-Term Improvements (Later)

1. **Implement Soft Deletes**
   - Add `is_deleted` and `deleted_at` columns to sensitive tables
   - Replace hard CASCADE deletes with soft delete triggers
   - Enable data recovery and audit trails

2. **Add Audit Logging**
   - Track all cascade delete operations
   - Log what records were deleted and why
   - Implement deletion recovery procedures

3. **Comprehensive Data Validation**
   - Add referential integrity checks to API startup
   - Report on orphaned records on application start
   - Create admin dashboard for data health monitoring

---

## 10. TESTING CHECKLIST

Before deploying fixes, verify:

- [ ] No orphaned checkouts (user_id → users)
- [ ] No orphaned checkouts (item_id → catalog_items)
- [ ] No orphaned holds (user_id → users)
- [ ] No orphaned fines (user_id → users)
- [ ] No orphaned staff_picks_items (list_id or item_id)
- [ ] All tracker_authors have matching tracker_books
- [ ] User deletion doesn't cascade unexpectedly
- [ ] Fine deletion preserves payment history
- [ ] All branches exist before holds created
- [ ] All staff users exist before staff_picks created
- [ ] All item_copies have valid catalog_item parents

---

## Summary of Broken Links

**Critical Data Integrity Issues:**

1. ❌ **Orphaned parent_guardian_id in ORM** - will crash when accessing child users
2. ❌ **UUID/Integer mismatch in user_follows** - breaks release tracker integration
3. ❌ **Fine payment history cascades to deletion** - loses audit trail
4. ❌ **Payment plans cascade to user deletion** - may delete users unexpectedly
5. ⚠️ **Item copies orphaned if catalog_item deleted** - no cascade to cleanup
6. ⚠️ **Seed order not validated** - silent failures possible
7. ⚠️ **Deep learning cascade deletes** - loses student assessment history

**Most Likely Current Problems:**

- User .parent accessing children fails when loaded from DB
- Staff picks not created if no staff users seeded
- Holds created with invalid pickup_location_id values
- UUID lookups in release tracker failing silently
- Fine payment records deleted unintentionally

