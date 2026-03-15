#!/usr/bin/env python3
"""
Create test users for development/testing environments.

SECURITY WARNING: This script creates users with test passwords.
It is blocked from running in production environments.

Required environment variables:
- DATABASE_URL: PostgreSQL connection string
- TEST_PASSWORD_SUPERADMIN: Password for superadmin@lsc.org
- TEST_PASSWORD_ADMIN: Password for admin@lsc.org
- TEST_PASSWORD_STAFF: Password for staff@lsc.org
- TEST_PASSWORD_PATRON: Password for patron@lsc.org
- TEST_PASSWORD_CHILD: Password for child@lsc.org
- TEST_PASSWORD_BOOKMOBILE: Password for bookmobile@lsc.org
- TEST_PASSWORD_HOMEBOND: Password for homebond@lsc.org
"""
import sys
sys.path.insert(0, '/opt/lsc/backend')
import os
import asyncio

from passlib.context import CryptContext
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from app.models.user import User, UserRole
from app.core.database import Base

# SECURITY: Block execution in production environment
if os.environ.get("ENVIRONMENT", "").lower() == "production":
    print("ERROR: Cannot create test users in production environment!")
    print("This script is only for development and testing.")
    sys.exit(1)

# Database connection - require DATABASE_URL to be set (no hardcoded fallback)
DATABASE_URL = os.environ.get("DATABASE_URL")
if not DATABASE_URL:
    print("ERROR: DATABASE_URL environment variable is required")
    sys.exit(1)

engine = create_async_engine(DATABASE_URL, echo=False)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Test users to create - passwords from environment variables
# Each should be set in .env or passed as environment variables
test_users = [
    # SUPER_ADMIN - Full system access
    {
        "email": "superadmin@lsc.org",
        "password": os.getenv("TEST_PASSWORD_SUPERADMIN", ""),
        "first_name": "Super",
        "last_name": "Admin",
        "role": UserRole.SUPER_ADMIN,
    },
    # ADMIN - System administration
    {
        "email": "admin@lsc.org",
        "password": os.getenv("TEST_PASSWORD_ADMIN", ""),
        "first_name": "Admin",
        "last_name": "User",
        "role": UserRole.ADMIN,
    },
    # DIRECTOR - Library Director
    {
        "email": "director@lsc.org",
        "password": os.getenv("TEST_PASSWORD_DIRECTOR", ""),
        "first_name": "Library",
        "last_name": "Director",
        "role": UserRole.DIRECTOR,
    },
    # LEGAL - Legal counsel
    {
        "email": "legal@lsc.org",
        "password": os.getenv("TEST_PASSWORD_LEGAL", ""),
        "first_name": "Legal",
        "last_name": "Counsel",
        "role": UserRole.LEGAL,
    },
    # STAFF - General staff
    {
        "email": "staff@lsc.org",
        "password": os.getenv("TEST_PASSWORD_STAFF", ""),
        "first_name": "Staff",
        "last_name": "Member",
        "role": UserRole.STAFF,
    },
    # STAFF - Main branch
    {
        "email": "staff.main@lsc.org",
        "password": os.getenv("TEST_PASSWORD_STAFF_MAIN", ""),
        "first_name": "Main",
        "last_name": "Branch Staff",
        "role": UserRole.STAFF,
    },
    # STAFF - Downtown branch
    {
        "email": "staff.downtown@lsc.org",
        "password": os.getenv("TEST_PASSWORD_STAFF_DOWNTOWN", ""),
        "first_name": "Downtown",
        "last_name": "Branch Staff",
        "role": UserRole.STAFF,
    },
    # PATRON - Regular patron
    {
        "email": "patron@lsc.org",
        "password": os.getenv("TEST_PASSWORD_PATRON", ""),
        "first_name": "Patron",
        "last_name": "User",
        "role": UserRole.PATRON,
    },
    # PATRON - Guardian (for CHILD user)
    {
        "email": "guardian@lsc.org",
        "password": os.getenv("TEST_PASSWORD_GUARDIAN", ""),
        "first_name": "Guardian",
        "last_name": "Parent",
        "role": UserRole.PATRON,
    },
    # CHILD - Child patron (linked to guardian)
    {
        "email": "child@lsc.org",
        "password": os.getenv("TEST_PASSWORD_CHILD", ""),
        "first_name": "Child",
        "last_name": "User",
        "role": UserRole.CHILD,
        "parent_email": "guardian@lsc.org",  # Will be linked via parent_guardian_id
    },
    # BOOKMOBILE - Bookmobile staff
    {
        "email": "bookmobile@lsc.org",
        "password": os.getenv("TEST_PASSWORD_BOOKMOBILE", ""),
        "first_name": "Book",
        "last_name": "Mobile",
        "role": UserRole.BOOKMOBILE,
    },
    # HOMEBOND - HomeDelivery delivery
    {
        "email": "homebond@lsc.org",
        "password": os.getenv("TEST_PASSWORD_HOMEBOND", ""),
        "first_name": "Home",
        "last_name": "Bond",
        "role": UserRole.HOMEBOND,
    },
]

