#!/usr/bin/env python3
"""Find database columns never referenced in code"""
import subprocess, re
from pathlib import Path

# Get all columns
result = subprocess.run(
    ["sudo", "-u", "postgres", "psql", "-d", "littleschitt_library", "-t", "-A", "-F", "|", "-c",
     "SELECT table_name, column_name FROM information_schema.columns WHERE table_schema='public' ORDER BY table_name, column_name;"],
    capture_output=True, text=True
)

columns = {}
for line in result.stdout.strip().split('\n'):
    if '|' in line:
        parts = line.split('|')
        if len(parts) == 2:
            table, col = parts
            if table not in columns:
                columns[table] = []
            columns[table].append(col)

print(f"📊 Found {sum(len(v) for v in columns.values())} columns across {len(columns)} tables")

# Search code for references
unused = []
backend = Path("app")

for table, cols in columns.items():
    for col in cols:
        if col in ['id', 'created_at', 'updated_at']:  # Skip common
            continue
        
        # Search for column name
        result = subprocess.run(
            ["grep", "-r", "-l", col, str(backend), "--include=*.py"],
            capture_output=True, text=True
        )
        
        if not result.stdout.strip():
            unused.append({'table': table, 'column': col})

print(f"✅ Found {len(unused)} potentially unused columns")

# Generate report
report = [
    "# Unused Columns Report",
    "",
    f"**Potentially Unused Columns**: {len(unused)}",
    "",
    "## Columns",
    "",
    "| Table | Column | Recommendation |",
    "|-------|--------|----------------|"
]

for item in unused[:50]:
    report.append(f"| `{item['table']}` | `{item['column']}` | Review for removal |")

Path("docs").mkdir(exist_ok=True)
Path("docs/unused_columns_report.md").write_text("\n".join(report))
print("📄 Report: docs/unused_columns_report.md")
