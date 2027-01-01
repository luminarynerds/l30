# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later

import pytest


@pytest.mark.asyncio
async def test_inventory_pages_break_bulk_import_ties_by_copy_id(test_db, staff_client):
    from datetime import datetime, timezone

    from app.models.catalog import CatalogItem
    from app.models.inventory import ItemCopy

    catalog_item = CatalogItem(title="Bulk import")
    test_db.add(catalog_item)
    await test_db.flush()
    imported = datetime(2026, 10, 1, 12, 0, tzinfo=timezone.utc)
    ids = []
    for number in range(1, 6):
        copy = ItemCopy(
            catalog_item_id=catalog_item.id,
            barcode=f"TIE-{number}",
            copy_number=number,
            created_at=imported,
        )
        test_db.add(copy)
        await test_db.flush()
        ids.append(copy.id)
    await test_db.commit()
    found = []
    for page in (1, 2, 3):
        response = await staff_client.get(
            "/api/v1/inventory/copies",
            params={
                "catalog_item_id": catalog_item.id,
                "page": page,
                "per_page": 2,
            },
        )
        assert response.status_code == 200, response.text
        found.extend(row["id"] for row in response.json()["items"])
    assert found == sorted(ids, reverse=True)
