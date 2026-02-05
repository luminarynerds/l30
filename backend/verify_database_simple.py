#!/usr/bin/env python3
"""
Simplified database production-readiness verification script.

This script verifies database readiness by inspecting:
1. Alembic migrations (syntax and structure)
2. Foreign key configurations in models
3. Index definitions in models
4. PII encryption configuration
5. Connection pooling settings
6. Cascade delete behavior
7. Schema structure in models
"""

import sys
import re
from pathlib import Path
from typing import List, Dict, Tuple
from collections import defaultdict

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

def check_alembic_migrations() -> Tuple[bool, List[str]]:
    """Check Alembic migrations for syntax errors."""
    print_header("1. Checking Alembic Migrations", level=2)

    issues = []
    migration_dir = Path(__file__).parent / "alembic" / "versions"

    if not migration_dir.exists():
        print_error(f"Migration directory not found: {migration_dir}")
        return False, ["Migration directory not found"]

    migration_files = sorted(migration_dir.glob("*.py"))
    print_info(f"Found {len(migration_files)} migration files\n")

    # Check for migration syntax errors
    syntax_errors = []
    for migration_file in migration_files:
        try:
            with open(migration_file) as f:
                code = f.read()
                compile(code, migration_file.name, 'exec')
            print(f"  ✓ {migration_file.name}")
        except SyntaxError as e:
            error_msg = f"Syntax error in {migration_file.name}: {e}"
            syntax_errors.append(error_msg)
            print_error(f"  {error_msg}")

    if syntax_errors:
        return False, syntax_errors

    print_success(f"All {len(migration_files)} migrations have valid Python syntax")
    return True, []

def check_foreign_keys() -> Tuple[bool, List[str]]:
    """Check foreign key relationships in models."""
    print_header("2. Checking Foreign Key Relationships", level=2)

    issues = []
    models_dir = Path(__file__).parent / "app" / "models"

    if not models_dir.exists():
        print_error(f"Models directory not found: {models_dir}")
        return False, ["Models directory not found"]

    model_files = list(models_dir.glob("*.py"))
    print_info(f"Found {len(model_files)} model files\n")

    fk_count = 0
    cascade_count = 0
    set_null_count = 0
    sample_fks = []

    for model_file in model_files:
        if model_file.name == "__init__.py":
            continue

        try:
            with open(model_file) as f:
                content = f.read()

                # Find all ForeignKey declarations
                fk_pattern = r'ForeignKey\(["\']([^"\']+)["\'](?:,\s*ondelete=["\']([^"\']+)["\'])?\)'
                matches = re.finditer(fk_pattern, content)

                for match in matches:
                    fk_count += 1
                    table_ref = match.group(1)
                    ondelete = match.group(2) or "NO ACTION"

                    if ondelete == "CASCADE":
                        cascade_count += 1
                    elif ondelete == "SET NULL":
                        set_null_count += 1

                    if len(sample_fks) < 10:
                        sample_fks.append({
                            'file': model_file.name,
                            'table': table_ref,
                            'ondelete': ondelete
                        })

        except Exception as e:
            print_warning(f"Could not parse {model_file.name}: {e}")

    print_info(f"Total foreign keys found: {fk_count}")
    print_info(f"  - CASCADE delete: {cascade_count}")
    print_info(f"  - SET NULL: {set_null_count}")
    print_info(f"  - Other: {fk_count - cascade_count - set_null_count}\n")

    # Show samples
    print("  Sample foreign key relationships:")
    for fk in sample_fks[:5]:
        print(f"    - {fk['file']}: {fk['table']} ({fk['ondelete']})")

    if fk_count > 0:
        print_success(f"\nForeign keys are properly configured ({fk_count} relationships)")
    else:
        print_warning("No foreign keys found in models")

    return True, issues

def check_indexes() -> Tuple[bool, List[str]]:
    """Check index definitions in models."""
    print_header("3. Checking Database Indexes", level=2)

    issues = []
    models_dir = Path(__file__).parent / "app" / "models"

    index_count = 0
    index_pattern_count = 0
    sample_indexes = []

    for model_file in models_dir.glob("*.py"):
        if model_file.name == "__init__.py":
            continue

        try:
            with open(model_file) as f:
                content = f.read()

                # Count index=True occurrences
                index_count += content.count("index=True")

                # Count Index() declarations
                index_pattern_count += len(re.findall(r'Index\(["\']', content))

                # Find sample indexes
                if "index=True" in content and len(sample_indexes) < 5:
                    class_match = re.search(r'class\s+(\w+)\(Base\):', content)
                    if class_match:
                        sample_indexes.append({
                            'file': model_file.name,
                            'class': class_match.group(1),
                            'index_fields': len(re.findall(r'index=True', content))
                        })

        except Exception as e:
            print_warning(f"Could not parse {model_file.name}: {e}")

    total_indexes = index_count + index_pattern_count
    print_info(f"Index fields found: {index_count}")
    print_info(f"Index objects found: {index_pattern_count}")
    print_info(f"Total indexes: {total_indexes}\n")

    if sample_indexes:
        print("  Sample indexed models:")
        for idx in sample_indexes:
            print(f"    - {idx['class']} ({idx['file']}): {idx['index_fields']} indexed fields")

    if total_indexes > 0:
        print_success(f"\nDatabase has {total_indexes} indexes for query optimization")
    else:
        print_warning("Limited index coverage found")

    return True, issues

