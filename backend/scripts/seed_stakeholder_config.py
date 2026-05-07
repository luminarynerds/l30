# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed script: Set service_area and buy_now_trigger defaults in organization_features.configuration.
Run: cd /opt/l30/backend && python3 scripts/seed_stakeholder_config.py
"""
import sys
import asyncio
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.models.organization_features import OrganizationFeatures


async def seed():
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(OrganizationFeatures).limit(1))
        features = result.scalar_one_or_none()

        if not features:
            features = OrganizationFeatures(configuration={})
            db.add(features)

        config = features.configuration or {}

        # Service area config for residency auto-detection
        if "service_area" not in config:
            config["service_area"] = {
                "zip_codes": [],
                "states": [],
            }
            print("Added service_area config (empty — populate with your library's zip codes)")

        # Buy It Now trigger defaults
        if "buy_now_trigger" not in config:
            config["buy_now_trigger"] = {
                "enabled": True,
                "min_holds_ratio": 3,
                "min_absolute_holds": 3,
                "price": 20.00,
            }
            print("Added buy_now_trigger config (3:1 ratio, min 3 holds, $20)")

        features.configuration = config
        await db.commit()
        print("Done. Current configuration keys:", list(config.keys()))


if __name__ == "__main__":
    asyncio.run(seed())
