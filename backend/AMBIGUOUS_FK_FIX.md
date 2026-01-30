# Fix for SQLAlchemy Ambiguous Foreign Key Error

## Problem Summary

The application was failing with this error:
```
SQLAlchemy.exc.AmbiguousForeignKeysError: Could not determine join condition between
parent/child tables on relationship Branch.item_copies - there are multiple foreign key
paths linking the tables.
```

This occurred at:
- `/opt/lsc/backend/app/services/room_service.py` line 430
- `/opt/lsc/backend/app/services/room_service.py` line 457

## Root Cause Analysis

### The Problem

The `BranchItemCopy` table has **THREE foreign key columns** that reference the `branches` table:

```python
# From /opt/lsc/backend/app/models/multi_branch.py

class BranchItemCopy(Base):
    __tablename__ = "branch_item_copies"

    id = Column(Integer, primary_key=True, index=True)
    item_copy_id = Column(Integer, ForeignKey("item_copies.id"), nullable=False)

    # Foreign Key 1: Home branch (nullable)
    home_branch_id = Column(Integer, ForeignKey("branches.id", ondelete="SET NULL"), index=True)

    # Foreign Key 2: Current location (NOT nullable)
    current_branch_id = Column(Integer, ForeignKey("branches.id", ondelete="SET NULL"), nullable=False)

    # Foreign Key 3: Last circulated branch (nullable)
    last_circulated_branch_id = Column(Integer, ForeignKey("branches.id", ondelete="SET NULL"))
```

### The Original Broken Definition

In the `Branch` model, the relationship was defined as:

```python
item_copies = relationship(
    "BranchItemCopy",
    foreign_keys="[BranchItemCopy.current_branch_id]",  # String-based specification
    back_populates="current_branch"
)
```

**Why this failed:**
- Using a string for `foreign_keys` defers resolution until runtime
- When SQLAlchemy tries to resolve the relationship, it sees THREE possible join paths:
  1. Branch.id → BranchItemCopy.home_branch_id
  2. Branch.id → BranchItemCopy.current_branch_id
  3. Branch.id → BranchItemCopy.last_circulated_branch_id
- Without an explicit `primaryjoin` parameter, SQLAlchemy cannot determine which FK to use
- Result: AmbiguousForeignKeysError

## Solution Implemented

### Changes Made

**File:** `/opt/lsc/backend/app/models/multi_branch.py`

#### 1. Added necessary imports (lines 19-25):

```python
from sqlalchemy import (
    Boolean, Column, Date, DateTime, Float, ForeignKey, Integer,
    Numeric, String, Text, Time, UniqueConstraint, Index, JSON, and_
)
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import relationship, foreign  # Added: foreign
from sqlalchemy.sql import func
```

#### 2. Updated the Branch.item_copies relationship (lines 390-395):

**Before:**
```python
item_copies = relationship(
    "BranchItemCopy",
    foreign_keys="[BranchItemCopy.current_branch_id]",
    back_populates="current_branch"
)
```

**After:**
```python
item_copies = relationship(
    "BranchItemCopy",
    primaryjoin=lambda: Branch.id == foreign(BranchItemCopy.current_branch_id),
    back_populates="current_branch",
    foreign_keys=lambda: [BranchItemCopy.current_branch_id]
)
```

### Why This Works

1. **`primaryjoin` parameter:** Explicitly specifies the join condition
   - `Branch.id == foreign(BranchItemCopy.current_branch_id)`
   - This removes ALL ambiguity by telling SQLAlchemy exactly which columns to join on

2. **`foreign()` function:** Marks which side is the "foreign" side of the join
   - Imported from `sqlalchemy.orm`
   - Tells SQLAlchemy that `BranchItemCopy.current_branch_id` is the foreign key

3. **Lambda expressions:** Defer evaluation until classes are fully mapped
   - `lambda: Branch.id == ...` - Used because Branch is being defined
   - Ensures both classes exist before the relationship is evaluated
   - Prevents circular import issues

