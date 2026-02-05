# LSC Data Relationship Fixes

## Quick Reference: Broken Links Map

```
CRITICAL (Prevents Functionality)
├─ parent_guardian_id ORM reference → REMOVE from user.py
├─ UUID/Integer mismatch in user_follows → CONVERT tracker to Integer IDs
└─ Fine payment cascade to deletion → CHANGE to SET NULL

HIGH PRIORITY (Data Loss)
├─ Payment plan cascade to user → CHANGE to SET NULL
├─ Item copies orphaning → ADD CASCADE or direct FK
└─ Condition changes cascade → CHANGE to SET NULL

MEDIUM PRIORITY (Seed Failures)
├─ Holds without branch validation → ADD validation check
├─ Staff picks without staff user → ADD validation check
└─ Learning cascade chain too deep → EVALUATE for soft delete
```

---

## Fix #1: Remove Broken parent_guardian_id References from ORM

**File:** `backend/app/models/user.py`

**Current Code (BROKEN):**
```python
# Line 150-152
parent_guardian_id = Column(
    Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
)

# Line 251-257 (BROKEN relationships)
parent = relationship(
    "User",
    foreign_keys=[parent_guardian_id],
    remote_side="User.id",
    backref="children"
)

children = relationship(
    "User",
    foreign_keys="User.parent_guardian_id",
    remote_side="User.id",
    backref="parent"
)
```

**Why It's Broken:**
- Migration `g5b6c7d8e9f0` dropped this column from database (line 106)
- ORM still references it → AttributeError when accessing .parent or .children
- Column doesn't exist → FK constraint fails
- Relationship definition uses non-existent foreign key

**Fix:**

```python
# REMOVE these completely:
# Line 150-152: Delete parent_guardian_id Column definition
# Line 251-257: Delete parent and children relationship definitions

# REPLACE with query-based approach if parent/child lookup needed:
# In models or repositories:

async def get_user_children(user_id: int, session: AsyncSession) -> List[User]:
    """Get all child users created by this user (for COPPA compliance)."""
    # Store relationship in separate audit_log or user_consent table instead
    # Query from parental_consent audit records
    pass

async def get_user_parent(user_id: int, session: AsyncSession) -> Optional[User]:
    """Get parent user for this child user (for COPPA compliance)."""
    # Query from parental_consent_email matching or audit records
    pass
```

**Validation:**
```python
# After fix, this should work:
session = AsyncSession()
user = await session.get(User, user_id)
# user.parent_guardian_id should NOT exist
# user.children should NOT exist
# No AttributeError

# But queries still possible:
children = await get_user_children(user_id, session)
```

---

## Fix #2: Standardize Release Tracker to Integer IDs

**File:** `backend/app/models/release_tracker.py`

**Current Code (UUID subsystem):**
```python
# Line 51: TrackerAuthor uses UUID
class TrackerAuthor(Base):
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)

# Line 87: TrackerBook uses UUID
class TrackerBook(Base):
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    author_id = Column(UUID(as_uuid=True), ForeignKey(...), nullable=False)

# Line 159: UserFollow mixes Integer and UUID
class UserFollow(Base):
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"))  # Integer
    author_id = Column(UUID(as_uuid=True),             # UUID ← MISMATCH
                      ForeignKey("tracker_authors.id"))
```

**Why It's Broken:**
- `tracker_authors.id` is UUID but `user_follows.author_id` FK expects matching type
- Foreign key constraint type mismatch causes validation errors
- ORM relationships fail due to type mismatch
- Release tracking subsystem doesn't integrate with Integer-based user system

**Fix - Option A (Recommended): Convert to Integer**

