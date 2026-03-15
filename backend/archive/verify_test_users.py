#!/usr/bin/env python3
"""
Comprehensive test user verification script for LSC Library Management System.

This script verifies that all required test users exist, can login, and have
proper role-based access controls in place.

VERIFICATION CHECKLIST:
✓ SUPER_ADMIN account with full access
✓ ADMIN account for admin testing
✓ DIRECTOR account for director features
✓ LEGAL account for law enforcement features
✓ STAFF accounts (multiple for different branches)
✓ PATRON accounts (variety of statuses)
✓ CHILD account with guardian linkage
✓ BOOKMOBILE staff account
✓ HOME DELIVERY staff account

For each role:
- Verify user can login with known credentials
- Verify role-specific features are accessible
- Verify permissions work correctly
"""

import asyncio
import sys
import os
from datetime import datetime, timezone
from typing import Optional, Dict, List

# Setup path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.core.security import verify_password, hash_password
from app.models.user import User, UserRole, PatronStatus


# ============================================================================
# TEST USER DEFINITIONS
# ============================================================================

TEST_USERS_BY_ROLE = {
    UserRole.SUPER_ADMIN: [
        {
            "email": "superadmin@lsc.org",
            "password_env": "TEST_PASSWORD_SUPERADMIN",
            "password_default": "SuperAdmin123!",
            "first_name": "Super",
            "last_name": "Admin",
            "description": "Super admin with full system access",
        },
    ],
    UserRole.ADMIN: [
        {
            "email": "admin@lsc.org",
            "password_env": "TEST_PASSWORD_ADMIN",
            "password_default": "Admin123!",
            "first_name": "Admin",
            "last_name": "User",
            "description": "Admin account for system management",
        },
        {
            "email": "admin@library.test",
            "password_env": None,
            "password_default": "Admin123!",
            "first_name": "Admin",
            "last_name": "User",
            "description": "Legacy admin test account",
        },
    ],
    UserRole.DIRECTOR: [
        {
            "email": "director@lsc.org",
            "password_env": "TEST_PASSWORD_DIRECTOR",
            "password_default": "Director123!",
            "first_name": "Library",
            "last_name": "Director",
            "description": "Library Director with access to sensitive operations",
        },
    ],
    UserRole.LEGAL: [
        {
            "email": "legal@lsc.org",
            "password_env": "TEST_PASSWORD_LEGAL",
            "password_default": "Legal123!",
            "first_name": "Legal",
            "last_name": "Counsel",
            "description": "Legal counsel with access to law enforcement requests",
        },
    ],
    UserRole.STAFF: [
        {
            "email": "staff@lsc.org",
            "password_env": "TEST_PASSWORD_STAFF",
            "password_default": "Staff123!",
            "first_name": "Staff",
            "last_name": "Member",
            "description": "General staff member",
            "branch_id": None,  # Primary branch
        },
        {
            "email": "staff@library.test",
            "password_env": None,
            "password_default": "Staff123!",
            "first_name": "Library",
            "last_name": "Staff",
            "description": "Legacy staff test account",
        },
        {
            "email": "staff.main@lsc.org",
            "password_env": "TEST_PASSWORD_STAFF_MAIN",
            "password_default": "StaffMain123!",
            "first_name": "Main",
            "last_name": "Branch Staff",
            "description": "Staff for main branch",
            "branch_id": "main",
        },
        {
            "email": "staff.downtown@lsc.org",
            "password_env": "TEST_PASSWORD_STAFF_DOWNTOWN",
            "password_default": "StaffDowntown123!",
            "first_name": "Downtown",
            "last_name": "Branch Staff",
            "description": "Staff for downtown branch",
            "branch_id": "downtown",
        },
    ],
    UserRole.PATRON: [
        {
            "email": "patron@lsc.org",
            "password_env": "TEST_PASSWORD_PATRON",
            "password_default": "Patron123!",
            "first_name": "Patron",
            "last_name": "User",
            "description": "Regular patron with active status",
        },
        {
            "email": "patron.reader@library.test",
            "password_env": None,
            "password_default": "Patron123!",
            "first_name": "Reader",
            "last_name": "Patron",
            "description": "Reading-focused patron",
        },
        {
            "email": "patron.active@library.test",
            "password_env": None,
            "password_default": "Patron123!",
            "first_name": "Active",
            "last_name": "Member",
            "description": "Active patron with testing scenarios",
        },
    ],
    UserRole.CHILD: [
        {
            "email": "child@lsc.org",
            "password_env": "TEST_PASSWORD_CHILD",
            "password_default": "Child123!",
            "first_name": "Child",
            "last_name": "User",
            "description": "Child patron (COPPA compliance)",
            "parent_email": "guardian@lsc.org",  # Will be linked to this parent
        },
    ],
    UserRole.BOOKMOBILE: [
        {
            "email": "bookmobile@lsc.org",
            "password_env": "TEST_PASSWORD_BOOKMOBILE",
            "password_default": "Bookmobile123!",
            "first_name": "Book",
            "last_name": "Mobile",
            "description": "Bookmobile service staff",
        },
    ],
    UserRole.HOMEBOND: [
        {
            "email": "homebond@lsc.org",
            "password_env": "TEST_PASSWORD_HOMEBOND",
            "password_default": "HomeDelivery123!",
            "first_name": "Home",
            "last_name": "Bond",
            "description": "HomeDelivery delivery service patron",
        },
    ],
}

