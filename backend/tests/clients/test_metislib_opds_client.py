# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from pathlib import Path

from app.clients.metislib_opds_client import MetisLibOpdsClient

FIXTURE = Path(__file__).parent.parent / "fixtures" / "metislib_indie_opds_page1.xml"


def test_parse_indie_feed_extracts_owned_fields():
    xml = FIXTURE.read_text()
    client = MetisLibOpdsClient()
    entries, next_page = client.parse_feed(xml)

    assert len(entries) == 20
    first = entries[0]
    assert isinstance(first.metislib_ebook_id, int)
    assert first.title
    assert first.author_pen_name
    assert first.acquisition_href.endswith(f"/opds/borrow/{first.metislib_ebook_id}")
    assert next_page is not None


def test_parse_indie_feed_extracts_copies_and_optional_cover():
    xml = FIXTURE.read_text()
    entries, _ = MetisLibOpdsClient().parse_feed(xml)

    by_id = {e.metislib_ebook_id: e for e in entries}
    # entry 164 has copies total=5/available=5 and NO cover link
    e164 = by_id[164]
    assert e164.copies_total == 5
    assert e164.copies_available == 5
    assert e164.cover_url is None
    # entry 89 carries a cover link
    e89 = by_id[89]
    assert e89.cover_url and e89.cover_url.startswith("http")