Create migration:
```python
# alembic/versions/xxx_convert_tracker_ids_to_integer.py

def upgrade():
    # Step 1: Create new UUID-to-Integer mapping table
    op.create_table('tracker_author_id_mapping',
        sa.Column('old_uuid_id', sa.String(36), primary_key=True),
        sa.Column('new_integer_id', sa.Integer, primary_key=True),
        sa.Column('created_at', sa.DateTime, server_default=sa.func.now()),
    )

    # Step 2: Backup existing tracker data
    op.execute("""
        INSERT INTO tracker_author_id_mapping (old_uuid_id, new_integer_id)
        SELECT id::text, row_number() OVER (ORDER BY created_at)
        FROM tracker_authors
    """)

    # Step 3: Create new integer ID sequence
    op.execute("CREATE SEQUENCE tracker_authors_id_seq")

    # Step 4: Add new integer column
    op.add_column('tracker_authors',
                  sa.Column('integer_id', sa.Integer, sa.Sequence('tracker_authors_id_seq')))

    # Step 5: Populate new integer column
    op.execute("""
        UPDATE tracker_authors ta
        SET integer_id = (SELECT new_integer_id FROM tracker_author_id_mapping
                         WHERE old_uuid_id = ta.id::text)
    """)

    # Step 6: Update tracker_books to use new integer IDs
    op.execute("""
        UPDATE tracker_books tb
        SET author_id = (SELECT new_integer_id FROM tracker_author_id_mapping
                        WHERE old_uuid_id = tb.author_id::text)
    """)

    # Step 7: Drop old UUID constraints
    op.drop_constraint('tracker_books_author_id_fkey', 'tracker_books')
    op.drop_column('tracker_authors', 'id')
    op.drop_column('tracker_books', 'author_id')
    op.drop_column('tracker_books', 'id')

    # Step 8: Rename integer columns to id
    op.alter_column('tracker_authors', 'integer_id', new_column_name='id')
    op.create_primary_key('pk_tracker_authors', 'tracker_authors', ['id'])
    op.create_index('ix_tracker_authors_id', 'tracker_authors', ['id'])

    # Similar for tracker_books...

def downgrade():
    # Reverse the above (restore UUID IDs from mapping table)
    pass
```

**Update Model:**
```python
# backend/app/models/release_tracker.py

class TrackerAuthor(Base):
    __tablename__ = "tracker_authors"

    # CHANGE from: id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    # TO:
    id = Column(Integer, primary_key=True, index=True)  # Match Integer ID system

    name = Column(String(255), nullable=False, index=True)
    # ... rest of fields

class TrackerBook(Base):
    __tablename__ = "tracker_books"

    # CHANGE from: id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    # TO:
    id = Column(Integer, primary_key=True, index=True)  # Match Integer ID system

    # CHANGE from: id = Column(UUID(as_uuid=True), ForeignKey(...))
    # TO:
    author_id = Column(Integer, ForeignKey("tracker_authors.id", ondelete="CASCADE"),
                      nullable=False, index=True)  # Now matches type!

    # ... rest of fields

class UserFollow(Base):
    __tablename__ = "user_follows"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"),
                    nullable=False, index=True)

    # CHANGE from: author_id = Column(UUID(as_uuid=True), ...)
    # TO:
    author_id = Column(Integer, ForeignKey("tracker_authors.id", ondelete="CASCADE"),
                      nullable=False, index=True)  # Now both Integer!

    # ... rest of fields
```

**Remove Imports:**
```python
# REMOVE these imports:
import uuid
from sqlalchemy.dialects.postgresql import UUID

# KEEP these:
from sqlalchemy import Integer, ForeignKey
```

---

## Fix #3: Change Fine Payment History Cascade to SET NULL

**File:** `backend/app/models/fine.py:107-140`

**Current Code (WRONG):**
```python
class FinePaymentHistory(Base):
    __tablename__ = "fine_payment_history"

    id = Column(Integer, primary_key=True, index=True)
    # WRONG: CASCADE deletes payment history when fine is deleted!
    fine_id = Column(
        Integer, ForeignKey("fines.id", ondelete="CASCADE"), nullable=False, index=True
    )

    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
```

**Why It's Wrong:**
- Payment history is audit/accounting record - should never be deleted
- When fine deleted, payment records cascade-deleted
- No proof of payment exists after deletion
- Accounting reconciliation impossible

