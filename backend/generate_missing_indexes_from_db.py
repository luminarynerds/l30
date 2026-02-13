#!/usr/bin/env python3
"""
Generate SQL to add missing foreign key indexes based on ACTUAL database schema.
Connects to PostgreSQL, compares FKs with existing indexes, generates migration.
"""

import subprocess
import re

def get_foreign_keys():
    """Query database for all foreign key constraints."""
    query = """
    SELECT
        tc.table_name,
        kcu.column_name,
        ccu.table_name AS foreign_table_name
    FROM information_schema.table_constraints AS tc
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND tc.table_schema='public'
    ORDER BY tc.table_name, kcu.column_name;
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
            if len(parts) == 3:
                fks.append({
                    'table': parts[0],
                    'column': parts[1],
                    'references': parts[2]
                })

    return fks

def get_existing_indexes():
    """Query database for all existing indexes on columns."""
    query = """
    SELECT
        t.relname AS table_name,
        a.attname AS column_name
    FROM pg_class t
    JOIN pg_index ix ON t.oid = ix.indrelid
    JOIN pg_class i ON i.oid = ix.indexrelid
    JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(ix.indkey)
    WHERE t.relkind = 'r'
      AND t.relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
    ORDER BY t.relname, a.attname;
    """

    result = subprocess.run(
        ["sudo", "-u", "postgres", "psql", "-d", "littleschitt_library", "-t", "-A", "-F", "|", "-c", query],
        capture_output=True,
        text=True
    )

    indexed = set()
    for line in result.stdout.strip().split('\n'):
        if '|' in line:
            parts = line.split('|')
            if len(parts) == 2:
                indexed.add((parts[0], parts[1]))

    return indexed

def generate_migration():
    """Generate SQL migration for missing FK indexes."""
    print("🔍 Analyzing database schema...")

    fks = get_foreign_keys()
    indexed = get_existing_indexes()

    print(f"   Found {len(fks)} foreign keys")
    print(f"   Found {len(indexed)} indexed columns")

    # Find missing indexes
    missing = []
    for fk in fks:
        key = (fk['table'], fk['column'])
        if key not in indexed:
            missing.append(fk)

    print(f"   Missing indexes: {len(missing)}")
    print()

    # Generate SQL
    sql = []
    sql.append("-- LSC Missing Foreign Key Indexes - Database-Driven Generation")
    sql.append(f"-- Generated from actual littleschitt_library schema")
    sql.append(f"-- Total missing FK indexes: {len(missing)}")
    sql.append("--")
    sql.append("-- Safe to run multiple times (uses IF NOT EXISTS)")
    sql.append("")

    # Group by table
    by_table = {}
    for fk in missing:
        table = fk['table']
        if table not in by_table:
            by_table[table] = []
        by_table[table].append(fk)

    # Generate CREATE INDEX statements
    for table in sorted(by_table.keys()):
        fk_list = by_table[table]
        sql.append(f"-- Table: {table} ({len(fk_list)} missing indexes)")

        for fk in fk_list:
            idx_name = f"idx_{table}_{fk['column']}"
            sql_stmt = f"CREATE INDEX IF NOT EXISTS {idx_name} ON {table}({fk['column']});"
            sql.append(sql_stmt)

        sql.append("")

    # Add ANALYZE statements
    sql.append("-- Update table statistics")
    for table in sorted(by_table.keys()):
        sql.append(f"ANALYZE {table};")

    return "\n".join(sql), len(missing), by_table

if __name__ == "__main__":
    migration_sql, count, by_table = generate_migration()

    # Write to file
    output_file = "migrations/add_missing_fk_indexes_from_db.sql"
    with open(output_file, 'w') as f:
        f.write(migration_sql)

    print(f"✅ Migration generated!")
    print(f"   Output: {output_file}")
    print(f"   Total indexes to create: {count}")
    print()
    print("Top 10 tables by missing indexes:")
    sorted_tables = sorted(by_table.items(), key=lambda x: len(x[1]), reverse=True)
    for table, fks in sorted_tables[:10]:
        print(f"   - {table}: {len(fks)} indexes")
    print()
    print("To apply:")
    print(f"   cat {output_file} | sudo -u postgres psql -d littleschitt_library")
