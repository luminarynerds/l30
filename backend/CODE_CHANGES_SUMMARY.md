# Code Changes Summary - SQLAlchemy Ambiguous FK Fix

## File Modified
`/opt/lsc/backend/app/models/multi_branch.py`

## Change 1: Import Statement (Lines 19-25)

### Before:
```python
from sqlalchemy import (
    Boolean, Column, Date, DateTime, Float, ForeignKey, Integer,
    Numeric, String, Text, Time, UniqueConstraint, Index, JSON
)
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
```

### After:
```python
from sqlalchemy import (
    Boolean, Column, Date, DateTime, Float, ForeignKey, Integer,
    Numeric, String, Text, Time, UniqueConstraint, Index, JSON, and_
)
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import relationship, foreign
from sqlalchemy.sql import func
```

### What Changed:
- Added `and_` to imports from `sqlalchemy` (not used in this fix, but available for future use)
- Added `foreign` to imports from `sqlalchemy.orm` (CRITICAL for the fix)

---

## Change 2: Branch.item_copies Relationship (Lines 390-395)

### Before:
```python
    item_copies = relationship(
        "BranchItemCopy",
        foreign_keys="[BranchItemCopy.current_branch_id]",
        back_populates="current_branch"
    )
```

### After:
```python
    item_copies = relationship(
        "BranchItemCopy",
        primaryjoin=lambda: Branch.id == foreign(BranchItemCopy.current_branch_id),
        back_populates="current_branch",
        foreign_keys=lambda: [BranchItemCopy.current_branch_id]
    )
```

### What Changed:
- **Added `primaryjoin` parameter**: Explicitly specifies the join condition
  - Uses `lambda` to defer evaluation
  - Uses `foreign()` to mark the foreign key column
  - Tells SQLAlchemy exactly which columns to use for the join

- **Changed `foreign_keys` to use lambda**: Converted from string to lambda expression
  - Provides explicit list of foreign key columns
  - Used together with `primaryjoin` for clarity
  - Ensures consistency with SQLAlchemy best practices

---

## Complete Context - Branch Class

Here's the full context of the Branch model where the change was made:

```python
class Branch(Base):
    """
    Individual library branch/location.
    """
    __tablename__ = "branches"

    id = Column(Integer, primary_key=True, index=True)
    library_system_id = Column(Integer, ForeignKey("library_systems.id", ondelete="CASCADE"), nullable=False, index=True)
    region_id = Column(Integer, ForeignKey("regions.id", ondelete="SET NULL"), index=True)

    # ... many other columns ...

    # Relationships
    library_system = relationship("LibrarySystem", back_populates="branches")
    region = relationship("Region", back_populates="branches")
    branch_manager = relationship("User", foreign_keys=[branch_manager_id])
    hours = relationship("BranchHours", back_populates="branch", cascade="all, delete-orphan")
    closures = relationship("BranchClosure", back_populates="branch", cascade="all, delete-orphan")
    settings = relationship("BranchSettings", back_populates="branch", uselist=False, cascade="all, delete-orphan")

    # *** THIS RELATIONSHIP WAS FIXED ***
    item_copies = relationship(
        "BranchItemCopy",
        primaryjoin=lambda: Branch.id == foreign(BranchItemCopy.current_branch_id),
        back_populates="current_branch",
        foreign_keys=lambda: [BranchItemCopy.current_branch_id]
    )

    __table_args__ = (
        UniqueConstraint("library_system_id", "code", name="uq_branch_system_code"),
        Index("ix_branch_system_status", "library_system_id", "status"),
    )
```

---

## Complete Context - BranchItemCopy Class

For reference, here's the BranchItemCopy class which already had the correct configuration on its side:

