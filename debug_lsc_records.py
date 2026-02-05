#!/usr/bin/env python3
"""
LSC Record Visibility Debug Script

Analyzes the CatalogItem model to identify why some records don't show up.
Compares:
1. All fields in the CatalogItem model
2. Filter logic in the API endpoint
3. Identifies potential hidden filtering
"""

import re
from pathlib import Path

# ============================================================================
# ANALYSIS 1: CatalogItem Model Fields
# ============================================================================

catalog_model = Path("/home/user/lsc/backend/app/models/catalog.py").read_text()

print("=" * 80)
print("ANALYSIS 1: CatalogItem Model Fields That Might Filter Records")
print("=" * 80)

# Extract all Column definitions
columns = re.findall(r'(\w+)\s*=\s*Column\(([^)]+(?:\([^)]*\))*[^)]*)\)', catalog_model)

print("\nAll CatalogItem Fields:\n")
print(f"{'Field Name':<30} {'Type/Default':<50}")
print("-" * 80)

critical_fields = []
for field_name, column_def in columns:
    # Extract key info from column definition
    if 'nullable=False' in column_def or 'default=' in column_def:
        # These are potentially filtering fields
        critical_fields.append((field_name, column_def.strip()))
        print(f"{field_name:<30} {column_def.strip():<50} ⚠️ CRITICAL")
    else:
        print(f"{field_name:<30} {column_def.strip():<50}")

print(f"\n✓ Found {len(critical_fields)} critical fields with defaults or NOT NULL constraints")

# ============================================================================
# ANALYSIS 2: Check API Filters
# ============================================================================

print("\n" + "=" * 80)
print("ANALYSIS 2: API Catalog Endpoint Filtering")
print("=" * 80)

catalog_api = Path("/home/user/lsc/backend/app/api/v1/catalog.py").read_text()

# Extract the list_catalog_items function
list_items_match = re.search(r'async def list_catalog_items\(.*?\n(?=@router|async def)', catalog_api, re.DOTALL)
if list_items_match:
    list_items_code = list_items_match.group(0)

    # Find all query.where clauses
    where_clauses = re.findall(r'query\s*=\s*query\.where\(([^)]+)\)', list_items_code)

    print("\nFilters Applied in list_catalog_items():\n")
    for i, clause in enumerate(where_clauses, 1):
        print(f"{i}. {clause}")

    print(f"\n✓ Total filters: {len(where_clauses)}")

# ============================================================================
# ANALYSIS 3: Hidden Filters
# ============================================================================

print("\n" + "=" * 80)
print("ANALYSIS 3: Potential Hidden Filters (NOT checked in API)")
print("=" * 80)

# Fields defined in model but NOT checked in API filters
model_fields_set = {field for field, _ in columns}
api_filtered_fields = set()

# Extract field names from where clauses
for match in re.finditer(r'CatalogItem\.(\w+)', catalog_api):
    api_filtered_fields.add(match.group(1))

hidden_fields = model_fields_set - api_filtered_fields

print(f"\nFields in Model: {len(model_fields_set)}")
print(f"Fields Filtered in API: {len(api_filtered_fields)}")
print(f"Potentially Hidden Filters: {len(hidden_fields)}\n")

critical_hidden = ['cataloging_status', 'sensitivity_level', 'is_active', 'is_visible', 'is_published', 'status']

for field in sorted(hidden_fields):
    if field in critical_hidden:
        print(f"🔴 CRITICAL HIDDEN FILTER: {field}")
    else:
        print(f"⚠️  Hidden filter: {field}")

# ============================================================================
# ANALYSIS 4: Cataloging Status Deep Dive
# ============================================================================

print("\n" + "=" * 80)
print("ANALYSIS 4: cataloging_status Field Analysis")
print("=" * 80)

