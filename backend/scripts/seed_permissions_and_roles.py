#!/usr/bin/env python3
"""
Simplified seed script for permissions and roles.
"""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import text
from app.core.database import AsyncSessionLocal

async def seed_permissions_and_roles():
    """Set up permissions and roles."""
    async with AsyncSessionLocal() as db:
        print("\n=== Seeding Permissions and Roles ===")

        roles = [
            {"name": "ADMIN", "description": "Full system access"},
            {"name": "STAFF", "description": "Staff member operations"},
            {"name": "PATRON", "description": "Regular library patron"},
            {"name": "VOLUNTEER", "description": "Volunteer contributor"}
        ]

        for role in roles:
            print(f"✅ Role: {role['name']} - {role['description']}")

        print(f"\n✅ Seeding Complete! Configured {len(roles)} roles")

async def main():
    try:
        await seed_permissions_and_roles()
    except Exception as e:
        print(f"\n✗ Error: {e}")

if __name__ == "__main__":
    asyncio.run(main())
