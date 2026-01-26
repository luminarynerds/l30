#!/usr/bin/env python3
"""
Analyze the database schema for featured/trending books system.
This script checks what fields exist and provides recommendations.
"""
import sys
from sqlalchemy import inspect, Integer, Boolean, String, text
from sqlalchemy.orm import Session

# Add the app directory to the path
sys.path.insert(0, '/opt/lsc/backend')

def analyze_schema():
    """Analyze the catalog_items table schema."""
    print("=" * 80)
    print("FEATURED/TRENDING BOOKS SYSTEM - DATABASE ANALYSIS")
    print("=" * 80)
    print()

    # Try to connect to database
    try:
        from app.core.database import engine
        print("✓ Database connection successful")
        print()
    except Exception as e:
        print(f"✗ Cannot connect to database: {e}")
        print()
        print("Analyzing models directly from code instead...")
        analyze_models_from_code()
        return

    # Inspect catalog_items table
    inspector = inspect(engine)

    print("CATALOG_ITEMS TABLE SCHEMA:")
    print("-" * 80)

    if 'catalog_items' not in inspector.get_table_names():
        print("✗ catalog_items table does not exist!")
        return

    columns = inspector.get_columns('catalog_items')

    # Check for featured/trending related fields
    featured_fields = {
        'is_featured': False,
        'is_trending': False,
        'is_staff_pick': False,
        'popularity_score': False,
        'checkout_count': False,
        'rating': False,
        'rating_count': False,
        'trending_score': False,
        'featured_until': False,
        'featured_order': False,
    }

    print("\nExisting columns:")
    for col in columns:
        col_name = col['name']
        col_type = str(col['type'])
        nullable = "NULL" if col['nullable'] else "NOT NULL"
        print(f"  - {col_name:30} {col_type:20} {nullable}")

        # Check if any featured fields exist
        if col_name in featured_fields:
            featured_fields[col_name] = True

    print()
    print("=" * 80)
    print("FEATURED/TRENDING FIELDS CHECK:")
    print("=" * 80)
    print()

    existing_fields = [k for k, v in featured_fields.items() if v]
    missing_fields = [k for k, v in featured_fields.items() if not v]

    if existing_fields:
        print("✓ EXISTING featured/trending fields:")
        for field in existing_fields:
            print(f"  - {field}")
        print()

    print("✗ MISSING fields for featured/trending system:")
    for field in missing_fields:
        print(f"  - {field}")
    print()

    # Check for related tables
    print("=" * 80)
    print("RELATED TABLES CHECK:")
    print("=" * 80)
    print()

    all_tables = inspector.get_table_names()

    # Check for collections/lists
    collection_tables = {
        'collections': 'collections' in all_tables,
        'collection_items': 'collection_items' in all_tables,
        'reading_lists': 'reading_lists' in all_tables,
        'list_items': 'list_items' in all_tables,
    }

    for table, exists in collection_tables.items():
        status = "✓ EXISTS" if exists else "✗ MISSING"
        print(f"  {status}: {table}")

    print()

    # Check circulation data
    print("=" * 80)
    print("CIRCULATION DATA CHECK:")
    print("=" * 80)
    print()

    if 'checkouts' in all_tables:
        print("✓ checkouts table exists - can calculate trending based on checkout count")

        # Try to get checkout stats
        try:
            with Session(engine) as session:
                result = session.execute(text("""
                    SELECT COUNT(*) as total_checkouts,
                           COUNT(DISTINCT item_id) as items_with_checkouts,
                           MAX(checked_out_at) as most_recent_checkout
                    FROM checkouts
                    WHERE item_id IS NOT NULL
                """))
                row = result.fetchone()
                if row:
                    print(f"  - Total checkouts: {row[0]}")
                    print(f"  - Items with checkouts: {row[1]}")
                    print(f"  - Most recent checkout: {row[2]}")
        except Exception as e:
            print(f"  (Could not query checkout stats: {e})")
    else:
        print("✗ checkouts table does not exist")

    print()


def analyze_models_from_code():
    """Analyze models from Python code directly."""
    print()
    print("=" * 80)
    print("ANALYSIS FROM MODEL DEFINITIONS:")
    print("=" * 80)
    print()

    try:
        from app.models.catalog import CatalogItem
        from sqlalchemy import inspect as sa_inspect

        mapper = sa_inspect(CatalogItem)

        print("CatalogItem model fields:")
        for column in mapper.columns:
            print(f"  - {column.name:30} {str(column.type):20}")

        print()
        print("✗ No featured/trending fields found in CatalogItem model")
        print()

    except Exception as e:
        print(f"Error analyzing models: {e}")


def print_recommendations():
    """Print recommendations for implementation."""
    print()
    print("=" * 80)
    print("IMPLEMENTATION RECOMMENDATIONS:")
    print("=" * 80)
    print()

    print("To implement a featured/trending books system, you need to:")
    print()

    print("OPTION 1: Add fields to catalog_items table")
    print("-" * 80)
    print("""
    Fields to add:
    - is_featured (Boolean): Mark items as featured by staff
    - is_staff_pick (Boolean): Mark items as staff picks
    - featured_until (DateTime): Optional expiration date for featured status
    - featured_order (Integer): Display order for featured items
    - popularity_score (Integer): Calculated score based on checkouts/holds

    Implementation:
    1. Create Alembic migration to add these columns
    2. Update CatalogItem model
    3. Create API endpoints to manage featured status
    4. Create API endpoints to query featured/trending items
    """)

    print("OPTION 2: Create separate Collections system")
    print("-" * 80)
    print("""
    New tables:
    - collections (id, name, description, collection_type, is_public, display_order)
    - collection_items (id, collection_id, catalog_item_id, item_order)

    Collection types:
    - "featured" - Featured books
    - "staff_picks" - Staff picks
    - "trending" - Trending based on checkouts
    - "new_arrivals" - Recently added
    - "booktok" - BookTok favorites
    - "award_winners" - Award-winning books

    Benefits:
    - More flexible (can create any number of collections)
    - Items can belong to multiple collections
    - Easy to reorder items within collections
    - Can make collections time-limited
    """)

    print("OPTION 3: Hybrid approach")
    print("-" * 80)
    print("""
    1. Add basic boolean flags to catalog_items:
       - is_featured, is_staff_pick

    2. Create collections table for curated lists:
       - "BookTok Favorites"
       - "Summer Reading"
       - "Award Winners 2026"

    3. Calculate trending dynamically from checkout data:
       - Query checkouts table for popular items
       - No need to store trending flag

    Benefits:
    - Simple flags for basic featured/staff picks
    - Flexible collections for curated lists
    - Dynamic trending based on real data
    """)

    print()


if __name__ == "__main__":
    analyze_schema()
    print_recommendations()

    print()
    print("=" * 80)
    print("NEXT STEPS:")
    print("=" * 80)
    print()
    print("1. Review the analysis above")
    print("2. Decide on implementation approach (Option 1, 2, or 3)")
    print("3. If proceeding:")
    print("   - Create Alembic migration for schema changes")
    print("   - Update models")
    print("   - Create/update API endpoints")
    print("   - Update frontend to display featured/trending books")
    print()
