#!/usr/bin/env python3
"""
Orphaned Records Detector for LSC
Finds records with foreign keys pointing to non-existent parent records
"""

import subprocess

def get_foreign_keys():
    """Get all FK constraints from database."""
    query = """
    SELECT
        tc.table_name,
        kcu.column_name,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name
    FROM information_schema.table_constraints AS tc
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND tc.table_schema = 'public'
    ORDER BY tc.table_name;
    """

    result = subprocess.run(
        ["sudo", "-u", "postgres", "psql", "-d", "littleschitt_library", "-t", "-A", "-F", "|", "-c", query],
        capture_output=True,
        text=True
    )

    fks = []
    for line in result.stdout.strip().split('\n'):
        if '|' in line:
            parts = line.split('|')
            if len(parts) == 4:
                fks.append({
                    'table': parts[0],
                    'column': parts[1],
                    'foreign_table': parts[2],
                    'foreign_column': parts[3]
                })

    return fks

def check_orphaned_records(fk):
    """Check for orphaned records for a specific FK."""
    query = f"""
    SELECT COUNT(*) as orphan_count
    FROM {fk['table']} child
    WHERE child.{fk['column']} IS NOT NULL
      AND NOT EXISTS (
        SELECT 1
        FROM {fk['foreign_table']} parent
        WHERE parent.{fk['foreign_column']} = child.{fk['column']}
      );
    """

    result = subprocess.run(
        ["sudo", "-u", "postgres", "psql", "-d", "littleschitt_library", "-t", "-A", "-c", query],
        capture_output=True,
        text=True
    )

    try:
        count = int(result.stdout.strip())
        return count
    except (ValueError, AttributeError):
        return None

def generate_cleanup_sql(orphans):
    """Generate SQL to clean up orphaned records."""
    sql = []
    sql.append("-- Orphaned Records Cleanup Script")
    sql.append("-- Generated automatically - REVIEW BEFORE EXECUTING")
    sql.append("--")
    sql.append("-- These records have foreign keys pointing to non-existent parents")
    sql.append("")
    sql.append("BEGIN;")
    sql.append("")

    for orphan in orphans:
        fk = orphan['fk']
        count = orphan['count']

        sql.append(f"-- Table: {fk['table']} → {fk['foreign_table']}")
        sql.append(f"-- Orphaned records: {count}")
        sql.append("")

        # Option 1: Delete orphans
        sql.append("-- Option 1: Delete orphaned records")
        sql.append("/*")
        sql.append(f"DELETE FROM {fk['table']}")
        sql.append(f"WHERE {fk['column']} IS NOT NULL")
        sql.append("  AND NOT EXISTS (")
        sql.append(f"    SELECT 1 FROM {fk['foreign_table']}")
        sql.append(f"    WHERE {fk['foreign_column']} = {fk['table']}.{fk['column']}")
        sql.append("  );")
        sql.append("*/")
        sql.append("")

        # Option 2: Set to NULL (if allowed)
        sql.append("-- Option 2: Set FK to NULL (if column is nullable)")
        sql.append("/*")
        sql.append(f"UPDATE {fk['table']}")
        sql.append(f"SET {fk['column']} = NULL")
        sql.append(f"WHERE {fk['column']} IS NOT NULL")
        sql.append("  AND NOT EXISTS (")
        sql.append(f"    SELECT 1 FROM {fk['foreign_table']}")
        sql.append(f"    WHERE {fk['foreign_column']} = {fk['table']}.{fk['column']}")
        sql.append("  );")
        sql.append("*/")
        sql.append("")

    sql.append("COMMIT;")
    sql.append("")
    sql.append("-- NOTE: Uncomment the appropriate option after review")

    return "\n".join(sql)

def main():
    print("🔍 Checking for orphaned records...")
    print()

    fks = get_foreign_keys()
    print(f"   Found {len(fks)} foreign key relationships")
    print()

    orphans_found = []
    total_orphans = 0

    for i, fk in enumerate(fks, 1):
        print(f"\r   Checking {i}/{len(fks)}: {fk['table']}.{fk['column']}...", end='', flush=True)

        count = check_orphaned_records(fk)

        if count and count > 0:
            orphans_found.append({'fk': fk, 'count': count})
            total_orphans += count

    print()  # New line after progress
    print()
    print("✅ Scan Complete!")
    print(f"   Tables with orphans: {len(orphans_found)}")
    print(f"   Total orphaned records: {total_orphans}")
    print()

    # Generate report
    report = []
    report.append("# Orphaned Records Report")
    report.append("")
    report.append("**Database**: littleschitt_library")
    report.append("")

    report.append("## Summary")
    report.append("")
    report.append(f"- **Foreign Keys Checked**: {len(fks)}")
    report.append(f"- **Tables with Orphans**: {len(orphans_found)}")
    report.append(f"- **Total Orphaned Records**: {total_orphans}")
    report.append("")

    if orphans_found:
        report.append("## Orphaned Records by Table")
        report.append("")
        report.append("| Table | Column | References | Orphan Count |")
        report.append("|-------|--------|------------|--------------|")

        for orphan in sorted(orphans_found, key=lambda x: x['count'], reverse=True):
            fk = orphan['fk']
            report.append(f"| `{fk['table']}` | `{fk['column']}` | `{fk['foreign_table']}.{fk['foreign_column']}` | **{orphan['count']}** |")

        report.append("")

        report.append("## Recommendations")
        report.append("")
        report.append("### High Priority")
        report.append("")
        report.append("1. **Review orphaned records** - Determine if they should be deleted or migrated")
        report.append("2. **Backup database** before running cleanup")
        report.append("3. **Test cleanup on staging** environment first")
        report.append("")

        report.append("### Cleanup Options")
        report.append("")
        report.append("**Option 1: Delete orphans** (if data is invalid)")
        report.append("**Option 2: Set FK to NULL** (if column is nullable and data should be preserved)")
        report.append("**Option 3: Migrate to new parent** (if you know the correct parent)")
        report.append("")

        report.append("## Cleanup SQL")
        report.append("")
        report.append("See `migrations/cleanup_orphaned_records.sql` for generated cleanup script.")
        report.append("")

    else:
        report.append("✅ **No orphaned records found!** Database referential integrity is intact.")
        report.append("")

    # Save report
    from pathlib import Path
    Path("docs").mkdir(exist_ok=True)
    report_file = Path("docs/orphaned_records_report.md")
    report_file.write_text("\n".join(report))
    print(f"📄 Report saved: {report_file}")

    # Generate cleanup SQL if needed
    if orphans_found:
        sql = generate_cleanup_sql(orphans_found)
        sql_file = Path("migrations/cleanup_orphaned_records.sql")
        sql_file.write_text(sql)
        print(f"📄 Cleanup SQL: {sql_file}")

if __name__ == "__main__":
    main()
