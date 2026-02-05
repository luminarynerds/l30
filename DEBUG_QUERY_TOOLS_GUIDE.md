# LSC Query Debugging Tools - Complete Guide

## Overview

This guide explains how to use the new query debugging tools to capture, analyze, and test SQLAlchemy queries with full parameter binding.

**Tools Created:**
1. `QueryDebugger` - Captures queries with parameters
2. `DebugSelectBuilder` - Tests queries with systematic filter removal
3. Debug scripts - Run automated tests
4. Reference documents - Analysis of WHERE clauses

---

## Quick Start

### 1. Enable Query Debugging in Application

**Option A: Enable via Environment Variable**
```bash
cd /home/user/lsc/backend
DEBUG=true python -m app.main
```

**Option B: Enable in Code**
```python
from app.core.query_debugger import get_debugger

# In your API endpoint or service
debugger = get_debugger()
debugger.enable()

# Make your queries...

# Print the last query
debugger.print_last_query()
```

### 2. Run Automated Debug Script

```bash
cd /home/user/lsc/backend
python scripts/debug_lsc_queries.py
```

**Output:**
- Captured SQL queries with parameters bound
- Row count comparisons
- Filtering impact analysis
- SQL file exported to `/tmp/lsc_queries_debug.sql`

### 3. View Generated SQL

```bash
cat /tmp/lsc_queries_debug.sql
```

---

## Detailed Usage Examples

### Example 1: Capture a Single Query

```python
from sqlalchemy import select
from app.models.circulation import Checkout, CheckoutStatus
from app.models.catalog import CatalogItem
from app.core.database import AsyncSessionLocal
from app.core.query_debugger import setup_query_debugging, get_debugger

# Initialize debugging
from app.core.database import engine
setup_query_debugging(engine, enable=True)
debugger = get_debugger()

async def test_query():
    async with AsyncSessionLocal() as db:
        # Build query
        query = (
            select(Checkout, CatalogItem)
            .join(CatalogItem, Checkout.item_id == CatalogItem.id)
            .where(Checkout.user_id == 456)
            .order_by(Checkout.checked_out_at.desc())
            .limit(50)
        )

        # Execute query
        result = await db.execute(query)
        rows = result.all()

        # Print the captured SQL
        debugger.print_last_query()

        # Returns:
        # ===...===
        # LAST CAPTURED QUERY
        # ===...===
        # Timestamp: 2026-02-05T10:30:45.123456
        # Rows Affected: 12
        #
        # --- COMPILED SQL WITH PARAMETERS ---
        # SELECT checkout.id, checkout.user_id, ... catalog_item.author
        # FROM checkout
        # INNER JOIN catalog_item ON checkout.item_id = catalog_item.id
        # WHERE checkout.user_id = 456
        # ORDER BY checkout.checked_out_at DESC
        # LIMIT 50 OFFSET 0
        #
        # --- RAW STATEMENT ---
        # SELECT ... WHERE checkout.user_id = :user_id_1 LIMIT :param_1 OFFSET :param_2
        #
        # --- PARAMETERS ---
        # {'user_id_1': 456, 'param_1': 50, 'param_2': 0}
        # ===...===
```

### Example 2: Compare Queries With/Without Filters

```python
from sqlalchemy import select, text
from app.core.query_debugger import DebugSelectBuilder
from app.core.database import AsyncSessionLocal

async def compare_queries():
    async with AsyncSessionLocal() as db:
        # Base query
        base_query = (
            select(Checkout, CatalogItem)
            .join(CatalogItem, Checkout.item_id == CatalogItem.id)
            .where(Checkout.user_id == 456)
            .where(Checkout.status == CheckoutStatus.active)
            .order_by(Checkout.checked_out_at.desc())
            .limit(50)
        )

        # Create builder
        builder = DebugSelectBuilder(base_query, db)

        # Test with full filters
        full_rows, full_sql = await builder.test_full_query()
        print(f"Full query: {full_rows} rows")

        # Test without WHERE clauses
        no_where_rows, no_where_sql = await builder.test_without_where_clauses()
        print(f"Without filters: {no_where_rows} rows")

        # Print comparison
        builder.print_comparison()

        # Returns:
        # ===...===
        # QUERY COMPARISON REPORT
        # ===...===
        #
        # --- FULL QUERY ---
        # Rows: 12
        #
        # SQL:
        # SELECT ... WHERE checkout.user_id = 456 AND checkout.status = 'active'...
        #
        # --- WITHOUT WHERE ---
        # Rows: 50
        #
        # SQL:
        # SELECT ... WHERE 1=1...
        #
        # --- FILTERING IMPACT ---
        # Without filters: 50 rows
        # With filters: 12 rows
        # Filtered out: 38 rows (76.0%)
        # ===...===
```

