#!/usr/bin/env python3
"""Find frequently queried columns without indexes"""
import subprocess
from pathlib import Path

# Common WHERE clause columns that should be indexed
common_filters = ['status', 'email', 'name', 'type', 'is_active', 'due_date', 'created_at']

# Get columns
result = subprocess.run(
    ["sudo", "-u", "postgres", "psql", "-d", "littleschitt_library", "-t", "-A", "-F", "|", "-c",
     "SELECT table_name, column_name FROM information_schema.columns WHERE table_schema='public';"],
    capture_output=True, text=True
)

# Get indexed columns
idx_result = subprocess.run(
    ["sudo", "-u", "postgres", "psql", "-d", "littleschitt_library", "-t", "-A", "-F", "|", "-c",
     "SELECT t.relname, a.attname FROM pg_class t JOIN pg_index ix ON t.oid = ix.indrelid JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(ix.indkey) WHERE t.relkind = 'r';"],
    capture_output=True, text=True
)

indexed = set()
for line in idx_result.stdout.strip().split('\n'):
    if '|' in line:
        parts = line.split('|')
        if len(parts) == 2:
            indexed.add((parts[0], parts[1]))

missing = []
for line in result.stdout.strip().split('\n'):
    if '|' in line:
        parts = line.split('|')
        if len(parts) == 2:
            table, col = parts
            if any(f in col.lower() for f in common_filters):
                if (table, col) not in indexed:
                    missing.append({'table': table, 'column': col})

print(f"✅ Found {len(missing)} missing indexes on common query columns")

report = [
    "# Missing Non-FK Indexes Report",
    "",
    f"**Missing Indexes**: {len(missing)}",
    "",
    "## Recommended Indexes",
    "",
    "```sql"
]

for item in missing[:30]:
    report.append(f"CREATE INDEX IF NOT EXISTS idx_{item['table']}_{item['column']} ON {item['table']}({item['column']});")

report.append("```")

Path("docs").mkdir(exist_ok=True)
Path("docs/missing_non_fk_indexes.md").write_text("\n".join(report))
print("📄 Report: docs/missing_non_fk_indexes.md")