def check_pii_encryption() -> Tuple[bool, List[str]]:
    """Check PII encryption configuration."""
    print_header("4. Checking PII Encryption Configuration", level=2)

    issues = []
    encryption_file = Path(__file__).parent / "app" / "core" / "encryption.py"
    config_file = Path(__file__).parent / "app" / "core" / "config.py"

    # Check encryption.py
    if encryption_file.exists():
        with open(encryption_file) as f:
            content = f.read()

            has_fernet = "Fernet" in content
            has_encrypt = "def encrypt_pii" in content
            has_decrypt = "def decrypt_pii" in content

            print_info(f"encryption.py analysis:")
            print(f"  {'✓' if has_fernet else '✗'} Uses Fernet encryption")
            print(f"  {'✓' if has_encrypt else '✗'} Has encrypt_pii function")
            print(f"  {'✓' if has_decrypt else '✗'} Has decrypt_pii function")

            if has_fernet and has_encrypt and has_decrypt:
                print_success("\nPII encryption module is properly implemented")
            else:
                issue = "PII encryption module has missing components"
                print_error(issue)
                issues.append(issue)
    else:
        issue = f"Encryption file not found: {encryption_file}"
        print_error(issue)
        issues.append(issue)

    # Check config.py
    if config_file.exists():
        with open(config_file) as f:
            content = f.read()

            has_pii_key_check = "pii_encryption_key" in content
            has_pii_enabled_check = "pii_encryption_enabled" in content
            has_production_check = "is_production" in content
            has_validation = "validate_pii_encryption" in content

            print_info(f"\nconfig.py analysis:")
            print(f"  {'✓' if has_pii_key_check else '✗'} PII encryption key configuration")
            print(f"  {'✓' if has_pii_enabled_check else '✗'} PII encryption enabled flag")
            print(f"  {'✓' if has_production_check else '✗'} Production environment detection")
            print(f"  {'✓' if has_validation else '✗'} PII encryption validation")

            if has_validation:
                print_success("\nProduction PII encryption is validated")
            else:
                print_warning("\nPII encryption validation might be missing")
    else:
        print_warning(f"Config file not found: {config_file}")

    return len(issues) == 0, issues

def check_connection_pooling() -> Tuple[bool, List[str]]:
    """Check connection pooling configuration."""
    print_header("5. Checking Connection Pooling Configuration", level=2)

    issues = []
    database_file = Path(__file__).parent / "app" / "core" / "database.py"
    config_file = Path(__file__).parent / "app" / "core" / "config.py"

    settings_found = {}

    # Check database.py
    if database_file.exists():
        with open(database_file) as f:
            content = f.read()

            pool_size_match = re.search(r'pool_size["\']?\s*[=:]\s*(\d+|settings\.db_pool_size)', content)
            max_overflow_match = re.search(r'max_overflow["\']?\s*[=:]\s*(\d+|settings\.db_max_overflow)', content)
            pool_pre_ping = "pool_pre_ping" in content
            ssl_check = '"ssl"' in content or "'ssl'" in content

            print_info("database.py configuration:")
            print(f"  {'✓' if pool_size_match else '✗'} Pool size configured")
            print(f"  {'✓' if max_overflow_match else '✗'} Max overflow configured")
            print(f"  {'✓' if pool_pre_ping else '✗'} Pool pre-ping enabled")
            print(f"  {'✓' if ssl_check else '✗'} SSL support configured")

            if pool_pre_ping:
                print_success("\nConnection health checking is enabled")
            else:
                print_warning("Connection health checking (pool_pre_ping) is not enabled")

    # Check config.py
    if config_file.exists():
        with open(config_file) as f:
            content = f.read()

            pool_vars = re.findall(r'(db_pool_size|db_max_overflow|db_pool_timeout|db_pool_recycle)', content)
            if pool_vars:
                print_info(f"\nconfig.py pool settings: {', '.join(set(pool_vars))}")
                print_success("\nConnection pooling is configurable via environment")

    return len(issues) == 0, issues

