#!/usr/bin/env python3
"""
Seed Permissions and Role Settings

This script populates the permissions and role_settings tables with default data.
Without this, all protected endpoints will return 403 Forbidden.

Usage (in Docker):
  docker-compose exec backend python scripts/seed_permissions_and_roles.py

Usage (local):
  cd backend && python scripts/seed_permissions_and_roles.py
"""

import asyncio
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

from app.models.permission import Permission, RolePermission, RoleSettings
from app.models.user import UserRole

DATABASE_URL = os.getenv("DATABASE_URL")

# Validate that DATABASE_URL is provided
if not DATABASE_URL:
    raise ValueError(
        "DATABASE_URL environment variable is required. "
        "Please set it before running this script. "
        "Format: postgresql+asyncpg://user:password@host:port/database_name"
    )

engine = create_async_engine(DATABASE_URL, echo=False)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

# =============================================================================
# PERMISSIONS BY CATEGORY
# =============================================================================

PERMISSIONS = [
    # Circulation Permissions
    ("circulation.checkout", "Checkout Items", "Can check out items from the library", "Circulation"),
    ("circulation.return", "Return Items", "Can return items to the library", "Circulation"),
    ("circulation.renew", "Renew Items", "Can renew borrowed items", "Circulation"),
    ("circulation.hold", "Place Holds", "Can place holds on items", "Circulation"),
    ("circulation.view_holds", "View Holds", "Can view hold queue and patron holds", "Circulation"),
    ("circulation.cancel_hold", "Cancel Holds", "Can cancel holds (own or others)", "Circulation"),
    ("circulation.manage_fines", "Manage Fines", "Can view, waive, and collect fines", "Circulation"),
    ("circulation.waive_fine", "Waive Fines", "Can waive late fees", "Circulation"),

    # Patron Management Permissions
    ("patron.view_all", "View All Patrons", "Can view patron list and details", "Patron Management"),
    ("patron.create", "Create Patron", "Can create new patron accounts", "Patron Management"),
    ("patron.edit", "Edit Patron", "Can edit patron information", "Patron Management"),
    ("patron.delete", "Delete Patron", "Can delete patron accounts", "Patron Management"),
    ("patron.view_account", "View Own Account", "Can view own patron account", "Patron Management"),
    ("patron.edit_account", "Edit Own Account", "Can edit own patron information", "Patron Management"),
    ("patron.view_history", "View Circulation History", "Can view patron's checkout history", "Patron Management"),
    ("patron.lock_unlock", "Lock/Unlock Account", "Can lock or unlock patron accounts", "Patron Management"),

    # Catalog Permissions
    ("catalog.view", "View Catalog", "Can search and browse catalog", "Catalog"),
    ("catalog.edit", "Edit Item", "Can edit catalog item metadata", "Catalog"),
    ("catalog.add", "Add Item", "Can add new items to catalog", "Catalog"),
    ("catalog.delete", "Delete Item", "Can delete items from catalog", "Catalog"),
    ("catalog.bulk_edit", "Bulk Edit", "Can bulk edit multiple items", "Catalog"),
    ("catalog.import", "Import Items", "Can import items from external sources", "Catalog"),

    # Inventory Permissions
    ("inventory.view", "View Inventory", "Can view item copies and locations", "Inventory"),
    ("inventory.edit", "Edit Inventory", "Can change item copy locations and status", "Inventory"),
    ("inventory.add_copy", "Add Copy", "Can add new copies of items", "Inventory"),
    ("inventory.remove_copy", "Remove Copy", "Can remove copies from inventory", "Inventory"),

    # Reports Permissions
    ("reports.view_circulation", "View Circulation Reports", "Can view circulation statistics", "Reports"),
    ("reports.view_financial", "View Financial Reports", "Can view financial/fine reports", "Reports"),
    ("reports.view_collection", "View Collection Reports", "Can view collection analysis reports", "Reports"),
    ("reports.export", "Export Reports", "Can export report data", "Reports"),
    ("reports.admin", "Admin Reports", "Can view admin-only reports", "Reports"),

    # Staff Administration
    ("staff.view_all", "View All Staff", "Can view staff list", "Staff Admin"),
    ("staff.manage", "Manage Staff", "Can manage staff accounts and permissions", "Staff Admin"),
    ("staff.view_logs", "View Logs", "Can view system activity logs", "Staff Admin"),
    ("staff.system_config", "System Configuration", "Can modify system settings", "Staff Admin"),

    # Learning Permissions
    ("learning.view_courses", "View Courses", "Can view available courses", "Learning"),
    ("learning.enroll", "Enroll in Courses", "Can enroll in courses", "Learning"),
    ("learning.manage_courses", "Manage Courses", "Can create and edit courses", "Learning"),
    ("learning.grade_assignments", "Grade Assignments", "Can grade course assignments", "Learning"),
    ("learning.view_progress", "View Progress", "Can view student progress", "Learning"),
    ("learning.manage_certificates", "Manage Certificates", "Can issue and revoke certificates", "Learning"),

    # Events Permissions
    ("events.view", "View Events", "Can view library events", "Events"),
    ("events.register", "Register for Events", "Can register for events", "Events"),
    ("events.manage", "Manage Events", "Can create and edit events", "Events"),
    ("events.cancel", "Cancel Events", "Can cancel events", "Events"),

    # Board Permissions
    ("board.view_minutes", "View Meeting Minutes", "Can view board meeting minutes", "Board"),
    ("board.manage_meetings", "Manage Meetings", "Can schedule and manage board meetings", "Board"),
    ("board.manage_members", "Manage Members", "Can manage board member roster", "Board"),
    ("board.vote", "Vote on Matters", "Can participate in board votes", "Board"),

    # AI Tools Permissions
    ("ai.use_ernie", "Use Ernie", "Can chat with Ernie the library cat", "AI Tools"),
    ("ai.use_reader_advisory", "Use Reader Advisory", "Can get book recommendations", "AI Tools"),
    ("ai.use_writer", "Use Writer", "Can use AI writing assistant", "AI Tools"),
    ("ai.manage_tools", "Manage AI Tools", "Can enable/disable AI tools", "AI Tools"),

    # Community Permissions
    ("community.view_announcements", "View Announcements", "Can view library announcements", "Community"),
    ("community.create_announcement", "Create Announcement", "Can create announcements", "Community"),
    ("community.view_staff_bios", "View Staff Bios", "Can view staff member information", "Community"),
    ("community.edit_staff_bios", "Edit Staff Bios", "Can edit staff member information", "Community"),

    # Digital Resources Permissions
    ("digital.access_ebooks", "Access eBooks", "Can access digital books", "Digital Resources"),
    ("digital.access_audiobooks", "Access Audiobooks", "Can access digital audiobooks", "Digital Resources"),
    ("digital.access_databases", "Access Databases", "Can access research databases", "Digital Resources"),
]