async def create_users():
    """Create test users with support for parent-child relationships"""
    print("🌱 Creating test users...\n")

    # Validate that all passwords are provided
    missing_passwords = []
    for user in test_users:
        if not user["password"]:
            missing_passwords.append(f"TEST_PASSWORD_{user['email'].split('@')[0].upper()}")

    if missing_passwords:
        print("ERROR: The following password environment variables are required but not set:")
        for var in missing_passwords:
            print(f"  - {var}")
        sys.exit(1)

    async with async_session() as session:
        async with session.begin():
            guardian_id = None

            # First pass: Create/update users, identify guardian
            for user_data in test_users:
                # Check if user exists
                result = await session.execute(
                    text("SELECT id FROM users WHERE email = :email"),
                    {"email": user_data["email"]}
                )
                existing = result.fetchone()

                # Store guardian ID for later use with child
                if user_data["email"] == "guardian@lsc.org":
                    if existing:
                        guardian_id = existing[0]
                    else:
                        # Guardian will be created in this loop, need to get ID after insert
                        pass

                if existing:
                    # Update existing user
                    await session.execute(
                        text("""
                            UPDATE users
                            SET password_hash = :pwd, role = :role,
                                first_name = :first, last_name = :last
                            WHERE email = :email
                        """),
                        {
                            "email": user_data["email"],
                            "pwd": pwd_context.hash(user_data["password"]),
                            "role": user_data["role"].value,
                            "first": user_data["first_name"],
                            "last": user_data["last_name"],
                        }
                    )
                    print(f"✓ Updated {user_data['email']:<30} ({user_data['role'].value})")
                else:
                    # Insert new user
                    if user_data["role"] != UserRole.CHILD:  # Handle child separately
                        await session.execute(
                            text("""
                                INSERT INTO users (email, password_hash, first_name, last_name, role,
                                                 is_active, reading_minutes_owed, reading_minutes_logged,
                                                 failed_login_attempts, email_verified, track_reading_history,
                                                 parent_guardian_id)
                                VALUES (:email, :pwd, :first, :last, :role,
                                        :is_active, :minutes_owed, :minutes_logged,
                                        :failed_logins, :email_verified, :track_history, :parent_id)
                            """),
                            {
                                "email": user_data["email"],
                                "pwd": pwd_context.hash(user_data["password"]),
                                "first": user_data["first_name"],
                                "last": user_data["last_name"],
                                "role": user_data["role"].value,
                                "is_active": True,
                                "minutes_owed": 0,
                                "minutes_logged": 0,
                                "failed_logins": 0,
                                "email_verified": True,
                                "track_history": True,
                                "parent_id": None,
                            }
                        )

                        # If this is guardian, get the ID
                        if user_data["email"] == "guardian@lsc.org":
                            result = await session.execute(
                                text("SELECT id FROM users WHERE email = :email"),
                                {"email": user_data["email"]}
                            )
                            guardian_id = result.fetchone()[0]

                        print(f"✓ Created {user_data['email']:<30} ({user_data['role'].value})")

            # Second pass: Create/update child users linked to guardian
            for user_data in test_users:
                if user_data["role"] == UserRole.CHILD:
                    result = await session.execute(
                        text("SELECT id, parent_guardian_id FROM users WHERE email = :email"),
                        {"email": user_data["email"]}
                    )
                    existing = result.fetchone()

                    if existing:
                        # Update existing child
                        await session.execute(
                            text("""
                                UPDATE users
                                SET password_hash = :pwd, role = :role,
                                    first_name = :first, last_name = :last,
                                    parent_guardian_id = :parent_id
                                WHERE email = :email
                            """),
                            {
                                "email": user_data["email"],
                                "pwd": pwd_context.hash(user_data["password"]),
                                "role": user_data["role"].value,
                                "first": user_data["first_name"],
                                "last": user_data["last_name"],
                                "parent_id": guardian_id,
                            }
                        )
                        status = f"✓ Updated"
                    else:
                        # Insert new child
                        await session.execute(
                            text("""
                                INSERT INTO users (email, password_hash, first_name, last_name, role,
                                                 is_active, reading_minutes_owed, reading_minutes_logged,
                                                 failed_login_attempts, email_verified, track_reading_history,
                                                 parent_guardian_id)
                                VALUES (:email, :pwd, :first, :last, :role,
                                        :is_active, :minutes_owed, :minutes_logged,
                                        :failed_logins, :email_verified, :track_history, :parent_id)
                            """),
                            {
                                "email": user_data["email"],
                                "pwd": pwd_context.hash(user_data["password"]),
                                "first": user_data["first_name"],
                                "last": user_data["last_name"],
                                "role": user_data["role"].value,
                                "is_active": True,
                                "minutes_owed": 0,
                                "minutes_logged": 0,
                                "failed_logins": 0,
                                "email_verified": True,
                                "track_history": True,
                                "parent_id": guardian_id,
                            }
                        )
                        status = f"✓ Created"

                    print(f"{status} {user_data['email']:<30} ({user_data['role'].value}) [Guardian: {guardian_id}]")

    # Verify
    async with async_session() as session:
        result = await session.execute(
            text("SELECT email, role FROM users ORDER BY role")
        )
        rows = result.fetchall()
        print("\n=== All Users ===")
        for row in rows:
            print(f"  {row[0]:<25} {row[1]}")

    print(f"\n✅ Test users setup complete!")

if __name__ == "__main__":
    asyncio.run(create_users())
