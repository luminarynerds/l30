#!/usr/bin/env python3
"""
Static analysis of schema and models for featured/trending books system.
Does not require database connection.
"""

print("=" * 80)
print("CATALOG ITEM MODEL ANALYSIS")
print("=" * 80)
print()

# Read the catalog model file
with open('/opt/lsc/backend/app/models/catalog.py', 'r') as f:
    catalog_content = f.read()

print("Current CatalogItem fields:")
print("-" * 80)

# Extract field definitions
import re
field_pattern = r'^\s+(\w+)\s*=\s*Column\((.*?)\)(?:\s*#\s*(.*))?$'
for line in catalog_content.split('\n'):
    match = re.match(field_pattern, line)
    if match:
        field_name = match.group(1)
        field_def = match.group(2)
        comment = match.group(3) or ""
        print(f"  {field_name:25} {field_def[:50]:50} {comment}")

print()
print("=" * 80)
print("FEATURED/TRENDING FIELDS CHECK")
print("=" * 80)
print()

# Check for featured/trending fields
featured_keywords = ['featured', 'trending', 'staff_pick', 'popular', 'highlight', 'recommended']
has_featured = False

for keyword in featured_keywords:
    if keyword.lower() in catalog_content.lower():
        print(f"✓ Found '{keyword}' in catalog model")
        has_featured = True

if not has_featured:
    print("✗ NO featured/trending fields found in CatalogItem model")

print()
print("=" * 80)
print("RELATED MODELS CHECK")
print("=" * 80)
print()

# Check reading_list model
print("ReadingList model exists:")
try:
    with open('/opt/lsc/backend/app/models/reading_list.py', 'r') as f:
        reading_list_content = f.read()
    print("✓ reading_list.py exists")
    print("  - Contains: ReadingList and ListItem models")
    print("  - Purpose: User-created reading lists")
    print("  - This is for PERSONAL lists, not curated collections")
except FileNotFoundError:
    print("✗ reading_list.py not found")

print()

# Check circulation model
print("Circulation tracking:")
try:
    with open('/opt/lsc/backend/app/models/circulation.py', 'r') as f:
        circ_content = f.read()
    print("✓ circulation.py exists")
    print("  - Contains: Checkout and Hold models")
    print("  - Can be used to calculate trending books")
    if 'item_id' in circ_content:
        print("  - Checkouts track item_id (can count by item)")
except FileNotFoundError:
    print("✗ circulation.py not found")

print()
print("=" * 80)
print("ALEMBIC MIGRATIONS CHECK")
print("=" * 80)
print()

import glob
migrations = sorted(glob.glob('/opt/lsc/backend/alembic/versions/*.py'))
print(f"Found {len(migrations)} migration files:")
for migration in migrations:
    filename = migration.split('/')[-1]
    print(f"  - {filename}")

print()
print("=" * 80)
print("CURRENT CATALOG API ENDPOINTS")
print("=" * 80)
print()

with open('/opt/lsc/backend/app/api/v1/catalog.py', 'r') as f:
    catalog_api = f.read()

# Extract route definitions
route_pattern = r'@router\.(get|post|put|patch|delete)\("([^"]*)"'
routes = re.findall(route_pattern, catalog_api)

print("Existing catalog endpoints:")
for method, path in routes:
    full_path = f"/catalog{path}" if path else "/catalog"
    print(f"  {method.upper():6} {full_path}")

print()

# Check if there's a special/new-arrivals endpoint
if 'new-arrivals' in catalog_api:
    print("✓ Special endpoint exists: /catalog/special/new-arrivals")
    print("  - Shows recently added items")
    print("  - Could serve as template for featured/trending endpoints")
else:
    print("✗ No special discovery endpoints found")

print()
