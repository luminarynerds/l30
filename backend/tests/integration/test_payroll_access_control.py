# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Payroll routes expose pay PII and must require admin, not plain staff."""
import pytest


@pytest.fixture
async def admin_token(client, test_admin, test_admin_data):
    resp = await client.post(
        "/api/v1/auth/login",
        json={"username": test_admin_data["email"], "password": test_admin_data["password"]},
    )
    assert resp.status_code == 200, resp.text
    return resp.json()["access_token"]


@pytest.fixture
async def staff_token(client, test_staff, test_staff_data):
    resp = await client.post(
        "/api/v1/auth/login",
        json={"username": test_staff_data["email"], "password": test_staff_data["password"]},
    )
    assert resp.status_code == 200, resp.text
    return resp.json()["access_token"]


PAYROLL_ROUTES = [
    ("post", "/api/v1/fair-scheduling/payroll/generate"),
    ("post", "/api/v1/fair-scheduling/payroll/export"),
    ("get", "/api/v1/fair-scheduling/payroll/summary"),
    ("post", "/api/v1/fair-scheduling/payroll/approve"),
]
PARAMS = {"pay_period_start": "2026-06-01", "pay_period_end": "2026-06-14"}


@pytest.mark.parametrize("method,path", PAYROLL_ROUTES)
async def test_staff_token_is_forbidden_from_payroll(client, staff_token, method, path):
    headers = {"Authorization": f"Bearer {staff_token}"}
    resp = await getattr(client, method)(path, params=PARAMS, headers=headers)
    assert resp.status_code == 403, f"{path}: {resp.status_code} {resp.text}"
    assert "admin" in resp.json()["detail"].lower()


@pytest.mark.parametrize("method,path", PAYROLL_ROUTES)
async def test_admin_token_reaches_payroll(client, admin_token, method, path):
    headers = {"Authorization": f"Bearer {admin_token}"}
    resp = await getattr(client, method)(path, params=PARAMS, headers=headers)
    assert resp.status_code not in (401, 403), f"{path}: {resp.status_code} {resp.text}"
