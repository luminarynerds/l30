#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Master seeder: Populate ALL empty tables with realistic library data.
Reads actual DB schema to avoid column/type/constraint mismatches.
Multi-pass: seeds parent tables first, then children.
"""
import asyncio
import sys
import random
import json
import uuid
from pathlib import Path
from datetime import datetime, timedelta, timezone

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import text
from app.core.database import AsyncSessionLocal

random.seed(42)

NOW = datetime.now(timezone.utc)
TODAY = NOW.date()


def rand_ts(days_back=365):
    return (NOW - timedelta(days=random.randint(0, days_back))).strftime("%Y-%m-%d %H:%M:%S+00")


def rand_date(days_back=365):
    return (TODAY - timedelta(days=random.randint(1, days_back))).isoformat()


def rand_future(days_ahead=365):
    return (TODAY + timedelta(days=random.randint(1, days_ahead))).isoformat()


def esc(s, maxlen=None):
    if s is None:
        return "NULL"
    s = str(s)
    if maxlen and len(s) > maxlen:
        s = s[:maxlen]
    return "'" + s.replace("'", "''") + "'"


USER_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]
STAFF_IDS = [2, 3, 6, 7, 8]
PATRON_IDS = [9, 10, 11, 12, 13, 14, 15, 16]
BRANCH_IDS = [1, 2, 3, 5, 6, 7]
CATALOG_IDS = list(range(1, 31))
COPY_IDS = list(range(1, 31))
EVENT_IDS = list(range(1, 21))
PROGRAM_IDS = list(range(1, 21))
ROOM_IDS = list(range(1, 11))

POPULATED_IDS = {
    "users": USER_IDS, "branches": BRANCH_IDS, "catalog_items": CATALOG_IDS,
    "item_copies": COPY_IDS, "events": EVENT_IDS, "programs": PROGRAM_IDS, "rooms": ROOM_IDS,
}

NAMES = ["Alice Chen", "Bob Martinez", "Carol Washington", "David Kim", "Elena Rossi",
         "Frank Johnson", "Grace Okafor", "Hiro Tanaka", "Iris Patel", "James O'Brien"]


async def get_schema(db):
    """Read full schema for empty tables."""
    r = await db.execute(text("""
        WITH tc AS (
            SELECT tablename,
                   (xpath('/row/cnt/text()',
                    query_to_xml(format('SELECT COUNT(*) as cnt FROM %I', tablename), false, true, '')
                   ))[1]::text::bigint as cnt
            FROM pg_tables WHERE schemaname = 'public'
        )
        SELECT tablename FROM tc WHERE cnt = 0 AND tablename != '_bootstrap_marker'
    """))
    empty = [r[0] for r in r.fetchall()]

    cols = {}
    for tbl in empty:
        r = await db.execute(text("""
            SELECT column_name, data_type, is_nullable, column_default, udt_name,
                   character_maximum_length
            FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = :t
            ORDER BY ordinal_position
        """), {"t": tbl})
        cols[tbl] = [dict(zip(["name", "type", "nullable", "default", "udt", "maxlen"], row))
                     for row in r.fetchall()]

    r = await db.execute(text("""
        SELECT t.typname, array_agg(e.enumlabel ORDER BY e.enumsortorder)
        FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid GROUP BY t.typname
    """))
    enums = {r[0]: r[1] for r in r.fetchall()}

    r = await db.execute(text("""
        SELECT tc.table_name, kcu.column_name, ccu.table_name, ccu.column_name
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu
            ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage ccu
            ON tc.constraint_name = ccu.constraint_name AND tc.table_schema = ccu.table_schema
        WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'
    """))
    fks = {}
    for row in r.fetchall():
        fks.setdefault(row[0], {})[row[1]] = (row[2], row[3])

    return empty, cols, enums, fks


# Track which tables we've successfully seeded (for FK resolution)
seeded_tables = set()


def gen_value(col, enums, fks, tbl, idx):
    """Generate appropriate SQL value for a column."""
    name = col["name"]
    dtype = col["type"]
    udt = col["udt"]
    nullable = col["nullable"] == "YES"
    default = col["default"]
    maxlen = col["maxlen"]

    # Auto-increment PK
    if name == "id" and default and "nextval" in str(default):
        return None

    # UUID PK with default
    if name == "id" and "uuid" in str(dtype).lower():
        return esc(str(uuid.uuid4()))

    # FK columns
    if tbl in fks and name in fks[tbl]:
        ref_tbl, ref_col = fks[tbl][name]
        # If column is UUID type, generate UUID regardless of ref table
        if "uuid" in dtype or "uuid" in udt:
            if nullable:
                return "NULL"
            return esc(str(uuid.uuid4()))
        if ref_tbl in POPULATED_IDS:
            ids = POPULATED_IDS[ref_tbl]
            return str(ids[idx % len(ids)])
        if ref_tbl in seeded_tables:
            return str((idx % 3) + 1)
        if nullable:
            return "NULL"
        return str((idx % 3) + 1)

    # Timestamps
    if name in ("created_at", "updated_at", "inserted_at", "modified_at"):
        return f"'{rand_ts()}'"
    if name in ("deleted_at", "archived_at", "resolved_at",
                "expired_at", "closed_at", "cancelled_at"):
        return "NULL" if random.random() > 0.15 else f"'{rand_ts(90)}'"
    if name == "completed_at":
        if nullable:
            return "NULL" if random.random() > 0.15 else f"'{rand_ts(90)}'"
        return f"'{rand_ts(90)}'"
    if name.endswith("_at") and ("timestamp" in dtype or "date" in dtype):
        if nullable and random.random() > 0.7:
            return "NULL"
        return f"'{rand_ts()}'"

    # Dates
    if name.endswith("_date") or name == "date":
        return f"'{rand_date()}'"
    if name in ("start_date", "effective_date", "hire_date"):
        return f"'{rand_date(180)}'"
    if name in ("end_date", "expiry_date", "due_date", "expiration_date"):
        return f"'{rand_future(180)}'"

    # Booleans
    if "bool" in dtype:
        if name in ("is_active", "active", "enabled", "is_enabled", "is_published", "visible"):
            return "true"
        if name in ("is_deleted", "is_archived", "is_blocked", "is_suspended"):
            return "false"
        return random.choice(["true", "false"])

    # JSON columns — check BEFORE name patterns
    if "json" in dtype or udt in ("json", "jsonb"):
        if udt == "json" or dtype == "json":
            return "cast('{}' as json)"
        return "cast('{}' as jsonb)"

    # Enum columns (USER-DEFINED type)
    if dtype == "USER-DEFINED" and udt in enums:
        vals = enums[udt]
        return esc(vals[idx % len(vals)])

    # ARRAY columns
    if dtype == "ARRAY":
        # udt for arrays is typically _typename (e.g. _varchar, _int4, _text)
        if udt and udt.lstrip("_") in enums:
            ev = enums[udt.lstrip("_")][0]
            return f"ARRAY['{ev}']::{udt.lstrip('_')}[]"
        if udt and ("varchar" in udt or "text" in udt):
            return "ARRAY['sample']::text[]"
        if udt and "int" in udt:
            return "ARRAY[1]::integer[]"
        if nullable:
            return "NULL"
        return "'{}'::text[]"

    # Common name patterns — respect maxlen
    ml = maxlen or 200  # safe default

    if name in ("name", "title", "label"):
        v = f"Sample {tbl.replace('_', ' ').title()} {idx + 1}"
        return esc(v, ml)
    if name == "slug":
        return esc(f"{tbl.replace('_', '-')}-{idx + 1}", ml)
    if name in ("description", "notes", "details", "body", "content", "text",
                "summary", "message", "comment", "reason", "feedback"):
        return esc(f"Sample {name} for {tbl.replace('_', ' ')} #{idx + 1}", ml if ml > 50 else None)
    if "email" in name and ("char" in dtype or "text" in dtype or "varchar" in udt):
        return esc(f"user{idx + 1}@example.com", ml)
    if name in ("status",):
        if udt in enums:
            return esc(enums[udt][0])
        return esc("active", ml)
    if name in ("type", "category", "kind", "role", "mode", "source", "method", "format"):
        if udt in enums:
            return esc(enums[udt][0])
        return esc("general", ml)
    if name in ("priority", "severity", "level", "tier"):
        if udt in enums:
            return esc(enums[udt][0])
        if "int" in dtype:
            return "3"
        return esc("medium", ml)
    if name in ("url", "link", "website", "image_url", "file_url", "attachment_url"):
        return esc(f"https://example.com/{tbl}/{idx + 1}", ml)
    if name in ("phone", "phone_number"):
        return esc(f"555-01{idx:02d}", ml)
    if name in ("address", "street", "location"):
        return esc(f"{100 + idx} Main St", ml)
    if name in ("city",):
        return esc("L30", ml)
    if name in ("state", "province"):
        return esc("ON", ml)
    if name in ("zip", "zip_code", "postal_code"):
        return esc("L0S 1A0", ml)
    if name in ("country",):
        return esc("CA", ml)
    if name == "ip_address" or name == "ip":
        return esc(f"192.168.1.{idx + 1}", ml)
    if name in ("version",):
        if "int" in dtype:
            return "1"
        return esc("1.0", ml)
    if name in ("icon", "icon_name"):
        return esc("book", ml)
    if name in ("color",):
        return esc("blue", ml)
    if name in ("barcode",):
        return esc(f"LSC{10000 + idx}", ml)
    if name in ("latitude", "lat"):
        return "44.7531"
    if name in ("longitude", "lng", "lon"):
        return "-79.4660"
    if name in ("order", "position", "sort_order", "display_order", "sequence", "ordinal"):
        return str(idx + 1)
    if name in ("intensity", "strength", "potency"):
        return str(random.randint(1, 10))
    if name in ("review_type",):
        return esc("general", ml)

    # Numeric patterns
    if "int" in dtype:
        if any(p in name for p in ["user_id", "patron_id", "member_id", "borrower_id"]):
            return str(PATRON_IDS[idx % len(PATRON_IDS)])
        if any(p in name for p in ["staff_id", "admin_id", "performed_by", "assigned_to",
                                    "created_by", "updated_by", "approved_by", "reviewer_id",
                                    "manager_id", "supervisor_id", "librarian_id"]):
            return str(STAFF_IDS[idx % len(STAFF_IDS)])
        if "branch_id" in name:
            return str(BRANCH_IDS[idx % len(BRANCH_IDS)])
        if any(p in name for p in ["catalog_item_id", "book_id", "item_id", "work_id"]):
            return str(CATALOG_IDS[idx % len(CATALOG_IDS)])
        if "copy_id" in name:
            return str(COPY_IDS[idx % len(COPY_IDS)])
        if "event_id" in name:
            return str(EVENT_IDS[idx % len(EVENT_IDS)])
        if "program_id" in name:
            return str(PROGRAM_IDS[idx % len(PROGRAM_IDS)])
        if "room_id" in name:
            return str(ROOM_IDS[idx % len(ROOM_IDS)])
        if any(p in name for p in ["count", "total", "quantity", "amount", "number"]):
            return str(random.randint(1, 50))
        if any(p in name for p in ["score", "rating", "points", "xp"]):
            if "rating" in name:
                return str(random.randint(1, 5))
            return str(random.randint(1, 100))
        if name in ("year",):
            return "2025"
        if name in ("month",):
            return str(random.randint(1, 12))
        if name in ("day",):
            return str(random.randint(1, 28))
        if name in ("duration", "duration_minutes", "minutes"):
            return str(random.choice([15, 30, 45, 60, 90, 120]))
        return str(random.randint(1, 10))

    if "double" in dtype or "float" in dtype or "numeric" in dtype or "decimal" in dtype or "real" in dtype:
        if any(p in name for p in ["cost", "price", "fee", "rate", "budget", "balance", "amount", "total", "score"]):
            return f"{random.uniform(5, 99):.2f}"
        if "percent" in name or "ratio" in name or "level" in name:
            return f"{random.uniform(0, 1):.2f}"
        if "grade" in name:
            return f"{random.uniform(1, 12):.1f}"
        if "lat" in name:
            return "44.7531"
        if "lon" in name or "lng" in name:
            return "-79.4660"
        return f"{random.uniform(0, 100):.2f}"

    if "timestamp" in dtype:
        return f"'{rand_ts()}'"
    if dtype == "date":
        return f"'{rand_date()}'"
    if dtype == "time" or "time without" in dtype:
        return f"'{random.randint(8, 17):02d}:00:00'"
    if "time with" in dtype:
        return f"'{random.randint(8, 17):02d}:00:00+00'"

    if "uuid" in dtype or "uuid" in udt:
        return esc(str(uuid.uuid4()))

    if "inet" in dtype:
        return esc(f"192.168.1.{idx + 1}")

    if "interval" in dtype:
        return "'30 days'::interval"

    if "bytea" in dtype:
        return "NULL" if nullable else "'\\x00'::bytea"

    # Generic string
    if "character" in dtype or "varchar" in dtype or "text" in dtype:
        v = f"{name}_{idx + 1}"
        return esc(v, ml)

    if nullable:
        return "NULL"
    return esc(f"v{idx}", ml or 50)


def build_insert(tbl, columns, enums, fks, idx):
    """Build INSERT SQL for one row."""
    cols = []
    vals = []
    for col in columns:
        val = gen_value(col, enums, fks, tbl, idx)
        if val is None:
            continue
        cols.append(f'"{col["name"]}"')
        vals.append(val)
    return f'INSERT INTO "{tbl}" ({", ".join(cols)}) VALUES ({", ".join(vals)});'


def rows_for_table(tbl):
    """How many rows to seed."""
    if any(k in tbl for k in ["notification", "patron_activ", "computer", "printer",
                               "support_ticket", "lost_item", "found_item", "book_drop",
                               "guest_pass", "reference_question", "esl_", "training_",
                               "achievement", "library_card"]):
        return 8
    if any(k in tbl for k in ["policy", "audit", "log", "history", "record", "stat"]):
        return 4
    if any(k in tbl for k in ["_members", "_items", "_links", "_tags", "_votes"]):
        return 5
    return 3


def topo_sort(tables, fks, empty_set):
    """Topological sort: tables with no FK deps on empty tables come first."""
    # Build dependency graph
    deps = {}
    for tbl in tables:
        deps[tbl] = set()
        if tbl in fks:
            for col, (ref_tbl, _) in fks[tbl].items():
                if ref_tbl in empty_set and ref_tbl != tbl:
                    deps[tbl].add(ref_tbl)

    # Kahn's algorithm
    result = []
    no_deps = [t for t in tables if not deps[t]]
    remaining = {t: set(d) for t, d in deps.items() if deps[t]}

    while no_deps:
        tbl = no_deps.pop(0)
        result.append(tbl)
        # Remove this table from others' deps
        for t in list(remaining):
            remaining[t].discard(tbl)
            if not remaining[t]:
                no_deps.append(t)
                del remaining[t]

    # Add remaining (circular deps) at the end
    result.extend(remaining.keys())
    return result


async def main():
    async with AsyncSessionLocal() as db:
        print("Reading schema...")
        empty, cols, enums, fks = await get_schema(db)
        empty_set = set(empty)

        print(f"Found {len(empty)} empty tables, {len(enums)} enums, {sum(len(v) for v in fks.values())} FKs")

        sorted_tables = topo_sort(empty, fks, empty_set)

        total = 0
        errors = 0
        error_tables = []

        for i, tbl in enumerate(sorted_tables):
            if tbl not in cols or not cols[tbl]:
                continue

            n = rows_for_table(tbl)
            tbl_ok = True

            for idx in range(n):
                sql = build_insert(tbl, cols[tbl], enums, fks, idx)
                try:
                    await db.execute(text(sql))
                    await db.commit()
                    total += 1
                except Exception as e:
                    await db.rollback()
                    err = str(e)
                    if "duplicate" in err.lower() or "unique" in err.lower():
                        continue
                    if idx == 0:
                        # First row failed — skip table
                        short_err = err.split("DETAIL")[0].split(">:")[-1].strip()[:100]
                        error_tables.append((tbl, short_err))
                        errors += 1
                        tbl_ok = False
                        break
                    # Later rows can fail silently
                    break

            if tbl_ok:
                seeded_tables.add(tbl)

            if (i + 1) % 100 == 0:
                print(f"  {i + 1}/{len(sorted_tables)}: {total} inserted, {errors} skipped")

        # Final count
        r = await db.execute(text("""
            WITH tc AS (
                SELECT tablename,
                       (xpath('/row/cnt/text()',
                        query_to_xml(format('SELECT COUNT(*) as cnt FROM %I', tablename), false, true, '')
                       ))[1]::text::bigint as cnt
                FROM pg_tables WHERE schemaname = 'public'
            )
            SELECT COUNT(*) FILTER (WHERE cnt > 0), COUNT(*) FILTER (WHERE cnt = 0)
            FROM tc WHERE tablename != '_bootstrap_marker'
        """))
        pop, emp = r.fetchone()

        print(f"\nInserted {total} rows across {len(seeded_tables)} tables")
        print(f"Tables: {pop} populated, {emp} empty")
        if error_tables:
            print(f"\n{len(error_tables)} tables with errors:")
            for tbl, err in error_tables[:30]:
                print(f"  {tbl}: {err}")
            if len(error_tables) > 30:
                print(f"  ... +{len(error_tables) - 30} more")
        return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