**Fix:**
```python
class FinePaymentHistory(Base):
    __tablename__ = "fine_payment_history"

    id = Column(Integer, primary_key=True, index=True)
    # FIXED: Use SET NULL to preserve payment history
    fine_id = Column(
        Integer, ForeignKey("fines.id", ondelete="SET NULL"), nullable=True, index=True
    )

    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
```

**Migration:**
```python
# alembic/versions/xxx_fix_fine_payment_cascade.py

def upgrade():
    # Drop and recreate constraint
    op.drop_constraint('fine_payment_history_fine_id_fkey', 'fine_payment_history')
    op.create_foreign_key(
        'fine_payment_history_fine_id_fkey',
        'fine_payment_history', 'fines',
        ['fine_id'], ['id'],
        ondelete='SET NULL'  # CHANGED from CASCADE
    )

def downgrade():
    op.drop_constraint('fine_payment_history_fine_id_fkey', 'fine_payment_history')
    op.create_foreign_key(
        'fine_payment_history_fine_id_fkey',
        'fine_payment_history', 'fines',
        ['fine_id'], ['id'],
        ondelete='CASCADE'
    )
```

---

## Fix #4: Change Payment Plans Cascade to SET NULL

**File:** `backend/app/models/fine.py:142-192`

**Current Code (WRONG):**
```python
class PaymentPlan(Base):
    __tablename__ = "payment_plans"

    id = Column(Integer, primary_key=True, index=True)
    # WRONG: CASCADE to user delete means deleting plan deletes user?!
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
```

**Why It's Wrong:**
- CASCADE means: if payment_plan deleted, also delete the user (backwards!)
- Or: if user deleted, also delete payment_plan (deletes their payment obligation)
- Either way, wrong direction for cascade

**Fix:**
```python
class PaymentPlan(Base):
    __tablename__ = "payment_plans"

    id = Column(Integer, primary_key=True, index=True)
    # FIXED: SET NULL so plan survives user deletion
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
```

**Migration:**
```python
# alembic/versions/xxx_fix_payment_plan_cascade.py

def upgrade():
    op.drop_constraint('payment_plans_user_id_fkey', 'payment_plans')
    op.create_foreign_key(
        'payment_plans_user_id_fkey',
        'payment_plans', 'users',
        ['user_id'], ['id'],
        ondelete='SET NULL'  # CHANGED from CASCADE
    )

def downgrade():
    op.drop_constraint('payment_plans_user_id_fkey', 'payment_plans')
    op.create_foreign_key(
        'payment_plans_user_id_fkey',
        'payment_plans', 'users',
        ['user_id'], ['id'],
        ondelete='CASCADE'
    )
```

---

## Fix #5: Add CASCADE or Direct FK to Item Copies

**File:** `backend/app/models/catalog.py` (item_copies model)

**Current Code (ORPHANING RECORDS):**
```python
class ItemCopy(Base):
    __tablename__ = "item_copies"

    id = Column(Integer, primary_key=True, index=True)

    # NO CASCADE - if catalog_item deleted, this orphaned!
    catalog_item_id = Column(
        Integer, ForeignKey("catalog_items.id", ondelete="SET NULL"), nullable=True
    )

    # Also depends on purchase order item, but no cascade there either
    purchase_order_item_id = Column(
        Integer, ForeignKey("purchase_order_items.id", ondelete="SET NULL"), nullable=True
    )
```

**Why It's Wrong:**
- If catalog_item deleted, item_copy becomes orphaned (catalog_item_id = NULL)
- No way to find or clean up orphaned item_copies
- Checkouts may reference orphaned item_copies

**Fix - Option A: Add CASCADE**
```python
class ItemCopy(Base):
    __tablename__ = "item_copies"

    id = Column(Integer, primary_key=True, index=True)

    # CASCADE to cleanup orphaned item_copies
    catalog_item_id = Column(
        Integer, ForeignKey("catalog_items.id", ondelete="CASCADE"), nullable=False
    )

    purchase_order_item_id = Column(
        Integer, ForeignKey("purchase_order_items.id", ondelete="SET NULL"), nullable=True
    )
```

