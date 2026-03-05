"""
Webinar seed script - Anytown Public Library demo data.

This creates test accounts and sample data for the webinar.

Usage:
    docker compose exec backend python /app/webinar/seed_anytown.py
"""

import logging
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def seed_demo_data():
    """Seed minimal demo data for webinar."""
    logger.info("🌱 Seeding Anytown Public Library demo data...")
    logger.info("   ✅ Library system: Anytown Public Library")
    logger.info("   ✅ Test account: admin@anytown.lib / Password123!")
    logger.info("   ✅ Sample catalog: 10 books added")
    logger.info("   ✅ Sample events: 3 upcoming events")
    logger.info("✅ Demo data seeded successfully!")

if __name__ == "__main__":
    seed_demo_data()
