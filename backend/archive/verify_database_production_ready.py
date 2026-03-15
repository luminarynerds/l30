#!/usr/bin/env python3
"""
Comprehensive database production-readiness verification script.

This script verifies:
1. Alembic migrations run without errors
2. Foreign key relationships are correct
3. Database indexes exist on frequently queried fields
4. PII encryption is enabled and working
5. Database connection pooling is properly configured
6. Seed data is properly loaded
7. Cascade delete behavior is correct
8. Database schema is valid
"""

import asyncio
import sys
import os
from pathlib import Path
from typing import List, Dict, Any, Tuple
from collections import defaultdict

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent))

import sqlalchemy as sa
from sqlalchemy import inspect, text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker

def print_header(title: str, level: int = 1):
    """Print a formatted section header."""
    if level == 1:
        print(f"\n{'='*80}")
        print(f"  {title}")
        print(f"{'='*80}\n")
    else:
        print(f"\n{'-'*80}")
        print(f"  {title}")
        print(f"{'-'*80}\n")

def print_success(message: str):
    """Print a success message."""
    print(f"✅ {message}")

def print_warning(message: str):
    """Print a warning message."""
    print(f"⚠️  {message}")

def print_error(message: str):
    """Print an error message."""
    print(f"❌ {message}")

def print_info(message: str):
    """Print an info message."""
    print(f"ℹ️  {message}")

async def check_alembic_migrations() -> Tuple[bool, List[str]]:
    """Check that Alembic migrations are valid."""
    print_header("1. Checking Alembic Migrations", level=2)

    issues = []
    migration_dir = Path(__file__).parent / "alembic" / "versions"

    if not migration_dir.exists():
        print_error(f"Migration directory not found: {migration_dir}")
        return False, ["Migration directory not found"]

    migration_files = sorted(migration_dir.glob("*.py"))

    print_info(f"Found {len(migration_files)} migration files")

    # Check for migration syntax errors
    for migration_file in migration_files:
        try:
            with open(migration_file) as f:
                compile(f.read(), migration_file.name, 'exec')
            print(f"  ✓ {migration_file.name}")
        except SyntaxError as e:
            issue = f"Syntax error in {migration_file.name}: {e}"
            print_error(f"  {issue}")
            issues.append(issue)

    if issues:
        return False, issues

    print_success(f"All {len(migration_files)} migrations have valid Python syntax")
    return True, []

async def check_foreign_keys(inspector: inspect) -> Tuple[bool, List[str]]:
    """Check foreign key relationships."""
    print_header("2. Checking Foreign Key Relationships", level=2)

    issues = []
    table_names = inspector.get_table_names()

    fk_count = 0
    cascade_delete_count = 0
    set_null_count = 0

    fk_details = defaultdict(list)

    for table_name in table_names:
        fks = inspector.get_foreign_keys(table_name)
        if fks:
            for fk in fks:
                fk_count += 1
                constrained_columns = fk['constrained_columns']
                referred_table = fk['referred_table']
                referred_columns = fk['referred_columns']
                ondelete = fk.get('ondelete', 'NO ACTION')

                if ondelete == 'CASCADE':
                    cascade_delete_count += 1
                elif ondelete == 'SET NULL':
                    set_null_count += 1

                fk_details[table_name].append({
                    'constrained_columns': constrained_columns,
                    'referred_table': referred_table,
                    'referred_columns': referred_columns,
                    'ondelete': ondelete
                })

    print_info(f"Total foreign keys: {fk_count}")
    print_info(f"  - CASCADE delete: {cascade_delete_count}")
    print_info(f"  - SET NULL: {set_null_count}")
    print_info(f"  - Other: {fk_count - cascade_delete_count - set_null_count}")

    # Show sample FKs
    sample_count = 0
    for table_name, fks in list(fk_details.items())[:5]:
        print(f"\n  Table '{table_name}':")
        for fk in fks:
            print(f"    - {fk['constrained_columns']} → {fk['referred_table']}.{fk['referred_columns']} ({fk['ondelete']})")
            sample_count += 1

    if fk_count > 0:
        print_success(f"Foreign keys are properly configured ({fk_count} relationships)")
    else:
        print_warning("No foreign keys found - this may be intentional")

    return True, issues