# =============================================================================
# ROLE SETTINGS CONFIGURATION
# =============================================================================

ROLE_SETTINGS_CONFIG = {
    UserRole.SUPER_ADMIN: {
        "max_checkouts": 999,
        "max_holds": 999,
        "max_renewals": 999,
        "checkout_duration_days": 365,
        "hold_duration_days": 365,
        "max_fine_amount": 0,
        "fine_exempt": True,
        "use_reading_minutes": False,
        "minutes_per_day_overdue": 0,
        "max_reading_minutes_owed": 0,
        "can_use_digital_resources": True,
        "can_access_adult_content": True,
        "can_book_meeting_rooms": True,
        "can_use_3d_printer": True,
        "requires_guardian": False,
        "home_delivery_eligible": False,
    },
    UserRole.ADMIN: {
        "max_checkouts": 50,
        "max_holds": 50,
        "max_renewals": 10,
        "checkout_duration_days": 60,
        "hold_duration_days": 30,
        "max_fine_amount": 0,
        "fine_exempt": True,
        "use_reading_minutes": False,
        "minutes_per_day_overdue": 0,
        "max_reading_minutes_owed": 0,
        "can_use_digital_resources": True,
        "can_access_adult_content": True,
        "can_book_meeting_rooms": True,
        "can_use_3d_printer": True,
        "requires_guardian": False,
        "home_delivery_eligible": False,
    },
    UserRole.STAFF: {
        "max_checkouts": 25,
        "max_holds": 25,
        "max_renewals": 5,
        "checkout_duration_days": 42,
        "hold_duration_days": 14,
        "max_fine_amount": 0,
        "fine_exempt": True,
        "use_reading_minutes": False,
        "minutes_per_day_overdue": 0,
        "max_reading_minutes_owed": 0,
        "can_use_digital_resources": True,
        "can_access_adult_content": True,
        "can_book_meeting_rooms": True,
        "can_use_3d_printer": True,
        "requires_guardian": False,
        "home_delivery_eligible": False,
    },
    UserRole.PATRON: {
        "max_checkouts": 10,
        "max_holds": 5,
        "max_renewals": 2,
        "checkout_duration_days": 21,
        "hold_duration_days": 7,
        "max_fine_amount": 2500,  # $25.00
        "fine_exempt": False,
        "use_reading_minutes": False,
        "minutes_per_day_overdue": 0,
        "max_reading_minutes_owed": 0,
        "can_use_digital_resources": True,
        "can_access_adult_content": True,
        "can_book_meeting_rooms": False,
        "can_use_3d_printer": False,
        "requires_guardian": False,
        "home_delivery_eligible": False,
    },
    UserRole.CHILD: {
        "max_checkouts": 8,
        "max_holds": 3,
        "max_renewals": 2,
        "checkout_duration_days": 21,
        "hold_duration_days": 7,
        "max_fine_amount": 0,
        "fine_exempt": True,  # Children don't pay fines, use reading minutes
        "use_reading_minutes": True,
        "minutes_per_day_overdue": 10,
        "max_reading_minutes_owed": 60,
        "can_use_digital_resources": True,
        "can_access_adult_content": False,  # Child-safe content only
        "can_book_meeting_rooms": False,
        "can_use_3d_printer": False,
        "requires_guardian": True,
        "home_delivery_eligible": False,
    },
    UserRole.BOOKMOBILE: {
        "max_checkouts": 100,
        "max_holds": 50,
        "max_renewals": 10,
        "checkout_duration_days": 28,
        "hold_duration_days": 14,
        "max_fine_amount": 0,
        "fine_exempt": True,
        "use_reading_minutes": False,
        "minutes_per_day_overdue": 0,
        "max_reading_minutes_owed": 0,
        "can_use_digital_resources": True,
        "can_access_adult_content": True,
        "can_book_meeting_rooms": False,
        "can_use_3d_printer": False,
        "requires_guardian": False,
        "home_delivery_eligible": False,
    },
    UserRole.HOMEBOND: {
        "max_checkouts": 8,
        "max_holds": 3,
        "max_renewals": 3,
        "checkout_duration_days": 28,
        "hold_duration_days": 14,
        "max_fine_amount": 0,
        "fine_exempt": True,
        "use_reading_minutes": False,
        "minutes_per_day_overdue": 0,
        "max_reading_minutes_owed": 0,
        "can_use_digital_resources": True,
        "can_access_adult_content": True,
        "can_book_meeting_rooms": False,
        "can_use_3d_printer": False,
        "requires_guardian": False,
        "home_delivery_eligible": True,  # Home delivery eligible!
    },
}

