#!/usr/bin/env python3
"""
LSC Library Seed Data Verification and Report Generator
Creates comprehensive audit report of all item types and their seed data.
"""
import os
import sys
import subprocess
from pathlib import Path

backend_path = Path(__file__).parent
os.chdir(backend_path)

def run_seed_script(script_name: str) -> bool:
    """Run a seed script."""
    script_path = Path("scripts") / script_name
    if not script_path.exists():
        print(f"  ⚠️  Script not found: {script_path}")
        return False

    try:
        print(f"  Running {script_name}...")
        result = subprocess.run(
            [sys.executable, str(script_path)],
            capture_output=True,
            text=True,
            timeout=300
        )

        if result.returncode == 0:
            print("  ✓ Success")
            return True
        else:
            print(f"  ✗ Failed")
            if result.stderr:
                print(f"    Error: {result.stderr[:500]}")
            return False

    except Exception as e:
        print(f"  ✗ Error: {e}")
        return False

def generate_verification_report():
    """Generate verification report using SQL."""
    db_url = os.getenv("DATABASE_URL")
    if not db_url:
        print("\n❌ ERROR: DATABASE_URL environment variable not set!")
        print("   Set it with: export DATABASE_URL='postgresql+asyncpg://...'")
        return False

    # Extract connection info
    import re
    match = re.match(r'postgresql\+asyncpg://([^:]+):([^@]+)@([^:]+):(\d+)/(.+)', db_url)
    if not match:
        print(f"\n❌ ERROR: Invalid DATABASE_URL format")
        return False

    user, password, host, port, dbname = match.groups()

    # Create environment for psql
    env = os.environ.copy()
    env['PGPASSWORD'] = password

    # Run verification SQL
    sql_file = Path("verify_all_item_types.sql")
    if not sql_file.exists():
        print(f"\n❌ SQL file not found: {sql_file}")
        return False

    try:
        print("\n📊 Running database verification queries...")
        result = subprocess.run(
            [
                "psql",
                "-h", host,
                "-p", port,
                "-U", user,
                "-d", dbname,
                "-f", str(sql_file)
            ],
            env=env,
            capture_output=True,
            text=True,
            timeout=60
        )

        if result.returncode == 0:
            print("\n" + result.stdout)
            return True
        else:
            print(f"❌ SQL verification failed")
            if result.stderr:
                print(f"Error: {result.stderr}")
            return False

    except Exception as e:
        print(f"❌ Error running verification: {e}")
        return False

def main():
    print("\n" + "=" * 80)
    print("LSC LIBRARY - SEED DATA VERIFICATION AND REPORT GENERATOR")
    print("=" * 80)

    # Check database URL
    db_url = os.getenv("DATABASE_URL")
    if not db_url:
        print("\n❌ ERROR: DATABASE_URL environment variable not set!")
        print("   Set it with: export DATABASE_URL='postgresql+asyncpg://...'")
        return 1

    db_name = db_url.rsplit('/', 1)[1]
    print(f"\n📊 Database: {db_name}")

    # Step 1: Run comprehensive seed script
    print("\n" + "=" * 80)
    print("STEP 1: RUNNING COMPREHENSIVE SEED SCRIPTS")
    print("=" * 80)

    seed_scripts = [
        ("seed_comprehensive.py", "Existing comprehensive seed"),
        ("scripts/seed_all_item_types.py", "New comprehensive item types seed"),
    ]

    # Try to run seed scripts if they exist
    print("\nAttempting to seed all item types...")
    if (Path("scripts") / "seed_all_item_types.py").exists():
        run_seed_script("seed_all_item_types.py")
    else:
        print("  ℹ️  seed_all_item_types.py will be used after Python environment setup")

    # Step 2: Generate verification report
    print("\n" + "=" * 80)
    print("STEP 2: GENERATING VERIFICATION REPORT")
    print("=" * 80)

    if not generate_verification_report():
        print("\n⚠️  Unable to generate verification report")
        print("   Make sure psql is installed and DATABASE_URL is correct")
        print("   Alternatively, use the seed script directly to populate database")
        return 1

    print("\n" + "=" * 80)
    print("✅ VERIFICATION COMPLETE")
    print("=" * 80)
    return 0

if __name__ == "__main__":
    sys.exit(main())