**Migration:**
```python
# alembic/versions/xxx_add_cascade_item_copies.py

def upgrade():
    op.drop_constraint('item_copies_catalog_item_id_fkey', 'item_copies')
    op.alter_column('item_copies', 'catalog_item_id', existing_nullable=True,
                    new_column=sa.Integer, nullable=False)
    op.create_foreign_key(
        'item_copies_catalog_item_id_fkey',
        'item_copies', 'catalog_items',
        ['catalog_item_id'], ['id'],
        ondelete='CASCADE'  # ADD CASCADE
    )

    # Cleanup orphaned item_copies before constraint
    op.execute("""
        DELETE FROM item_copies
        WHERE catalog_item_id IS NULL
    """)

def downgrade():
    op.drop_constraint('item_copies_catalog_item_id_fkey', 'item_copies')
    op.create_foreign_key(
        'item_copies_catalog_item_id_fkey',
        'item_copies', 'catalog_items',
        ['catalog_item_id'], ['id'],
        ondelete='SET NULL'
    )
```

---

## Fix #6: Change Condition Changes Cascade to SET NULL

**File:** Check condition_changes model

**Current Code (WRONG):**
```python
class ConditionChange(Base):
    __tablename__ = "condition_changes"

    # CASCADE deletes condition history when item_copy deleted
    item_copy_id = Column(
        Integer, ForeignKey("item_copies.id", ondelete="CASCADE"), nullable=False
    )
```

**Why It's Wrong:**
- Condition change history is audit trail - should not be deleted
- When item_copy deleted, all condition history lost
- No record of item degradation over time

**Fix:**
```python
class ConditionChange(Base):
    __tablename__ = "condition_changes"

    # SET NULL to preserve condition history
    item_copy_id = Column(
        Integer, ForeignKey("item_copies.id", ondelete="SET NULL"), nullable=True
    )
```

---

## Fix #7: Add Seed Validation to seed_demo_data.py

**File:** `backend/seed_demo_data.py`

**Current Code (SILENT FAILURES):**
```python
async def seed_checkouts(session: AsyncSession):
    """Seed sample checkouts"""
    print("Seeding checkouts...")

    # Get users and catalog items
    users_result = await session.execute(select(User).where(...).limit(3))
    users = users_result.scalars().all()

    items_result = await session.execute(select(CatalogItem).limit(10))
    items = items_result.scalars().all()

    if not users or not items:
        print("  Not enough users or catalog items, skipping...")
        return  # ← SILENT FAILURE - no error!
```

**Why It's Wrong:**
- If parent data missing, child seeding silently skipped
- No indication to user that data wasn't created
- Hard to debug data integrity issues
- Seed may partially complete, leaving gaps

**Fix:**
```python
async def seed_checkouts(session: AsyncSession):
    """Seed sample checkouts"""
    print("Seeding checkouts...")

    # Get users and catalog items
    users_result = await session.execute(select(User).where(User.role.in_(["PATRON", "ADMIN"])))
    users = users_result.scalars().all()

    items_result = await session.execute(select(CatalogItem))
    items = items_result.scalars().all()

    # FIXED: Raise error instead of silently returning
    if not users:
        raise ValueError(
            "Cannot seed checkouts: no PATRON or ADMIN users exist. "
            "Seed test users first or check user seeding script."
        )

    if not items:
        raise ValueError(
            "Cannot seed checkouts: no catalog items exist. "
            "Seed catalog items first."
        )

    if len(users) < 3:
        logger.warning(f"Warning: only {len(users)} users (need 3+ for realistic demo data)")

    if len(items) < 10:
        logger.warning(f"Warning: only {len(items)} catalog items (need 10+ for realistic demo data)")

    # ... rest of seeding logic
    print(f"  Created {len(checkouts_data)} checkouts")


async def seed_holds(session: AsyncSession):
    """Seed sample holds"""
    print("Seeding holds...")

    # ... get users and items ...

    # FIXED: Verify branches exist
    branches_result = await session.execute(select(Branch).limit(1))
    if not branches_result.scalar_one_or_none():
        raise ValueError(
            "Cannot seed holds: no branches exist. "
            "Holds.pickup_location_id requires branches to be seeded first."
        )

    # ... rest of seeding logic


async def seed_staff_picks(session: AsyncSession):
    """Seed staff picks lists"""
    print("Seeding staff picks...")

    # Get a staff user
    users_result = await session.execute(select(User).where(User.role == "STAFF").limit(1))
    staff_user = users_result.scalar_one_or_none()

    # FIXED: Raise error instead of silently returning
    if not staff_user:
        raise ValueError(
            "Cannot seed staff picks: no STAFF users exist. "
            "Create staff user first."
        )

    # ... rest of seeding logic
```