# Find CatalogingStatus enum
cataloging_status_match = re.search(r'class CatalogingStatus\(.*?\):\n(.*?)(?=\nclass|\Z)', catalog_model, re.DOTALL)
if cataloging_status_match:
    enum_content = cataloging_status_match.group(1)
    statuses = re.findall(r'(\w+)\s*=\s*["\'](\w+)["\']', enum_content)

    print("\nCatalogingStatus Enum Values:")
    for enum_name, enum_val in statuses:
        print(f"  - {enum_name:<20} = {enum_val}")

    # Check if any filter checks cataloging_status
    if 'cataloging_status' in catalog_api:
        print("\n✓ cataloging_status IS checked somewhere in catalog.py")
    else:
        print("\n🔴 cataloging_status is NOT checked in any API filters!")
        print("   This means UNCATALOGED items should show up (default is UNCATALOGED)")
        print("   But users might expect only CATALOGED items to show...")

# ============================================================================
# ANALYSIS 5: Default Values That Might Hide Records
# ============================================================================

print("\n" + "=" * 80)
print("ANALYSIS 5: Default Field Values That Might Hide Records")
print("=" * 80)

defaults = {
    'status': 'ItemStatus.available',
    'cataloging_status': 'CatalogingStatus.UNCATALOGED',
    'sensitivity_level': 'SensitivityLevel.PUBLIC',
}

print("\nDefault Values in CatalogItem Model:")
for field, default_val in defaults.items():
    print(f"  {field:<30} = {default_val}")

# ============================================================================
# ANALYSIS 6: Comparison: Visible vs Invisible Records
# ============================================================================

print("\n" + "=" * 80)
print("ANALYSIS 6: What Makes a Record VISIBLE vs INVISIBLE")
print("=" * 80)

print("""
VISIBLE RECORD (Shows in API):
  ✓ status NOT in [lost, damaged, lost_by_patron, lost_in_transit, claims_returned, damaged_repairable, damaged_withdrawn, in_mending]
  ✓ Any publication_year (including NULL)
  ✓ Any item_type
  ✓ Any cataloging_status (UNCATALOGED, IN_PROGRESS, or CATALOGED)
  ✓ Any sensitivity_level
  ✓ Any location

INVISIBLE RECORD (Hidden by Default):
  ✗ No explicit visibility filter in API
  ✗ But could be hidden by:
    1. Frontend filtering (localStorage, React state)
    2. Status field set to damaged/lost status
    3. Pagination showing wrong page
    4. Redis cache returning stale results
    5. Authorization/permission checks (not found in catalog.py)

POTENTIAL BUG:
  🔴 If a record has cataloging_status=UNCATALOGED,
     users might think it's not ready to display,
     but it WILL show in the API since there's no filter!
""")

# ============================================================================
# FINAL RECOMMENDATIONS
# ============================================================================

print("\n" + "=" * 80)
print("FINAL RECOMMENDATIONS FOR DEBUGGING")
print("=" * 80)

print("""
1. VERIFY SPECIFIC RECORDS:
   - Pick a record ID that doesn't show (e.g., ID 1)
   - Query database directly: SELECT * FROM catalog_items WHERE id = 1
   - Call API: GET /api/v1/catalog/1
   - Compare results

2. CHECK FOR MISSING FILTER:
   - The API should filter by cataloging_status if you want to hide UNCATALOGED items
   - Add filter: WHERE cataloging_status = 'cataloged' if needed

3. TEST PAGINATION:
   - Get /api/v1/catalog?page=1&per_page=100
   - Compare total count vs returned items

4. CHECK REDIS CACHE:
   - Clear cache: redis-cli FLUSHDB
   - Retry API call

5. VERIFY AUTHORIZATION:
   - Some endpoints have permission checks
   - Verify user has permission to view catalog items

6. COMPARE VISIBLE vs INVISIBLE:
   - Visible: ID 1, status=available, cataloging_status=UNCATALOGED
   - Invisible: ID 2, status=available, cataloging_status=UNCATALOGED
   - If both should show, look for middleware filters

SPECIFIC FIELDS TO CHECK:
   - status: Is it set to a "hidden" value?
   - cataloging_status: Should UNCATALOGED items be hidden?
   - sensitivity_level: Should SENSITIVE/CONFIDENTIAL items be hidden?
   - created_at: Is pagination excluding older items?
""")

print("\n" + "=" * 80)