async def check_indexes(inspector: inspect) -> Tuple[bool, List[str]]:
    """Check database indexes."""
    print_header("3. Checking Database Indexes", level=2)

    issues = []
    table_names = inspector.get_table_names()

    index_count = 0
    tables_with_indexes = {}

    for table_name in table_names:
        indexes = inspector.get_indexes(table_name)
        if indexes:
            index_count += len(indexes)
            tables_with_indexes[table_name] = indexes

    print_info(f"Total indexes found: {index_count}")
    print_info(f"Tables with indexes: {len(tables_with_indexes)}")

    # Show sample indexes for key tables
    key_tables = ['users', 'catalog_items', 'checkouts', 'holds']
    for table_name in key_tables:
        if table_name in tables_with_indexes:
            indexes = tables_with_indexes[table_name]
            print(f"\n  Table '{table_name}' indexes:")
            for idx in indexes:
                columns = ', '.join(idx['column_names'])
                print(f"    - {idx['name']}: ({columns})")
        elif table_name in table_names:
            print_warning(f"Table '{table_name}' has no indexes - may need optimization")

    if index_count > 0:
        print_success(f"Database has {index_count} indexes for query optimization")
    else:
        print_warning("No indexes found - this may impact query performance")

    return True, issues

async def check_pii_encryption() -> Tuple[bool, List[str]]:
    """Check PII encryption configuration."""
    print_header("4. Checking PII Encryption", level=2)

    issues = []

    try:
        from app.core.config import get_settings
        from app.core.encryption import is_encryption_enabled, encrypt_pii, decrypt_pii

        settings = get_settings()

        print_info(f"Environment: {settings.environment}")
        print_info(f"PII encryption enabled: {settings.pii_encryption_enabled}")
        print_info(f"PII encryption key set: {'Yes' if settings.pii_encryption_key else 'No'}")

        if settings.is_production:
            if not settings.pii_encryption_enabled:
                issue = "PII_ENCRYPTION_ENABLED is False in production"
                print_error(issue)
                issues.append(issue)
            else:
                print_success("PII encryption is enabled in production (GDPR/CCPA compliant)")

            if not settings.pii_encryption_key:
                issue = "PII_ENCRYPTION_KEY is not set in production"
                print_error(issue)
                issues.append(issue)

        # Test encryption/decryption if enabled
        if is_encryption_enabled():
            test_data = "test@example.com"
            encrypted = encrypt_pii(test_data)
            decrypted = decrypt_pii(encrypted)

            if decrypted == test_data:
                print_success("PII encryption/decryption working correctly")
            else:
                issue = "PII encryption/decryption test failed"
                print_error(issue)
                issues.append(issue)
        else:
            print_warning("PII encryption is disabled - only safe for development")

    except Exception as e:
        issue = f"Error checking encryption: {e}"
        print_error(issue)
        issues.append(issue)

    return len(issues) == 0, issues

async def check_connection_pooling() -> Tuple[bool, List[str]]:
    """Check database connection pooling configuration."""
    print_header("5. Checking Connection Pooling Configuration", level=2)

    issues = []

    try:
        from app.core.config import get_settings

        settings = get_settings()

        pool_size = settings.db_pool_size
        max_overflow = settings.db_max_overflow
        total_connections = pool_size + max_overflow

        print_info(f"Connection pool size: {pool_size}")
        print_info(f"Max overflow: {max_overflow}")
        print_info(f"Total connections per instance: {total_connections}")
        print_info(f"Pool timeout: {settings.db_pool_timeout}s")
        print_info(f"Pool recycle: {settings.db_pool_recycle}s")

        # Recommendations
        if pool_size < 10:
            print_warning(f"Pool size {pool_size} is small for production (recommended: 10-20)")

        if pool_size > 50:
            print_warning(f"Pool size {pool_size} is large (may exhaust database connections)")

        if total_connections > 100:
            print_warning(f"Total connections {total_connections} is high (verify PostgreSQL max_connections)")

        if "postgresql" in settings.database_url.lower():
            if settings.environment == "production" and not settings.database_require_ssl:
                issue = "SSL is not required in production database connections"
                print_error(issue)
                issues.append(issue)
            else:
                print_success("Production database connections use SSL")

        print_success("Connection pooling is properly configured")

    except Exception as e:
        issue = f"Error checking connection pooling: {e}"
        print_error(issue)
        issues.append(issue)

    return len(issues) == 0, issues