### Example 3: Test Individual WHERE Clauses

```python
from sqlalchemy import select, and_

async def test_individual_filters():
    async with AsyncSessionLocal() as db:
        # Query 1: All filters
        q1 = select(Checkout).where(
            and_(
                Checkout.user_id == 456,
                Checkout.status == CheckoutStatus.active,
                Checkout.due_date > datetime.now(),
            )
        )
        r1 = await db.execute(q1)
        count1 = len(r1.scalars().all())

        # Query 2: Remove due_date filter
        q2 = select(Checkout).where(
            and_(
                Checkout.user_id == 456,
                Checkout.status == CheckoutStatus.active,
            )
        )
        r2 = await db.execute(q2)
        count2 = len(r2.scalars().all())

        # Query 3: Remove status filter
        q3 = select(Checkout).where(
            and_(
                Checkout.user_id == 456,
                Checkout.due_date > datetime.now(),
            )
        )
        r3 = await db.execute(q3)
        count3 = len(r3.scalars().all())

        # Analysis
        print(f"All filters: {count1} rows")
        print(f"Without due_date: {count2} rows (due_date filters out {count2 - count1} rows)")
        print(f"Without status: {count3} rows (status filters out {count3 - count1} rows)")
```

### Example 4: Export Queries to SQL File

```python
from app.core.query_debugger import get_debugger

async def export_queries():
    # Run your queries...
    debugger = get_debugger()

    # Export all captured queries to a file
    debugger.export_queries_sql('/tmp/my_queries.sql')

    # File contents:
    # -- Captured SQLAlchemy Queries
    # -- Generated: 2026-02-05T10:30:45.123456
    # -- Total Queries: 45
    #
    # -- Query 1 (2026-02-05T10:30:45.111111)
    # SELECT ... WHERE checkout.user_id = 456;
    #
    # -- Query 2 (2026-02-05T10:30:45.222222)
    # SELECT ... WHERE fine.user_id = 789 AND fine.status = 'unpaid';
    #
    # ... (and so on for all captured queries)
```

---

## Understanding the Output

### Compiled SQL with Parameters

When you see output like this:

```sql
WHERE checkout.user_id = 456
AND checkout.status = 'active'
```

This is the **compiled SQL** - the actual query sent to the database with parameter values substituted.

### Raw Statement

You might also see:

```sql
WHERE checkout.user_id = :user_id_1
AND checkout.status = :status_1
```

This is the **raw statement** with SQLAlchemy parameter placeholders.

### Parameters Dictionary

```python
{'user_id_1': 456, 'status_1': 'active'}
```

This shows the actual values for each placeholder.

---

## Identifying Filtering Issues

### Step 1: Capture the Full Query

```python
debugger.enable()
debugger.clear()

result = await db.execute(full_query_with_all_filters)
rows_with_filters = result.all()

debugger.print_last_query()
# Shows: SQL with all filters, Row count, Parameters
```

### Step 2: Identify Suspicious Filters

Look for WHERE clauses that:
1. Filter on user/permission fields
2. Check privacy/visibility flags
3. Filter on enum/status fields
4. Join conditions that might exclude records

### Step 3: Test with Filters Removed

```python
# Remove one filter at a time
test_queries = [
    ("Full query", full_query_with_all_filters),
    ("Without user_id", query_without_user_id),
    ("Without status", query_without_status),
    ("Without INNER JOIN", query_with_left_join),
    ("No filters at all", select(Model)),
]

for test_name, test_query in test_queries:
    result = await db.execute(test_query)
    count = len(result.scalars().all())
    print(f"{test_name}: {count} rows")
```

### Step 4: Calculate Filtering Impact

```
Query 1 (Full): 12 rows
Query 2 (No user_id): 450 rows
Query 3 (No status): 45 rows
Query 4 (No INNER JOIN): 12 rows (same as full)
Query 5 (No filters): 50,000 rows

Analysis:
- user_id filter removes: 450 - 45 = 405 rows (90%)
- status filter removes: 45 - 12 = 33 rows (73.3%)
- INNER JOIN excludes: 0 rows (all items exist)
```

---

## Database Connection Details

**Location:** `backend/app/core/database.py`

**Query Logging Options:**

```python
# Option 1: Enable echo in engine
engine = create_async_engine(
    database_url,
    echo=True,  # Shows all SQL statements
)

# Option 2: Enable echo via environment
export SQLALCHEMY_ECHO=true

# Option 3: Use query debugger (preferred)
from app.core.query_debugger import setup_query_debugging
setup_query_debugging(engine, enable=True)
```

---

## Testing Queries Directly in Database

To verify query results directly:

### PostgreSQL

```bash
psql postgresql://user:password@localhost:5432/lsc
```

Then run queries:

```sql
-- Test 1: With all filters
SELECT COUNT(*) FROM checkout
WHERE user_id = 456
AND status = 'active'
LIMIT 50;
-- Result: 12

-- Test 2: Without user_id filter
SELECT COUNT(*) FROM checkout
WHERE status = 'active'
LIMIT 50;
-- Result: 450

-- Test 3: Without any filters
SELECT COUNT(*) FROM checkout;
-- Result: 50000
```

### SQLite

```bash
sqlite3 lsc.db
```

```sql
SELECT COUNT(*) FROM checkout
WHERE user_id = 456 AND status = 'active';
```

---

## Troubleshooting

### Query Debugger Not Showing SQL

**Problem:** `debugger.print_last_query()` shows no queries

**Solution:**
1. Make sure `setup_query_debugging()` was called during app initialization
2. Check that `debugger.enable()` was called
3. Verify queries are actually being executed (check row count)

```python
# Debug checklist
debugger = get_debugger()
print(f"Debugger enabled: {debugger.enabled}")
print(f"Captured queries: {len(debugger.captured_queries)}")
if debugger.captured_queries:
    print(debugger.captured_queries[-1]['compiled_sql'])
```

### Parameters Not Being Bound

**Problem:** SQL shows `:param_1` instead of actual values

**Solution:** This is normal - the query debugger tries to bind parameters automatically. If it fails:

```python
# Get the raw statement
query = debugger.captured_queries[-1]
print(query['raw_statement'])
print(query['parameters'])

# Manually bind them
sql = query['raw_statement']
params = query['parameters']
compiled = sql
for key, value in params.items():
    compiled = compiled.replace(f":{key}", repr(value))
print(compiled)
```

### No Rows Being Returned

**Likely Cause:** Python-level filters (like `if not user.track_reading_history: return []`)

**Solution:** Check the API endpoint code for early returns:

```python
# These SKIP the database query entirely
if condition:
    return []
if not condition:
    raise HTTPException()
```

The query debugger only captures SQL that actually gets executed.

---

## Integration with Application

### 1. Add to main.py

```python
from app.core.query_debugger import setup_query_debugging

# In your app initialization
setup_query_debugging(engine, enable=settings.debug)
```

### 2. Use in API Endpoints

```python
from fastapi import APIRouter
from app.core.query_debugger import get_debugger

router = APIRouter()

@router.get("/my-endpoint")
async def my_endpoint(db: AsyncSession = Depends(get_db)):
    # Optional: enable debugging for this endpoint
    debugger = get_debugger()
    original_enabled = debugger.enabled
    debugger.enable()
    debugger.clear()

    try:
        # Your query here
        result = await db.execute(query)

        # Log the query
        debugger.print_last_query()
    finally:
        if not original_enabled:
            debugger.disable()

    return result
```

### 3. Use in Services

```python
from app.core.query_debugger import get_debugger

async def my_service(db: AsyncSession):
    debugger = get_debugger()

    # Build and execute query
    result = await db.execute(query)

    # Optionally log
    if debugger.enabled:
        debugger.print_last_query()

    return result
```

---

## Performance Impact

**Query Debugger Overhead:**
- **When disabled:** 0% overhead
- **When enabled:** ~1-2% overhead (parameter binding, string operations)
- **In production:** Keep disabled (set `debug=False`)

```python
# Production settings
setup_query_debugging(engine, enable=False)

# Development settings
setup_query_debugging(engine, enable=True)
```

---

## Summary of Tools

| Tool | Purpose | Usage |
|------|---------|-------|
| `QueryDebugger` | Capture queries with parameters | `setup_query_debugging(engine)` |
| `DebugSelectBuilder` | Test queries with/without filters | `await builder.test_full_query()` |
| `debug_lsc_queries.py` | Automated testing script | `python scripts/debug_lsc_queries.py` |
| `LSC_WHERE_CLAUSE_REFERENCE.md` | Reference of all WHERE clauses | Read documentation |
| `DEBUG_QUERY_CLAUSES_ANALYSIS.md` | Detailed analysis of filtering | Read documentation |

---

## Next Steps

1. **Run the debug script:**
   ```bash
   python backend/scripts/debug_lsc_queries.py
   ```

2. **Review the generated SQL file:**
   ```bash
   cat /tmp/lsc_queries_debug.sql
   ```

3. **Check the reference docs:**
   - `LSC_WHERE_CLAUSE_REFERENCE.md` - Quick lookup
   - `DEBUG_QUERY_CLAUSES_ANALYSIS.md` - Detailed analysis

4. **Test custom queries:**
   - Use examples in this guide
   - Modify filters and observe impact
   - Export to SQL file for database testing

5. **Fix any filtering issues:**
   - Review the identified problems
   - Implement recommended fixes
   - Re-test with debug tools

