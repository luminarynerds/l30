"""Tests to verify that Alembic migrations follow safety conventions.

These tests inspect migration files statically (no database required)
to catch common mistakes before they reach staging or production.

Run with:
    pytest tests/unit/test_migration_safety.py -v
"""

import ast
import os
import re
from pathlib import Path

import pytest

# ---------------------------------------------------------------------------
# Discover migration files
# ---------------------------------------------------------------------------

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent  # backend/
VERSIONS_DIR = BACKEND_DIR / "alembic" / "versions"

# The initial schema migration is exempt from several checks because it
# documents the pre-existing state and intentionally has a no-op downgrade.
INITIAL_MIGRATION_REVISION = "001_initial_schema"

# Merge migrations only combine heads and have no schema changes.
# They are exempt from downgrade-body and DROP COLUMN checks.
MERGE_MIGRATION_PATTERNS = [
    "merge",
]

# ---------------------------------------------------------------------------
# Legacy allowlists
#
# These migrations were written before the safety conventions were
# established. They are grandfathered in. Do NOT add new entries here
# without team approval.
# ---------------------------------------------------------------------------

# Migrations with empty downgrade() (just pass). These predate the
# requirement for working rollbacks.
LEGACY_EMPTY_DOWNGRADE_ALLOWLIST = {
    "002_create_critical_tables.py",
    "6f7abcfc186e_create_all_remaining_model_tables.py",
}

# Migrations that use DROP COLUMN in upgrade() without being marked as
# a CONTRACT phase migration. These predate the expand-migrate-contract
# pattern requirement.
LEGACY_DROP_COLUMN_IN_UPGRADE_ALLOWLIST = {
    "687016653a03_add_legal_compliance_tables.py",
    "c61b8b2ed1e5_add_strategic_leadership_tables.py",
}


def _get_migration_files():
    """Return a list of all .py migration files in the versions directory."""
    if not VERSIONS_DIR.is_dir():
        pytest.skip(f"Versions directory not found: {VERSIONS_DIR}")
    files = sorted(VERSIONS_DIR.glob("*.py"))
    if not files:
        pytest.skip("No migration files found")
    return files


def _is_merge_migration(filepath: Path) -> bool:
    """Heuristic: a merge migration's filename contains 'merge'."""
    name_lower = filepath.stem.lower()
    return any(pat in name_lower for pat in MERGE_MIGRATION_PATTERNS)


def _is_initial_migration(filepath: Path) -> bool:
    """Check if this is the initial no-op migration."""
    return INITIAL_MIGRATION_REVISION in filepath.stem


def _read_migration(filepath: Path) -> str:
    """Read the full text content of a migration file."""
    return filepath.read_text(encoding="utf-8")


def _parse_module(filepath: Path) -> ast.Module:
    """Parse a migration file into an AST module."""
    source = _read_migration(filepath)
    return ast.parse(source, filename=str(filepath))


def _get_function_body_source(filepath: Path, func_name: str) -> str | None:
    """Extract the source lines of a function body from a migration file.

    Returns the source text of just the function body, or None if the
    function is not found.
    """
    source_lines = _read_migration(filepath).splitlines()
    tree = _parse_module(filepath)

    for node in ast.walk(tree):
        if isinstance(node, ast.FunctionDef) and node.name == func_name:
            # Get the body (excluding decorators and the def line itself)
            body = node.body
            if not body:
                return ""
            start = body[0].lineno - 1  # 0-indexed
            end = body[-1].end_lineno  # 1-indexed, so this is exclusive
            return "\n".join(source_lines[start:end])

    return None


def _function_body_is_only_pass_or_docstring(filepath: Path, func_name: str) -> bool:
    """Check if a function body contains only `pass` and/or a docstring."""
    tree = _parse_module(filepath)

    for node in ast.walk(tree):
        if isinstance(node, ast.FunctionDef) and node.name == func_name:
            meaningful_stmts = []
            for stmt in node.body:
                # Skip docstrings (Expr containing a Constant string)
                if isinstance(stmt, ast.Expr) and isinstance(stmt.value, (ast.Constant, ast.Str)):
                    continue
                # Skip `pass`
                if isinstance(stmt, ast.Pass):
                    continue
                meaningful_stmts.append(stmt)
            return len(meaningful_stmts) == 0

    # Function not found at all
    return True


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------