# =============================================================================
# PERMISSION ASSIGNMENTS BY ROLE
# =============================================================================

ROLE_PERMISSIONS = {
    UserRole.SUPER_ADMIN: [
        # Super admin gets ALL permissions
        perm[0] for perm in PERMISSIONS
    ],
    UserRole.ADMIN: [
        # Admin has most permissions except sensitive board/staff admin
        # Circulation
        "circulation.checkout",
        "circulation.return",
        "circulation.renew",
        "circulation.hold",
        "circulation.view_holds",
        "circulation.cancel_hold",
        "circulation.manage_fines",
        "circulation.waive_fine",
        # Patron management
        "patron.view_all",
        "patron.create",
        "patron.edit",
        "patron.delete",
        "patron.view_history",
        "patron.lock_unlock",
        # Catalog
        "catalog.view",
        "catalog.edit",
        "catalog.add",
        "catalog.delete",
        "catalog.bulk_edit",
        # Inventory
        "inventory.view",
        "inventory.edit",
        "inventory.add_copy",
        "inventory.remove_copy",
        # Reports
        "reports.view_circulation",
        "reports.view_financial",
        "reports.view_collection",
        "reports.export",
        # Learning
        "learning.view_courses",
        "learning.manage_courses",
        "learning.grade_assignments",
        "learning.view_progress",
        "learning.manage_certificates",
        # Events
        "events.view",
        "events.manage",
        "events.cancel",
        # Community
        "community.view_announcements",
        "community.create_announcement",
        "community.view_staff_bios",
        "community.edit_staff_bios",
        # Digital
        "digital.access_ebooks",
        "digital.access_audiobooks",
        "digital.access_databases",
    ],
    UserRole.STAFF: [
        # Staff has limited permissions for daily operations
        # Circulation
        "circulation.checkout",
        "circulation.return",
        "circulation.renew",
        "circulation.hold",
        "circulation.view_holds",
        "circulation.manage_fines",
        # Patron management (view and edit own account)
        "patron.view_all",
        "patron.view_account",
        "patron.edit_account",
        "patron.view_history",
        # Catalog (view only)
        "catalog.view",
        # Inventory
        "inventory.view",
        "inventory.edit",
        # Reports
        "reports.view_circulation",
        # Learning
        "learning.view_courses",
        "learning.enroll",
        "learning.view_progress",
        # Events
        "events.view",
        "events.register",
        # Community
        "community.view_announcements",
        "community.view_staff_bios",
        # Digital
        "digital.access_ebooks",
        "digital.access_audiobooks",
        "digital.access_databases",
    ],
    UserRole.PATRON: [
        # Patrons have self-service permissions
        # Circulation
        "circulation.checkout",
        "circulation.return",
        "circulation.renew",
        "circulation.hold",
        "circulation.view_holds",
        "circulation.cancel_hold",
        # Patron management (own account only)
        "patron.view_account",
        "patron.edit_account",
        # Catalog (view only)
        "catalog.view",
        # Learning
        "learning.view_courses",
        "learning.enroll",
        "learning.view_progress",
        # Events
        "events.view",
        "events.register",
        # AI
        "ai.use_ernie",
        "ai.use_reader_advisory",
        "ai.use_writer",
        # Community
        "community.view_announcements",
        "community.view_staff_bios",
        # Digital
        "digital.access_ebooks",
        "digital.access_audiobooks",
        "digital.access_databases",
    ],
    UserRole.CHILD: [
        # Children have limited self-service permissions
        # Circulation
        "circulation.checkout",
        "circulation.return",
        "circulation.renew",
        "circulation.hold",
        "circulation.view_holds",
        # Patron management (own account only)
        "patron.view_account",
        "patron.edit_account",
        # Catalog (view only)
        "catalog.view",
        # Learning
        "learning.view_courses",
        "learning.enroll",
        "learning.view_progress",
        # Events
        "events.view",
        "events.register",
        # AI
        "ai.use_ernie",
        # Community
        "community.view_announcements",
        # Digital (child-safe only)
        "digital.access_ebooks",
        "digital.access_audiobooks",
    ],
    UserRole.BOOKMOBILE: [
        # Bookmobile staff have circulation and patron permissions
        # Circulation
        "circulation.checkout",
        "circulation.return",
        "circulation.renew",
        "circulation.hold",
        "circulation.view_holds",
        "circulation.manage_fines",
        # Patron management
        "patron.view_all",
        "patron.create",
        "patron.edit",
        "patron.view_history",
        # Catalog (view only)
        "catalog.view",
        # Inventory
        "inventory.view",
        # Reports
        "reports.view_circulation",
        # Events
        "events.view",
        # Community
        "community.view_announcements",
        "community.view_staff_bios",
        # Digital
        "digital.access_ebooks",
        "digital.access_audiobooks",
    ],
    UserRole.HOMEBOND: [
        # Home delivery patrons have patron self-service permissions
        # Circulation
        "circulation.checkout",
        "circulation.return",
        "circulation.renew",
        "circulation.hold",
        "circulation.view_holds",
        # Patron management (own account only)
        "patron.view_account",
        "patron.edit_account",
        # Catalog (view only)
        "catalog.view",
        # Learning
        "learning.view_courses",
        "learning.enroll",
        "learning.view_progress",
        # Events
        "events.view",
        # AI
        "ai.use_ernie",
        "ai.use_reader_advisory",
        # Community
        "community.view_announcements",
        # Digital
        "digital.access_ebooks",
        "digital.access_audiobooks",
    ],
}


