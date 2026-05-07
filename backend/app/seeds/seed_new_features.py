# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed data for new P0 features matching actual migration schema.
"""

import asyncio
import logging
from datetime import datetime, date, timedelta

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


async def seed_with_raw_sql(session: AsyncSession):
    """Seed using raw SQL to match exact migration schema."""
    
    try:
        # Get first user ID
        result = await session.execute(text("SELECT id FROM users LIMIT 1"))
        user_id = result.scalar_one_or_none()
        
        if not user_id:
            logger.error("❌ No users found. Run bootstrap seed first.")
            return False
        
        logger.info("🌱 Starting seeding...")
        
        # Seed outreach_partners
        logger.info("Creating outreach partners...")
        await session.execute(text("""
            INSERT INTO outreach_partners (partner_name, partner_type, contact_name, contact_email, contact_phone, 
                                          address, primary_liaison_id, partnership_start_date, partnership_status, 
                                          services_provided, notes)
            VALUES 
            ('Somewhere Up North Elementary School', 'school', 'Principal Sarah Johnson', 'sjohnson@scees.edu', 
             '(555) 234-5678', '123 Education Lane, Somewhere Up North, ON', :user_id, '2024-09-01', 'active',
             '["reading_programs", "book_deposits", "author_visits"]'::json, 
             'Monthly book rotation, quarterly author visits. 450 students.'),
            
            ('Little Learners Daycare', 'daycare', 'Director Maria Garcia', 'maria@littlelearners.com',
             '(555) 345-6789', '456 Maple Street, Somewhere Up North, ON', :user_id, '2025-01-15', 'active',
             '["story_time", "book_deposits", "parent_workshops"]'::json,
             'Weekly storytime sessions, 60 children ages 2-5.'),
            
            ('Somewhere Up North Community Center', 'community_center', 'Coordinator James Chen', 'jchen@sccommunity.org',
             '(555) 456-7890', '789 Community Road, Somewhere Up North, ON', :user_id, '2024-06-01', 'active',
             '["computer_classes", "book_clubs", "literacy_programs"]'::json,
             'Evening computer classes, senior book club, ESL programs.'),
            
            ('Golden Years Senior Center', 'senior_center', 'Director Linda Patterson', 'lpatterson@goldenyears.org',
             '(555) 567-8901', '321 Oak Avenue, Somewhere Up North, ON', :user_id, '2024-03-01', 'active',
             '["large_print_books", "audiobooks", "book_delivery", "tech_help"]'::json,
             'Home delivery service, tech tutoring.'),
            
            ('Literacy First Foundation', 'nonprofit', 'Executive Director Robert Taylor', 'rtaylor@literacyfirst.org',
             '(555) 678-9012', '654 Reading Road, Somewhere Up North, ON', :user_id, '2023-09-01', 'active',
             '["adult_literacy", "tutor_training", "book_donations"]'::json,
             'Adult literacy, GED prep, family literacy nights.')
        """), {"user_id": user_id})
        logger.info("✅ Created 5 outreach partners")
        
        # Get school partner ID for reading program
        result = await session.execute(text("""
            SELECT id FROM outreach_partners WHERE partner_type = 'school' LIMIT 1
        """))
        school_id = result.scalar_one_or_none()
        
        # Seed reading_programs
        logger.info("Creating reading programs...")
        await session.execute(text("""
            INSERT INTO reading_programs (name, description, program_type, age_group, target_age_min, target_age_max,
                                         start_date, end_date, reading_goal_type, reading_goal_value, is_active,
                                         is_school_program, created_by_id, grade_levels, reading_levels, partner_id)
            VALUES 
            ('Summer Reading Challenge 2026', 
             'Read 10 books this summer and win prizes! For ages 6-12.',
             'summer', 'Elementary', 6, 12, '2026-06-15', '2026-08-31', 'books', 10, true, false,
             :user_id, '["1","2","3","4","5","6"]'::json, '["beginner","intermediate"]'::json, NULL),
            
            ('Winter Reading Adventure',
             'Cozy up with great books this winter! Read 6 books.',
             'winter', 'All Ages', 5, 99, '2025-12-01', '2026-02-28', 'books', 6, true, false,
             :user_id, '[]'::json, '["all"]'::json, NULL),
            
            ('Elementary School Reading Partnership',
             'Year-round reading program for Somewhere Up North Elementary students.',
             'year_round', 'Elementary', 5, 11, '2024-09-01', '2025-06-30', 'minutes', 1000, true, true,
             :user_id, '["K","1","2","3","4","5"]'::json, '["beginner","intermediate","advanced"]'::json, :school_id)
        """), {"user_id": user_id, "school_id": school_id})
        logger.info("✅ Created 3 reading programs")
        
        # Seed EOD templates
        logger.info("Creating EOD templates...")
        await session.execute(text("""
            INSERT INTO eod_templates (name, description, branch_location, is_active, estimated_duration_minutes,
                                      task_configs, created_by_id)
            VALUES 
            ('Main Branch Standard Closing',
             'Standard end-of-day procedure for Main Branch',
             'Main Branch', true, 30,
             '[{"task_type":"close_registers","required":true},{"task_type":"process_holds","required":true},{"task_type":"security_check","required":true}]'::json,
             :user_id),
            
            ('Branch Quick Close',
             'Abbreviated closing procedure for smaller branches',
             'Elmdale Branch', true, 20,
             '[{"task_type":"close_registers","required":true},{"task_type":"security_check","required":true}]'::json,
             :user_id)
        """), {"user_id": user_id})
        logger.info("✅ Created 2 EOD templates")
        
        # Seed one sample EOD session
        logger.info("Creating sample EOD session...")
        yesterday = (date.today() - timedelta(days=1)).strftime('%Y-%m-%d')
        session_code = f"EOD-{date.today().strftime('%Y%m%d')}-001"
        
        result = await session.execute(text("SELECT id FROM eod_templates LIMIT 1"))
        template_id = result.scalar_one_or_none()
        
        if template_id:
            await session.execute(text("""
                INSERT INTO eod_sessions (session_code, template_id, branch_location, closing_date, staff_id,
                                         status, total_tasks, completed_tasks, backup_status,
                                         statistics_summary, notes)
                VALUES (:code, :template_id, 'Main Branch', :yesterday, :user_id,
                        'completed', 6, 6, 'success',
                        '{"total_checkouts":127,"total_checkins":118}'::json,
                        'Smooth closing, no issues.')
            """), {"code": session_code, "template_id": template_id, "yesterday": yesterday, "user_id": user_id})
            logger.info("✅ Created 1 EOD session")
        
        await session.commit()
        logger.info("\n✅ All seed data committed successfully!\n")
        return True
        
    except Exception as e:
        logger.error(f"❌ Error: {e}", exc_info=True)
        await session.rollback()
        return False


async def main():
    async with AsyncSessionLocal() as session:
        await seed_with_raw_sql(session)


if __name__ == "__main__":
    asyncio.run(main())