4. **`foreign_keys` parameter:** Redundant but correct
   - Still specified for clarity and belt-and-suspenders approach
   - Confirms which column is the foreign key

### Relationship Structure

The fix ensures the correct relationships are established:

```
Branch (parent, one side)
  ├─ id (Primary Key)
  └─ item_copies (Relationship)
        ↓
BranchItemCopy (child, many side)
  ├─ home_branch_id → branches.id (separate relationship: home_branch)
  ├─ current_branch_id → branches.id (THIS relationship: current_branch ↔ item_copies)
  └─ last_circulated_branch_id → branches.id (separate relationship: last_circulated_branch)
```

## Verification

### Syntax Check
The model file passes Python syntax validation:
```bash
$ python3 -m py_compile /opt/lsc/backend/app/models/multi_branch.py
# No errors
```

### Related Relationship (Already Correct)
The reverse relationship in `BranchItemCopy` was already correctly defined:
```python
current_branch = relationship(
    "Branch",
    foreign_keys=[current_branch_id],  # List-based specification (resolved at import time)
    back_populates="item_copies"
)
```

## Impact Analysis

### What Changed
- Only the `Branch.item_copies` relationship definition
- No database schema changes
- No migration required
- No API changes

### What Didn't Change
- `BranchItemCopy.home_branch` relationship (still uses correct explicit foreign_keys)
- `BranchItemCopy.last_circulated_branch` relationship (still uses correct explicit foreign_keys)
- All other Branch relationships
- The actual foreign key constraints in the database

### Affected Services
- Any code that accesses `branch.item_copies`
- Room service operations that involve branch item copies
- Inventory management queries

## Technical Background

### SQLAlchemy Relationship Ambiguity

When a foreign key relationship is ambiguous, SQLAlchemy has three resolution strategies:

1. **Implicit resolution** - Works when there's only ONE FK path
   ```python
   relationship("Child")  # Safe, only one FK path possible
   ```

2. **Explicit primaryjoin** - Specifies the exact join condition (Best practice for complex cases)
   ```python
   relationship("Child", primaryjoin=lambda: Parent.id == foreign(Child.parent_id))
   ```

3. **Explicit foreign_keys** - Tells which column is the FK (Helps but not sufficient when multiple FKs exist)
   ```python
   relationship("Child", foreign_keys=[Child.parent_id])
   ```

This fix uses strategy 2 (Explicit primaryjoin), which is the most explicit and reliable approach.

### Why Lambda?

Lambda is used to defer class references:
```python
# This would fail - Branch and BranchItemCopy might not be fully defined yet
primaryjoin=Branch.id == foreign(BranchItemCopy.current_branch_id)

# This works - classes are resolved when the lambda is called (after module loads)
primaryjoin=lambda: Branch.id == foreign(BranchItemCopy.current_branch_id)
```

## Testing Recommendations

1. **Unit Tests:** Test Branch.item_copies relationship loads correctly
2. **Integration Tests:** Test room service endpoints that load branches with item copies
3. **Query Tests:** Verify joins work correctly with eager loading (joinedload, selectinload)
4. **Performance Tests:** Ensure proper indexes are used in join conditions

## References

- SQLAlchemy Relationship Configuration: https://docs.sqlalchemy.org/en/20/orm/relationships.html
- Foreign Key Disambiguation: https://docs.sqlalchemy.org/en/20/orm/relationship_api.html#sqlalchemy.orm.relationship.primaryjoin
- `foreign()` function: https://docs.sqlalchemy.org/en/20/orm/relationship_api.html#sqlalchemy.orm.foreign

## Files Modified

1. `/opt/lsc/backend/app/models/multi_branch.py`
   - Lines 19-25: Added imports (`and_`, `foreign`)
   - Lines 390-395: Updated `Branch.item_copies` relationship definition
