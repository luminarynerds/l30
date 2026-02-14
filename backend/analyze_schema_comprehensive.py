#!/usr/bin/env python3
"""
Comprehensive schema analysis - identify all missing tables and columns
"""
import os
import sys
import re
import importlib.util
from pathlib import Path
from typing import Dict, Set, List, Tuple

# Get all model files
models_dir = Path("/opt/lsc/backend/app/models")
existing_tables = set()
defined_tables = {}  # tablename -> (file, class_name)
table_columns = {}   # tablename -> {column_name: column_type}

# Step 1: Scan all model files to find __tablename__ declarations
print("=" * 80)
print("SCANNING MODEL FILES FOR TABLE DEFINITIONS")
print("=" * 80)

for model_file in sorted(models_dir.rglob("*.py")):
    if model_file.name.startswith("__"):
        continue

    try:
        with open(model_file, "r") as f:
            content = f.read()

            # Find all __tablename__ = "..." declarations
            tablename_matches = re.findall(r'__tablename__\s*=\s*["\']([^"\']+)["\']', content)
            for tablename in tablename_matches:
                rel_path = model_file.relative_to("/opt/lsc/backend")
                defined_tables[tablename] = (str(rel_path), None)

                # Extract column names from Column(...) declarations
                columns = {}
                col_matches = re.findall(r'(\w+)\s*=\s*Column\([^)]*\)', content, re.MULTILINE)
                for col_name in col_matches:
                    columns[col_name] = "unknown"

                table_columns[tablename] = columns
                print(f"  {tablename:40} (from {rel_path})")

    except Exception as e:
        pass

print(f"\nFound {len(defined_tables)} tables defined in models")

# Step 2: Check which tables exist in the database
print("\n" + "=" * 80)
print("CHECKING DATABASE FOR EXISTING TABLES")
print("=" * 80)

import subprocess
env = os.environ.copy()
env['PGPASSWORD'] = 'MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n'

result = subprocess.run(
    ['psql', '-h', '127.0.0.1', '-p', '5434', '-U', 'lsc', '-d', 'lsc_library',
     '-c', r"SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;"],
    env=env,
    capture_output=True,
    text=True
)

if result.returncode == 0:
    for line in result.stdout.split('\n'):
        line = line.strip()
        if line and line not in ['tablename', '---', '(', 'rows)']:
            existing_tables.add(line)

print(f"Found {len(existing_tables)} tables in database:")
for table in sorted(existing_tables):
    print(f"  {table}")

# Step 3: Find missing tables
print("\n" + "=" * 80)
print("MISSING TABLES (in models but not in database)")
print("=" * 80)

missing_tables = set(defined_tables.keys()) - existing_tables
if missing_tables:
    for table in sorted(missing_tables):
        file_path, _ = defined_tables[table]
        print(f"  {table:40} (defined in {file_path})")
else:
    print("  None! All model tables exist.")

# Step 4: Check for extra tables in database
print("\n" + "=" * 80)
print("EXTRA TABLES (in database but not in models)")
print("=" * 80)

extra_tables = existing_tables - set(defined_tables.keys())
extra_tables.discard('alembic_version')  # Alembic system table
if extra_tables:
    for table in sorted(extra_tables):
        print(f"  {table}")
else:
    print("  None!")

# Step 5: Check for missing columns in existing tables
print("\n" + "=" * 80)
print("CHECKING FOR MISSING COLUMNS IN EXISTING TABLES")
print("=" * 80)

for table in sorted(existing_tables & set(defined_tables.keys())):
    result = subprocess.run(
        ['psql', '-h', '127.0.0.1', '-p', '5434', '-U', 'lsc', '-d', 'lsc_library',
         '-c', f"SELECT column_name FROM information_schema.columns WHERE table_name = '{table}' ORDER BY column_name;"],
        env=env,
        capture_output=True,
        text=True
    )

    if result.returncode == 0:
        db_columns = set()
        for line in result.stdout.split('\n'):
            line = line.strip()
            if line and line not in ['column_name', '---', '(', 'rows)']:
                db_columns.add(line)

        # Get expected columns from model
        expected = set(table_columns.get(table, {}).keys())

        # Common auto columns
        common = {'id', 'created_at', 'updated_at', 'deleted_at'}
        expected.update(common)

        missing = expected - db_columns
        if missing:
            print(f"\n  {table}:")
            for col in sorted(missing):
                print(f"    - {col}")

print("\n" + "=" * 80)
print("SUMMARY")
print("=" * 80)
print(f"Total models defined:   {len(defined_tables)}")
print(f"Total database tables:  {len(existing_tables)}")
print(f"Missing tables:         {len(missing_tables)}")
print(f"Extra tables:           {len(extra_tables)}")