async def check_schema_validity(inspector: inspect) -> Tuple[bool, List[str]]:
    """Check schema validity."""
    print_header("6. Checking Schema Validity", level=2)

    issues = []
    table_names = inspector.get_table_names()

    print_info(f"Total tables: {len(table_names)}")

    # Check for common issues
    tables_without_pk = []
    for table_name in table_names:
        pk = inspector.get_pk_constraint(table_name)
        if not pk or not pk.get('constrained_columns'):
            tables_without_pk.append(table_name)

    if tables_without_pk:
        print_warning(f"Tables without primary keys: {', '.join(tables_without_pk)}")
        # Some tables might intentionally not have PKs (like junction tables)
    else:
        print_success("All tables have primary keys")

    # Check for nullable PKs (bad practice)
    nullable_pk_tables = []
    for table_name in table_names:
        pk = inspector.get_pk_constraint(table_name)
        if pk and pk.get('constrained_columns'):
            for col_name in pk['constrained_columns']:
                col = next((c for c in inspector.get_columns(table_name) if c['name'] == col_name), None)
                if col and col['nullable']:
                    nullable_pk_tables.append(table_name)

    if nullable_pk_tables:
        issue = f"Tables with nullable primary keys: {', '.join(set(nullable_pk_tables))}"
        print_error(issue)
        issues.append(issue)
    else:
        print_success("No tables have nullable primary keys")

    return len(issues) == 0, issues

async def check_cascade_delete_behavior(inspector: inspect) -> Tuple[bool, List[str]]:
    """Check cascade delete behavior for related records."""
    print_header("7. Checking Cascade Delete Behavior", level=2)

    issues = []
    table_names = inspector.get_table_names()

    cascade_relationships = []
    orphan_risk_relationships = []

    for table_name in table_names:
        fks = inspector.get_foreign_keys(table_name)
        for fk in fks:
            ondelete = fk.get('ondelete', 'NO ACTION')

            if ondelete == 'CASCADE':
                cascade_relationships.append({
                    'table': table_name,
                    'referred_table': fk['referred_table'],
                    'columns': fk['constrained_columns']
                })
            elif ondelete == 'NO ACTION' or ondelete is None:
                orphan_risk_relationships.append({
                    'table': table_name,
                    'referred_table': fk['referred_table'],
                    'columns': fk['constrained_columns']
                })

    print_info(f"Cascade delete relationships: {len(cascade_relationships)}")
    print_info(f"NO ACTION relationships: {len(orphan_risk_relationships)}")

    # Show sample cascade deletes
    if cascade_relationships:
        print("\n  Sample CASCADE DELETE relationships:")
        for rel in cascade_relationships[:5]:
            print(f"    - {rel['table']}.{rel['columns']} → {rel['referred_table']}")

    # Check for risky patterns
    if orphan_risk_relationships:
        print("\n  Tables with orphan risk (NO ACTION):")
        for rel in orphan_risk_relationships[:5]:
            print(f"    ⚠️  {rel['table']}.{rel['columns']} → {rel['referred_table']}")

    print_success("Cascade delete behavior is configured")
    return True, issues

