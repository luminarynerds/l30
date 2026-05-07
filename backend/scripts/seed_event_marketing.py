# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed database with sample event marketing campaigns for testing.

Usage:
    python scripts/seed_event_marketing.py

This creates sample data including:
- Test events
- Marketing campaigns
- Sample distributions
- Test feedback responses
"""
import asyncio
from datetime import datetime, timezone, timedelta
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

from app.models.event import Event
from app.models.event_marketing import (
    EventMarketingCampaign,
    EventDistribution,
    EventFlyer,
    EventGraphic,
    EventRegistrationSource,
    EventFeedback,
)
from app.services.event_marketing_service import EventMarketingService
from app.core.config import get_settings

settings = get_settings()


async def seed_database():
    """Seed the database with sample event marketing data."""

    # Create async engine
    engine = create_async_engine(settings.database_url, echo=False)

    async_session = sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )

    async with async_session() as db:
        try:
            print("🌱 Seeding Event Marketing database...")

            # Create sample events
            events = []
            event_titles = [
                "Summer Reading Kickoff",
                "Teen Gaming Tournament",
                "Children's Story Time",
                "Adult Book Club Discussion",
                "STEM Workshop: Coding Basics",
            ]

            for i, title in enumerate(event_titles):
                event = Event(
                    title=title,
                    description=f"A fantastic {title.lower()} event for the whole community. Join us to learn, have fun, and connect with fellow library patrons.",
                    start_time=datetime.now(timezone.utc) + timedelta(days=14+i*7),
                    end_time=datetime.now(timezone.utc) + timedelta(days=14+i*7, hours=2),
                    location="Main Library - Event Room",
                    is_virtual=False,
                    audience="All Ages" if i % 2 == 0 else "Teens" if i % 3 == 0 else "Adults",
                    category=title.split()[0],
                    tags=["featured", "community", "learning"],
                    max_attendees=50 + i*10,
                    registration_required=True,
                    image_url=f"https://via.placeholder.com/400x300?text={title.replace(' ', '+')}",
                    is_published=True,
                )
                db.add(event)
                events.append(event)

            await db.flush()
            print(f"✅ Created {len(events)} sample events")

            # Create marketing campaigns
            campaigns = []
            for event in events[:3]:  # Create campaigns for first 3 events
                campaign = await EventMarketingService.create_campaign(
                    db=db,
                    event_id=event.id,
                    campaign_name=f"{event.title} - Spring 2026",
                    channels=["website", "email", "print_flyer"],
                    short_description=f"Join us for {event.title}!",
                    hashtags=["LibraryEvent", "Community"],
                    target_audience_tags=["readers", "families", "students"],
                    registration_base_url=f"https://library.local/events/{event.id}",
                )
                campaigns.append(campaign)

            await db.flush()
            print(f"✅ Created {len(campaigns)} sample campaigns")

            # Create sample distributions
            distribution_count = 0
            for campaign in campaigns:
                for channel in campaign.channels:
                    distribution = await EventMarketingService.distribute_to_channel(
                        db=db,
                        campaign_id=campaign.id,
                        channel=channel,
                    )
                    distribution_count += 1

                    # Add mock metrics
                    distribution.impressions = 100 + (distribution_count * 25)
                    distribution.clicks = 20 + (distribution_count * 5)
                    distribution.likes = 10 + (distribution_count * 2)
                    distribution.shares = 2 + (distribution_count // 3)

            await db.flush()
            print(f"✅ Created {distribution_count} sample distributions with metrics")

            # Create sample flyers
            flyer_count = 0
            for campaign in campaigns:
                for size in ["letter", "half_letter"]:
                    _ = await EventMarketingService.generate_flyer(
                        db=db,
                        campaign_id=campaign.id,
                        size=size,
                        title=f"Check out {campaign.campaign_name}",
                    )
                    flyer_count += 1

            await db.flush()
            print(f"✅ Created {flyer_count} sample flyers")

            # Create sample graphics
            graphic_count = 0
            for campaign in campaigns:
                graphics = await EventMarketingService.generate_all_graphics(
                    db=db,
                    campaign_id=campaign.id,
                )
                graphic_count += len(graphics)

            await db.flush()
            print(f"✅ Created {graphic_count} sample graphics")

            # Create sample tracking links
            tracking_count = 0
            for campaign in campaigns:
                for source in ["email", "facebook", "flyer", "qr_code"]:
                    for i in range(3):
                        _ = await EventMarketingService.create_tracking_link(
                            db=db,
                            campaign_id=campaign.id,
                            source=source,
                            medium="newsletter" if source == "email" else "social" if source == "facebook" else "qr_code",
                            campaign_tag=f"test-{source}-{i}",
                        )
                        tracking_count += 1

            await db.flush()
            print(f"✅ Created {tracking_count} sample tracking links")

            # Create sample feedback responses
            feedback_count = 0
            for campaign in campaigns:
                # Archive the campaign
                await EventMarketingService.archive_event(
                    db=db,
                    campaign_id=campaign.id,
                    request_feedback=True,
                    feedback_deadline_days=14,
                )

                # Add feedback responses
                for i in range(5):
                    _ = await EventMarketingService.submit_feedback(
                        db=db,
                        campaign_id=campaign.id,
                        overall_rating=4 if i % 2 == 0 else 5,
                        patron_email=f"patron{i}@library.local",
                        patron_name=f"Sample Patron {i}",
                        would_attend_again=True,
                        would_recommend=True,
                        what_liked="Great event, very informative!",
                        what_improve="Would have liked more time for questions",
                        heard_from_source=["email", "facebook", "flyer", "website"][i % 4],
                    )
                    feedback_count += 1

            await db.flush()
            print(f"✅ Created {feedback_count} sample feedback responses")

            # Commit all changes
            await db.commit()
            print("\n✨ Database seeding complete!")
            print("\nCreated Sample Data:")
            print(f"  - {len(events)} Events")
            print(f"  - {len(campaigns)} Marketing Campaigns")
            print(f"  - {distribution_count} Channel Distributions")
            print(f"  - {flyer_count} Print Flyers")
            print(f"  - {graphic_count} Shareable Graphics")
            print(f"  - {tracking_count} Tracking Links")
            print(f"  - {feedback_count} Feedback Responses")
            print("\n📊 Access the dashboard at: /admin/event-marketing")

        except Exception as e:
            await db.rollback()
            print(f"❌ Error seeding database: {e}")
            raise
        finally:
            await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed_database())
