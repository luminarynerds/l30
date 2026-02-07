#!/usr/bin/env python3
"""
Master Orchestrator for LSC Seed Scripts

This script runs all seed scripts in the correct dependency order,
ensuring data is seeded properly for a complete and functional demo.

SEED PHASES (run in order):

Phase 1: CORE DATA
  - seed_test_accounts.py: Create admin, staff, patron accounts
  - seed_branches.py: Create library system, branches, regions, locations
  - seed_comprehensive.py: Create catalog items, events, announcements

Phase 2: LEARNING & EDUCATION (NEW!)
  - seed_learning_journeys.py: Create educational patron profiles
    (Carmen, Amir, Sofia with their journeys)

Phase 3: COLLECTIONS & RESOURCES
  - seed_collections.py: Create resource collections
  - seed_board_members.py: Create board member data
  - seed_reading_lists.py: Create reading lists
  - seed_reading_programs.py: Create reading programs
  - seed_reading_program_data.py: Create reading program registrations and logs
  - seed_databases_new.py: Create database subscriptions

Phase 4: CIRCULATION & OPERATIONS
  - seed_active_checkouts.py: Create realistic checkouts and holds
  - seed_diverse_patrons.py: Create diverse patron scenarios

Phase 5: SPECIALIZED CONTENT
  - seed_cannabis_strains.py: Cannabis education database
  - seed_legal_resources.py: Legal resource collection
  - seed_book_challenges.py: Book challenge workflows

Phase 6: MODERN SERVICES
  - seed_makerspace.py: Equipment and certifications
  - seed_rooms.py: Room reservations
  - seed_homebound.py: Homebound delivery services
  - seed_manga_multilingual.py: Multilingual manga collection

Phase 7: STAFF & EVENTS
  - seed_staff_training.py: Staff training courses
  - seed_featured_books.py: Featured books spotlight
  - seed_author_follows.py: Author relationships

Phase 8: UGC & MODERATION
  - seed_ugc_data.py: Event reviews, content flags, staff responses, reading lists

USAGE:
  python run_all_seeds.py                 # Run all seeds
  python run_all_seeds.py --phase 1       # Run just phase 1
  python run_all_seeds.py --skip learning # Skip a specific seed
  python run_all_seeds.py --dry-run       # Show what would run (no execution)
  python run_all_seeds.py --only comprehensive  # Run single seed
"""
import asyncio
import sys
import subprocess
from pathlib import Path
from typing import List, Optional
from datetime import datetime

# All seed scripts in execution order with their phase
SEEDS = [
    # Phase 1: Core Data
    ("seed_test_accounts", "Phase 1: Core Data - Test Accounts", 1),
    ("seed_branches", "Phase 1: Core Data - Library Branches & Locations", 1),
    ("seed_comprehensive", "Phase 1: Core Data - Comprehensive", 1),

    # Phase 2: Learning & Education (NEW!)
    ("seed_learning_journeys", "Phase 2: Learning - Educational Journeys", 2),

    # Phase 3: Collections & Resources
    ("seed_collections", "Phase 3: Collections - Collections", 3),
    ("seed_board_members", "Phase 3: Collections - Board Members", 3),
    ("seed_reading_lists", "Phase 3: Collections - Reading Lists", 3),
    ("seed_reading_programs", "Phase 3: Collections - Reading Programs", 3),
    ("seed_reading_program_data", "Phase 3: Collections - Reading Program Data", 3),
    ("seed_databases_new", "Phase 3: Collections - Databases", 3),

    # Phase 4: Circulation & Operations
    ("seed_active_checkouts", "Phase 4: Circulation - Active Checkouts", 4),
    ("seed_diverse_patrons", "Phase 4: Circulation - Diverse Patrons", 4),

    # Phase 5: Specialized Content
    ("seed_cannabis_strains", "Phase 5: Specialized - Cannabis Strains", 5),
    ("seed_legal_resources", "Phase 5: Specialized - Legal Resources", 5),
    ("seed_book_challenges", "Phase 5: Specialized - Book Challenges", 5),

    # Phase 6: Modern Services
    ("seed_makerspace", "Phase 6: Modern Services - Makerspace", 6),
    ("seed_rooms", "Phase 6: Modern Services - Rooms", 6),
    ("seed_homebound", "Phase 6: Modern Services - Homebound", 6),
    ("seed_manga_multilingual", "Phase 6: Modern Services - Manga", 6),

    # Phase 7: Staff & Events
    ("seed_staff_training", "Phase 7: Staff - Training", 7),
    ("seed_featured_books", "Phase 7: Staff - Featured Books", 7),
    ("seed_author_follows", "Phase 7: Staff - Author Follows", 7),

    # Phase 8: UGC & Moderation
    ("seed_ugc_data", "Phase 8: UGC - Reviews, Flags, Responses, Reading Lists", 8),
]


def get_seed_script_path(script_name: str) -> Path:
    """Get the full path to a seed script."""
    return Path(__file__).parent / f"{script_name}.py"


def print_header(text: str, char: str = "=") -> None:
    """Print a formatted header."""
    width = 80
    print(f"\n{char * width}")
    print(f"{text:^{width}}")
    print(f"{char * width}\n")


