#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed database subscriptions with sample data for testing.

Usage:
  python scripts/seed_database_subscriptions.py --all
  python scripts/seed_database_subscriptions.py --vendors
  python scripts/seed_database_subscriptions.py --subscriptions
"""
import asyncio
import argparse
from datetime import date, timedelta
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app.core.config import get_settings
from app.models.database_subscription import (
    DatabaseVendor,
    DatabaseSubscription,
    ProxyConfiguration,
    SubscriptionStatus,
)

settings = get_settings()


async def seed_vendors(session: AsyncSession):
    """Create sample database vendors."""
    vendors_data = [
        {
            "name": "Gale/Cengage Learning",
            "account_rep_name": "John Smith",
            "account_rep_email": "john.smith@gale.cengage.com",
            "account_rep_phone": "(800) 877-4253",
            "support_email": "support@gale.cengage.com",
            "support_phone": "(800) 877-4253",
            "website": "https://www.gale.cengage.com",
            "is_active": True,
        },
        {
            "name": "EBSCO Information Services",
            "account_rep_name": "Sarah Johnson",
            "account_rep_email": "sjohnson@ebsco.com",
            "account_rep_phone": "(800) 653-2726",
            "support_email": "techsupport@ebscohost.com",
            "support_phone": "(800) 653-2726",
            "website": "https://www.ebsco.com",
            "is_active": True,
        },
        {
            "name": "ProQuest",
            "account_rep_name": "Michael Chen",
            "account_rep_email": "mchen@proquest.com",
            "account_rep_phone": "(734) 761-4700",
            "support_email": "support@proquest.com",
            "support_phone": "(734) 761-4700",
            "website": "https://www.proquest.com",
            "is_active": True,
        },
        {
            "name": "JSTOR",
            "account_rep_name": "Emily Davis",
            "account_rep_email": "edavis@jstor.org",
            "account_rep_phone": "(609) 258-4900",
            "support_email": "support@jstor.org",
            "support_phone": "(609) 258-4900",
            "website": "https://www.jstor.org",
            "is_active": True,
        },
        {
            "name": "Oxford University Press",
            "account_rep_name": "Robert Wilson",
            "account_rep_email": "rwilson@oup.com",
            "account_rep_phone": "(212) 726-6000",
            "support_email": "digital.support@oup.com",
            "support_phone": "(212) 726-6000",
            "website": "https://www.oxfordbibliographies.com",
            "is_active": True,
        },
    ]

    vendors = []
    for vendor_data in vendors_data:
        vendor = DatabaseVendor(**vendor_data)
        session.add(vendor)
        vendors.append(vendor)

    await session.flush()
    print(f"✓ Created {len(vendors)} vendors")
    return vendors


async def seed_proxy_configs(session: AsyncSession):
    """Create sample proxy configurations."""
    configs_data = [
        {
            "name": "EZproxy - Main",
            "proxy_type": "ezproxy",
            "ezproxy_base_url": "https://proxy.library2030.org",
            "ezproxy_login_path": "/login",
            "ezproxy_url_param": "url",
            "is_active": True,
        },
        {
            "name": "OpenAthens - Main",
            "proxy_type": "openathens",
            "openathens_org_id": "library2030",
            "openathens_entity_id": "https://library2030.org/sp",
            "is_active": False,
        },
    ]

    configs = []
    for config_data in configs_data:
        config = ProxyConfiguration(**config_data)
        session.add(config)
        configs.append(config)

    await session.flush()
    print(f"✓ Created {len(configs)} proxy configurations")
    return configs


async def seed_subscriptions(session: AsyncSession, vendors, configs):
    """Create sample database subscriptions."""
    today = date.today()

    subscriptions_data = [
        {
            "vendor_id": vendors[0].id,  # Gale
            "proxy_config_id": configs[0].id,
            "name": "Gale Academic OneFile",
            "category": "general_academic",
            "description": "Comprehensive full-text academic content across multiple disciplines",
            "subscription_start": today,
            "subscription_end": today + timedelta(days=365),
            "is_active": True,
            "is_expiring_soon": False,
            "annual_cost": 5000.00,
            "contract_number": "GAC-2024-001",
            "renewal_reminder_days": 60,
        },
        {
            "vendor_id": vendors[1].id,  # EBSCO
            "proxy_config_id": configs[0].id,
            "name": "EBSCO Business Source Complete",
            "category": "business",
            "description": "Multidisciplinary business database covering management, finance, marketing",
            "subscription_start": today - timedelta(days=100),
            "subscription_end": today + timedelta(days=265),
            "is_active": True,
            "is_expiring_soon": False,
            "annual_cost": 3500.00,
            "contract_number": "EBSCO-BSC-2024",
            "renewal_reminder_days": 45,
        },
        {
            "vendor_id": vendors[2].id,  # ProQuest
            "proxy_config_id": configs[0].id,
            "name": "ProQuest Historical Newspapers",
            "category": "newspapers",
            "description": "Digitized historical newspapers from 1700s to present",
            "subscription_start": today - timedelta(days=200),
            "subscription_end": today + timedelta(days=165),
            "is_active": True,
            "is_expiring_soon": True,  # Expiring soon
            "annual_cost": 2500.00,
            "contract_number": "PQ-HN-2024-001",
            "renewal_reminder_days": 90,
            "renewal_notes": "Consider renewal with archive expansion option",
        },
        {
            "vendor_id": vendors[3].id,  # JSTOR
            "proxy_config_id": configs[0].id,
            "name": "JSTOR Collections Bundle",
            "category": "multidisciplinary",
            "description": "JSTOR arts, sciences, and general studies collections",
            "subscription_start": today - timedelta(days=50),
            "subscription_end": today + timedelta(days=315),
            "is_active": True,
            "is_expiring_soon": False,
            "annual_cost": 6000.00,
            "contract_number": "JSTOR-BUNDLE-2024",
            "renewal_reminder_days": 60,
        },
        {
            "vendor_id": vendors[4].id,  # Oxford
            "proxy_config_id": None,
            "name": "Oxford Bibliographies Online",
            "category": "reference",
            "description": "Expert-written bibliographic essays on academic topics",
            "subscription_start": today - timedelta(days=30),
            "subscription_end": today + timedelta(days=335),
            "is_active": True,
            "is_expiring_soon": False,
            "annual_cost": 1500.00,
            "contract_number": "OUP-OBO-2024",
            "renewal_reminder_days": 30,
        },
    ]

    subscriptions = []
    for sub_data in subscriptions_data:
        subscription = DatabaseSubscription(**sub_data)
        session.add(subscription)
        subscriptions.append(subscription)

    await session.flush()
    print(f"✓ Created {len(subscriptions)} database subscriptions")
    return subscriptions


async def main(seed_vendors_flag=True, seed_configs_flag=True, seed_subscriptions_flag=True):
    """Run the seed functions."""
    print("\n" + "="*60)
    print("Seeding Database Subscriptions")
    print("="*60 + "\n")

    # Create async engine
    engine = create_async_engine(
        settings.database_url,
        echo=False,
        future=True,
    )

    # Create async session
    async_session = sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )

    try:
        async with async_session() as session:
            vendors = []
            configs = []

            if seed_vendors_flag:
                vendors = await seed_vendors(session)

            if seed_configs_flag:
                configs = await seed_proxy_configs(session)

            if seed_subscriptions_flag and vendors:
                _ = await seed_subscriptions(session, vendors, configs)

            await session.commit()
            print("\n✓ All seed data committed successfully!")

    except Exception as e:
        print(f"\n✗ Error seeding database: {e}")
        raise
    finally:
        await engine.dispose()

    print("="*60 + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Seed database subscriptions with sample data"
    )
    parser.add_argument(
        "--all",
        action="store_true",
        help="Seed all data (vendors, configs, subscriptions)",
    )
    parser.add_argument(
        "--vendors",
        action="store_true",
        help="Seed vendors only",
    )
    parser.add_argument(
        "--subscriptions",
        action="store_true",
        help="Seed subscriptions only (requires vendors)",
    )
    parser.add_argument(
        "--configs",
        action="store_true",
        help="Seed proxy configs only",
    )

    args = parser.parse_args()

    # Determine what to seed
    if args.all:
        asyncio.run(main(True, True, True))
    elif args.vendors or args.subscriptions or args.configs:
        asyncio.run(
            main(
                seed_vendors_flag=args.vendors or args.subscriptions,
                seed_configs_flag=args.configs or args.subscriptions,
                seed_subscriptions_flag=args.subscriptions,
            )
        )
    else:
        # Default: seed all
        asyncio.run(main(True, True, True))