class TestAllMigrationsHaveDowngrade:
    """Every migration must have a downgrade() that does real work.

    A downgrade that is just `pass` means rollback is impossible and
    defeats the purpose of having migrations.
    """

    @pytest.fixture
    def migration_files(self):
        return _get_migration_files()

    def test_downgrade_is_not_empty(self, migration_files):
        """Verify all migrations have a downgrade() that is not just pass."""
        violations = []
        for filepath in migration_files:
            # Exempt initial and merge migrations
            if _is_initial_migration(filepath) or _is_merge_migration(filepath):
                continue
            # Exempt legacy allowlisted migrations
            if filepath.name in LEGACY_EMPTY_DOWNGRADE_ALLOWLIST:
                continue

            if _function_body_is_only_pass_or_docstring(filepath, "downgrade"):
                violations.append(filepath.name)

        if violations:
            msg = (
                f"{len(violations)} migration(s) have an empty downgrade() "
                f"(just pass or docstring). Each migration must have a "
                f"working rollback.\n\nViolations:\n"
            )
            for v in violations:
                msg += f"  - {v}\n"
            msg += (
                "\nIf this is a legacy migration, add it to "
                "LEGACY_EMPTY_DOWNGRADE_ALLOWLIST in this test file."
            )
            pytest.fail(msg)

    def test_every_migration_has_downgrade_function(self, migration_files):
        """Verify every migration file defines a downgrade() function."""
        missing = []
        for filepath in migration_files:
            source = _read_migration(filepath)
            tree = _parse_module(filepath)
            has_downgrade = any(
                isinstance(node, ast.FunctionDef) and node.name == "downgrade"
                for node in ast.walk(tree)
            )
            if not has_downgrade:
                missing.append(filepath.name)

        if missing:
            pytest.fail(
                f"{len(missing)} migration(s) are missing a downgrade() function:\n"
                + "\n".join(f"  - {m}" for m in missing)
            )


class TestMigrationNamingConventions:
    """Migration files should follow a consistent naming convention."""

    @pytest.fixture
    def migration_files(self):
        return _get_migration_files()

    def test_filenames_use_safe_characters(self, migration_files):
        """Migration filenames must contain only alphanumeric characters and underscores.

        Leading digits are allowed (e.g., 001_initial_schema.py, 20260225_name.py)
        because Alembic uses revision IDs as prefixes. Hyphens, spaces, and other
        special characters are not allowed.
        """
        invalid = []
        for filepath in migration_files:
            stem = filepath.stem
            # Allow: letters, digits, underscores. Must start with letter, digit, or underscore.
            if not re.match(r'^[a-zA-Z0-9_]+$', stem):
                invalid.append(filepath.name)

        if invalid:
            pytest.fail(
                f"{len(invalid)} migration filename(s) contain invalid characters "
                f"(only letters, digits, and underscores are allowed):\n"
                + "\n".join(f"  - {f}" for f in invalid)
            )

    def test_filenames_have_descriptive_names(self, migration_files):
        """Migration filenames should contain a descriptive slug, not just a hash."""
        hash_only = []
        for filepath in migration_files:
            stem = filepath.stem
            # Remove any leading YYYYMMDD_ or NNN_ or hex hash_ prefix
            cleaned = re.sub(r'^(\d{8}_|\d{1,3}_|[0-9a-f]{8,}_)', '', stem)
            if not cleaned or len(cleaned) < 3:
                hash_only.append(filepath.name)

        # This is informational, not a hard fail
        if hash_only:
            pytest.skip(
                f"{len(hash_only)} migration(s) have minimal descriptive names "
                f"(consider using more descriptive slugs): "
                + ", ".join(hash_only)
            )

    def test_migration_files_have_revision_variable(self, migration_files):
        """Every migration file must define a `revision` variable."""
        missing = []
        for filepath in migration_files:
            source = _read_migration(filepath)
            # Look for a top-level assignment to `revision`
            if not re.search(r'^revision\s*[:=]', source, re.MULTILINE):
                missing.append(filepath.name)

        if missing:
            pytest.fail(
                f"{len(missing)} migration(s) are missing a `revision` variable:\n"
                + "\n".join(f"  - {m}" for m in missing)
            )

    def test_migration_files_have_down_revision_variable(self, migration_files):
        """Every migration file must define a `down_revision` variable."""
        missing = []
        for filepath in migration_files:
            source = _read_migration(filepath)
            if not re.search(r'^down_revision\s*[:=]', source, re.MULTILINE):
                missing.append(filepath.name)

        if missing:
            pytest.fail(
                f"{len(missing)} migration(s) are missing a `down_revision` variable:\n"
                + "\n".join(f"  - {m}" for m in missing)
            )


