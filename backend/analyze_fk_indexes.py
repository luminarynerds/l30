#!/usr/bin/env python3
"""
Analyze Foreign Key Indexes in LSC
Identifies ForeignKey columns without corresponding database indexes
"""

import os
import re
from datetime import datetime
from pathlib import Path
from collections import defaultdict

# Track results
fk_without_index = []
fk_with_index = []
analysis_report = {
    "total_fks": 0,
    "missing_indexes": 0,
    "has_indexes": 0,
    "by_table": defaultdict(list)
}

def extract_table_name(model_content):
    """Extract __tablename__ from model class"""
    match = re.search(r'__tablename__\s*=\s*["\']([^"\']+)["\']', model_content)
    return match.group(1) if match else None

def extract_fks(model_content, table_name):
    """Extract ForeignKey column declarations"""
    fks = []

    # Pattern: column_name = Column(..., ForeignKey(...))
    fk_pattern = r'(\w+)\s*=\s*(?:mapped_column|Column)\s*\([^)]*ForeignKey\s*\(\s*["\']([^"\']+)["\']'

    for match in re.finditer(fk_pattern, model_content, re.MULTILINE):
        column_name = match.group(1)
        referenced_table = match.group(2).split('.')[0]  # Extract table name from "table.column"
        fks.append({
            "column": column_name,
            "references": referenced_table,
            "table": table_name
        })

    return fks

def has_index_declaration(model_content, column_name, table_name):
    """Check if model has Index() declaration for this column"""
    # Check for Index() in model
    index_patterns = [
        rf'Index\s*\([^)]*["\'].*{column_name}.*["\']',
        rf'__table_args__.*Index.*{column_name}',
        rf'{column_name}.*index\s*=\s*True',  # Column(index=True)
    ]

    for pattern in index_patterns:
        if re.search(pattern, model_content, re.IGNORECASE):
            return True

    return False

def check_sql_index(column_name, table_name, sql_content):
    """Check if index exists in SQL schema file"""
    # Pattern: CREATE INDEX idx_table_column ON table(column)
    index_patterns = [
        rf'CREATE\s+INDEX\s+\w*{table_name}\w*{column_name}',
        rf'CREATE\s+INDEX\s+idx_{table_name}_{column_name}',
        rf'CREATE\s+INDEX\s+\w+\s+ON\s+{table_name}\s*\(\s*{column_name}',
    ]

    for pattern in index_patterns:
        if re.search(pattern, sql_content, re.IGNORECASE):
            return True

    return False

def analyze_models():
    """Main analysis function"""
    models_dir = Path("app/models")
    sql_schema_file = Path("essential_tables_v2.sql")

    # Load SQL schema
    sql_content = ""
    if sql_schema_file.exists():
        sql_content = sql_schema_file.read_text()

    # Scan all model files
    for model_file in models_dir.rglob("*.py"):
        if model_file.name == "__init__.py":
            continue

        try:
            model_content = model_file.read_text()
            table_name = extract_table_name(model_content)

            if not table_name:
                continue

            # Extract foreign keys
            fks = extract_fks(model_content, table_name)
            analysis_report["total_fks"] += len(fks)

            for fk in fks:
                column = fk["column"]

                # Check if index exists
                has_model_index = has_index_declaration(model_content, column, table_name)
                has_sql_index = check_sql_index(column, table_name, sql_content)

                fk_info = {
                    "table": table_name,
                    "column": column,
                    "references": fk["references"],
                    "model_file": str(model_file),
                    "has_model_index": has_model_index,
                    "has_sql_index": has_sql_index
                }

                if has_model_index or has_sql_index:
                    fk_with_index.append(fk_info)
                    analysis_report["has_indexes"] += 1
                else:
                    fk_without_index.append(fk_info)
                    analysis_report["missing_indexes"] += 1
                    analysis_report["by_table"][table_name].append(fk_info)

        except Exception as e:
            print(f"Error processing {model_file}: {e}")

