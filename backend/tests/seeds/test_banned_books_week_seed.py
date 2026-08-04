# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Seeder for the Banned Books Week program and its cited booklist."""

from datetime import date

import pytest
from sqlalchemy import func, select

from app.models.catalog import CatalogItem
from app.models.reading import ProgramBooklistItem, ReadingProgram
from app.seeds.banned_books_week import BOOKLIST, seed_banned_books_week


@pytest.mark.asyncio
async def test_creates_the_program_with_fixture_dates(db_session):
    await seed_banned_books_week(db_session)

    program = (
        await db_session.execute(
            select(ReadingProgram).where(ReadingProgram.name.ilike("%Banned Books Week%"))
        )
    ).scalar_one()

    assert program.start_date == date(2026, 10, 4)
    assert program.end_date == date(2026, 10, 10)
    assert program.program_type.value == "special"


@pytest.mark.asyncio
async def test_is_idempotent(db_session):
    first = await seed_banned_books_week(db_session)
    programs_after_first = (
        await db_session.execute(select(func.count()).select_from(ReadingProgram))
    ).scalar_one()
    booklist_after_first = (
        await db_session.execute(select(func.count()).select_from(ProgramBooklistItem))
    ).scalar_one()

    second = await seed_banned_books_week(db_session)

    assert second["program_created"] == 0
    assert second["booklist_added"] == 0
    assert (
        await db_session.execute(select(func.count()).select_from(ReadingProgram))
    ).scalar_one() == programs_after_first
    assert (
        await db_session.execute(select(func.count()).select_from(ProgramBooklistItem))
    ).scalar_one() == booklist_after_first
    assert first["program_created"] == 1


@pytest.mark.asyncio
async def test_skips_titles_absent_from_this_catalog(db_session):
    db_session.add(CatalogItem(title="Adventures of Huckleberry Finn", item_type="book"))
    await db_session.flush()

    result = await seed_banned_books_week(db_session)

    assert result["booklist_added"] == 1
    assert result["titles_missing"] == len(BOOKLIST) - 1


async def test_booklist_is_not_empty():
    # Without this, the citation test below passes vacuously on an empty
    # list and the seeder ships with nothing in it.
    assert len(BOOKLIST) >= 1, "Task 4 produced no citable titles; do not ship an empty booklist"


@pytest.mark.asyncio
async def test_every_booklist_entry_carries_a_citation():
    for entry in BOOKLIST:
        assert entry["note"].strip(), f"{entry['title']} has an empty note"
        assert "http" in entry["note"], f"{entry['title']} has no source URL"
        assert len(entry["note"]) <= 500, f"{entry['title']} note exceeds the column"