class TestNoUnsafeDropColumn:
    """Check that no migration drops a column in upgrade() without the
    expand-migrate-contract pattern.

    Dropping a column directly in an upgrade() function is dangerous because
    the running application may still be reading/writing that column. Columns
    should only be dropped in a CONTRACT-phase migration that runs after the
    application has been updated to no longer reference the column.

    We detect:
    - op.drop_column(...) calls in upgrade()
    - ALTER TABLE ... DROP COLUMN in raw SQL in upgrade()
    """

    @pytest.fixture
    def migration_files(self):
        return _get_migration_files()

    def test_no_drop_column_in_upgrade_without_expand_phase(self, migration_files):
        """Verify no migration uses DROP COLUMN in upgrade() without marking it
        as a CONTRACT phase migration."""
        violations = []

        for filepath in migration_files:
            if _is_initial_migration(filepath) or _is_merge_migration(filepath):
                continue
            # Exempt legacy allowlisted migrations
            if filepath.name in LEGACY_DROP_COLUMN_IN_UPGRADE_ALLOWLIST:
                continue

            source = _read_migration(filepath)
            upgrade_source = _get_function_body_source(filepath, "upgrade")

            if upgrade_source is None:
                continue

            # Check for op.drop_column in the upgrade function body
            has_op_drop = "drop_column" in upgrade_source

            # Check for raw SQL DROP COLUMN in the upgrade function body
            has_sql_drop = bool(
                re.search(r'DROP\s+COLUMN', upgrade_source, re.IGNORECASE)
            )

            if has_op_drop or has_sql_drop:
                # Allow it if the migration docstring or header explicitly
                # marks itself as a CONTRACT phase migration
                header = source[:500].upper()
                is_contract_phase = "CONTRACT" in header

                if not is_contract_phase:
                    violations.append(filepath.name)

        if violations:
            pytest.fail(
                f"{len(violations)} migration(s) use DROP COLUMN in upgrade() "
                f"without being marked as a CONTRACT phase migration.\n"
                f"Either:\n"
                f"  1. Move the DROP COLUMN to a separate CONTRACT phase migration, or\n"
                f"  2. Add 'Migration Phase: [x] CONTRACT' to the file header.\n\n"
                f"Violations:\n"
                + "\n".join(f"  - {v}" for v in violations)
            )

    def test_drop_column_only_in_downgrade_is_acceptable(self, migration_files):
        """Confirm that drop_column in downgrade() does not trigger a false positive.

        drop_column in downgrade() is expected and correct (it reverses an
        add_column from upgrade).
        """
        for filepath in migration_files:
            if _is_initial_migration(filepath) or _is_merge_migration(filepath):
                continue

            downgrade_source = _get_function_body_source(filepath, "downgrade")
            if downgrade_source and "drop_column" in downgrade_source:
                # This is fine -- drop_column in downgrade is the expected pattern.
                # Just verify the upgrade has a corresponding add_column.
                upgrade_source = _get_function_body_source(filepath, "upgrade")
                if upgrade_source:
                    assert (
                        "add_column" in upgrade_source
                        or "create_table" in upgrade_source
                        or "execute" in upgrade_source  # raw SQL may add columns
                    ), (
                        f"{filepath.name}: downgrade() has drop_column but "
                        f"upgrade() has no corresponding add_column/create_table"
                    )


class TestMigrationStructure:
    """General structural checks on migration files."""

    @pytest.fixture
    def migration_files(self):
        return _get_migration_files()

    def test_no_import_star_except_env(self, migration_files):
        """Migration files should not use `from X import *`."""
        violations = []
        for filepath in migration_files:
            source = _read_migration(filepath)
            if re.search(r'from\s+\S+\s+import\s+\*', source):
                violations.append(filepath.name)

        if violations:
            pytest.fail(
                f"{len(violations)} migration(s) use wildcard imports "
                f"(from X import *), which can cause unpredictable behavior:\n"
                + "\n".join(f"  - {v}" for v in violations)
            )

    def test_migrations_import_alembic_op(self, migration_files):
        """Every non-merge migration should import alembic op."""
        missing = []
        for filepath in migration_files:
            if _is_merge_migration(filepath):
                continue
            source = _read_migration(filepath)
            if "from alembic import op" not in source and "import op" not in source:
                missing.append(filepath.name)

        # This is informational
        if missing:
            pytest.skip(
                f"{len(missing)} non-merge migration(s) do not import alembic op: "
                + ", ".join(missing)
            )
