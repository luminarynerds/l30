#!/usr/bin/env python3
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

# Database connection - use asyncpg
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://lsc:wJqDEkgqPDYKOvr07Hwc-wodhwc@database:5432/lsc_library")
engine = create_async_engine(DATABASE_URL, echo=False)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Test users to create
test_users = [
    {
        "email": "superadmin@lsc.org",
        "password": "SuperAdmin123!",
        "first_name": "Super",
        "last_name": "Admin",
        "role": UserRole.SUPER_ADMIN,
    },
    {
        "email": "admin@lsc.org",
        "password": "Admin123!",
        "first_name": "Admin",
        "last_name": "User",
        "role": UserRole.ADMIN,
    },
    {
        "email": "staff@lsc.org",
        "password": "Staff123!",
        "first_name": "Staff",
        "last_name": "Member",
        "role": UserRole.STAFF,
    },
    {
        "email": "patron@lsc.org",
        "password": "Patron123!",
        "first_name": "Patron",
        "last_name": "User",
        "role": UserRole.PATRON,
    },
    {
        "email": "child@lsc.org",
        "password": "Child123!",
        "first_name": "Child",
        "last_name": "User",
        "role": UserRole.CHILD,
    },
    {
        "email": "bookmobile@lsc.org",
        "password": "BookMobile123!",
        "first_name": "Book",
        "last_name": "Mobile",
        "role": UserRole.BOOKMOBILE,
    },
    {
        "email": "homebond@lsc.org",
        "password": "HomeBond123!",
        "first_name": "Home",
        "last_name": "Bond",
        "role": UserRole.HOMEBOND,
    },
]

async def create_users():
    """Create test users"""
    print("🌱 Creating test users...\n")

    async with async_session() as session:
        async with session.begin():
            for user_data in test_users:
                # Check if user exists
                result = await session.execute(
                    text("SELECT id FROM users WHERE email = :email"),
                    {"email": user_data["email"]}
                )
                existing = result.fetchone()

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
                    print(f"✓ Updated {user_data['email']:<25} ({user_data['role'].value})")
                else:
                    # Insert new user
                    await session.execute(
                        text("""
                            INSERT INTO users (email, password_hash, first_name, last_name, role,
                                             is_active, reading_minutes_owed, reading_minutes_logged,
                                             failed_login_attempts, email_verified, track_reading_history)
                            VALUES (:email, :pwd, :first, :last, :role,
                                    :is_active, :minutes_owed, :minutes_logged,
                                    :failed_logins, :email_verified, :track_history)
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
                        }
                    )
                    print(f"✓ Created {user_data['email']:<25} ({user_data['role'].value})")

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