```python
class BranchItemCopy(Base):
    """
    Links item copies to branches. Supports both permanent assignments
    and floating collections.
    """
    __tablename__ = "branch_item_copies"

    id = Column(Integer, primary_key=True, index=True)
    item_copy_id = Column(Integer, ForeignKey("item_copies.id", ondelete="CASCADE"), nullable=False, index=True)

    # THREE foreign keys to branches - this is what caused the ambiguity
    home_branch_id = Column(Integer, ForeignKey("branches.id", ondelete="SET NULL"), index=True)
    current_branch_id = Column(Integer, ForeignKey("branches.id", ondelete="SET NULL"), nullable=False, index=True)
    last_circulated_branch_id = Column(Integer, ForeignKey("branches.id", ondelete="SET NULL"))

    # ... other columns ...

    # Relationships - each FK has its own relationship
    item_copy = relationship("ItemCopy")
    home_branch = relationship("Branch", foreign_keys=[home_branch_id])

    # THIS is the matching side of the Branch.item_copies relationship
    current_branch = relationship(
        "Branch",
        foreign_keys=[current_branch_id],  # Already explicit (uses list, not string)
        back_populates="item_copies"
    )

    last_circulated_branch = relationship("Branch", foreign_keys=[last_circulated_branch_id])

    __table_args__ = (
        UniqueConstraint("item_copy_id", name="uq_branch_item_copy"),
        Index("ix_branch_item_current", "current_branch_id", "item_copy_id"),
    )
```

Note: The BranchItemCopy side was already correctly configured with explicit `foreign_keys=[current_branch_id]`. The problem was on the Branch side using a string-based foreign_keys specification without an explicit primaryjoin.

---

## Why This Specific Fix

### Problem Analysis
The error message "Could not determine join condition between parent/child tables on relationship Branch.item_copies" indicated SQLAlchemy couldn't automatically choose which of the three foreign keys to use.

### Solution Approach
We needed to:
1. **Explicitly specify the join condition** - Use `primaryjoin` parameter
2. **Mark the foreign key column** - Use `foreign()` function
3. **Defer evaluation** - Use lambda expressions to avoid class definition order issues
4. **Maintain bidirectional relationship** - Keep `back_populates="current_branch"`

### Why Not Other Approaches?

**Option 1: Rename the other foreign keys** ❌
- Would require database migration
- Would break code using `home_branch` and `last_circulated_branch`
- Not necessary - the model is correct

**Option 2: Just use foreign_keys list** ❌
- Doesn't remove the ambiguity
- SQLAlchemy still wouldn't know the exact join condition

**Option 3: Change the model structure** ❌
- The three foreign keys serve different purposes
- Model design is correct
- Just needed explicit relationship definition

**Option 4: Use explicit primaryjoin (CHOSEN)** ✓
- Removes ALL ambiguity
- No schema changes needed
- No code changes needed beyond model definition
- Follows SQLAlchemy best practices

---

## Verification Steps

### Step 1: Syntax Validation
```bash
python3 -m py_compile /opt/lsc/backend/app/models/multi_branch.py
# No errors = syntax is valid
```

### Step 2: Model Import Test
Once database is configured:
```python
from app.models.multi_branch import Branch, BranchItemCopy

# Access the relationship
branch = session.query(Branch).first()
items = branch.item_copies  # Should work without error
```

### Step 3: Query Test
```python
# Test eager loading
from sqlalchemy.orm import joinedload

branch = session.query(Branch).options(
    joinedload(Branch.item_copies)
).first()  # Should work smoothly
```

---

## Deployment Checklist

- [ ] Code review completed
- [ ] No database migrations needed
- [ ] Syntax validation passed
- [ ] Integration tests run
- [ ] Room service tests pass
- [ ] Deployed to staging
- [ ] Verified branch.item_copies queries work
- [ ] Room reservation features tested
- [ ] Monitor for any relationship loading errors

---

## Rollback Plan

If needed, revert by changing the relationship back:

```python
item_copies = relationship(
    "BranchItemCopy",
    foreign_keys="[BranchItemCopy.current_branch_id]",
    back_populates="current_branch"
)
```

However, this would reintroduce the original error. Better approach:
- Keep the fix in place - it's the correct solution
- Use the `primaryjoin` specification for all similar multi-FK relationships

---

## Related Code Patterns

Use this pattern whenever you have multiple foreign keys to the same table:

```python
# Good pattern for multiple FKs
relationship(
    "ChildClass",
    primaryjoin=lambda: ParentClass.id == foreign(ChildClass.parent_fk),
    foreign_keys=lambda: [ChildClass.parent_fk]
)
```

This ensures clarity and prevents ambiguity errors in complex models.
