"""Multi-copy concurrent checkout (fix/multicopy-checkout).

The desk checkout path (unified_circulation_service.checkout_item) treated
availability at the TITLE level: an app guard blocked a 2nd active checkout of
the same item_id, and item.status flipped to checked_out on the first copy. So a
multi-copy title could only be checked out once. These tests assert copy-count
availability: every physical copy can be out concurrently; status flips to
checked_out only when the LAST copy goes out; a single-copy title still blocks a
second checkout; a patron can't take two copies of the same title.
"""
import pytest

pytestmark = pytest.mark.asyncio


async def _item_with_copies(db, barcodes, title):
    from app.models.catalog import CatalogItem, ItemStatus
    from app.models.inventory import ItemCopy

    item = CatalogItem(title=title, author="A", status=ItemStatus.available, call_number="MC")
    db.add(item)
    await db.commit()
    await db.refresh(item)
    copies = []
    for i, bc in enumerate(barcodes, start=1):
        c = ItemCopy(catalog_item_id=item.id, barcode=bc, copy_number=i, condition="good")
        db.add(c)
        copies.append(c)
    await db.commit()
    for c in copies:
        await db.refresh(c)
    return item, copies


async def _patron(db, email):
    from app.core.security import hash_password
    from app.models.user import User, UserRole

    u = User(
        email=email, password_hash=hash_password("TestPassword123!"),
        first_name="P", last_name="Q", role=UserRole.PATRON,
        is_active=True, email_verified=True,
    )
    db.add(u)
    await db.commit()
    await db.refresh(u)
    return u


async def _co(client, patron_id, barcode):
    return await client.post(
        f"/api/v1/staff/patrons/{patron_id}/quick-checkout", json={"barcode": barcode}
    )


async def _status(db, item_id):
    from sqlalchemy import select
    from app.models.catalog import CatalogItem
    return (await db.execute(select(CatalogItem.status).where(CatalogItem.id == item_id))).scalar()


async def test_two_copies_one_title_both_checkout(staff_client, test_db):
    """A 3-copy title can be checked out to 3 patrons; status flips to
    checked_out only when the last copy goes out."""
    from app.models.catalog import ItemStatus

    item, (c1, c2, c3) = await _item_with_copies(test_db, ["MCK-1", "MCK-2", "MCK-3"], "Bestseller")
    pa = await _patron(test_db, "mck_a@example.com")
    pb = await _patron(test_db, "mck_b@example.com")
    pc = await _patron(test_db, "mck_c@example.com")

    r1 = await _co(staff_client, pa.id, "MCK-1")
    assert r1.status_code == 201, r1.text
    assert await _status(test_db, item.id) == ItemStatus.available, "copies remain -> still available"

    r2 = await _co(staff_client, pb.id, "MCK-2")
    assert r2.status_code == 201, r2.text
    assert await _status(test_db, item.id) == ItemStatus.available, "1 copy left -> still available"

    r3 = await _co(staff_client, pc.id, "MCK-3")
    assert r3.status_code == 201, r3.text
    assert await _status(test_db, item.id) == ItemStatus.checked_out, "last copy out -> checked_out"


async def test_single_copy_blocks_second_checkout(staff_client, test_db):
    """A single-copy title still cannot go out twice."""
    item, (c1,) = await _item_with_copies(test_db, ["SCK-1"], "Only Copy")
    pa = await _patron(test_db, "sck_a@example.com")
    pb = await _patron(test_db, "sck_b@example.com")

    assert (await _co(staff_client, pa.id, "SCK-1")).status_code == 201
    r2 = await _co(staff_client, pb.id, "SCK-1")
    assert r2.status_code >= 400, "second checkout of the only copy must be blocked"


async def test_same_patron_cannot_take_two_copies(staff_client, test_db):
    """One patron cannot hold two copies of the same title."""
    item, (c1, c2) = await _item_with_copies(test_db, ["DCK-1", "DCK-2"], "Two Copies")
    pa = await _patron(test_db, "dck_a@example.com")

    assert (await _co(staff_client, pa.id, "DCK-1")).status_code == 201
    r2 = await _co(staff_client, pa.id, "DCK-2")
    assert r2.status_code >= 400, "same patron taking a 2nd copy of the title must be blocked"