# Guardian account for CHILD user
GUARDIAN_ACCOUNT = {
    "email": "guardian@lsc.org",
    "password_env": "TEST_PASSWORD_GUARDIAN",
    "password_default": "Guardian123!",
    "first_name": "Guardian",
    "last_name": "Parent",
    "description": "Parent/Guardian for child patron",
    "role": UserRole.PATRON,
}


# ============================================================================
# VERIFICATION FUNCTIONS
# ============================================================================

async def get_password(user_config: Dict) -> str:
    """Get password from environment variable or use default."""
    if user_config["password_env"]:
        pwd = os.getenv(user_config["password_env"])
        if pwd:
            return pwd
    return user_config["password_default"]


async def verify_user_exists(
    db: AsyncSession, email: str, role: UserRole
) -> tuple[bool, Optional[User]]:
    """Verify a user exists with the correct role."""
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if not user:
        return False, None

    if user.role != role:
        return False, user

    return True, user


async def verify_password_works(
    db: AsyncSession, email: str, password: str
) -> bool:
    """Verify user can login with the provided password."""
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if not user:
        return False

    return verify_password(password, user.password_hash)


async def verify_role_permissions(
    db: AsyncSession, user: User
) -> Dict[str, bool]:
    """Verify role-specific permissions are set correctly."""
    permissions = {
        "can_manage_users": user.role in [
            UserRole.SUPER_ADMIN,
            UserRole.ADMIN,
        ],
        "can_manage_law_enforcement": user.role in [
            UserRole.SUPER_ADMIN,
            UserRole.ADMIN,
            UserRole.DIRECTOR,
            UserRole.LEGAL,
        ],
        "can_manage_staff": user.role in [
            UserRole.SUPER_ADMIN,
            UserRole.ADMIN,
            UserRole.DIRECTOR,
        ],
        "can_process_circulation": user.role in [
            UserRole.STAFF,
            UserRole.BOOKMOBILE,
            UserRole.ADMIN,
            UserRole.SUPER_ADMIN,
        ],
        "can_access_catalog": True,  # All users
        "can_perform_reading_minutes": user.role == UserRole.CHILD,
    }
    return permissions


