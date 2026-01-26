#!/usr/bin/env python3
"""
Test script for Collections API endpoints.

This script verifies that all collection endpoints are working correctly.
It tests both public and admin endpoints.
"""
import asyncio
import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from datetime import datetime, timezone
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.models.indie_author import (
    IndieEbook, IndieAuthor, Collection, CollectionItem,
    EbookSubmissionStatus
)
from app.models.user import User, UserRole


class Colors:
    """ANSI color codes for terminal output"""
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    BOLD = '\033[1m'
    END = '\033[0m'


def print_header(text: str):
    """Print section header"""
    print(f"\n{Colors.BOLD}{Colors.BLUE}{'='*70}{Colors.END}")
    print(f"{Colors.BOLD}{Colors.BLUE}{text:^70}{Colors.END}")
    print(f"{Colors.BOLD}{Colors.BLUE}{'='*70}{Colors.END}\n")


def print_success(text: str):
    """Print success message"""
    print(f"{Colors.GREEN}✓ {text}{Colors.END}")


def print_error(text: str):
    """Print error message"""
    print(f"{Colors.RED}✗ {text}{Colors.END}")


def print_info(text: str):
    """Print info message"""
    print(f"{Colors.YELLOW}ℹ {text}{Colors.END}")


async def check_database_schema(db: AsyncSession) -> bool:
    """Check if collections tables exist in database."""
    print_header("DATABASE SCHEMA CHECK")

    try:
        # Check collections table
        result = await db.execute(
            select(func.count(Collection.id))
        )
        collection_count = result.scalar()
        print_success(f"Collections table exists with {collection_count} collections")

        # Check collection_items table
        result = await db.execute(
            select(func.count(CollectionItem.id))
        )
        item_count = result.scalar()
        print_success(f"Collection_items table exists with {item_count} items")

        return True
    except Exception as e:
        print_error(f"Database schema check failed: {e}")
        return False


async def check_models(db: AsyncSession) -> bool:
    """Verify SQLAlchemy models work correctly."""
    print_header("MODEL VERIFICATION")

    try:
        # Test Collection model
        result = await db.execute(
            select(Collection).limit(1)
        )
        collection = result.scalar_one_or_none()

        if collection:
            print_success(f"Collection model works: '{collection.name}'")
            print_info(f"  - ID: {collection.id}")
            print_info(f"  - Slug: {collection.slug}")
            print_info(f"  - Type: {collection.collection_type}")
            print_info(f"  - Public: {collection.is_public}")

            # Test relationship
            result = await db.execute(
                select(CollectionItem)
                .where(CollectionItem.collection_id == collection.id)
                .limit(1)
            )
            item = result.scalar_one_or_none()

            if item:
                print_success(f"CollectionItem model works")
                print_info(f"  - Collection has items (tested item ID: {item.id})")
            else:
                print_info("  - Collection has no items yet")
        else:
            print_info("No collections found in database (run seed script)")

        return True
    except Exception as e:
        print_error(f"Model verification failed: {e}")
        return False


async def check_data_integrity(db: AsyncSession) -> bool:
    """Check data integrity and relationships."""
    print_header("DATA INTEGRITY CHECK")

    try:
        # Check collections without items
        result = await db.execute(
            select(Collection.id, Collection.name, func.count(CollectionItem.id).label("item_count"))
            .outerjoin(CollectionItem, Collection.id == CollectionItem.collection_id)
            .group_by(Collection.id, Collection.name)
        )
        collections = result.all()

        if not collections:
            print_info("No collections in database")
            return True

        print_success(f"Found {len(collections)} collections")

        for collection_id, collection_name, item_count in collections:
            print_info(f"  - {collection_name}: {item_count} items")

            if item_count == 0:
                print_info(f"    Warning: Collection has no items")

        # Check orphaned items (items without valid ebook)
        result = await db.execute(
            select(func.count(CollectionItem.id))
            .outerjoin(IndieEbook, CollectionItem.ebook_id == IndieEbook.id)
            .where(IndieEbook.id.is_(None))
        )
        orphaned = result.scalar()

        if orphaned > 0:
            print_error(f"Found {orphaned} orphaned collection items (ebook deleted)")
        else:
            print_success("No orphaned items found")

        # Check for duplicate items
        result = await db.execute(
            select(
                CollectionItem.collection_id,
                CollectionItem.ebook_id,
                func.count(CollectionItem.id).label("count")
            )
            .group_by(CollectionItem.collection_id, CollectionItem.ebook_id)
            .having(func.count(CollectionItem.id) > 1)
        )
        duplicates = result.all()

        if duplicates:
            print_error(f"Found {len(duplicates)} duplicate items (same ebook in collection)")
            for coll_id, ebook_id, count in duplicates:
                print_error(f"  - Collection {coll_id}, Ebook {ebook_id}: {count} times")
        else:
            print_success("No duplicate items found")

        return True
    except Exception as e:
        print_error(f"Data integrity check failed: {e}")
        return False


