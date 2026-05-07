# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Comprehensive seed data for L30 reading programs with all features.

Creates:
1. Reading Programs (6 programs across age groups)
2. User Registrations (20+ users across programs)
3. Reading Log Entries (50+ entries with varied progress)
4. Reading Prizes (5-8 prizes per program with varied types and quantities)
5. Prize Redemptions (10-15 per program with varied statuses)
6. Certificate Templates (4 templates with different designs)
7. Completion Certificates (15-20 certificates with achievement data)
8. Leaderboards (5-8 leaderboards with different scopes and periods)
9. Leaderboard Entries (20-30 per leaderboard with ranking data)
10. Leaderboard History (30-50 historical snapshots)
"""

import asyncio
import logging
import random
import string
from datetime import datetime, date, timedelta
from typing import List, Dict, Tuple

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Random seeds for reproducibility
random.seed(42)


def generate_verification_code(prefix: str, length: int = 6) -> str:
    """Generate unique verification codes."""
    chars = string.ascii_uppercase + string.digits
    return f"{prefix}-{date.today().strftime('%Y')}-{''.join(random.choices(chars, k=length))}"


def generate_certificate_code() -> str:
    """Generate certificate codes in format CERT-2026-XXXXXX."""
    return generate_verification_code("CERT", 6)


async def seed_reading_programs_full(session: AsyncSession):
    """Seed comprehensive reading program ecosystem with all features."""

    try:
        # Get admin user
        result = await session.execute(text("SELECT id, first_name FROM users WHERE patron_status = 'active' LIMIT 1"))
        admin_row = result.first()

        if not admin_row:
            logger.error("❌ No active users found. Run bootstrap seed first.")
            return False

        admin_user_id, admin_name = admin_row
        logger.info(f"🌱 Starting comprehensive reading program seeding (admin: {admin_name})...\n")

        # ===== 1. CREATE READING PROGRAMS =====
        logger.info("Step 1: Creating reading programs...")

        today = date.today()
        programs_data = [
            # Active Programs
            {
                "name": "Summer Reading Challenge 2026",
                "description": "Read 10 books this summer and win prizes! For elementary ages 6-12.",
                "type": "summer",
                "age_group": "Elementary",
                "age_min": 6,
                "age_max": 12,
                "start": today.replace(month=6, day=15),
                "end": today.replace(month=8, day=31),
                "goal_type": "books",
                "goal_value": 10,
                "active": True,
            },
            {
                "name": "Winter Reading Adventure",
                "description": "Cozy up with great books this winter! Read 6 books. All ages welcome.",
                "type": "winter",
                "age_group": "All Ages",
                "age_min": 5,
                "age_max": 99,
                "start": today.replace(month=12, day=1),
                "end": today.replace(month=2, day=28) if today.month < 3 else (today + timedelta(days=90)).replace(month=2, day=28),
                "goal_type": "books",
                "goal_value": 6,
                "active": True,
            },
            {
                "name": "Teen Summer Tech Readers 2026",
                "description": "Read about technology and science! For teens 13-18.",
                "type": "summer",
                "age_group": "Teen",
                "age_min": 13,
                "age_max": 18,
                "start": today.replace(month=6, day=1),
                "end": today.replace(month=8, day=31),
                "goal_type": "books",
                "goal_value": 8,
                "active": True,
            },
            {
                "name": "Adult Book Club Challenge 2026",
                "description": "Join our summer book club! Read and discuss with other adults.",
                "type": "summer",
                "age_group": "Adult",
                "age_min": 19,
                "age_max": 64,
                "start": today.replace(month=6, day=1),
                "end": today.replace(month=8, day=31),
                "goal_type": "books",
                "goal_value": 5,
                "active": True,
            },
            {
                "name": "Spring Reading Marathon 2026",
                "description": "Upcoming spring challenge - sign up now!",
                "type": "special",
                "age_group": "All Ages",
                "age_min": 5,
                "age_max": 99,
                "start": today.replace(month=3, day=21),
                "end": today.replace(month=5, day=20),
                "goal_type": "books",
                "goal_value": 7,
                "active": False,
            },
            {
                "name": "Fall Reading Challenge 2025",
                "description": "Completed fall challenge - check results in library.",
                "type": "special",
                "age_group": "Children",
                "age_min": 6,
                "age_max": 12,
                "start": date(2025, 9, 1),
                "end": date(2025, 11, 30),
                "goal_type": "books",
                "goal_value": 6,
                "active": False,
            },
        ]

        program_ids = []
        for prog in programs_data:
            result = await session.execute(
                text("""
                INSERT INTO reading_programs
                (name, description, program_type, age_group, target_age_min, target_age_max,
                 start_date, end_date, reading_goal_type, reading_goal_value, is_active,
                 is_school_program, created_by_id, grade_levels, reading_levels)
                VALUES (:name, :desc, :ptype, :age_group, :age_min, :age_max, :start, :end,
                        :goal_type, :goal_value, :is_active, false, :user_id, '[]'::json, '[]'::json)
                RETURNING id
                """),
                {
                    "name": prog["name"],
                    "desc": prog["description"],
                    "ptype": prog["type"],
                    "age_group": prog["age_group"],
                    "age_min": prog["age_min"],
                    "age_max": prog["age_max"],
                    "start": prog["start"],
                    "end": prog["end"],
                    "goal_type": prog["goal_type"],
                    "goal_value": prog["goal_value"],
                    "is_active": prog["active"],
                    "user_id": admin_user_id,
                },
            )
            prog_id = result.scalar()
            program_ids.append((prog_id, prog["name"], prog["goal_value"], prog["goal_type"]))

        logger.info(f"✅ Created {len(program_ids)} reading programs\n")

        # ===== 2. CREATE USER REGISTRATIONS =====
        logger.info("Step 2: Creating user registrations...")

        # Get 20+ active users
        result = await session.execute(
            text("""
            SELECT id FROM users
            WHERE patron_status = 'active'
            ORDER BY RANDOM()
            LIMIT 25
            """)
        )
        available_users = [row[0] for row in result.fetchall()]

        if len(available_users) < 5:
            logger.warning(f"⚠️  Only {len(available_users)} active users found")

        registration_ids = []
        for prog_id, prog_name, goal_value, goal_type in program_ids:
            # Register 3-5 random users per program
            num_registrations = random.randint(3, 5)
            selected_users = random.sample(available_users, min(num_registrations, len(available_users)))

            for user_id in selected_users:
                # Personalized goal (±20% of program goal)
                personal_goal = int(goal_value * random.uniform(0.8, 1.2))

                result = await session.execute(
                    text("""
                    INSERT INTO reading_registrations
                    (user_id, program_id, registered_at, goal_target)
                    VALUES (:uid, :pid, :reg_date, :goal)
                    RETURNING id
                    """),
                    {
                        "uid": user_id,
                        "pid": prog_id,
                        "reg_date": datetime.now(),
                        "goal": personal_goal,
                    },
                )
                reg_id = result.scalar()
                registration_ids.append((reg_id, prog_id, user_id, goal_value, goal_type))

        logger.info(f"✅ Created {len(registration_ids)} user registrations\n")

        # ===== 3. CREATE READING LOG ENTRIES =====
        logger.info("Step 3: Creating reading log entries with varied progress...")

        log_entry_count = 0
        for reg_id, prog_id, user_id, goal_value, goal_type in registration_ids:
            # Find program dates
            prog = next((p for p in program_ids if p[0] == prog_id), None)
            if not prog:
                continue

            # Find program start/end dates from programs_data
            prog_info = next((p for p in programs_data if p["name"] == prog[1]), None)
            if not prog_info:
                continue

            prog_start = prog_info["start"]
            prog_end = prog_info["end"]

            # Determine progress scenario
            days_elapsed = (today - prog_start).days if prog_start < today else 0
            progress_scenario = random.choice(["just_started", "halfway", "completed"])

            if days_elapsed > 60:
                # Can be any scenario
                progress_scenario = random.choice(["halfway", "completed", "completed"])
            elif days_elapsed > 30:
                progress_scenario = random.choice(["just_started", "halfway"])

            # Generate log entries based on scenario
            if progress_scenario == "just_started":
                progress_steps = [0.10]  # 10% of goal
            elif progress_scenario == "halfway":
                progress_steps = [0.10, 0.50]  # 10%, 50%
            else:  # completed
                progress_steps = [0.10, 0.25, 0.50, 0.75, 1.0 + random.uniform(0, 0.2)]  # 10% to 120%

            for idx, progress_ratio in enumerate(progress_steps):
                log_date = prog_start + timedelta(
                    days=int((idx + 1) * max(1, days_elapsed) / (len(progress_steps) + 1))
                )

                if log_date > today:
                    log_date = today - timedelta(days=random.randint(1, 5))

                # Calculate reading amounts
                if goal_type == "books":
                    books = int(goal_value * progress_ratio)
                    minutes = books * random.randint(200, 400)
                    pages = minutes // 2
                else:  # minutes
                    minutes = int(goal_value * progress_ratio)
                    books = minutes // 300
                    pages = minutes // 2

                title = f"Book {idx + 1}"
                authors = [
                    "Sarah Anderson", "Michael Chen", "Emma Watson", "James Miller",
                    "Lisa Kumar", "David Thompson", "Rachel Green", "Alex Turner"
                ]
                author = random.choice(authors)

                await session.execute(
                    text("""
                    INSERT INTO reading_log_entries
                    (registration_id, logged_at, books_read, minutes_read, pages_read,
                     title, author, notes, rating)
                    VALUES (:reg, :logged, :books, :mins, :pages, :title, :author, :notes, :rating)
                    """),
                    {
                        "reg": reg_id,
                        "logged": log_date,
                        "books": books,
                        "mins": minutes,
                        "pages": pages,
                        "title": title,
                        "author": author,
                        "notes": f"Reading log entry - {progress_scenario} scenario",
                        "rating": random.randint(3, 5),
                    },
                )
                log_entry_count += 1

        logger.info(f"✅ Created {log_entry_count} reading log entries\n")

        # ===== 4. CREATE READING PRIZES =====
        logger.info("Step 4: Creating reading prizes for each program...")

        prize_data_templates = [
            {
                "name": "Reading Bookmark Pack",
                "type": "physical",
                "value": "5 bookmarks",
                "threshold_type": "books",
                "threshold_value": 5,
                "quantity": None,  # unlimited
            },
            {
                "name": "$5 eBook Credit",
                "type": "digital",
                "value": "$5 eBook credit",
                "threshold_type": "books",
                "threshold_value": 10,
                "quantity": 100,
            },
            {
                "name": "Author Visit Experience",
                "type": "experience",
                "value": "Library author visit",
                "threshold_type": "books",
                "threshold_value": 15,
                "quantity": 5,
            },
            {
                "name": "Week Warrior Badge",
                "type": "badge",
                "value": "Digital badge",
                "threshold_type": "streak",
                "threshold_value": 7,
                "quantity": None,  # unlimited
            },
            {
                "name": "Reading Champion Certificate",
                "type": "certificate",
                "value": "Achievement certificate",
                "threshold_type": "streak",
                "threshold_value": 30,
                "quantity": None,  # unlimited
            },
            {
                "name": "Medal of Excellence",
                "type": "physical",
                "value": "Reading medal",
                "threshold_type": "minutes",
                "threshold_value": 1000,
                "quantity": 50,
            },
            {
                "name": "Awards Ceremony Invitation",
                "type": "experience",
                "value": "End-of-program awards event",
                "threshold_type": "books",
                "threshold_value": 20,
                "quantity": 20,
            },
            {
                "name": "Audiobook Credit",
                "type": "digital",
                "value": "1 month audiobook credit",
                "threshold_type": "books",
                "threshold_value": 12,
                "quantity": 75,
            },
        ]

        prize_ids = []
        for prog_id, prog_name, _, _ in program_ids:
            # Select 5-8 random prizes for this program
            num_prizes = random.randint(5, 8)
            selected_prizes = random.sample(prize_data_templates, min(num_prizes, len(prize_data_templates)))

            for prize_template in selected_prizes:
                available_from = today - timedelta(days=random.randint(1, 30))
                available_until = today + timedelta(days=random.randint(30, 180))

                result = await session.execute(
                    text("""
                    INSERT INTO reading_prizes
                    (program_id, name, description, prize_type, prize_value, image_url,
                     threshold_type, threshold_value, quantity_available, quantity_redeemed,
                     is_active, available_from, available_until, sort_order, created_by_id)
                    VALUES (:pid, :name, :desc, :type, :value, :img,
                            :th_type, :th_val, :qty, 0, true, :from, :until, :order, :user_id)
                    RETURNING id
                    """),
                    {
                        "pid": prog_id,
                        "name": prize_template["name"],
                        "desc": f"Prize for {prog_name}",
                        "type": prize_template["type"],
                        "value": prize_template["value"],
                        "img": None,
                        "th_type": prize_template["threshold_type"],
                        "th_val": prize_template["threshold_value"],
                        "qty": prize_template["quantity"],
                        "from": available_from,
                        "until": available_until,
                        "order": random.randint(1, 100),
                        "user_id": admin_user_id,
                    },
                )
                prize_id = result.scalar()
                prize_ids.append((prize_id, prog_id))

        logger.info(f"✅ Created {len(prize_ids)} reading prizes\n")

        # ===== 5. CREATE PRIZE REDEMPTIONS =====
        logger.info("Step 5: Creating prize redemptions with varied statuses...")

        redemption_count = 0
        for prize_id, prog_id in prize_ids:
            # 10-15 redemptions per program (distribute across prizes)
            num_redemptions = random.randint(2, 3)

            for _ in range(num_redemptions):
                user_id = random.choice(available_users)

                # Find matching registration
                reg = next(
                    (r for r in registration_ids if r[1] == prog_id and r[2] == user_id),
                    None,
                )
                reg_id = reg[0] if reg else None

                # Vary statuses
                status = random.choice(["pending", "pending", "approved", "delivered", "delivered", "cancelled"])

                claimed_at = datetime.now() - timedelta(days=random.randint(1, 60))
                approved_at = (
                    claimed_at + timedelta(days=random.randint(1, 10))
                    if status in ["approved", "delivered"]
                    else None
                )
                delivered_at = (
                    approved_at + timedelta(days=random.randint(1, 5))
                    if status == "delivered"
                    else None
                )
                cancelled_at = (
                    claimed_at + timedelta(days=random.randint(1, 5))
                    if status == "cancelled"
                    else None
                )

                verification_code = generate_verification_code("PRIZE")

                await session.execute(
                    text("""
                    INSERT INTO prize_redemptions
                    (prize_id, user_id, registration_id, verification_code, status,
                     claimed_at, approved_at, delivered_at, cancelled_at,
                     approved_by_id, delivery_method, approval_notes)
                    VALUES (:prize_id, :user_id, :reg_id, :code, :status,
                            :claimed, :approved, :delivered, :cancelled,
                            :approver_id, :method, :notes)
                    """),
                    {
                        "prize_id": prize_id,
                        "user_id": user_id,
                        "reg_id": reg_id,
                        "code": verification_code,
                        "status": status,
                        "claimed": claimed_at,
                        "approved": approved_at,
                        "delivered": delivered_at,
                        "cancelled": cancelled_at,
                        "approver_id": admin_user_id if status in ["approved", "delivered"] else None,
                        "method": random.choice(["in_person", "email", "mail"]) if status != "cancelled" else None,
                        "notes": f"Redemption for prize claim",
                    },
                )
                redemption_count += 1

        logger.info(f"✅ Created {redemption_count} prize redemptions\n")

        # ===== 6. CREATE CERTIFICATE TEMPLATES =====
        logger.info("Step 6: Creating certificate templates...")

        template_data = [
            {
                "name": "Basic Reading Achievement",
                "desc": "Organization-wide default certificate template",
                "program_id": None,  # Organization default
                "title_text": "Certificate of Reading Achievement",
                "congrats": "Congratulations!",
                "recognition": "has successfully completed a reading program and demonstrated commitment to literacy.",
                "bg_color": "#FFFFFF",
                "accent_color": "#0066CC",
                "border_style": "simple",
                "include_logo": True,
                "include_seal": True,
                "is_default": True,
            },
            {
                "name": "Summer Challenge Completion",
                "desc": "Certificate for summer reading program completions",
                "program_id": program_ids[0][0],  # Summer program
                "title_text": "Summer Reading Challenge Certificate",
                "congrats": "Amazing Achievement!",
                "recognition": "has completed the Summer Reading Challenge 2026 and earned the title of Summer Reader.",
                "bg_color": "#FFF8DC",
                "accent_color": "#FF8C00",
                "border_style": "ornate",
                "include_logo": True,
                "include_seal": True,
                "is_default": False,
            },
            {
                "name": "Winter Wonder Reader",
                "desc": "Certificate for winter reading program participants",
                "program_id": program_ids[1][0],  # Winter program
                "title_text": "Winter Wonder Reader Certificate",
                "congrats": "Bravo!",
                "recognition": "has embraced the winter reading adventure and discovered the joy of reading during winter.",
                "bg_color": "#E0F4FF",
                "accent_color": "#0099FF",
                "border_style": "modern",
                "include_logo": True,
                "include_seal": True,
                "is_default": False,
            },
            {
                "name": "School Partnership Reading",
                "desc": "Certificate for school partnership program completions",
                "program_id": None,
                "title_text": "School Partnership Reading Certificate",
                "congrats": "Excellent Work!",
                "recognition": "has demonstrated outstanding reading achievement through our school partnership program.",
                "bg_color": "#F0F8F0",
                "accent_color": "#228B22",
                "border_style": "simple",
                "include_logo": True,
                "include_seal": True,
                "is_default": False,
            },
        ]

        template_ids = []
        for template in template_data:
            result = await session.execute(
                text("""
                INSERT INTO certificate_templates
                (name, description, program_id, title_text, congratulations_text, recognition_text,
                 background_color, accent_color, border_style, include_logo, include_seal,
                 is_active, is_default, created_by_id)
                VALUES (:name, :desc, :prog_id, :title, :congrats, :recog,
                        :bg, :accent, :border, :logo, :seal, true, :default, :user_id)
                RETURNING id
                """),
                {
                    "name": template["name"],
                    "desc": template["desc"],
                    "prog_id": template["program_id"],
                    "title": template["title_text"],
                    "congrats": template["congrats"],
                    "recog": template["recognition"],
                    "bg": template["bg_color"],
                    "accent": template["accent_color"],
                    "border": template["border_style"],
                    "logo": template["include_logo"],
                    "seal": template["include_seal"],
                    "default": template["is_default"],
                    "user_id": admin_user_id,
                },
            )
            template_id = result.scalar()
            template_ids.append(template_id)

        logger.info(f"✅ Created {len(template_ids)} certificate templates\n")

        # ===== 7. CREATE COMPLETION CERTIFICATES =====
        logger.info("Step 7: Creating completion certificates...")

        cert_count = 0
        for reg_id, prog_id, user_id, goal_value, goal_type in registration_ids:
            # 40% of registrations get certificates (simulating program completions)
            if random.random() > 0.4:
                continue

            cert_code = generate_certificate_code()

            # Find matching program for template
            prog_info = next((p for p in programs_data if p["name"] == next(
                (info[1] for info in program_ids if info[0] == prog_id), None
            )), None)

            template_id = random.choice(template_ids)
            is_verified = random.choice([True, True, False])
            verified_by = admin_user_id if is_verified else None

            # Achievement data - most completed at or above goal
            achievement = int(goal_value * random.uniform(0.8, 1.3))

            issued_at = datetime.now() - timedelta(days=random.randint(1, 90))
            verified_at = (
                issued_at + timedelta(days=random.randint(1, 7))
                if is_verified
                else None
            )
            emailed_at = (
                issued_at + timedelta(days=random.randint(7, 14))
                if random.random() > 0.3
                else None
            )

            await session.execute(
                text("""
                INSERT INTO completion_certificates
                (certificate_code, user_id, program_id, registration_id, template_id,
                 completion_date, reading_goal_achieved, reading_goal_target,
                 issued_at, certificate_pdf_url, digital_badge_url,
                 is_verified, verified_by_id, verified_at, emailed_to, email_sent_at)
                VALUES (:code, :user_id, :prog_id, :reg_id, :template_id,
                        :comp_date, :achieved, :target,
                        :issued, :pdf_url, :badge_url,
                        :verified, :verified_by, :verified_at, :email, :email_sent)
                """),
                {
                    "code": cert_code,
                    "user_id": user_id,
                    "prog_id": prog_id,
                    "reg_id": reg_id,
                    "template_id": template_id,
                    "comp_date": date.today(),
                    "achieved": achievement,
                    "target": goal_value,
                    "issued": issued_at,
                    "pdf_url": f"https://certificates.example.com/{cert_code}.pdf",
                    "badge_url": f"https://badges.example.com/reading-{cert_code}.png",
                    "verified": is_verified,
                    "verified_by": verified_by,
                    "verified_at": verified_at,
                    "email": f"user{user_id}@example.com" if emailed_at else None,
                    "email_sent": emailed_at,
                },
            )
            cert_count += 1

        logger.info(f"✅ Created {cert_count} completion certificates\n")

        # ===== 8. CREATE LEADERBOARDS =====
        logger.info("Step 8: Creating leaderboards...")

        leaderboard_data = [
            {
                "name": "Summer 2026 All-Time Leaderboard",
                "type": "program",
                "period": "all_time",
                "prog_id": program_ids[0][0],  # Summer program
                "metric": "books",
                "period_start": program_ids[0][0],  # Will use program dates
            },
            {
                "name": "Monthly Readers June 2026",
                "type": "program",
                "period": "monthly",
                "prog_id": program_ids[0][0],
                "metric": "books",
                "period_start": None,
            },
            {
                "name": "Teen Speed Readers 2026",
                "type": "age_group",
                "period": "all_time",
                "prog_id": None,
                "metric": "minutes",
                "period_start": None,
            },
            {
                "name": "Global Reading Champion",
                "type": "global",
                "period": "all_time",
                "prog_id": None,
                "metric": "books",
                "period_start": None,
            },
            {
                "name": "Weekly Weekend Warriors",
                "type": "program",
                "period": "weekly",
                "prog_id": program_ids[0][0],
                "metric": "minutes",
                "period_start": None,
            },
            {
                "name": "Regional Readers",
                "type": "regional",
                "period": "monthly",
                "prog_id": None,
                "metric": "books",
                "period_start": None,
            },
            {
                "name": "Monthly Achievers",
                "type": "program",
                "period": "monthly",
                "prog_id": program_ids[1][0],  # Winter program
                "metric": "books",
                "period_start": None,
            },
        ]

        leaderboard_ids = []
        for lb_data in leaderboard_data:
            # Determine period dates
            today = date.today()
            if lb_data["period"] == "all_time":
                period_start = today - timedelta(days=365)
                period_end = today + timedelta(days=30)
            elif lb_data["period"] == "yearly":
                period_start = date(today.year, 1, 1)
                period_end = date(today.year, 12, 31)
            elif lb_data["period"] == "monthly":
                period_start = today.replace(day=1)
                if today.month == 12:
                    period_end = date(today.year + 1, 1, 31)
                else:
                    period_end = date(today.year, today.month + 1, 1) - timedelta(days=1)
            else:  # weekly
                period_start = today - timedelta(days=today.weekday())
                period_end = period_start + timedelta(days=6)

            result = await session.execute(
                text("""
                INSERT INTO leaderboards
                (name, description, leaderboard_type, period, program_id, age_group,
                 metric, period_start, period_end, is_active, is_public,
                 min_entries_to_rank, show_top_n, created_by_id)
                VALUES (:name, :desc, :type, :period, :prog_id, :age_group,
                        :metric, :start, :end, true, true, 1, 100, :user_id)
                RETURNING id
                """),
                {
                    "name": lb_data["name"],
                    "desc": f"Leaderboard for {lb_data['name']}",
                    "type": lb_data["type"],
                    "period": lb_data["period"],
                    "prog_id": lb_data["prog_id"],
                    "age_group": "teen_13_18" if lb_data["type"] == "age_group" else None,
                    "metric": lb_data["metric"],
                    "start": period_start,
                    "end": period_end,
                    "user_id": admin_user_id,
                },
            )
            lb_id = result.scalar()
            leaderboard_ids.append((lb_id, lb_data["metric"]))

        logger.info(f"✅ Created {len(leaderboard_ids)} leaderboards\n")

        # ===== 9. CREATE LEADERBOARD ENTRIES =====
        logger.info("Step 9: Creating leaderboard entries with rankings...")

        entry_count = 0
        for lb_id, metric in leaderboard_ids:
            # 20-30 entries per leaderboard
            num_entries = random.randint(20, 30)
            selected_users = random.sample(available_users, min(num_entries, len(available_users)))

            for rank, user_id in enumerate(selected_users, 1):
                # Score varies by metric and rank (higher rank = higher score)
                if metric == "books":
                    base_score = random.randint(5, 50)
                    score = base_score * (1 + (num_entries - rank) / num_entries)
                else:  # minutes
                    base_score = random.randint(100, 1000)
                    score = base_score * (1 + (num_entries - rank) / num_entries)

                score = int(score)

                # Calculate percentile
                percentile = int((num_entries - rank) / num_entries * 100)

                # Badges
                is_top_10 = rank <= 10
                is_top_50 = rank <= 50
                is_top_100 = rank <= 100
                is_champion = rank == 1

                # Previous rank (some entries are new)
                previous_rank = None
                rank_change = None
                if random.random() > 0.3:  # 70% have previous rank
                    previous_rank = rank + random.randint(-10, 10)
                    previous_rank = max(1, min(num_entries, previous_rank))
                    rank_change = previous_rank - rank

                last_entry_at = datetime.now() - timedelta(days=random.randint(0, 30))
                entries_count = random.randint(1, 20)

                await session.execute(
                    text("""
                    INSERT INTO leaderboard_entries
                    (leaderboard_id, user_id, rank, score, percentile,
                     is_tied, is_new_entry, previous_rank, rank_change,
                     is_top_10, is_top_50, is_top_100, is_champion,
                     entries_count, last_entry_at)
                    VALUES (:lb_id, :user_id, :rank, :score, :pct,
                            false, :new, :prev_rank, :change,
                            :top10, :top50, :top100, :champ,
                            :entries, :last_entry)
                    """),
                    {
                        "lb_id": lb_id,
                        "user_id": user_id,
                        "rank": rank,
                        "score": score,
                        "pct": percentile,
                        "new": previous_rank is None,
                        "prev_rank": previous_rank,
                        "change": rank_change,
                        "top10": is_top_10,
                        "top50": is_top_50,
                        "top100": is_top_100,
                        "champ": is_champion,
                        "entries": entries_count,
                        "last_entry": last_entry_at,
                    },
                )
                entry_count += 1

        logger.info(f"✅ Created {entry_count} leaderboard entries\n")

        # ===== 10. CREATE LEADERBOARD HISTORY =====
        logger.info("Step 10: Creating leaderboard history for trend analysis...")

        history_count = 0
        for lb_id, metric in leaderboard_ids:
            # Get current entries for this leaderboard
            result = await session.execute(
                text("""
                SELECT user_id, rank, score FROM leaderboard_entries
                WHERE leaderboard_id = :lb_id
                """),
                {"lb_id": lb_id},
            )
            current_entries = result.fetchall()

            # Create historical snapshots (5-7 days ago)
            for days_back in range(5, 12, 2):
                snapshot_date = today - timedelta(days=days_back)

                for user_id, current_rank, current_score in current_entries[:20]:  # Top 20 only for history
                    # Simulate historical rank/score changes
                    hist_rank = current_rank + random.randint(-5, 5)
                    hist_rank = max(1, min(100, hist_rank))
                    hist_score = current_score + random.randint(-20, 20)
                    hist_score = max(0, hist_score)

                    await session.execute(
                        text("""
                        INSERT INTO leaderboard_history
                        (leaderboard_id, user_id, rank, score, snapshot_date)
                        VALUES (:lb_id, :user_id, :rank, :score, :snap_date)
                        """),
                        {
                            "lb_id": lb_id,
                            "user_id": user_id,
                            "rank": hist_rank,
                            "score": hist_score,
                            "snap_date": snapshot_date,
                        },
                    )
                    history_count += 1

        logger.info(f"✅ Created {history_count} leaderboard history entries\n")

        # ===== COMMIT ALL CHANGES =====
        await session.commit()

        # Summary
        logger.info("=" * 70)
        logger.info("✅ SEED DATA CREATION COMPLETE!")
        logger.info("=" * 70)
        logger.info(f"Reading Programs:        {len(program_ids)} created")
        logger.info(f"User Registrations:      {len(registration_ids)} created")
        logger.info(f"Reading Log Entries:     {log_entry_count} created")
        logger.info(f"Reading Prizes:          {len(prize_ids)} created")
        logger.info(f"Prize Redemptions:       {redemption_count} created")
        logger.info(f"Certificate Templates:   {len(template_ids)} created")
        logger.info(f"Completion Certificates: {cert_count} created")
        logger.info(f"Leaderboards:            {len(leaderboard_ids)} created")
        logger.info(f"Leaderboard Entries:     {entry_count} created")
        logger.info(f"Leaderboard History:     {history_count} created")
        logger.info(f"\nTotal seed records:      {len(program_ids) + len(registration_ids) + log_entry_count + len(prize_ids) + redemption_count + len(template_ids) + cert_count + len(leaderboard_ids) + entry_count + history_count} records")
        logger.info("=" * 70 + "\n")

        return True

    except Exception as e:
        logger.error(f"❌ Error: {e}", exc_info=True)
        await session.rollback()
        return False


async def main():
    """Run the seed function."""
    async with AsyncSessionLocal() as session:
        success = await seed_reading_programs_full(session)
        return 0 if success else 1


if __name__ == "__main__":
    exit_code = asyncio.run(main())
    exit(exit_code)
