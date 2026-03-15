#!/usr/bin/env python3
"""
Table Bloat and Dead Tuples Analyzer
Identifies tables needing VACUUM/REINDEX
"""

import subprocess
from pathlib import Path

def analyze_bloat():
    """Analyze table bloat."""
    query = """
    SELECT
        schemaname,
        relname AS table_name,
        n_live_tup AS live_tuples,
        n_dead_tup AS dead_tuples,
        ROUND(100.0 * n_dead_tup / NULLIF(n_live_tup + n_dead_tup, 0), 2) AS dead_tuple_pct,
        last_vacuum,
        last_autovacuum,
        last_analyze,
        last_autoanalyze
    FROM pg_stat_user_tables
    WHERE schemaname = 'public'
    ORDER BY n_dead_tup DESC;
    """

    result = subprocess.run(
        ["sudo", "-u", "postgres", "psql", "-d", "littleschitt_library", "-c", query],
        capture_output=True,
        text=True
    )

    return result.stdout

def analyze_table_sizes():
    """Get table sizes."""
    query = """
    SELECT
        schemaname,
        tablename,
        pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS total_size,
        pg_size_pretty(pg_relation_size(schemaname||'.'||tablename)) AS table_size,
        pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename) -
                       pg_relation_size(schemaname||'.'||tablename)) AS index_size
    FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
    LIMIT 30;
    """

    result = subprocess.run(
        ["sudo", "-u", "postgres", "psql", "-d", "littleschitt_library", "-c", query],
        capture_output=True,
        text=True
    )

    return result.stdout

def generate_vacuum_script():
    """Generate maintenance SQL."""
    query = """
    SELECT
        'VACUUM ANALYZE ' || schemaname || '.' || relname || ';' AS sql_command,
        n_dead_tup,
        relname
    FROM pg_stat_user_tables
    WHERE schemaname = 'public'
      AND (n_dead_tup > 1000 OR
           100.0 * n_dead_tup / NULLIF(n_live_tup + n_dead_tup, 0) > 10)
    ORDER BY n_dead_tup DESC;
    """

    result = subprocess.run(
        ["sudo", "-u", "postgres", "psql", "-d", "littleschitt_library", "-t", "-A", "-c", query],
        capture_output=True,
        text=True
    )

    sql_commands = []
    tables_needing_vacuum = []

    for line in result.stdout.strip().split('\n'):
        if '|' in line:
            parts = line.split('|')
            if len(parts) >= 3:
                sql_commands.append(parts[0])
                tables_needing_vacuum.append({
                    'table': parts[2],
                    'dead_tuples': int(parts[1]) if parts[1].isdigit() else 0
                })

    return sql_commands, tables_needing_vacuum

def main():
    print("🔍 Analyzing table bloat and dead tuples...")
    print()

    # Get bloat info
    bloat_output = analyze_bloat()

    # Get table sizes
    sizes_output = analyze_table_sizes()

    # Generate vacuum script
    vacuum_commands, tables_needing_vacuum = generate_vacuum_script()

    print(f"✅ Analysis Complete!")
    print(f"   Tables needing VACUUM: {len(tables_needing_vacuum)}")
    print()

    # Generate report
    report = []
    report.append("# Table Bloat and Dead Tuples Analysis")
    report.append("")
    report.append("**Database**: littleschitt_library")
    report.append("")

    report.append("## Summary")
    report.append("")
    report.append(f"- **Tables Needing Vacuum**: {len(tables_needing_vacuum)}")
    report.append("")

    if tables_needing_vacuum:
        report.append("## Tables with High Dead Tuple Count")
        report.append("")
        report.append("| Table | Dead Tuples | Recommended Action |")
        report.append("|-------|-------------|-------------------|")

        for table_info in tables_needing_vacuum[:20]:
            dead = table_info['dead_tuples']
            action = "VACUUM ANALYZE" if dead > 1000 else "ANALYZE"
            report.append(f"| `{table_info['table']}` | {dead:,} | {action} |")

        report.append("")

    report.append("## Table Statistics")
    report.append("")
    report.append("```")
    report.append(bloat_output)
    report.append("```")
    report.append("")

    report.append("## Table Sizes (Top 30)")
    report.append("")
    report.append("```")
    report.append(sizes_output)
    report.append("```")
    report.append("")

    report.append("## Recommendations")
    report.append("")
    report.append("### Immediate Actions")
    report.append("")

    if tables_needing_vacuum:
        report.append(f"1. Run VACUUM ANALYZE on {len(tables_needing_vacuum)} tables")
        report.append("2. Schedule regular maintenance (autovacuum should handle this)")
        report.append("3. Monitor dead tuple accumulation")
    else:
        report.append("✅ No immediate action needed - tables are healthy!")

    report.append("")

    report.append("### Maintenance Script")
    report.append("")
    report.append("See `migrations/vacuum_maintenance.sql` for generated VACUUM commands.")
    report.append("")

    # Save report
    Path("docs").mkdir(exist_ok=True)
    report_file = Path("docs/table_bloat_analysis.md")
    report_file.write_text("\n".join(report))
    print(f"📄 Report saved: {report_file}")

    # Save SQL script
    if vacuum_commands:
        sql = []
        sql.append("-- Table Maintenance Script")
        sql.append(f"-- Tables needing vacuum: {len(vacuum_commands)}")
        sql.append("")
        sql.append("-- Run during low-traffic period")
        sql.append("")

        for cmd in vacuum_commands:
            sql.append(cmd)

        sql_file = Path("migrations/vacuum_maintenance.sql")
        sql_file.write_text("\n".join(sql))
        print(f"📄 Vacuum SQL: {sql_file}")

if __name__ == "__main__":
    main()