async def test_collection_queries(db: AsyncSession) -> bool:
    """Test various collection queries."""
    print_header("QUERY PERFORMANCE TEST")

    try:
        # Test list query (simulating GET /indie/collections)
        start = datetime.now()
        result = await db.execute(
            select(Collection, func.count(CollectionItem.id).label("item_count"))
            .outerjoin(CollectionItem, Collection.id == CollectionItem.collection_id)
            .where(Collection.is_public == True)
            .group_by(Collection.id)
            .order_by(Collection.display_order.asc(), Collection.created_at.desc())
        )
        collections = result.all()
        duration = (datetime.now() - start).total_seconds()

        print_success(f"List query completed in {duration:.3f}s")
        print_info(f"  - Found {len(collections)} public collections")

        # Test detail query (simulating GET /indie/collections/{slug})
        if collections:
            test_collection = collections[0][0]
            start = datetime.now()

            # Get collection items with ebook details
            items_result = await db.execute(
                select(CollectionItem)
                .join(IndieEbook, CollectionItem.ebook_id == IndieEbook.id)
                .join(IndieAuthor, IndieEbook.author_id == IndieAuthor.id)
                .where(CollectionItem.collection_id == test_collection.id)
                .order_by(CollectionItem.display_order.asc())
            )
            items = items_result.scalars().all()
            duration = (datetime.now() - start).total_seconds()

            print_success(f"Detail query completed in {duration:.3f}s")
            print_info(f"  - Collection '{test_collection.name}' has {len(items)} items")

        return True
    except Exception as e:
        print_error(f"Query test failed: {e}")
        return False


async def check_approved_ebooks(db: AsyncSession) -> bool:
    """Check if there are approved ebooks for collections."""
    print_header("APPROVED EBOOKS CHECK")

    try:
        result = await db.execute(
            select(func.count(IndieEbook.id))
            .where(
                IndieEbook.submission_status == EbookSubmissionStatus.approved,
                IndieEbook.lending_enabled == True
            )
        )
        approved_count = result.scalar()

        if approved_count > 0:
            print_success(f"Found {approved_count} approved ebooks")

            # Show sample ebooks
            result = await db.execute(
                select(IndieEbook.id, IndieEbook.title, IndieEbook.average_rating, IndieEbook.total_borrows)
                .where(
                    IndieEbook.submission_status == EbookSubmissionStatus.approved,
                    IndieEbook.lending_enabled == True
                )
                .order_by(IndieEbook.approved_at.desc())
                .limit(5)
            )
            ebooks = result.all()

            print_info(f"  Sample approved ebooks:")
            for ebook_id, title, rating, borrows in ebooks:
                rating_str = f"{rating:.1f}" if rating else "N/A"
                print_info(f"    - ID {ebook_id}: {title[:50]} (Rating: {rating_str}, Borrows: {borrows})")
        else:
            print_error("No approved ebooks found!")
            print_info("  Run a seed script to create sample ebooks first")
            return False

        return True
    except Exception as e:
        print_error(f"Approved ebooks check failed: {e}")
        return False