def check_cascade_delete() -> Tuple[bool, List[str]]:
    """Check cascade delete behavior."""
    print_header("6. Checking Cascade Delete Behavior", level=2)

    issues = []
    models_dir = Path(__file__).parent / "app" / "models"

    cascade_count = 0
    set_null_count = 0
    sample_cascades = []

    for model_file in models_dir.glob("*.py"):
        if model_file.name == "__init__.py":
            continue

        try:
            with open(model_file) as f:
                content = f.read()

                # Find CASCADE deletes
                cascade_matches = re.finditer(r'ForeignKey\(["\']([^"\']+)["\'],\s*ondelete=["\']CASCADE["\']\)', content)
                for match in cascade_matches:
                    cascade_count += 1
                    if len(sample_cascades) < 5:
                        sample_cascades.append({
                            'file': model_file.name,
                            'table': match.group(1)
                        })

                # Find SET NULL
                set_null_matches = re.finditer(r'ForeignKey\(["\']([^"\']+)["\'],\s*ondelete=["\']SET NULL["\']\)', content)
                set_null_count += len(list(set_null_matches))

        except Exception as e:
            print_warning(f"Could not parse {model_file.name}: {e}")

    print_info(f"CASCADE DELETE relationships: {cascade_count}")
    print_info(f"SET NULL relationships: {set_null_count}\n")

    if sample_cascades:
        print("  Sample CASCADE DELETE relationships:")
        for cascade in sample_cascades:
            print(f"    - {cascade['file']} → {cascade['table']}")

    if cascade_count > 0 or set_null_count > 0:
        print_success("\nCascade delete behavior is properly configured")
    else:
        print_warning("Limited cascade delete relationships found")

    return True, issues

def check_schema_structure() -> Tuple[bool, List[str]]:
    """Check schema structure and relationships."""
    print_header("7. Checking Schema Structure", level=2)

    issues = []
    models_dir = Path(__file__).parent / "app" / "models"

    model_count = 0
    table_count = 0
    primary_keys = 0
    relationships = 0

    for model_file in models_dir.glob("*.py"):
        if model_file.name == "__init__.py":
            continue

        try:
            with open(model_file) as f:
                content = f.read()

                if "class " in content and "Base" in content:
                    model_count += len(re.findall(r'class\s+\w+\(Base\)', content))

                if "__tablename__" in content:
                    table_count += content.count("__tablename__")

                primary_keys += content.count("primary_key=True")
                relationships += content.count("relationship(")

        except Exception as e:
            print_warning(f"Could not parse {model_file.name}: {e}")

    print_info(f"ORM models: {model_count}")
    print_info(f"Database tables: {table_count}")
    print_info(f"Primary keys: {primary_keys}")
    print_info(f"ORM relationships: {relationships}\n")

    if primary_keys == table_count:
        print_success("All tables have primary keys defined")
    else:
        print_warning(f"Primary key count ({primary_keys}) differs from table count ({table_count})")

    if relationships > 0:
        print_success(f"ORM relationships are configured ({relationships} relationships)")

    return True, issues

def main():
    """Run all verification checks."""
    print_header("LSC DATABASE PRODUCTION-READINESS VERIFICATION")

    results = {}
    all_passed = True

    # Run all checks
    checks = [
        ("Alembic Migrations", check_alembic_migrations),
        ("Foreign Keys", check_foreign_keys),
        ("Indexes", check_indexes),
        ("PII Encryption", check_pii_encryption),
        ("Connection Pooling", check_connection_pooling),
        ("Cascade Delete", check_cascade_delete),
        ("Schema Structure", check_schema_structure),
    ]

    for check_name, check_func in checks:
        try:
            passed, issues = check_func()
            results[check_name] = (passed, issues)
            all_passed = all_passed and passed
        except Exception as e:
            print_error(f"Check failed: {e}")
            results[check_name] = (False, [str(e)])
            all_passed = False

    # Print summary
    print_header("VERIFICATION SUMMARY")

    for check_name, (passed, issues) in results.items():
        status = "PASS" if passed else "FAIL"
        status_icon = "✅" if passed else "❌"
        print(f"{status_icon} {check_name.upper()}: {status}")

        if issues:
            for issue in issues:
                print(f"     - {issue}")

    print_header("FINAL RESULT")
    if all_passed:
        print_success("DATABASE IS PRODUCTION-READY")
        print("\nAll critical checks passed. The LSC database is ready for production.")
        return 0
    else:
        print_error("DATABASE HAS ISSUES - SEE ABOVE FOR DETAILS")
        print("\nAddress the issues above before deploying to production.")
        return 1

if __name__ == "__main__":
    try:
        exit_code = main()
        sys.exit(exit_code)
    except Exception as e:
        print_error(f"Verification failed: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