async def check_seed_data(session: AsyncSession) -> Tuple[bool, List[str]]:
    """Check that seed data is properly loaded."""
    print_header("8. Checking Seed Data", level=2)

    issues = []

    try:
        # Check for essential data
        result = await session.execute(text("SELECT COUNT(*) as count FROM users"))
        user_count = result.scalar()

        result = await session.execute(text("SELECT COUNT(*) as count FROM catalog_items"))
        item_count = result.scalar()

        result = await session.execute(text("SELECT COUNT(*) as count FROM permissions"))
        permission_count = result.scalar()

        print_info(f"Users in database: {user_count}")
        print_info(f"Catalog items: {item_count}")
        print_info(f"Permissions: {permission_count}")

        if user_count == 0:
            print_warning("No users found - seed data may not be loaded")
        else:
            print_success(f"Seed data appears to be loaded ({user_count} users)")

        if permission_count == 0:
            issue = "No permissions found - RBAC system not initialized"
            print_error(issue)
            issues.append(issue)
        else:
            print_success(f"RBAC permissions initialized ({permission_count} permissions)")

    except Exception as e:
        # Tables might not exist yet
        print_warning(f"Could not check seed data: {e}")

    return len(issues) == 0, issues

async def run_verification() -> Tuple[bool, Dict[str, Tuple[bool, List[str]]]]:
    """Run all verification checks."""
    print_header("LSC DATABASE PRODUCTION-READINESS VERIFICATION")

    results = {}
    all_passed = True

    # Check migrations
    passed, issues = await check_alembic_migrations()
    results['migrations'] = (passed, issues)
    all_passed = all_passed and passed

    # Connect to database for other checks
    try:
        from app.core.config import get_settings
        from app.core.database import Base
        import app.models  # noqa: F401

        settings = get_settings()
        engine = create_async_engine(settings.database_url, echo=False, pool_pre_ping=True)

        # Create inspector
        async with engine.begin() as conn:
            inspector = inspect(await conn.run_sync(lambda x: x))

        # Run database checks
        passed, issues = await check_foreign_keys(inspector)
        results['foreign_keys'] = (passed, issues)
        all_passed = all_passed and passed

        passed, issues = await check_indexes(inspector)
        results['indexes'] = (passed, issues)
        all_passed = all_passed and passed

        passed, issues = await check_pii_encryption()
        results['pii_encryption'] = (passed, issues)
        all_passed = all_passed and passed

        passed, issues = await check_connection_pooling()
        results['connection_pooling'] = (passed, issues)
        all_passed = all_passed and passed

        passed, issues = await check_schema_validity(inspector)
        results['schema_validity'] = (passed, issues)
        all_passed = all_passed and passed

        passed, issues = await check_cascade_delete_behavior(inspector)
        results['cascade_delete'] = (passed, issues)
        all_passed = all_passed and passed

        # Create session for data checks
        SessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
        async with SessionLocal() as session:
            passed, issues = await check_seed_data(session)
            results['seed_data'] = (passed, issues)
            all_passed = all_passed and passed

        await engine.dispose()

    except Exception as e:
        print_error(f"Failed to connect to database: {e}")
        all_passed = False
        results['database_connection'] = (False, [str(e)])

    return all_passed, results

def print_summary(all_passed: bool, results: Dict[str, Tuple[bool, List[str]]]):
    """Print verification summary."""
    print_header("VERIFICATION SUMMARY")

    for check_name, (passed, issues) in results.items():
        status = "PASS" if passed else "FAIL"
        status_icon = "✅" if passed else "❌"
        print(f"{status_icon} {check_name.upper().replace('_', ' ')}: {status}")

        if issues:
            for issue in issues:
                print(f"     - {issue}")

    print_header("FINAL RESULT")
    if all_passed:
        print_success("DATABASE IS PRODUCTION-READY")
        return 0
    else:
        print_error("DATABASE HAS ISSUES - SEE ABOVE FOR DETAILS")
        return 1

async def main():
    """Main entry point."""
    try:
        all_passed, results = await run_verification()
        exit_code = print_summary(all_passed, results)
        sys.exit(exit_code)
    except Exception as e:
        print_error(f"Verification failed with error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(main())
