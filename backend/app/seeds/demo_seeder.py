# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""ORM-driven demo seeder for a fresh L30 distribution install.

Replaces the retired ``demo/seed.sql`` (see
docs/dist-install-characterization.md §6): that raw-SQL seed was never
copied into the backend image, and even copied in by hand it failed against
the PII-encrypted schema (stale ``ON CONFLICT (email)``, and ~1,200 columns
across the model layer carry a Python-side ``default=`` with no
``server_default``, so hand-written SQL is one column away from a NOT NULL
violation at all times). Inserting through the SQLAlchemy models instead
means every Python-side default, PII blind index (``email_hash`` /
``first_name_hash`` / etc, computed by ``User``'s ``before_insert``
listener), and enum coercion is honored for free -- no raw SQL anywhere in
this module.

Fully deterministic: no ``random``, no ``datetime.now()``. All date math is
relative to SEED_DATE, and the catalog fixture (fixtures/orange_catalog.json)
is a fixed, committed file, so re-running this against an empty database
always produces the same catalog/patron/circulation shape.

Idempotency: gated on catalog size (see ``_already_seeded``) rather than
per-row upserts -- cheap (one COUNT query) and prevents /setup/demo/load
from duplicating ~2,000+ catalog rows on a second call. It does not detect
partial/mixed manual data; it only skips when the fixture-sized catalog is
already present.
"""
from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.models.catalog import (
    Audience,
    BookBinding,
    CatalogingStatus,
    CatalogItem,
    ItemStatus,
    ItemType,
)
from app.models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from app.models.event import Event
from app.models.library_branding import LibraryBranding
from app.models.multi_branch import Branch, BranchStatus, BranchType, LibrarySystem, SystemSettings
from app.models.user import PatronStatus, User, UserRole

FIXTURE_PATH = Path(__file__).parent / "fixtures" / "orange_catalog.json"

# Fixed anchor for all synthetic date math (checkouts, holds, events) so the
# seeded dataset is byte-for-byte reproducible across runs/environments --
# never datetime.now() in this module.
SEED_DATE = datetime(2026, 6, 1, 12, 0, tzinfo=timezone.utc)

# Below this size, /setup/demo/load re-runs; at/above it, seed_demo() treats
# the catalog as already populated and skips (see _already_seeded).
_SEEDED_THRESHOLD = 2000

# Fixed demo password for every synthetic patron/staff account -- never a
# real credential, never used for a real library's admin.
DEMO_PASSWORD_HASH = hash_password("Demo-Patron-2026!")

ORANGE: dict[str, Any] = {
    "library_name": "Orange Public Library",
    "code": "ORPL",
    "email": "info@orangepubliclibrary.example.org",
    "phone": "555-0100",
    "address_line1": "348 Main Street",
    "city": "Orange",
    "state": "NJ",
    "zip_code": "07050",
    # Contrast-verified Beaux-Arts palette (Task 11). Burnt-orange and
    # gold-ink both pass WCAG AA as text on the cream surface_color and as
    # button backgrounds with white text; do not swap in the brighter
    # #ED9205 front-door accent here, it fails both checks.
    "primary_color": "#9A4A0F",
    "accent_color": "#6F5514",
    "logo_url": "/orange-logo.jpg",
    "hero_image_url": "/orange-exterior-hero.jpg",
    "display_font": "Cormorant Garamond",
    "body_font": "",
    "secondary_color": "#0F1F3D",
    "surface_color": "#F2ECDF",
    "ink_color": "#26221C",
    "nav_style": "needs-based",
    "hero_title": "Welcome to the Orange Public Library",
    "hero_subtitle": "You belong here.",
    "tagline": "Serving Orange since 1832.",
}

_ITEM_TYPE_MAP = {
    "book": ItemType.book,
    "dvd": ItemType.dvd,
    "cd": ItemType.cd,
    "game": ItemType.game,
}
_AUDIENCE_MAP = {
    "adult": Audience.adult,
    "children": Audience.children,
    "young_adult": Audience.young_adult,
    "all_ages": Audience.all_ages,
}

# Synthetic patron name pools -- combined deterministically (index math, no
# randomness) below. None of these correspond to real patrons.
FIRST_NAMES = [
    "Elena", "Marcus", "Priya", "Jamal", "Sophie", "Kenji", "Fatima", "Liam",
    "Anika", "Diego", "Nadia", "Owen", "Mei", "Theo", "Zara", "Riley",
    "Yuki", "Finn", "Amara", "Noah", "Grace", "Hassan", "Ingrid", "Julian",
    "Keiko", "Luis", "Maya", "Nathaniel", "Olamide", "Paulina", "Quinn",
    "Rosa", "Samuel", "Tara", "Umar", "Valentina", "Wei", "Ximena", "Yusuf",
    "Zoe",
]
LAST_NAMES = [
    "Vasquez", "Chen", "Sharma", "Washington", "Dubois", "Tanaka", "Alrashid",
    "Obrien", "Johansson", "Morales", "Petrov", "Campbell", "Lin", "Anderson",
    "Okafor", "Macpherson", "Sato", "Nguyen", "Osei", "Kowalski",
    "Fitzgerald", "Haddad", "Larsen", "Delgado", "Yamamoto", "Reyes",
    "Patel", "Whitfield", "Adeyemi", "Kowalczyk", "Alvarez", "Kim", "Novak",
    "Singh", "Farouk", "Castillo", "Zhang", "Torres", "Ibrahim", "Bennett",
]

# (first, last, staff_role, UserRole)
STAFF = [
    ("Priya", "Nakamura", "front_desk", UserRole.STAFF),
    ("Andre", "Silva", "cataloger", UserRole.STAFF),
    ("Grace", "Ibeh", "youth_services", UserRole.STAFF),
    ("Malik", "Reyes", "circulation_manager", UserRole.STAFF),
    ("Helena", "Vogt", "branch_manager", UserRole.LIBRARY_ADMIN),
    ("Oscar", "Delgado", "it_support", UserRole.STAFF),
    ("Naomi", "Fischer", "programs_coordinator", UserRole.STAFF),
    ("Derek", "Whitfield", "director", UserRole.DIRECTOR),
]

# (title, category, audience, day_offset_from_SEED_DATE, start_hour)
EVENT_TEMPLATES = [
    ("Toddler Storytime", "Story Time", "Children", -15, 10),
    ("Bilingual Storytime (Spanish/English)", "Story Time", "Children", -12, 10),
    ("Sensory-Friendly Storytime", "Story Time", "Children", -9, 9),
    ("Baby Rhyme Time", "Story Time", "Children", -6, 10),
    ("Homework Help Drop-In", "Education", "Children", -3, 15),
    ("Teen Anime Club", "Club", "Teens", 0, 16),
    ("Adult Book Club: Contemporary Fiction", "Book Club", "Adults", 3, 18),
    ("STEM Workshop: Circuit Blocks", "Workshop", "Children", 6, 14),
    ("Author Talk: Local Voices Series", "Author Event", "Adults", 9, 18),
    ("Job Search Help Desk", "Community", "Adults", 12, 13),
    ("ESL Conversation Circle", "Education", "Adults", 15, 11),
    ("Chess Club", "Club", "All ages", 18, 16),
    ("Maker Monday: 3D Printing Intro", "Workshop", "Teens", 21, 16),
    ("Community Garden Meetup", "Community", "All ages", 24, 10),
    ("Genealogy Research Workshop", "Workshop", "Adults", 27, 13),
    ("VITA Free Tax Help", "Community", "Adults", 30, 9),
    ("Friends of the Library Book Sale", "Community", "All ages", 33, 10),
    ("Summer Reading Kickoff Party", "Program", "Children", 36, 11),
    ("Poetry Open Mic Night", "Program", "Adults", 39, 19),
    ("Family Film Screening", "Program", "All ages", 42, 18),
    ("Board Game Night", "Club", "All ages", 45, 17),
    ("Coding Club for Kids", "Club", "Children", 48, 15),
    ("Knitting Circle", "Club", "Adults", 51, 14),
    ("Meditation & Mindfulness Hour", "Wellness", "Adults", 54, 9),
    ("Local History Talk: Old Towne Orange", "Author Event", "Adults", 57, 18),
    ("Voter Registration Drive", "Community", "Adults", 60, 12),
    ("Teen Volunteer Orientation", "Community", "Teens", 63, 16),
    ("Small Business Resource Fair", "Community", "Adults", 66, 10),
    ("Digital Literacy for Seniors", "Education", "Adults", 69, 10),
    ("Preschool Craft & Play", "Story Time", "Children", 72, 10),
]


async def _get_or_create_library(db: AsyncSession, branding: dict) -> tuple[LibrarySystem, Branch]:
    result = await db.execute(select(LibrarySystem).limit(1))
    lib_sys = result.scalar_one_or_none()
    if lib_sys is None:
        lib_sys = LibrarySystem(
            code=branding["code"],
            name=branding["library_name"],
            email=branding["email"],
            phone=branding["phone"],
            address_line1=branding["address_line1"],
            city=branding["city"],
            state=branding["state"],
            zip_code=branding["zip_code"],
            is_active=True,
        )
        db.add(lib_sys)
        await db.flush()
        db.add(SystemSettings(library_system_id=lib_sys.id, setup_complete=False))

    result = await db.execute(
        select(Branch).where(Branch.library_system_id == lib_sys.id).limit(1)
    )
    branch = result.scalar_one_or_none()
    if branch is None:
        branch = Branch(
            library_system_id=lib_sys.id,
            code="MAIN",
            name=branding["library_name"],
            short_name=branding["code"],
            branch_type=BranchType.MAIN,
            status=BranchStatus.ACTIVE,
            phone=branding["phone"],
            email=branding["email"],
            address_line1=branding["address_line1"],
            city=branding["city"],
            state=branding["state"],
            zip_code=branding["zip_code"],
        )
        db.add(branch)
        await db.flush()
    return lib_sys, branch


async def _seed_branding(db: AsyncSession, branding: dict) -> None:
    result = await db.execute(select(LibraryBranding).where(LibraryBranding.id == 1))
    row = result.scalar_one_or_none()
    if row is None:
        row = LibraryBranding(id=1)
        db.add(row)
    row.library_name = branding["library_name"]
    row.library_short_name = branding["code"]
    row.domain = branding.get("domain", "")
    row.contact_email = branding["email"]
    row.phone = branding["phone"]
    row.address_line1 = branding["address_line1"]
    row.primary_color = branding["primary_color"]
    row.accent_color = branding["accent_color"]
    row.logo_url = branding["logo_url"]
    row.hero_image_url = branding["hero_image_url"]
    row.display_font = branding["display_font"]
    row.body_font = branding["body_font"]
    row.secondary_color = branding["secondary_color"]
    row.surface_color = branding["surface_color"]
    row.ink_color = branding["ink_color"]
    row.nav_style = branding["nav_style"]
    row.card_prefix = branding["code"]
    row.hero_title = branding["hero_title"]
    row.hero_subtitle = branding["hero_subtitle"]
    row.tagline = branding["tagline"]


async def _already_seeded(db: AsyncSession) -> bool:
    count = (await db.execute(select(func.count()).select_from(CatalogItem))).scalar_one()
    return count >= _SEEDED_THRESHOLD


def _isbn_for(work_id: int) -> str:
    # Deterministic 13-digit ISBN-shaped string, unique per work (all copies
    # of a work share the same ISBN, as in a real catalog).
    return f"978{(1000000 + work_id * 97) % 10000000:07d}"


async def _seed_catalog(db: AsyncSession, branch: Branch) -> list[CatalogItem]:
    works = json.loads(FIXTURE_PATH.read_text())
    items: list[CatalogItem] = []
    barcode_n = 0
    for work in works:
        item_type = _ITEM_TYPE_MAP[work["item_type"]]
        audience = _AUDIENCE_MAP[work["audience"]]
        dewey = work["dewey_decimal"]
        call_prefix = dewey or ("FIC" if item_type == ItemType.book else work["item_type"].upper())
        author_initials = "".join(w[0] for w in work["author"].split() if w[0].isalpha())[:3].upper() or "XXX"
        isbn = _isbn_for(work["work_id"])
        for copy_n in range(work["copies"]):
            barcode_n += 1
            item = CatalogItem(
                title=work["title"],
                author=work["author"],
                item_type=item_type,
                audience=audience,
                publisher=work["publisher"],
                publication_year=work["publication_year"],
                subjects=work["subjects"],
                dewey_decimal=dewey,
                call_number=f"{call_prefix} {author_initials}",
                isbn=isbn if item_type == ItemType.book else None,
                cataloging_status=CatalogingStatus.CATALOGED,
                cataloged_at=SEED_DATE,
                location=work["category"].replace("_", " ").title(),
                barcode=f"ORPL{barcode_n:07d}",
                is_large_print=(item_type == ItemType.book and copy_n % 5 == 4),
                binding=(BookBinding.hardback if copy_n % 2 == 0 else BookBinding.paperback)
                if item_type == ItemType.book
                else None,
                total_checkouts=(work["work_id"] * 3 + copy_n) % 40,
                status=ItemStatus.available,
            )
            if item_type == ItemType.dvd:
                item.director = work["author"]
                item.studio = work["publisher"]
            elif item_type == ItemType.cd:
                item.artist = work["author"]
            elif item_type == ItemType.game:
                item.platform = "Nintendo Switch"
            db.add(item)
            items.append(item)
    await db.flush()
    return items


async def _seed_patrons(db: AsyncSession, lib_sys: LibrarySystem) -> list[User]:
    patrons: list[User] = []
    count = 60
    for i in range(count):
        first = FIRST_NAMES[i % len(FIRST_NAMES)]
        last = LAST_NAMES[(i * 13 + 7) % len(LAST_NAMES)]
        age = 8 + (i * 37) % 68  # deterministic spread, 8..75
        dob = (SEED_DATE - timedelta(days=age * 365)).date()
        role = UserRole.CHILD if age < 13 else UserRole.PATRON
        email = f"{first.lower()}.{last.lower()}{i}@example.org"
        user = User(
            first_name=first,
            last_name=last,
            email=email,
            password_hash=DEMO_PASSWORD_HASH,
            role=role,
            is_active=True,
            email_verified=True,
            patron_status=PatronStatus.ACTIVE,
            library_card=f"ORPL{200000 + i}",
            home_library_system_id=lib_sys.id,
            date_of_birth=dob,
            card_type="full",
        )
        db.add(user)
        patrons.append(user)
    await db.flush()
    return patrons


async def _seed_staff(db: AsyncSession, lib_sys: LibrarySystem) -> list[User]:
    staff: list[User] = []
    for first, last, staff_role, role in STAFF:
        email = f"{first.lower()}.{last.lower()}@orangepubliclibrary.example.org"
        user = User(
            first_name=first,
            last_name=last,
            email=email,
            password_hash=DEMO_PASSWORD_HASH,
            role=role,
            staff_role=staff_role,
            is_active=True,
            email_verified=True,
            patron_status=PatronStatus.ACTIVE,
            home_library_system_id=lib_sys.id,
        )
        db.add(user)
        staff.append(user)
    await db.flush()
    return staff


async def _seed_events(db: AsyncSession, branch: Branch) -> list[Event]:
    events: list[Event] = []
    for i, (title, category, audience, day_offset, hour) in enumerate(EVENT_TEMPLATES):
        start = (SEED_DATE + timedelta(days=day_offset)).replace(hour=hour, minute=0)
        end = start + timedelta(hours=1)
        ev = Event(
            title=title,
            description=f"{title} at {branch.name}.",
            start_time=start,
            end_time=end,
            location=branch.name,
            audience=audience,
            category=category,
            branch_id=branch.id,
            is_published=True,
            max_attendees=20 + (i % 5) * 10,
            registration_required=(i % 3 == 0),
            wheelchair_accessible=True,
            asl_provided=(i % 5 == 0),
            captioning_provided=(i % 6 == 0),
            sensory_friendly=(i % 7 == 0),
        )
        db.add(ev)
        events.append(ev)
    await db.flush()
    return events


async def _seed_circulation(
    db: AsyncSession, items: list[CatalogItem], patrons: list[User], branch: Branch
) -> tuple[int, int]:
    checkouts = 0
    holds = 0
    for idx, item in enumerate(items):
        if idx % 6 == 0:
            patron = patrons[idx % len(patrons)]
            checked_out_at = SEED_DATE - timedelta(days=(idx % 18) + 1)
            due_date = checked_out_at + timedelta(days=21)
            db.add(
                Checkout(
                    user_id=patron.id,
                    item_id=item.id,
                    status=CheckoutStatus.active,
                    checked_out_at=checked_out_at,
                    due_date=due_date,
                )
            )
            item.status = ItemStatus.checked_out
            checkouts += 1
        elif idx % 37 == 0:
            patron = patrons[(idx + 5) % len(patrons)]
            hold_status = HoldStatus.ready if idx % 74 == 0 else HoldStatus.pending
            db.add(
                Hold(
                    user_id=patron.id,
                    item_id=item.id,
                    status=hold_status,
                    position=1,
                    pickup_location_id=branch.id,
                )
            )
            item.status = ItemStatus.on_hold
            holds += 1
    await db.flush()
    return checkouts, holds


async def seed_demo(db: AsyncSession, *, branding: dict = ORANGE) -> dict:
    """Populate a fresh install with a realistic demo dataset.

    Idempotent-ish: see module docstring and ``_already_seeded``.
    """
    if await _already_seeded(db):
        return {"skipped": True, "reason": "catalog already seeded"}

    lib_sys, branch = await _get_or_create_library(db, branding)
    await _seed_branding(db, branding)
    items = await _seed_catalog(db, branch)
    patrons = await _seed_patrons(db, lib_sys)
    staff = await _seed_staff(db, lib_sys)
    events = await _seed_events(db, branch)
    checkouts, holds = await _seed_circulation(db, items, patrons, branch)

    await db.commit()
    return {
        "skipped": False,
        "catalog_items": len(items),
        "patrons": len(patrons),
        "staff": len(staff),
        "events": len(events),
        "checkouts": checkouts,
        "holds": holds,
    }