def generate_report():
    """Generate markdown report"""
    report = []
    report.append("# LSC Foreign Key Index Analysis Report")
    report.append("")
    report.append(f"**Generated**: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    report.append("")

    # Summary
    report.append("## Summary")
    report.append("")
    report.append(f"- **Total Foreign Keys Found**: {analysis_report['total_fks']}")
    report.append(f"- **Foreign Keys WITH Indexes**: {analysis_report['has_indexes']} ({analysis_report['has_indexes']/max(analysis_report['total_fks'],1)*100:.1f}%)")
    report.append(f"- **Foreign Keys WITHOUT Indexes**: {analysis_report['missing_indexes']} ({analysis_report['missing_indexes']/max(analysis_report['total_fks'],1)*100:.1f}%)")
    report.append("")

    # High Priority Tables
    report.append("## High Priority - Missing Indexes by Table")
    report.append("")

    # Sort by number of missing indexes
    sorted_tables = sorted(analysis_report["by_table"].items(),
                          key=lambda x: len(x[1]),
                          reverse=True)

    for table_name, fks in sorted_tables[:20]:  # Top 20
        report.append(f"### Table: `{table_name}` ({len(fks)} missing indexes)")
        report.append("")
        for fk in fks:
            report.append(f"- **Column**: `{fk['column']}` → References: `{fk['references']}`")
            report.append(f"  - Model: `{fk['model_file']}`")
            report.append(f"  - **Recommended SQL**:")
            report.append(f"    ```sql")
            report.append(f"    CREATE INDEX idx_{table_name}_{fk['column']} ON {table_name}({fk['column']});")
            report.append(f"    ```")
        report.append("")

    # Complete List
    report.append("## Complete List - All Missing Indexes")
    report.append("")
    report.append("| Table | Column | References | Model File | Recommended Index |")
    report.append("|-------|--------|------------|------------|-------------------|")

    for fk in sorted(fk_without_index, key=lambda x: (x['table'], x['column'])):
        idx_name = f"idx_{fk['table']}_{fk['column']}"
        report.append(f"| `{fk['table']}` | `{fk['column']}` | `{fk['references']}` | {fk['model_file']} | `{idx_name}` |")

    report.append("")

    # SQL Script - Deduplicated
    report.append("## SQL Script - Create All Missing Indexes (Deduplicated)")
    report.append("")
    report.append("```sql")
    report.append("-- LSC Missing Foreign Key Indexes")
    report.append(f"-- Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    report.append(f"-- Total foreign keys analyzed: {analysis_report['total_fks']}")
    report.append(f"-- Missing indexes (raw count): {analysis_report['missing_indexes']}")
    report.append("")

    # Deduplicate by (table, column)
    unique_indexes = {}
    for fk in fk_without_index:
        key = (fk['table'], fk['column'])
        if key not in unique_indexes:
            unique_indexes[key] = fk

    report.append(f"-- Unique indexes to create: {len(unique_indexes)}")
    report.append("")

    for (table, column), fk in sorted(unique_indexes.items()):
        idx_name = f"idx_{table}_{column}"
        report.append(f"CREATE INDEX IF NOT EXISTS {idx_name} ON {table}({column}); -- References {fk['references']}")

    report.append("```")
    report.append("")
    report.append(f"**Note**: Total unique indexes to create: **{len(unique_indexes)}**")
    report.append("")

    # Tables with good coverage
    report.append("## Tables with Good Index Coverage")
    report.append("")
    tables_with_indexes = defaultdict(int)
    for fk in fk_with_index:
        tables_with_indexes[fk['table']] += 1

    for table, count in sorted(tables_with_indexes.items(), key=lambda x: x[1], reverse=True)[:10]:
        report.append(f"- `{table}`: {count} foreign keys with indexes")

    report.append("")

    return "\n".join(report)

if __name__ == "__main__":
    print("🔍 Analyzing Foreign Key Indexes in LSC...")
    print()

    analyze_models()

    print(f"✅ Analysis Complete!")
    print(f"   Total FKs: {analysis_report['total_fks']}")
    print(f"   Missing Indexes: {analysis_report['missing_indexes']}")
    print(f"   Has Indexes: {analysis_report['has_indexes']}")
    print()

    # Generate report
    report_content = generate_report()

    # Save to docs
    docs_dir = Path("docs")
    docs_dir.mkdir(exist_ok=True)

    report_file = docs_dir / "missing_fk_indexes.md"
    report_file.write_text(report_content)

    print(f"📄 Report saved to: {report_file}")
    print()
    print("Preview:")
    print("=" * 60)
    print(report_content[:2000])
    print("..." if len(report_content) > 2000 else "")
    print("=" * 60)