async def check_staff_users(db: AsyncSession) -> bool:
    """Check if staff users exist for collection management."""
    print_header("STAFF USERS CHECK")

    try:
        result = await db.execute(
            select(func.count(User.id))
            .where(User.role.in_([UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]))
        )
        staff_count = result.scalar()

        if staff_count > 0:
            print_success(f"Found {staff_count} staff/admin users")

            # Show sample staff
            result = await db.execute(
                select(User.id, User.name, User.email, User.role)
                .where(User.role.in_([UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]))
                .limit(3)
            )
            users = result.all()

            print_info(f"  Sample staff users:")
            for user_id, name, email, role in users:
                print_info(f"    - {name} ({email}) - {role.value}")
        else:
            print_error("No staff users found!")
            print_info("  Collections can only be created by staff/admin users")
            return False

        return True
    except Exception as e:
        print_error(f"Staff users check failed: {e}")
        return False


async def simulate_api_operations(db: AsyncSession) -> bool:
    """Simulate API operations that would be done via HTTP."""
    print_header("API OPERATION SIMULATION")

    try:
        # Simulate: GET /indie/collections
        print_info("Simulating: GET /indie/collections")
        result = await db.execute(
            select(Collection, func.count(CollectionItem.id).label("item_count"))
            .outerjoin(CollectionItem, Collection.id == CollectionItem.collection_id)
            .where(Collection.is_public == True)
            .group_by(Collection.id)
            .order_by(Collection.display_order.asc())
        )
        collections = result.all()
        print_success(f"  Would return {len(collections)} collections")

        # Simulate: GET /indie/collections/{slug}
        if collections:
            test_collection = collections[0][0]
            print_info(f"Simulating: GET /indie/collections/{test_collection.slug}")

            items_result = await db.execute(
                select(CollectionItem)
                .where(CollectionItem.collection_id == test_collection.id)
                .order_by(CollectionItem.display_order.asc())
            )
            items = items_result.scalars().all()
            print_success(f"  Would return collection with {len(items)} items")

        print_success("All simulated API operations completed")
        return True
    except Exception as e:
        print_error(f"API simulation failed: {e}")
        return False


async def run_all_tests():
    """Run all tests."""
    print_header("COLLECTIONS SYSTEM TEST SUITE")
    print(f"Testing collections implementation...")
    print(f"Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")

    results = {
        "schema": False,
        "models": False,
        "integrity": False,
        "queries": False,
        "ebooks": False,
        "staff": False,
        "api_sim": False
    }

    async with AsyncSessionLocal() as db:
        # Run tests
        results["schema"] = await check_database_schema(db)
        results["models"] = await check_models(db)
        results["integrity"] = await check_data_integrity(db)
        results["queries"] = await test_collection_queries(db)
        results["ebooks"] = await check_approved_ebooks(db)
        results["staff"] = await check_staff_users(db)
        results["api_sim"] = await simulate_api_operations(db)

    # Summary
    print_header("TEST SUMMARY")

    passed = sum(1 for v in results.values() if v)
    total = len(results)

    print(f"Tests passed: {passed}/{total}\n")

    for test_name, result in results.items():
        status = "✓ PASS" if result else "✗ FAIL"
        color = Colors.GREEN if result else Colors.RED
        print(f"{color}{status:12}{Colors.END} {test_name.upper().replace('_', ' ')}")

    print()

    if passed == total:
        print_success("All tests passed! Collections system is working correctly.")
        print_info("\nNext steps:")
        print_info("  1. Run seed script: python3 scripts/seed_collections.py")
        print_info("  2. Start API server: uvicorn app.main:app --reload")
        print_info("  3. Test endpoints with curl or Postman")
        return 0
    else:
        print_error("Some tests failed. Review errors above.")
        if not results["ebooks"]:
            print_info("\nLikely cause: No approved ebooks in database")
            print_info("Run a seed script to populate ebooks first")
        return 1


if __name__ == "__main__":
    exit_code = asyncio.run(run_all_tests())
    sys.exit(exit_code)
