#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed script for database subscriptions and proxy configuration.

Usage:
    python scripts/seed_database_subscriptions.py --all
    python scripts/seed_database_subscriptions.py --proxy --vendors
    python scripts/seed_database_subscriptions.py --subscriptions
    SEED_CLEAR_CONFIRMED=true python scripts/seed_database_subscriptions.py --clear
    python scripts/seed_database_subscriptions.py --clear --force-clear

This script creates:
- Proxy configuration (EZproxy example)
- Database vendors (EBSCO, ProQuest, Gale, etc.)
- Sample database subscriptions
"""

import argparse
import os
import sys
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent / "backend"))

from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.database_subscription import (
    DatabaseCategory,
    DatabaseSubscription,
    DatabaseVendor,
    ProxyConfiguration,
    ProxyType,
    SubscriptionStatus,
)


class DatabaseSubscriptionSeeder:
    """Seeder for database subscriptions and related data."""

    def __init__(self, db: Session):
        self.db = db
        self.vendors_created = 0
        self.subscriptions_created = 0
        self.proxy_created = False

    def create_proxy_configuration(self) -> ProxyConfiguration:
        """Create default EZproxy configuration."""
        print("Creating proxy configuration...")

        # Check if default proxy exists
        existing = (
            self.db.query(ProxyConfiguration)
            .filter(ProxyConfiguration.is_default == True)
            .first()
        )
        if existing:
            print("  Default proxy configuration already exists, skipping")
            return existing

        proxy = ProxyConfiguration(
            name="Library EZproxy",
            proxy_type=ProxyType.EZPROXY.value,
            ezproxy_base_url="https://proxy.l30.org",
            ezproxy_login_path="/login",
            ezproxy_url_param="url",
            onsite_ip_ranges=["192.168.1.0/24", "10.0.0.0/8"],
            requires_library_card=True,
            allows_guest_access=False,
            is_active=True,
            is_default=True,
            notes="Primary EZproxy server for remote database access",
        )
        self.db.add(proxy)
        self.db.flush()
        self.proxy_created = True
        print("  Created default EZproxy configuration")
        return proxy

    def create_vendors(self) -> dict:
        """Create database vendor records."""
        print("Creating database vendors...")

        vendors_data = [
            {
                "name": "EBSCO Information Services",
                "short_name": "EBSCO",
                "website": "https://www.ebsco.com",
                "support_url": "https://connect.ebsco.com",
                "support_email": "support@ebsco.com",
                "support_phone": "1-800-653-2726",
                "account_rep_name": "Sarah Johnson",
                "account_rep_email": "sjohnson@ebsco.com",
                "admin_portal_url": "https://admin.ebscohost.com",
            },
            {
                "name": "ProQuest LLC",
                "short_name": "ProQuest",
                "website": "https://www.proquest.com",
                "support_url": "https://support.proquest.com",
                "support_email": "support@proquest.com",
                "support_phone": "1-800-521-0600",
                "account_rep_name": "Michael Chen",
                "account_rep_email": "mchen@proquest.com",
            },
            {
                "name": "Gale, A Cengage Company",
                "short_name": "Gale",
                "website": "https://www.gale.com",
                "support_url": "https://support.gale.com",
                "support_email": "gale.technicalsupport@cengage.com",
                "support_phone": "1-800-877-4253",
            },
            {
                "name": "OverDrive, Inc.",
                "short_name": "OverDrive",
                "website": "https://company.overdrive.com",
                "support_url": "https://help.overdrive.com",
                "support_email": "support@overdrive.com",
            },
            {
                "name": "Ancestry.com Operations Inc.",
                "short_name": "Ancestry",
                "website": "https://www.ancestrylibrary.com",
                "support_email": "library@ancestry.com",
            },
            {
                "name": "Consumer Reports",
                "short_name": "CR",
                "website": "https://www.consumerreports.org",
                "support_email": "library@consumerreports.org",
            },
            {
                "name": "Mango Languages",
                "short_name": "Mango",
                "website": "https://mangolanguages.com",
                "support_email": "support@mangolanguages.com",
            },
            {
                "name": "LearningExpress, LLC",
                "short_name": "LearningExpress",
                "website": "https://www.learningexpresshub.com",
                "support_email": "support@learningexpress.com",
            },
            {
                "name": "NoveList (EBSCO)",
                "short_name": "NoveList",
                "website": "https://www.ebscohost.com/novelist",
                "support_email": "novelist@ebsco.com",
            },
            {
                "name": "Chilton Library (Gale)",
                "short_name": "Chilton",
                "website": "https://www.gale.com/c/chilton-library",
                "support_email": "gale.technicalsupport@cengage.com",
            },
        ]

        vendors = {}
        for data in vendors_data:
            existing = (
                self.db.query(DatabaseVendor)
                .filter(DatabaseVendor.name == data["name"])
                .first()
            )
            if existing:
                print(f"  Vendor '{data['short_name']}' already exists, skipping")
                vendors[data["short_name"]] = existing
                continue

            vendor = DatabaseVendor(**data)
            self.db.add(vendor)
            self.db.flush()
            vendors[data["short_name"]] = vendor
            self.vendors_created += 1
            print(f"  Created vendor: {data['short_name']}")

        self.db.commit()
        print(f"Created {self.vendors_created} vendors")
        return vendors

    def create_subscriptions(
        self, proxy: ProxyConfiguration, vendors: dict
    ) -> list:
        """Create sample database subscriptions."""
        print("Creating database subscriptions...")

        today = date.today()
        year_from_now = today + timedelta(days=365)
        six_months = today + timedelta(days=180)
        thirty_days = today + timedelta(days=30)
        expired = today - timedelta(days=30)

        subscriptions_data = [
            # Active subscriptions
            {
                "name": "Academic Search Complete",
                "short_name": "Academic Search",
                "description": "Comprehensive scholarly, multi-disciplinary full-text database with more than 8,500 full-text periodicals.",
                "category": DatabaseCategory.ACADEMIC.value,
                "subjects": ["Multidisciplinary", "Academic Research"],
                "vendor": vendors.get("EBSCO"),
                "access_url": "https://search.ebscohost.com/login.aspx?authtype=ip,uid&profile=ehost&defaultdb=a9h",
                "subscription_start": today - timedelta(days=180),
                "subscription_end": year_from_now,
                "annual_cost": Decimal("4500.00"),
                "is_featured": True,
                "display_order": 1,
            },
            {
                "name": "ProQuest Central",
                "short_name": "ProQuest Central",
                "description": "The largest multidisciplinary database, providing access to databases across all major subject areas.",
                "category": DatabaseCategory.GENERAL_REFERENCE.value,
                "subjects": ["Multidisciplinary", "News", "Business"],
                "vendor": vendors.get("ProQuest"),
                "access_url": "https://www.proquest.com/central",
                "subscription_start": today - timedelta(days=90),
                "subscription_end": year_from_now,
                "annual_cost": Decimal("6200.00"),
                "is_featured": True,
                "display_order": 2,
            },
            {
                "name": "Consumer Reports",
                "short_name": "Consumer Reports",
                "description": "Unbiased ratings and reviews for thousands of products, plus buying guides and expert advice.",
                "category": DatabaseCategory.GENERAL_REFERENCE.value,
                "subjects": ["Consumer Information", "Product Reviews"],
                "vendor": vendors.get("CR"),
                "access_url": "https://www.consumerreports.org/cro/index.htm",
                "subscription_start": today - timedelta(days=60),
                "subscription_end": year_from_now,
                "annual_cost": Decimal("850.00"),
                "is_featured": True,
                "display_order": 3,
            },
            {
                "name": "Ancestry Library Edition",
                "short_name": "Ancestry",
                "description": "Comprehensive genealogical resource with billions of historical records, family trees, and more.",
                "category": DatabaseCategory.GENEALOGY.value,
                "subjects": ["Genealogy", "Family History", "Census Records"],
                "vendor": vendors.get("Ancestry"),
                "access_url": "https://www.ancestrylibrary.com",
                "subscription_start": today - timedelta(days=120),
                "subscription_end": year_from_now,
                "annual_cost": Decimal("2800.00"),
                "requires_proxy": False,  # In-library only
                "auth_notes": "Available on library computers only. IP-authenticated.",
                "display_order": 4,
            },
            {
                "name": "Mango Languages",
                "short_name": "Mango",
                "description": "Learn over 70 languages with practical, real-world conversations and cultural insights.",
                "category": DatabaseCategory.LANGUAGE_LEARNING.value,
                "subjects": ["Language Learning", "ESL", "Foreign Languages"],
                "vendor": vendors.get("Mango"),
                "access_url": "https://learn.mangolanguages.com/login",
                "subscription_start": today - timedelta(days=200),
                "subscription_end": year_from_now,
                "annual_cost": Decimal("3200.00"),
                "is_featured": True,
                "display_order": 5,
            },
            {
                "name": "LearningExpress Library",
                "short_name": "LearningExpress",
                "description": "Interactive practice tests, tutorials, and e-books for academic and career success.",
                "category": DatabaseCategory.TEST_PREP.value,
                "subjects": ["Test Preparation", "GED", "Career", "College Prep"],
                "vendor": vendors.get("LearningExpress"),
                "access_url": "https://www.learningexpresshub.com",
                "subscription_start": today - timedelta(days=150),
                "subscription_end": year_from_now,
                "annual_cost": Decimal("1800.00"),
                "display_order": 6,
            },
            {
                "name": "NoveList Plus",
                "short_name": "NoveList",
                "description": "Discover your next great read with recommendations, read-alikes, and reading lists.",
                "category": DatabaseCategory.GENERAL_REFERENCE.value,
                "subjects": ["Book Recommendations", "Reading Lists"],
                "vendor": vendors.get("NoveList"),
                "access_url": "https://search.ebscohost.com/login.aspx?authtype=ip,uid&profile=novp",
                "subscription_start": today - timedelta(days=100),
                "subscription_end": year_from_now,
                "annual_cost": Decimal("1200.00"),
                "display_order": 7,
            },
            {
                "name": "Chilton Library",
                "short_name": "Chilton",
                "description": "Online automotive repair information covering most makes and models from 1940 to today.",
                "category": DatabaseCategory.AUTOMOTIVE.value,
                "subjects": ["Automotive Repair", "Car Maintenance", "DIY"],
                "vendor": vendors.get("Chilton"),
                "access_url": "https://www.gale.com/c/chilton-library",
                "subscription_start": today - timedelta(days=80),
                "subscription_end": year_from_now,
                "annual_cost": Decimal("950.00"),
                "display_order": 8,
            },
            {
                "name": "Gale OneFile: News",
                "short_name": "Gale News",
                "description": "Access to major newspapers including The New York Times, The Washington Post, and more.",
                "category": DatabaseCategory.NEWSPAPERS.value,
                "subjects": ["News", "Current Events", "Newspapers"],
                "vendor": vendors.get("Gale"),
                "access_url": "https://go.gale.com/ps/start.do?p=STND",
                "subscription_start": today - timedelta(days=250),
                "subscription_end": year_from_now,
                "annual_cost": Decimal("2100.00"),
                "display_order": 9,
            },
            {
                "name": "Health Reference Center Academic",
                "short_name": "Health Reference",
                "description": "Full-text medical journals, magazines, reference books, and multimedia for health research.",
                "category": DatabaseCategory.HEALTH.value,
                "subjects": ["Health", "Medicine", "Wellness"],
                "vendor": vendors.get("Gale"),
                "access_url": "https://go.gale.com/ps/start.do?p=HRCA",
                "subscription_start": today - timedelta(days=180),
                "subscription_end": year_from_now,
                "annual_cost": Decimal("1650.00"),
                "display_order": 10,
            },
            # Expiring soon subscription
            {
                "name": "Business Source Complete",
                "short_name": "Business Source",
                "description": "Full-text business database providing scholarly journals and business periodicals.",
                "category": DatabaseCategory.BUSINESS.value,
                "subjects": ["Business", "Management", "Economics"],
                "vendor": vendors.get("EBSCO"),
                "access_url": "https://search.ebscohost.com/login.aspx?authtype=ip,uid&profile=ehost&defaultdb=bth",
                "subscription_start": today - timedelta(days=335),
                "subscription_end": thirty_days,
                "status": SubscriptionStatus.EXPIRING_SOON.value,
                "annual_cost": Decimal("3800.00"),
                "renewal_notes": "Vendor offered 5% discount for multi-year renewal",
                "display_order": 11,
            },
            # Children's database
            {
                "name": "Kids InfoBits",
                "short_name": "Kids InfoBits",
                "description": "Age-appropriate content for elementary students with magazines, news, and reference materials.",
                "category": DatabaseCategory.CHILDREN.value,
                "subjects": ["Elementary Education", "Homework Help"],
                "vendor": vendors.get("Gale"),
                "access_url": "https://go.gale.com/ps/start.do?p=ITKE",
                "subscription_start": today - timedelta(days=200),
                "subscription_end": year_from_now,
                "annual_cost": Decimal("750.00"),
                "patron_types_allowed": ["child", "teen", "adult"],
                "display_order": 12,
            },
            # Teen database
            {
                "name": "Student Resources in Context",
                "short_name": "Student Resources",
                "description": "Cross-curricular content for middle and high school students.",
                "category": DatabaseCategory.TEEN.value,
                "subjects": ["High School", "Research", "Homework"],
                "vendor": vendors.get("Gale"),
                "access_url": "https://go.gale.com/ps/start.do?p=SUIC",
                "subscription_start": today - timedelta(days=150),
                "subscription_end": year_from_now,
                "annual_cost": Decimal("1100.00"),
                "patron_types_allowed": ["teen", "adult"],
                "display_order": 13,
            },
        ]

        subscriptions = []
        for data in subscriptions_data:
            # Extract vendor
            vendor = data.pop("vendor", None)

            existing = (
                self.db.query(DatabaseSubscription)
                .filter(DatabaseSubscription.name == data["name"])
                .first()
            )
            if existing:
                print(f"  Subscription '{data['short_name']}' already exists, skipping")
                subscriptions.append(existing)
                continue

            subscription = DatabaseSubscription(
                **data,
                vendor_id=vendor.id if vendor else None,
                proxy_config_id=proxy.id if proxy else None,
                requires_proxy=data.get("requires_proxy", True),
            )
            self.db.add(subscription)
            self.db.flush()
            subscriptions.append(subscription)
            self.subscriptions_created += 1
            print(f"  Created subscription: {data['short_name']}")

        self.db.commit()
        print(f"Created {self.subscriptions_created} subscriptions")
        return subscriptions

    def clear_data(self):
        """Clear all database subscription data."""
        print("Clearing database subscription data...")

        # Delete in order due to foreign keys
        from app.models.database_subscription import (
            DatabaseAccessLog,
            DatabaseRenewalNotification,
            DatabaseUsageStats,
        )

        counts = {
            "notifications": self.db.query(DatabaseRenewalNotification).delete(),
            "access_logs": self.db.query(DatabaseAccessLog).delete(),
            "usage_stats": self.db.query(DatabaseUsageStats).delete(),
            "subscriptions": self.db.query(DatabaseSubscription).delete(),
            "vendors": self.db.query(DatabaseVendor).delete(),
            "proxy_configs": self.db.query(ProxyConfiguration).delete(),
        }

        self.db.commit()

        print("Deleted:")
        for table, count in counts.items():
            print(f"  {table}: {count}")

    def print_summary(self):
        """Print summary of seeded data."""
        print("\n" + "=" * 50)
        print("DATABASE SUBSCRIPTION SEED SUMMARY")
        print("=" * 50)

        proxy_count = self.db.query(ProxyConfiguration).count()
        vendor_count = self.db.query(DatabaseVendor).count()
        sub_count = self.db.query(DatabaseSubscription).count()
        active_count = (
            self.db.query(DatabaseSubscription)
            .filter(DatabaseSubscription.is_active == True)
            .count()
        )
        featured_count = (
            self.db.query(DatabaseSubscription)
            .filter(DatabaseSubscription.is_featured == True)
            .count()
        )

        print(f"\nProxy Configurations: {proxy_count}")
        print(f"Database Vendors: {vendor_count}")
        print(f"Total Subscriptions: {sub_count}")
        print(f"  - Active: {active_count}")
        print(f"  - Featured: {featured_count}")

        # Show categories
        from sqlalchemy import func

        categories = (
            self.db.query(
                DatabaseSubscription.category, func.count(DatabaseSubscription.id)
            )
            .group_by(DatabaseSubscription.category)
            .all()
        )

        print("\nSubscriptions by Category:")
        for category, count in sorted(categories, key=lambda x: x[0]):
            print(f"  - {category.replace('_', ' ').title()}: {count}")

        print("=" * 50)


def main():
    parser = argparse.ArgumentParser(
        description="Seed database subscriptions and proxy configuration"
    )
    parser.add_argument(
        "--all", action="store_true", help="Create all seed data"
    )
    parser.add_argument(
        "--proxy", action="store_true", help="Create proxy configuration"
    )
    parser.add_argument(
        "--vendors", action="store_true", help="Create vendor records"
    )
    parser.add_argument(
        "--subscriptions", action="store_true", help="Create subscription records"
    )
    parser.add_argument(
        "--clear", action="store_true", help="Clear all subscription data"
    )
    parser.add_argument(
        "--force-clear",
        action="store_true",
        help="Allow destructive clear without SEED_CLEAR_CONFIRMED=true",
    )
    parser.add_argument(
        "--summary", action="store_true", help="Print data summary only"
    )

    args = parser.parse_args()

    # Default to --all if no specific options provided
    if not any([args.all, args.proxy, args.vendors, args.subscriptions, args.clear, args.summary]):
        args.all = True

    db = SessionLocal()
    try:
        seeder = DatabaseSubscriptionSeeder(db)

        if args.clear:
            if not args.force_clear and os.getenv("SEED_CLEAR_CONFIRMED", "").lower() != "true":
                print("❌ Refusing to clear subscription data without confirmation.")
                print("   Set SEED_CLEAR_CONFIRMED=true or pass --force-clear to proceed.")
                return
            seeder.clear_data()
            return

        if args.summary:
            seeder.print_summary()
            return

        proxy = None
        vendors = {}

        if args.all or args.proxy:
            proxy = seeder.create_proxy_configuration()

        if args.all or args.vendors:
            vendors = seeder.create_vendors()

        if args.all or args.subscriptions:
            # Need proxy and vendors for subscriptions
            if not proxy:
                proxy = seeder.create_proxy_configuration()
            if not vendors:
                vendors = seeder.create_vendors()
            seeder.create_subscriptions(proxy, vendors)

        seeder.print_summary()

    finally:
        db.close()


if __name__ == "__main__":
    main()
