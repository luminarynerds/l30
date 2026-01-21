#!/usr/bin/env python3
import sys
sys.path.insert(0, '/opt/lsc/backend')
import os

from passlib.context import CryptContext
from sqlalchemy import create_engine, text
from app.models.user import User, UserRole
from app.core.database import Base

# Database connection - use psycopg2 for sync access
DATABASE_URL = "postgresql://lsc:wJqDEkgqPDYKOvr07Hwc-wodhwc@database:5432/lsc_library"
engine = create_engine(DATABASE_URL)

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

# Connect and insert
with engine.connect() as conn:
    for user_data in test_users:
        # Check if user exists
        result = conn.execute(
            text("SELECT id FROM users WHERE email = :email"),
            {"email": user_data["email"]}
        )
        existing = result.fetchone()
        
        if existing:
            # Update existing user
            conn.execute(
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
            print(f"✓ Updated {user_data['email']} ({user_data['role'].value})")
        else:
            # Insert new user
            conn.execute(
                text("""
                    INSERT INTO users (email, password_hash, first_name, last_name, role)
                    VALUES (:email, :pwd, :first, :last, :role)
                """),
                {
                    "email": user_data["email"],
                    "pwd": pwd_context.hash(user_data["password"]),
                    "first": user_data["first_name"],
                    "last": user_data["last_name"],
                    "role": user_data["role"].value,
                }
            )
            print(f"✓ Created {user_data['email']} ({user_data['role'].value})")
    
    conn.commit()

# Verify
with engine.connect() as conn:
    result = conn.execute(
        text("SELECT email, role FROM users ORDER BY role")
    )
    print("\n=== All Users ===")
    for row in result:
        print(f"  {row[0]:<25} {row[1]}")