async def seed_permissions():
    """Create all permission records."""
    async with async_session() as session:
        added = 0

        for code, name, description, category in PERMISSIONS:
            # Check if permission already exists
            result = await session.execute(
                select(Permission).where(Permission.code == code)
            )
            if result.scalar_one_or_none():
                continue

            permission = Permission(
                code=code,
                name=name,
                description=description,
                category=category,
            )
            session.add(permission)
            added += 1

        await session.commit()
        print(f"✅ Created {added} permissions")
        return added


async def seed_role_permissions():
    """Assign permissions to roles."""
    async with async_session() as session:
        added = 0

        for role, permission_codes in ROLE_PERMISSIONS.items():
            for perm_code in permission_codes:
                # Get the permission
                result = await session.execute(
                    select(Permission).where(Permission.code == perm_code)
                )
                permission = result.scalar_one_or_none()

                if not permission:
                    print(f"⚠️  Permission not found: {perm_code}")
                    continue

                # Check if role permission already exists
                result = await session.execute(
                    select(RolePermission).where(
                        (RolePermission.role == role) &
                        (RolePermission.permission_id == permission.id)
                    )
                )
                if result.scalar_one_or_none():
                    continue

                role_perm = RolePermission(
                    role=role,
                    permission_id=permission.id,
                )
                session.add(role_perm)
                added += 1

        await session.commit()
        print(f"✅ Created {added} role-permission assignments")
        return added


async def seed_role_settings():
    """Create role settings for each role."""
    async with async_session() as session:
        added = 0

        for role, settings in ROLE_SETTINGS_CONFIG.items():
            # Check if role settings already exist
            result = await session.execute(
                select(RoleSettings).where(RoleSettings.role == role)
            )
            if result.scalar_one_or_none():
                continue

            role_setting = RoleSettings(
                role=role,
                **settings,
            )
            session.add(role_setting)
            added += 1

        await session.commit()
        print(f"✅ Created {added} role settings")
        return added


async def main():
    print("🌱 Seeding Permissions and Role Settings...\n")

    try:
        perms_added = await seed_permissions()
        role_perms_added = await seed_role_permissions()
        role_settings_added = await seed_role_settings()

        print(f"\n✅ Successfully seeded:")
        print(f"   - {perms_added} unique permissions")
        print(f"   - {role_perms_added} role-permission assignments")
        print(f"   - {role_settings_added} role settings")
        print(f"\n✅ All protected endpoints are now accessible!")
        print(f"\n7 roles configured:")
        for role in UserRole:
            print(f"   - {role.value}")

    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
        raise


if __name__ == "__main__":
    asyncio.run(main())