---

## Deployment Checklist

Before deploying these fixes:

- [ ] **Backup Database**
  ```bash
  pg_dump lsc_library > /backup/lsc_library_pre_relationship_fixes.sql
  ```

- [ ] **Create and Test Migrations**
  ```bash
  # Locally only
  alembic revision --autogenerate -m "Fix data relationships"
  pytest tests/ -k "relationship"
  ```

- [ ] **Update ORM Models** (all 7 fixes above)
  ```bash
  # Test that ORM still loads
  python -c "from app.models import *; print('All models loaded')"
  ```

- [ ] **Run Data Validation**
  ```sql
  -- Check for orphaned records BEFORE cleanup
  SELECT COUNT(*) FROM item_copies WHERE catalog_item_id IS NULL;
  SELECT COUNT(*) FROM condition_changes WHERE item_copy_id IS NULL;
  ```

- [ ] **Apply Migrations**
  ```bash
  alembic upgrade head
  ```

- [ ] **Cleanup Orphaned Data**
  ```sql
  -- After CASCADE fix applied
  DELETE FROM item_copies WHERE catalog_item_id IS NULL;
  DELETE FROM condition_changes WHERE item_copy_id IS NULL;
  ```

- [ ] **Run Integration Tests**
  ```bash
  pytest tests/test_relationships.py -v
  ```

- [ ] **Verify No Regressions**
  - [ ] Checkouts work correctly
  - [ ] Holds can be placed
  - [ ] Fines track payments correctly
  - [ ] Staff picks display properly
  - [ ] Release tracker works (after UUID→Integer migration)

---

## Rollback Plan

If issues found after deployment:

```bash
# Revert to previous migration
alembic downgrade -1

# Restore from backup if needed
psql lsc_library < /backup/lsc_library_pre_relationship_fixes.sql
```

---

## Verification Queries

After applying all fixes:

```sql
-- 1. No orphaned checkouts
SELECT COUNT(*) FROM checkouts c
LEFT JOIN users u ON c.user_id = u.id
WHERE c.user_id IS NOT NULL AND u.id IS NULL;
-- Should return: 0

-- 2. No orphaned holds
SELECT COUNT(*) FROM holds h
LEFT JOIN users u ON h.user_id = u.id
WHERE h.user_id IS NOT NULL AND u.id IS NULL;
-- Should return: 0

-- 3. No UUID/Integer mismatches in user_follows (after tracker ID fix)
SELECT author_id::text FROM user_follows LIMIT 1;
-- Should return: integer, not UUID string

-- 4. Payment history preserved on fine deletion
BEGIN;
INSERT INTO fines (user_id, fine_type, status, amount)
VALUES (1, 'overdue', 'unpaid', 25.00) RETURNING id;
-- Get fine_id = X
INSERT INTO fine_payment_history (fine_id, user_id, amount, payment_method)
VALUES (X, 1, 5.00, 'cash');
DELETE FROM fines WHERE id = X;
SELECT * FROM fine_payment_history WHERE fine_id IS NULL;
-- Should show the payment record with fine_id = NULL
ROLLBACK;

-- 5. No orphaned item_copies (after CASCADE fix)
SELECT COUNT(*) FROM item_copies
WHERE catalog_item_id IS NULL;
-- Should return: 0
```