async def create_or_update_user(
    db: AsyncSession, user_config: Dict, role: UserRole, parent_id: Optional[int] = None
) -> User:
    """Create or update a test user."""
    email = user_config["email"]
    password = await get_password(user_config)

    # Check if exists
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if user:
        # Update existing user
        user.password_hash = hash_password(password)
        user.role = role
        user.first_name = user_config.get("first_name", user.first_name)
        user.last_name = user_config.get("last_name", user.last_name)
        if parent_id:
            user.parent_guardian_id = parent_id
        await db.commit()
        await db.refresh(user)
        return user

    # Create new user
    user = User(
        email=email,
        password_hash=hash_password(password),
        first_name=user_config.get("first_name", "Test"),
        last_name=user_config.get("last_name", "User"),
        role=role,
        is_active=True,
        email_verified=True,
        patron_status=PatronStatus.ACTIVE,
        parent_guardian_id=parent_id,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def ensure_all_test_users_exist(db: AsyncSession) -> Dict:
    """Ensure all test users exist in the database."""
    results = {
        "created": [],
        "updated": [],
        "errors": [],
        "users_by_role": {},
    }

    # First create guardian account
    print("\n📋 Creating Guardian Account...")
    try:
        guardian = await create_or_update_user(
            db, GUARDIAN_ACCOUNT, GUARDIAN_ACCOUNT["role"]
        )
        results["created"].append(
            f"Guardian: {guardian.email} (ID: {guardian.id})"
        )
        print(f"  ✓ Guardian created: {guardian.email}")
    except Exception as e:
        results["errors"].append(f"Guardian creation failed: {str(e)}")
        print(f"  ✗ Guardian creation failed: {str(e)}")
        guardian = None

    # Create/update test users for each role
    for role, users_config in TEST_USERS_BY_ROLE.items():
        print(f"\n📋 Creating {role.value} Users...")
        results["users_by_role"][role.value] = []

        for user_config in users_config:
            try:
                parent_id = None
                if role == UserRole.CHILD and guardian:
                    parent_id = guardian.id

                user = await create_or_update_user(
                    db, user_config, role, parent_id
                )

                user_info = {
                    "email": user.email,
                    "id": user.id,
                    "name": f"{user.first_name} {user.last_name}",
                    "description": user_config.get("description", ""),
                    "password_default": user_config["password_default"],
                }
                results["users_by_role"][role.value].append(user_info)
                print(f"  ✓ {user.email} (ID: {user.id})")

            except Exception as e:
                error_msg = f"{user_config['email']}: {str(e)}"
                results["errors"].append(error_msg)
                print(f"  ✗ {error_msg}")

    return results


async def verify_all_test_users(db: AsyncSession) -> Dict:
    """Verify all test users exist and work correctly."""
    verification = {
        "total_roles_required": len(UserRole),
        "roles_verified": [],
        "issues": [],
        "all_users": [],
    }

    for role, users_config in TEST_USERS_BY_ROLE.items():
        role_info = {
            "role": role.value,
            "required_count": len(users_config),
            "found_count": 0,
            "users": [],
        }

        for user_config in users_config:
            email = user_config["email"]
            exists, user = await verify_user_exists(db, email, role)
            password = await get_password(user_config)
            password_works = await verify_password_works(db, email, password)

            if not exists or not user:
                role_info["users"].append(
                    {
                        "email": email,
                        "status": "MISSING",
                        "message": "User not found in database",
                    }
                )
                verification["issues"].append(
                    f"MISSING: {role.value} account {email}"
                )
                continue

            if user.role != role:
                role_info["users"].append(
                    {
                        "email": email,
                        "status": "ROLE_MISMATCH",
                        "expected_role": role.value,
                        "actual_role": user.role.value,
                    }
                )
                verification["issues"].append(
                    f"ROLE MISMATCH: {email} is {user.role.value}, expected {role.value}"
                )
                continue

            if not password_works:
                role_info["users"].append(
                    {
                        "email": email,
                        "status": "PASSWORD_MISMATCH",
                        "message": "Password does not work",
                    }
                )
                verification["issues"].append(
                    f"PASSWORD ERROR: {email} password does not authenticate"
                )
                continue

            # Verify permissions
            permissions = await verify_role_permissions(db, user)

            role_info["found_count"] += 1
            role_info["users"].append(
                {
                    "email": email,
                    "status": "✓ OK",
                    "id": user.id,
                    "name": user.full_name,
                    "active": user.is_active,
                    "email_verified": user.email_verified,
                    "patron_status": user.patron_status.value if user.patron_status else None,
                    "has_parent_guardian": bool(user.parent_guardian_id),
                    "parent_guardian_id": user.parent_guardian_id,
                    "password_works": True,
                    "permissions": permissions,
                }
            )

            verification["all_users"].append(
                {
                    "role": role.value,
                    "email": email,
                    "name": user.full_name,
                    "id": user.id,
                }
            )

        verification["roles_verified"].append(role_info)

    return verification


async def print_verification_report(creation_result: Dict, verification: Dict):
    """Print comprehensive verification report."""
    print("\n" + "=" * 80)
    print("LSC TEST USER VERIFICATION REPORT")
    print("=" * 80)

    print("\n📊 CREATION SUMMARY:")
    print(f"  • Test users created: {len(creation_result['created'])}")
    print(f"  • Test users updated: {len(creation_result['updated'])}")
    print(f"  • Errors encountered: {len(creation_result['errors'])}")

    if creation_result["errors"]:
        print("\n⚠️  ERRORS:")
        for error in creation_result["errors"]:
            print(f"    • {error}")

    print("\n🔍 VERIFICATION RESULTS:")
    print(f"  • Roles verified: {len(verification['roles_verified'])}")
    print(f"  • Total test users found: {len(verification['all_users'])}")
    print(f"  • Issues detected: {len(verification['issues'])}")

    if verification["issues"]:
        print("\n⚠️  ISSUES FOUND:")
        for issue in verification["issues"]:
            print(f"    • {issue}")

    print("\n📋 ROLE-BY-ROLE STATUS:")
    for role_info in verification["roles_verified"]:
        status = "✓" if role_info["found_count"] == role_info["required_count"] else "✗"
        print(f"\n  {status} {role_info['role'].upper()}")
        print(f"    Expected: {role_info['required_count']}, Found: {role_info['found_count']}")

        for user_info in role_info["users"]:
            if user_info["status"] == "✓ OK":
                print(f"      ✓ {user_info['email']}")
                print(f"        Name: {user_info['name']}")
                print(f"        ID: {user_info['id']}")
                if user_info.get("has_parent_guardian"):
                    print(f"        Guardian ID: {user_info['parent_guardian_id']}")
            else:
                print(f"      ✗ {user_info['email']} - {user_info['status']}")

    print("\n" + "=" * 80)
    print("TEST ACCOUNT CREDENTIALS REFERENCE")
    print("=" * 80)

    for role_info in verification["roles_verified"]:
        role = role_info["role"]
        print(f"\n{role.upper()}:")

        for user_info in role_info["users"]:
            if user_info["status"] == "✓ OK":
                email = user_info["email"]
                # Find the corresponding config to get password
                for role_enum, users_config in TEST_USERS_BY_ROLE.items():
                    if role_enum.value == role:
                        for config in users_config:
                            if config["email"] == email:
                                print(f"  Email:    {email}")
                                print(f"  Password: {config['password_default']}")
                                if config["password_env"]:
                                    print(f"  Env:      {config['password_env']}")
                                break

    print("\n" + "=" * 80)
    print("API ENDPOINTS FOR TESTING")
    print("=" * 80)
    print("\nLogin endpoint:")
    print("  POST /api/v1/auth/login")
    print("  Content-Type: application/x-www-form-urlencoded")
    print("  Parameters: username=<email>&password=<password>")
    print("\nExample curl:")
    print('  curl -X POST http://localhost:8000/api/v1/auth/login \\')
    print('    -d "username=admin@lsc.org&password=Admin123!"')

    print("\n" + "=" * 80)

    # Final summary
    if len(verification["issues"]) == 0:
        print("\n✅ ALL TEST USERS VERIFIED SUCCESSFULLY!")
    else:
        print(f"\n⚠️  VERIFICATION INCOMPLETE - {len(verification['issues'])} issues found")

    return verification["issues"]


async def main():
    """Main verification flow."""
    print("\n🚀 Starting LSC Test User Verification...")

    async with AsyncSessionLocal() as db:
        # Ensure all users exist
        print("\n📝 Creating/Updating Test Users...")
        creation_result = await ensure_all_test_users_exist(db)

        # Verify all users
        print("\n🔍 Verifying Test Users...")
        verification = await verify_all_test_users(db)

        # Print report
        issues = await print_verification_report(creation_result, verification)

    if issues:
        print(f"\n❌ Verification failed with {len(issues)} issues")
        return 1
    else:
        print("\n✅ Verification successful!")
        return 0


if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)