def print_step(step: int, total: int, script_name: str, description: str) -> None:
    """Print a seed step."""
    print(f"[{step:2d}/{total:2d}] {script_name:30s} {description}")


def run_seed_script(script_path: Path, script_name: str) -> bool:
    """Run a single seed script and return success status."""
    if not script_path.exists():
        print(f"  ⚠️  SKIPPED: {script_name} - File not found")
        return False

    try:
        print(f"  ▶ Running {script_name}...")
        result = subprocess.run(
            ["python", str(script_path)],
            capture_output=True,
            text=True,
            timeout=300,  # 5 minute timeout per script
        )

        if result.returncode == 0:
            print(f"  ✓ SUCCESS: {script_name}")
            return True
        else:
            print(f"  ✗ FAILED: {script_name}")
            if result.stderr:
                print(f"     Error: {result.stderr[:200]}")
            return False

    except subprocess.TimeoutExpired:
        print(f"  ✗ TIMEOUT: {script_name} (exceeded 5 minutes)")
        return False
    except Exception as e:
        print(f"  ✗ ERROR: {script_name} - {str(e)}")
        return False


def filter_seeds(
    seeds: List,
    phase: Optional[int] = None,
    skip: Optional[str] = None,
    only: Optional[str] = None,
) -> List:
    """Filter seeds based on criteria."""
    filtered = seeds

    if only:
        filtered = [s for s in filtered if only.lower() in s[0].lower()]

    if phase:
        filtered = [s for s in filtered if s[2] == phase]

    if skip:
        filtered = [s for s in filtered if skip.lower() not in s[0].lower()]

    return filtered


def main():
    """Main orchestrator function."""
    print_header("LSC LIBRARY SYSTEM - SEED DATA ORCHESTRATOR")
    print(f"Started: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")

    # Parse arguments
    phase = None
    skip = None
    only = None
    dry_run = False

    for arg in sys.argv[1:]:
        if arg == "--dry-run":
            dry_run = True
        elif arg.startswith("--phase"):
            phase = int(arg.split()[-1]) if " " in arg else int(sys.argv[sys.argv.index(arg) + 1])
        elif arg.startswith("--skip"):
            skip = arg.split()[-1] if " " in arg else sys.argv[sys.argv.index(arg) + 1]
        elif arg.startswith("--only"):
            only = arg.split()[-1] if " " in arg else sys.argv[sys.argv.index(arg) + 1]

    # Filter seeds
    seeds_to_run = filter_seeds(SEEDS, phase=phase, skip=skip, only=only)

    if not seeds_to_run:
        print("❌ No seeds to run based on filters")
        return 1

    # Show plan
    print(f"PLAN:")
    print(f"  Total seeds: {len(SEEDS)}")
    print(f"  Seeds to run: {len(seeds_to_run)}")
    if phase:
        print(f"  Filter: Phase {phase} only")
    if skip:
        print(f"  Skip: {skip}")
    if only:
        print(f"  Only: {only}")
    if dry_run:
        print(f"  Mode: DRY RUN (no execution)")
    print()

    print("SEEDS TO RUN:")
    print("-" * 80)
    for i, (script_name, description, phase_num) in enumerate(seeds_to_run, 1):
        print_step(i, len(seeds_to_run), script_name, description)
    print()

    if dry_run:
        print("✓ Dry run complete - no changes made\n")
        return 0

    # Run seeds
    print_header("RUNNING SEEDS", char="─")

    successful = 0
    failed = 0
    skipped = 0

    for i, (script_name, description, _) in enumerate(seeds_to_run, 1):
        print(f"\n[{i}/{len(seeds_to_run)}] {description}")
        script_path = get_seed_script_path(script_name)

        if run_seed_script(script_path, script_name):
            successful += 1
        else:
            if script_path.exists():
                failed += 1
            else:
                skipped += 1

    # Summary
    print_header("SEED ORCHESTRATOR COMPLETE", char="═")
    print(f"Summary:")
    print(f"  ✓ Successful: {successful}")
    print(f"  ✗ Failed:    {failed}")
    print(f"  ⚠ Skipped:   {skipped}")
    print(f"  Total:       {successful + failed + skipped}\n")

    if failed > 0:
        print("⚠️  Some seeds failed. Check errors above.\n")
        return 1
    else:
        print("✓ All seeds completed successfully!\n")
        print("NEXT STEPS:")
        print("-" * 80)
        print("1. Verify seeded data:")
        print("   python debug_seeded_data.py")
        print()
        print("2. Explore learning journeys:")
        print("   python debug_seeded_data.py --learn")
        print()
        print("3. View in API:")
        print("   curl http://localhost:8000/api/v1/catalog/items")
        print()
        print("4. View in frontend:")
        print("   http://localhost:3000/catalog")
        print()

        return 0


if __name__ == "__main__":
    try:
        exit_code = main()
        sys.exit(exit_code)
    except KeyboardInterrupt:
        print("\n\n⚠️  Interrupted by user\n")
        sys.exit(130)
    except Exception as e:
        print(f"\n❌ Unexpected error: {str(e)}\n")
        import traceback
        traceback.print_exc()
        sys.exit(1)
