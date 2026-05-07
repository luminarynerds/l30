#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Seed permissions and role-permission mappings (idempotent)."""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.models.permission import Permission, RolePermission
from app.models.user import UserRole

PERMISSIONS = [
    {
        "code": "catalog.read",
        "name": "View Catalog",
        "description": "View catalog items and metadata",
        "category": "catalog",
    },
    {
        "code": "catalog.write",
        "name": "Manage Catalog",
        "description": "Create or update catalog records",
        "category": "catalog",
    },
    {
        "code": "circulation.read",
        "name": "View Circulation",
        "description": "View checkouts, holds, and fines",
        "category": "circulation",
    },
    {
        "code": "circulation.write",
        "name": "Manage Circulation",
        "description": "Perform checkout, checkin, and hold operations",
        "category": "circulation",
    },
    {
        "code": "users.read",
        "name": "View Users",
        "description": "View user profiles",
        "category": "users",
    },
    {
        "code": "users.write",
        "name": "Manage Users",
        "description": "Create or modify user accounts",
        "category": "users",
    },
    {
        "code": "reports.read",
        "name": "View Reports",
        "description": "View analytics and reports",
        "category": "reporting",
    },
    {
        "code": "settings.write",
        "name": "Manage Settings",
        "description": "Update system and branch settings",
        "category": "admin",
    },
]

ROLE_PERMISSION_CODES = {
    UserRole.SUPER_ADMIN: [p["code"] for p in PERMISSIONS],
    UserRole.ADMIN: [
        "catalog.read", "catalog.write", "circulation.read", "circulation.write",
        "users.read", "users.write", "reports.read", "settings.write",
    ],
    UserRole.DIRECTOR: [
        "catalog.read", "catalog.write", "circulation.read", "circulation.write",
        "users.read", "reports.read",
    ],
    UserRole.LEGAL: ["users.read", "reports.read"],
    UserRole.STAFF: ["catalog.read", "circulation.read", "circulation.write", "users.read"],
    UserRole.BOOKMOBILE: ["catalog.read", "circulation.read", "circulation.write"],
    UserRole.HOMEBOND: ["catalog.read", "circulation.read", "circulation.write"],
    UserRole.PATRON: ["catalog.read"],
    UserRole.CHILD: ["catalog.read"],
}


async def seed_permissions_and_roles() -> None:
    created_permissions = 0
    created_mappings = 0

    async with AsyncSessionLocal() as db:
        code_to_id: dict[str, int] = {}

        for perm_data in PERMISSIONS:
            existing = await db.execute(
                select(Permission).where(Permission.code == perm_data["code"])
            )
            row = existing.scalar_one_or_none()
            if row is None:
                row = Permission(**perm_data)
                db.add(row)
                await db.flush()
                created_permissions += 1
            code_to_id[perm_data["code"]] = row.id

        for role, codes in ROLE_PERMISSION_CODES.items():
            for code in codes:
                permission_id = code_to_id[code]
                existing = await db.execute(
                    select(RolePermission).where(
                        RolePermission.role == role,
                        RolePermission.permission_id == permission_id,
                    )
                )
                if existing.scalar_one_or_none() is None:
                    db.add(RolePermission(role=role, permission_id=permission_id))
                    created_mappings += 1

        await db.commit()

    print(f"permissions_created={created_permissions}")
    print(f"role_mappings_created={created_mappings}")


if __name__ == "__main__":
    asyncio.run(seed_permissions_and_roles())
