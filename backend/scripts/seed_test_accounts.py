#!/usr/bin/env python3
"""
Seed script to populate test accounts into the database for comprehensive testing.

This script creates four test accounts with different roles:
1. Admin Account - Full system access
2. Staff Account - Staff member operations
3. Patron 1 - Regular patron with no activity
4. Patron 2 - Active patron for testing activity features

Each account includes properly hashed passwords and can be used for API testing.
"""
import asyncio
import sys
from pathlib import Path
from datetime import datetime, timezone

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.core.database import AsyncSessionLocal
from app.core.security import hash_password
from app.models.user import User, UserRole, PatronStatus, NoticePreference


# Test account definitions
TEST_ACCOUNTS = [
    {
        "email": "admin@library.test",
        "password": "Admin123!",
        "first_name": "Admin",
        "last_name": "User",
        "role": UserRole.ADMIN,
        "description": "Admin Account - Full system access"
    },
    {
        "email": "staff@library.test",
        "password": "Staff123!",
        "first_name": "Library",
        "last_name": "Staff",
        "role": UserRole.STAFF,
        "description": "Staff Account - Staff member operations"
    },
    {
        "email": "patron.reader@library.test",
        "password": "Patron123!",
        "first_name": "Reader",
        "last_name": "Patron",
        "role": UserRole.PATRON,
        "description": "Patron 1 - Regular patron"
    },
    {
        "email": "patron.active@library.test",
        "password": "Patron123!",
        "first_name": "Active",
        "last_name": "Member",
        "role": UserRole.PATRON,
        "description": "Patron 2 - Active patron for testing"
    },
]


async def seed_test_accounts():
    """
    Seed test accounts into the database.

    Creates or updates test accounts, checking for existing accounts to avoid
    duplicates. All accounts are created with proper password hashing and
    configured for testing.
    """
    async with AsyncSessionLocal() as db:
        print("\n" + "=" * 70)
        print("SEEDING TEST ACCOUNTS")
        print("=" * 70 + "\n")

        created_count = 0
        skipped_count = 0

        for account_data in TEST_ACCOUNTS:
            email = account_data["email"]

            # Check if account already exists
            result = await db.execute(
                select(User).where(User.email == email)
            )
            existing_user = result.scalar_one_or_none()

            if existing_user:
                print(f"⊘ SKIPPED: {email}")
                print(f"  ({account_data['description']})")
                print(f"  Reason: Account already exists\n")
                skipped_count += 1
                continue

            # Create new user account
            try:
                user = User(
                    email=email,
                    password_hash=hash_password(account_data["password"]),
                    first_name=account_data["first_name"],
                    last_name=account_data["last_name"],
                    role=account_data["role"],
                    is_active=True,
                    patron_status=PatronStatus.ACTIVE,
                    notice_preference=NoticePreference.EMAIL,
                    email_verified=True,  # Skip verification for test accounts
                    track_reading_history=True,
                )

                db.add(user)
                await db.flush()  # Flush to get the ID

                print(f"✓ CREATED: {email}")
                print(f"  Name: {user.full_name}")
                print(f"  Role: {user.role.value}")
                print(f"  Description: {account_data['description']}")
                print(f"  User ID: {user.id}\n")

                created_count += 1

            except IntegrityError as e:
                await db.rollback()
                print(f"✗ ERROR: {email}")
                print(f"  Reason: {str(e)}\n")
                continue
            except Exception as e:
                await db.rollback()
                print(f"✗ ERROR: {email}")
                print(f"  Reason: {str(e)}\n")
                continue

        # Commit all changes
        try:
            await db.commit()
            print("=" * 70)
            print(f"SEED COMPLETE: {created_count} created, {skipped_count} skipped")
            print("=" * 70 + "\n")
            return created_count, skipped_count
        except Exception as e:
            await db.rollback()
            print(f"\n✗ COMMIT FAILED: {str(e)}\n")
            raise


async def verify_test_accounts():
    """
    Verify that test accounts were created successfully.

    Queries the database to confirm all test accounts exist and have
    the correct properties.
    """
    async with AsyncSessionLocal() as db:
        print("=" * 70)
        print("VERIFYING TEST ACCOUNTS")
        print("=" * 70 + "\n")

        for account_data in TEST_ACCOUNTS:
            email = account_data["email"]

            # Query for the user
            result = await db.execute(
                select(User).where(User.email == email)
            )
            user = result.scalar_one_or_none()

            if user:
                print(f"✓ VERIFIED: {email}")
                print(f"  ID: {user.id}")
                print(f"  Name: {user.full_name}")
                print(f"  Role: {user.role.value}")
                print(f"  Status: {user.patron_status.value}")
                print(f"  Email Verified: {user.email_verified}")
                print(f"  Active: {user.is_active}")
                print(f"  Created: {user.created_at}\n")
            else:
                print(f"✗ NOT FOUND: {email}\n")

        # Print summary
        result = await db.execute(
            select(User).where(User.email.in_([acc["email"] for acc in TEST_ACCOUNTS]))
        )
        accounts = result.scalars().all()
        print("=" * 70)
        print(f"VERIFICATION COMPLETE: {len(accounts)}/{len(TEST_ACCOUNTS)} accounts found")
        print("=" * 70 + "\n")

        return len(accounts) == len(TEST_ACCOUNTS)


async def print_test_credentials():
    """
    Print test credentials for reference.

    Displays all test account credentials in a format that's easy to
    copy and use for manual testing.
    """
    print("=" * 70)
    print("TEST ACCOUNT CREDENTIALS")
    print("=" * 70 + "\n")

    for account_data in TEST_ACCOUNTS:
        print(f"Account: {account_data['description']}")
        print(f"  Email:    {account_data['email']}")
        print(f"  Password: {account_data['password']}")
        print(f"  Role:     {account_data['role'].value}\n")

    print("=" * 70)
    print("BASE API URL: http://localhost:8000/api/v1")
    print("=" * 70 + "\n")


async def main():
    """Main entry point for the seed script."""
    try:
        # Print credentials first
        await print_test_credentials()

        # Seed accounts
        created, skipped = await seed_test_accounts()

        # Verify accounts
        success = await verify_test_accounts()

        if success or created > 0:
            print("✓ TEST ACCOUNTS SEED SCRIPT COMPLETED SUCCESSFULLY\n")
            return 0
        else:
            print("✗ TEST ACCOUNTS SEED SCRIPT FAILED\n")
            return 1

    except Exception as e:
        print(f"\n✗ Error during seeding: {str(e)}\n")
        import traceback
        traceback.print_exc()
        return 1


if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)
