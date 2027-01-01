# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""The staff screen and the fine routes share dollars, filters and check states."""

from datetime import datetime, timezone
from decimal import Decimal

import pytest

from app.core.security import create_access_token
from app.models.fine import Fine, FineStatus, FineType


@pytest.fixture
def staff_headers(test_staff):
    token = create_access_token(subject=test_staff.id, email=test_staff.email)
    return {"Authorization": f"Bearer {token}"}


def charge(patron, value="10.00", kind=FineType.overdue):
    return Fine(user_id=patron.id, fine_type=kind, amount=Decimal(value), status=FineStatus.unpaid)


BASE = "/api/v1/staff"


@pytest.mark.asyncio
async def test_filters_and_overview_include_fines_beyond_the_first_fifty(
    test_db, client, test_patron, staff_headers
):
    now = datetime.now(timezone.utc)
    rows = [charge(test_patron, "7.25", FineType.damaged_item)] + [
        charge(test_patron, "0.10") for _ in range(50)
    ]
    for fine in rows:
        fine.created_at = now
    test_db.add_all(rows)
    await test_db.commit()

    page = (await client.get(f"{BASE}/fines", headers=staff_headers)).json()
    more = (await client.get(f"{BASE}/fines?offset=50", headers=staff_headers)).json()
    assert page["total_count"] == 51 and len(page["fines"]) == 50
    assert [row["id"] for row in more["fines"]] == [rows[0].id]
    filtered = (
        await client.get(
            f"{BASE}/fines?fine_type=damaged_item&status=unpaid", headers=staff_headers
        )
    ).json()
    assert filtered["total_count"] == 1
    assert filtered["fines"] == more["fines"]
    assert filtered["total_unpaid"] == 7.25

    overview = await client.get(f"{BASE}/fines/overview", headers=staff_headers)
    assert overview.status_code == 200
    data = overview.json()
    assert data["total_outstanding"] == 12.25
    assert data["fines_by_type"] == {"damaged_item": 1, "overdue": 50}
    assert data["fines_by_status"] == {"unpaid": 51}


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("method", "route", "amount"),
    [
        ("cash", "pay", 10),
        ("card", "partial-payment", 2.35),
        ("check", "pay", 10),
        ("check", "partial-payment", 2.35),
    ],
)
async def test_staff_payment_round_trip(
    test_db, client, test_patron, staff_headers, method, route, amount
):
    fine = charge(test_patron)
    test_db.add(fine)
    await test_db.commit()

    result = await client.post(
        f"{BASE}/fines/{fine.id}/{route}",
        headers=staff_headers,
        json={"amount": amount, "payment_method": method},
    )
    assert result.status_code == 200, result.text
    data = result.json()
    saved = data if route == "pay" else data["fine"]
    assert saved["amount_paid"] == amount
    assert saved["balance"] == round(10 - amount, 2)
    assert saved["status"] == ("paid" if amount == 10 else "partial")

    pending = (await client.get(f"{BASE}/payments/pending-checks", headers=staff_headers)).json()
    assert pending["total"] == (1 if method == "check" else 0)
    if method == "check":
        check = pending["pending_checks"][0]
        assert check["fine_id"] == fine.id and Decimal(check["amount"]) == Decimal(str(amount))
        before = (await client.get(f"{BASE}/fines/overview", headers=staff_headers)).json()
        assert before["total_collected"] == 0
        cleared = await client.post(
            f"{BASE}/payments/{check['payment_id']}/check-cleared", headers=staff_headers
        )
        assert cleared.status_code == 200, cleared.text
        assert (await client.get(f"{BASE}/payments/pending-checks", headers=staff_headers)).json()[
            "total"
        ] == 0

    overview = (await client.get(f"{BASE}/fines/overview", headers=staff_headers)).json()
    assert overview["total_collected"] == amount
    assert overview["total_outstanding"] == saved["balance"]


@pytest.mark.asyncio
async def test_overview_separates_waivers_from_payments_and_requests(
    test_db, client, test_patron, staff_headers
):
    requested = charge(test_patron)
    mixed = charge(test_patron, "4.00")
    legacy = charge(test_patron, "3.00")
    legacy.status = FineStatus.waived
    legacy.amount_paid = Decimal("1.00")
    test_db.add_all([requested, mixed, legacy])
    await test_db.commit()
    paid = await client.post(
        f"{BASE}/fines/{mixed.id}/partial-payment", headers=staff_headers, json={"amount": 1.25}
    )
    assert paid.status_code == 200
    for fine, expected in [(requested, "pending_approval"), (mixed, "waived")]:
        result = await client.post(
            f"{BASE}/fines/{fine.id}/waive",
            headers=staff_headers,
            json={"reason": "Staff correction"},
        )
        assert result.status_code == 200, result.text
        assert result.json()["status"] == expected
    overview = (await client.get(f"{BASE}/fines/overview", headers=staff_headers)).json()
    assert overview["total_outstanding"] == 10
    assert overview["total_waived"] == 4.75
    assert overview["total_collected"] == 1.25


@pytest.mark.asyncio
async def test_fine_overview_requires_staff(client, test_patron):
    token = create_access_token(subject=test_patron.id, email=test_patron.email)
    result = await client.get(
        f"{BASE}/fines/overview", headers={"Authorization": f"Bearer {token}"}
    )
    assert result.status_code == 403


@pytest.mark.asyncio
async def test_page_count_only_includes_rows_the_staff_list_can_return(
    test_db, client, test_patron, staff_headers
):
    retained = charge(test_patron)
    retained.user_id = None
    test_db.add_all([retained, charge(test_patron)])
    await test_db.commit()
    result = await client.get(f"{BASE}/fines", headers=staff_headers)
    data = result.json()
    assert data["total_count"] == len(data["fines"]) == 1
