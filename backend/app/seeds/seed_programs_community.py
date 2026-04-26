"""
Seed script for programs, outreach, marketing, and community data.

Populates:
- Cultural programs (~8) with registrations (~50)
- Outreach partners (~5) with visits (~20), deposits (~5), cards (~5)
- Announcements (~10)
- Event marketing campaigns (~8) with flyers and distributions
- Volunteer hours (~100)
- Community features (staff bios, Ernie sightings, cookies)
"""

import asyncio
from datetime import datetime, timedelta, time, timezone
import random

from app.models.program import (
    Program, ProgramRegistration, ProgramAudience, LibraryProgramType,
    ProgramStatus, ProgramRegistrationStatus
)
from app.models.outreach import (
    OutreachPartner, OutreachVisit, OutreachDeposit,
    InstitutionalCard,
    PartnerType, OutreachPartnerStatus, PartnershipTier, SchoolLevel,
    VisitType, VisitStatus, DepositType, DepositStatus,
    InstitutionalCardStatus
)
from app.models.announcements import Announcement, AnnouncementPriority, AnnouncementStatus
from app.models.event_marketing import (
    EventMarketingCampaign, EventFlyer, EventDistribution,
    FlyerSize, DistributionStatus, DistributionChannel
)
from app.models.community import StaffBio, ErnieSighting, CookieOfTheWeek
from app.models.volunteer import (
    Volunteer, GeneralVolunteerHourLog, HourLogStatus,
    VolunteerStatus, VolunteerRoleCategory
)
from app.core.database import AsyncSessionLocal
from app.models.user import User
from sqlalchemy import select, func


async def seed_programs_and_registrations(session):
    """Create cultural programs with registrations."""
    print("Seeding cultural programs...")

    cultural_programs = [
        {
            "title": "Hispanic Heritage Celebration",
            "description": "Celebrate Hispanic culture with music, food, and crafts.",
            "program_type": LibraryProgramType.PERFORMANCE,
            "audience": ProgramAudience.FAMILY,
            "program_date": (datetime.now(timezone.utc) + timedelta(days=7)).date(),
            "start_time": time(14, 0),
            "end_time": time(16, 0),
            "location_name": "Main Library - Community Room",
            "max_capacity": 60,
            "registration_required": True,
            "expected_attendance": 50,
        },
        {
            "title": "Black History Month Film Series",
            "description": "Documentary screening featuring influential African American figures.",
            "program_type": LibraryProgramType.PERFORMANCE,
            "audience": ProgramAudience.ADULT,
            "program_date": (datetime.now(timezone.utc) + timedelta(days=14)).date(),
            "start_time": time(18, 0),
            "end_time": time(20, 0),
            "location_name": "Main Library - Auditorium",
            "max_capacity": 100,
            "registration_required": True,
            "expected_attendance": 75,
        },
        {
            "title": "Asian Pacific Heritage Craft Workshop",
            "description": "Learn traditional paper folding and lantern making.",
            "program_type": LibraryProgramType.ARTS_CRAFTS,
            "audience": ProgramAudience.FAMILY,
            "program_date": (datetime.now(timezone.utc) + timedelta(days=21)).date(),
            "start_time": time(10, 0),
            "end_time": time(12, 0),
            "location_name": "Main Library - Maker Space",
            "max_capacity": 40,
            "registration_required": True,
            "expected_attendance": 35,
        },
        {
            "title": "Pride Month Celebration & Rainbow Storytime",
            "description": "Inclusive storytime and community celebration.",
            "program_type": LibraryProgramType.STORYTIME,
            "audience": ProgramAudience.ALL_AGES,
            "program_date": (datetime.now(timezone.utc) + timedelta(days=28)).date(),
            "start_time": time(15, 0),
            "end_time": time(16, 0),
            "location_name": "Main Library - Children's Room",
            "max_capacity": 50,
            "registration_required": False,
            "expected_attendance": 45,
        },
        {
            "title": "Indigenous Peoples' Day Storytelling",
            "description": "Hear from local indigenous authors and storytellers.",
            "program_type": LibraryProgramType.LECTURE,
            "audience": ProgramAudience.ADULT,
            "program_date": (datetime.now(timezone.utc) + timedelta(days=35)).date(),
            "start_time": time(19, 0),
            "end_time": time(20, 30),
            "location_name": "Main Library - Community Room",
            "max_capacity": 75,
            "registration_required": True,
            "expected_attendance": 60,
        },
        {
            "title": "Diwali Light Festival",
            "description": "Celebrate Festival of Lights with lantern decorations and sweets.",
            "program_type": LibraryProgramType.PERFORMANCE,
            "audience": ProgramAudience.FAMILY,
            "program_date": (datetime.now(timezone.utc) + timedelta(days=42)).date(),
            "start_time": time(17, 0),
            "end_time": time(19, 0),
            "location_name": "Main Library - Auditorium",
            "max_capacity": 80,
            "registration_required": True,
            "expected_attendance": 70,
        },
        {
            "title": "Lunar New Year Celebration",
            "description": "Traditional games, dragon dance, and festive food.",
            "program_type": LibraryProgramType.PERFORMANCE,
            "audience": ProgramAudience.FAMILY,
            "program_date": (datetime.now(timezone.utc) + timedelta(days=49)).date(),
            "start_time": time(14, 0),
            "end_time": time(17, 0),
            "location_name": "Main Library - Community Room & Auditorium",
            "max_capacity": 100,
            "registration_required": True,
            "expected_attendance": 85,
        },
        {
            "title": "Juneteenth Freedom Festival",
            "description": "Celebrate African American freedom and culture.",
            "program_type": LibraryProgramType.PERFORMANCE,
            "audience": ProgramAudience.ALL_AGES,
            "program_date": (datetime.now(timezone.utc) + timedelta(days=56)).date(),
            "start_time": time(13, 0),
            "end_time": time(18, 0),
            "location_name": "Library & Outdoor Space",
            "max_capacity": 150,
            "registration_required": False,
            "expected_attendance": 120,
        },
    ]

    programs = []
    for prog_data in cultural_programs:
        program = Program(
            **prog_data,
            status=ProgramStatus.SCHEDULED,
            registered_count=0,
            attended_count=0,
        )
        session.add(program)
        programs.append(program)

    await session.flush()

    # Create registrations (50 total across all programs)
    # Get actual user IDs from database
    result = await session.execute(select(User.id).order_by(User.id).limit(100))
    patron_ids = list(result.scalars().all())

    if not patron_ids:
        print("  Warning: No users found in database. Skipping registrations.")
        return

    registration_count = 0
    for program in programs:
        # Random number of registrations for each program
        num_registrations = random.randint(4, 8)
        selected_patrons = random.sample(patron_ids, min(num_registrations, len(patron_ids)))

        for patron_id in selected_patrons:
            registration = ProgramRegistration(
                program_id=program.id,
                patron_id=patron_id,
                status=random.choice([
                    ProgramRegistrationStatus.REGISTERED,
                    ProgramRegistrationStatus.REGISTERED,
                    ProgramRegistrationStatus.ATTENDED,
                ]),
                attended=random.random() < 0.4,
                attended_at=datetime.now(timezone.utc) if random.random() < 0.4 else None,
            )
            session.add(registration)
            registration_count += 1

    await session.flush()
    print(f"  Created {len(programs)} cultural programs with {registration_count} registrations")


async def seed_outreach_partners(session):
    """Create outreach partners with visits and deposits."""
    print("Seeding outreach partners...")

    partners_data = [
        {
            "name": "Lincoln Elementary School",
            "partner_type": PartnerType.SCHOOL,
            "status": OutreachPartnerStatus.ACTIVE,
            "partnership_tier": PartnershipTier.SILVER,
            "address_line1": "123 Main St",
            "city": "Somewhere Up North",
            "state": "ON",
            "zip_code": "K0A 1S0",
            "primary_contact_name": "Sarah Johnson",
            "primary_contact_title": "Principal",
            "primary_contact_email": "sjohnson@lincolnelementary.edu",
            "primary_contact_phone": "613-555-0101",
            "school_level": SchoolLevel.ELEMENTARY,
            "school_district": "County District 1",
            "student_count": 450,
            "teacher_count": 25,
            "partnership_start_date": (datetime.now(timezone.utc) - timedelta(days=365)).date(),
            "allows_bulk_checkout": True,
            "allows_institutional_card": True,
            "checkout_limit": 150,
        },
        {
            "name": "L30 Middle School",
            "partner_type": PartnerType.SCHOOL,
            "status": OutreachPartnerStatus.ACTIVE,
            "partnership_tier": PartnershipTier.BRONZE,
            "address_line1": "456 Oak Ave",
            "city": "Somewhere Up North",
            "state": "ON",
            "zip_code": "K0A 1S0",
            "primary_contact_name": "Michael Chen",
            "primary_contact_title": "Librarian",
            "primary_contact_email": "mchen@l30ms.edu",
            "primary_contact_phone": "613-555-0102",
            "school_level": SchoolLevel.MIDDLE,
            "school_district": "County District 1",
            "student_count": 600,
            "teacher_count": 35,
            "partnership_start_date": (datetime.now(timezone.utc) - timedelta(days=180)).date(),
            "allows_bulk_checkout": True,
            "allows_institutional_card": True,
            "checkout_limit": 200,
        },
        {
            "name": "Community Senior Center",
            "partner_type": PartnerType.SENIOR_CENTER,
            "status": OutreachPartnerStatus.ACTIVE,
            "partnership_tier": PartnershipTier.GOLD,
            "address_line1": "789 Pine Rd",
            "city": "Somewhere Up North",
            "state": "ON",
            "zip_code": "K0A 1S0",
            "primary_contact_name": "Patricia Williams",
            "primary_contact_title": "Director",
            "primary_contact_email": "pwilliams@seniorcenter.org",
            "primary_contact_phone": "613-555-0103",
            "partnership_start_date": (datetime.now(timezone.utc) - timedelta(days=730)).date(),
            "allows_bulk_checkout": True,
            "allows_institutional_card": True,
            "checkout_limit": 100,
        },
        {
            "name": "Elmdale Early Childhood Center",
            "partner_type": PartnerType.DAYCARE,
            "status": OutreachPartnerStatus.ACTIVE,
            "partnership_tier": PartnershipTier.SILVER,
            "address_line1": "321 Elm St",
            "city": "Somewhere Up North",
            "state": "ON",
            "zip_code": "K0A 1S0",
            "primary_contact_name": "Emma Rodriguez",
            "primary_contact_title": "Center Director",
            "primary_contact_email": "erodriguez@elmdale.org",
            "primary_contact_phone": "613-555-0104",
            "partnership_start_date": (datetime.now(timezone.utc) - timedelta(days=270)).date(),
            "allows_bulk_checkout": True,
            "allows_institutional_card": True,
            "checkout_limit": 80,
        },
        {
            "name": "Community Museum",
            "partner_type": PartnerType.NONPROFIT,
            "status": OutreachPartnerStatus.ACTIVE,
            "partnership_tier": PartnershipTier.BRONZE,
            "address_line1": "555 Heritage Way",
            "city": "Somewhere Up North",
            "state": "ON",
            "zip_code": "K0A 1S0",
            "primary_contact_name": "David Matthews",
            "primary_contact_title": "Director",
            "primary_contact_email": "dmatthews@localmuseum.org",
            "primary_contact_phone": "613-555-0105",
            "partnership_start_date": (datetime.now(timezone.utc) - timedelta(days=90)).date(),
            "allows_bulk_checkout": True,
            "allows_institutional_card": False,
            "checkout_limit": 50,
        },
    ]

    partners = []
    for partner_data in partners_data:
        partner = OutreachPartner(**partner_data)
        session.add(partner)
        partners.append(partner)

    await session.flush()

    # Create visits for each partner
    visit_count = 0
    for partner in partners:
        num_visits = random.randint(3, 6)
        for i in range(num_visits):
            visit_date = datetime.now(timezone.utc) + timedelta(days=random.randint(-30, 60))
            visit = OutreachVisit(
                partner_id=partner.id,
                visit_type=random.choice([
                    VisitType.LIBRARY_TOUR,
                    VisitType.CLASSROOM_VISIT,
                    VisitType.STORYTIME,
                    VisitType.BOOK_DELIVERY,
                ]),
                status=random.choice([
                    VisitStatus.COMPLETED,
                    VisitStatus.SCHEDULED,
                    VisitStatus.CONFIRMED,
                ]),
                title=f"{partner.name} - Visit {i+1}",
                scheduled_date=visit_date.date(),
                scheduled_start_time="14:00",
                scheduled_end_time="15:30",
                location_name=partner.name,
                expected_attendees=random.randint(15, 50),
                actual_attendees=random.randint(10, 40),
                age_group=random.choice([ProgramAudience.CHILDREN, ProgramAudience.TEEN, ProgramAudience.FAMILY]),
                new_cards_issued=random.randint(0, 5),
                books_checked_out=random.randint(10, 40),
            )
            session.add(visit)
            visit_count += 1

    await session.flush()

    # Create deposits
    deposit_count = 0
    for partner in partners:
        if random.random() < 0.6:
            deposit = OutreachDeposit(
                partner_id=partner.id,
                deposit_type=DepositType.BULK_CHECKOUT,
                status=random.choice([DepositStatus.HELD, DepositStatus.HELD]),
                amount=float(random.randint(50, 200)),
                collected_date=(datetime.now(timezone.utc) - timedelta(days=random.randint(1, 180))).date(),
            )
            session.add(deposit)
            deposit_count += 1

    # Create institutional cards
    card_count = 0
    for partner in partners:
        if partner.allows_institutional_card:
            card = InstitutionalCard(
                partner_id=partner.id,
                card_number=f"INST-{partner.id:04d}-{random.randint(1000, 9999)}",
                status=InstitutionalCardStatus.ACTIVE,
                card_name=f"{partner.name} - Institutional Card",
                checkout_limit=partner.checkout_limit,
                issued_date=(datetime.now(timezone.utc) - timedelta(days=random.randint(30, 365))).date(),
                expiry_date=(datetime.now(timezone.utc) + timedelta(days=random.randint(30, 730))).date(),
            )
            session.add(card)
            card_count += 1

    await session.flush()
    print(f"  Created {len(partners)} outreach partners with {visit_count} visits, {deposit_count} deposits, {card_count} cards")


async def seed_announcements(session):
    """Create library announcements."""
    print("Seeding announcements...")

    announcements_data = [
        {
            "title": "New Makerspace Now Open!",
            "content": "Our new makerspace is open! Featuring 3D printers, laser cutters, sewing machines, and more. Free orientation sessions every Tuesday at 2pm.",
            "category": "general",
            "priority": AnnouncementPriority.IMPORTANT,
            "status": AnnouncementStatus.PUBLISHED,
            "show_on_homepage": True,
            "show_banner": True,
            "starts_at": datetime.now(timezone.utc),
            "ends_at": datetime.now(timezone.utc) + timedelta(days=30),
        },
        {
            "title": "Summer Reading Program Kickoff!",
            "content": "Join us for the 2026 Summer Reading Program! Sign up at the library desk or online. Prizes for readers who complete challenges.",
            "category": "program",
            "priority": AnnouncementPriority.IMPORTANT,
            "status": AnnouncementStatus.PUBLISHED,
            "show_on_homepage": True,
            "pinned": True,
            "starts_at": datetime.now(timezone.utc) + timedelta(days=10),
            "ends_at": datetime.now(timezone.utc) + timedelta(days=120),
        },
        {
            "title": "New Database Access: Academic Plus",
            "content": "We now offer access to Academic Plus, a comprehensive research database. Visit the library to get your access code.",
            "category": "resources",
            "priority": AnnouncementPriority.NORMAL,
            "status": AnnouncementStatus.PUBLISHED,
            "show_on_homepage": True,
            "starts_at": datetime.now(timezone.utc),
            "ends_at": datetime.now(timezone.utc) + timedelta(days=60),
        },
        {
            "title": "Holiday Hours - Extended Access",
            "content": "During the holiday week, the main library will be open 10am-6pm daily. Enjoy extended hours for holiday gift selection and research.",
            "category": "hours",
            "priority": AnnouncementPriority.NORMAL,
            "status": AnnouncementStatus.PUBLISHED,
            "show_on_homepage": True,
            "starts_at": datetime.now(timezone.utc) + timedelta(days=240),
            "ends_at": datetime.now(timezone.utc) + timedelta(days=250),
        },
        {
            "title": "New Graphic Novel Collection Arrival",
            "content": "Fresh shipment of popular graphic novels and manga! Including Attack on Titan, Saga, and more. Browse our new arrivals section.",
            "category": "collections",
            "priority": AnnouncementPriority.NORMAL,
            "status": AnnouncementStatus.PUBLISHED,
            "show_on_homepage": True,
            "starts_at": datetime.now(timezone.utc) - timedelta(days=5),
            "ends_at": datetime.now(timezone.utc) + timedelta(days=30),
        },
        {
            "title": "Smartphone Help Sessions Resume",
            "content": "Free tech help sessions are back! Tuesdays 2-4pm in the Tech Room. No appointment needed. Ask about smartphones, tablets, or online safety.",
            "category": "programs",
            "priority": AnnouncementPriority.NORMAL,
            "status": AnnouncementStatus.PUBLISHED,
            "show_on_homepage": True,
            "starts_at": datetime.now(timezone.utc),
            "ends_at": datetime.now(timezone.utc) + timedelta(days=180),
        },
        {
            "title": "Book Discussion Group - Forming Now",
            "content": "Join our new science fiction book club! Meeting monthly on the first Wednesday at 7pm. Next book: 'Project Hail Mary'. All welcome!",
            "category": "programs",
            "priority": AnnouncementPriority.NORMAL,
            "status": AnnouncementStatus.PUBLISHED,
            "show_on_homepage": True,
            "starts_at": datetime.now(timezone.utc) + timedelta(days=2),
            "ends_at": datetime.now(timezone.utc) + timedelta(days=180),
        },
        {
            "title": "Library Card is Now Free for Everyone!",
            "content": "Good news! Library cards are now free for all residents. No late fees on adult materials. Come get your card today!",
            "category": "policy",
            "priority": AnnouncementPriority.IMPORTANT,
            "status": AnnouncementStatus.PUBLISHED,
            "show_on_homepage": True,
            "show_banner": False,
            "starts_at": datetime.now(timezone.utc) - timedelta(days=60),
            "ends_at": datetime.now(timezone.utc) + timedelta(days=180),
        },
        {
            "title": "Winter Book Fest - Save the Date",
            "content": "Mark your calendars for the annual Winter Book Festival! December 12-14. Local authors, book signings, and special events.",
            "category": "events",
            "priority": AnnouncementPriority.NORMAL,
            "status": AnnouncementStatus.PUBLISHED,
            "show_on_homepage": True,
            "starts_at": datetime.now(timezone.utc) + timedelta(days=200),
            "ends_at": datetime.now(timezone.utc) + timedelta(days=280),
        },
        {
            "title": "Staff Spotlight: Meet Jasmine",
            "content": "This month, we celebrate Jasmine from Youth Services! With 15 years of library experience, Jasmine creates magical storytimes for kids. Ask her about her favorite picture books!",
            "category": "community",
            "priority": AnnouncementPriority.NORMAL,
            "status": AnnouncementStatus.PUBLISHED,
            "show_on_homepage": True,
            "starts_at": datetime.now(timezone.utc),
            "ends_at": datetime.now(timezone.utc) + timedelta(days=60),
        },
    ]

    announcements = []
    for ann_data in announcements_data:
        announcement = Announcement(**ann_data)
        session.add(announcement)
        announcements.append(announcement)

    await session.flush()
    print(f"  Created {len(announcements)} announcements")


async def seed_event_marketing(session):
    """Create event marketing campaigns, flyers, and distributions."""
    print("Seeding event marketing campaigns...")

    # Get some programs to create campaigns for
    result = await session.execute(select(Program).limit(8))
    programs = result.scalars().all()

    if not programs:
        print("  No programs found to create campaigns for. Skipping event marketing.")
        return

    campaign_count = 0
    flyer_count = 0
    distribution_count = 0

    for program in programs:
        # Check if campaign already exists for this event
        existing = await session.execute(
            select(EventMarketingCampaign).where(EventMarketingCampaign.event_id == program.id)
        )
        if existing.scalars().first():
            continue

        # Create marketing campaign for program
        campaign = EventMarketingCampaign(
            event_id=program.id,
            campaign_name=f"{program.title} - Marketing Campaign",
            short_description=f"Promote {program.title}",
            marketing_copy=program.description or f"Join us for {program.title}",
            channels=[DistributionChannel.WEBSITE, DistributionChannel.EMAIL, DistributionChannel.PRINT_FLYER],
            distribute_at=datetime.now(timezone.utc) + timedelta(days=random.randint(-5, 5)),
            archive_status="active",
        )
        session.add(campaign)
        campaign_count += 1

    await session.flush()

    if campaign_count == 0:
        print("  No campaigns created. Skipping flyers and distributions.")
        return

    # Re-fetch campaigns to get IDs
    result = await session.execute(select(EventMarketingCampaign).limit(campaign_count))
    campaigns = result.scalars().all()

    for campaign in campaigns:
        # Create flyers
        for size in [FlyerSize.LETTER, FlyerSize.HALF_LETTER]:
            flyer = EventFlyer(
                campaign_id=campaign.id,
                size=size,
                title=campaign.campaign_name,
                subtitle="Register now!",
                body_text=campaign.marketing_copy,
                pdf_url=f"/flyers/event-{campaign.id}-{size}.pdf",
                include_logo=True,
            )
            session.add(flyer)
            flyer_count += 1

        # Create distributions
        for channel in [DistributionChannel.WEBSITE, DistributionChannel.EMAIL]:
            distribution = EventDistribution(
                campaign_id=campaign.id,
                channel=channel,
                status=random.choice([
                    DistributionStatus.POSTED,
                    DistributionStatus.SCHEDULED,
                    DistributionStatus.POSTED,
                ]),
                posted_at=datetime.now(timezone.utc) - timedelta(days=random.randint(1, 10)) if random.random() < 0.7 else None,
            )
            session.add(distribution)
            distribution_count += 1

    await session.flush()
    print(f"  Created {campaign_count} campaigns, {flyer_count} flyers, {distribution_count} distributions")


async def seed_volunteer_hours(session):
    """Create volunteer records and hour logs."""
    print("Seeding volunteer hours...")

    volunteer_count = 0
    hour_log_count = 0

    # Create volunteer records (20-30 volunteers)
    # Get available user IDs
    result = await session.execute(select(User.id).order_by(User.id).limit(100))
    available_user_ids = list(result.scalars().all())

    if not available_user_ids:
        print("  Warning: No users found in database. Skipping volunteer seeding.")
        return

    num_volunteers = min(random.randint(20, 30), len(available_user_ids))
    volunteers = []
    used_user_ids = set()

    for i in range(num_volunteers):
        user_id = random.choice([u for u in available_user_ids if u not in used_user_ids])
        used_user_ids.add(user_id)

        # Check if this user already has a volunteer record
        existing_result = await session.execute(select(Volunteer).where(Volunteer.user_id == user_id))
        existing = existing_result.scalars().first()
        if existing:
            continue

        volunteer = Volunteer(
            user_id=user_id,
            status=VolunteerStatus.active,
            primary_role_category=random.choice([
                VolunteerRoleCategory.shelving,
                VolunteerRoleCategory.reader_advisory,
                VolunteerRoleCategory.programming,
                VolunteerRoleCategory.patron_services,
            ]),
            phone=f"613-555-{random.randint(1000, 9999)}",
            max_hours_per_week=random.randint(4, 16),
            start_date=(datetime.now(timezone.utc) - timedelta(days=random.randint(30, 365))).date(),
            total_hours=0,
            total_shifts=0,
        )
        session.add(volunteer)
        volunteers.append(volunteer)
        volunteer_count += 1

    await session.flush()

    # Create hour logs (100 logs spread across volunteers)
    for volunteer in volunteers:
        # 3-6 logs per volunteer
        num_logs = random.randint(3, 6)
        for _ in range(num_logs):
            log_date = datetime.now(timezone.utc) - timedelta(days=random.randint(1, 180))
            hours = round(random.uniform(1.5, 4.0), 1)

            hour_log = GeneralVolunteerHourLog(
                volunteer_id=volunteer.id,
                log_date=log_date.date(),
                hours=hours,
                activity_type=random.choice([
                    "shift_work",
                    "shift_work",
                    "training",
                ]),
                status=random.choice([
                    HourLogStatus.verified,
                    HourLogStatus.verified,
                    HourLogStatus.submitted,
                ]),
                description=f"Volunteered for {random.choice(['shelving', 'patron services', 'programming', 'tech support'])}",
                submitted_by_volunteer_at=log_date,
            )
            session.add(hour_log)
            hour_log_count += 1

            # Update volunteer total hours
            volunteer.total_hours += hours
            volunteer.total_shifts += 1

    await session.flush()
    print(f"  Created {volunteer_count} volunteers with {hour_log_count} hour logs")


async def seed_community_features(session):
    """Create staff bios, Ernie sightings, and cookie of the week."""
    print("Seeding community features...")

    # Staff bios
    staff_data = [
        {
            "staff_name": "Marlene Richardson",
            "role": "Library Director",
            "bio": "Marlene has been the heart of L30's library for over 20 years, building a community space where everyone feels welcomed.",
            "favorite_book": "The Night Circus",
            "years_of_service": 22,
            "fun_fact": "Runs a community garden with 40+ volunteers",
            "is_visible": True,
            "sort_order": 1,
        },
        {
            "staff_name": "Stevie Budd",
            "role": "Assistant Director",
            "bio": "Stevie brings organizational excellence and a passion for technology to our library operations.",
            "favorite_book": "Outlander",
            "years_of_service": 8,
            "fun_fact": "Can recite the Dewey Decimal System backwards",
            "is_visible": True,
            "sort_order": 2,
        },
        {
            "staff_name": "Patty Lofton",
            "role": "Reference Librarian",
            "bio": "With 40+ years of library experience, Patty is the guru of research and local history.",
            "favorite_book": "To Kill a Mockingbird",
            "years_of_service": 42,
            "fun_fact": "Can find information on literally anything",
            "is_visible": True,
            "sort_order": 3,
        },
        {
            "staff_name": "Jasmine Brown",
            "role": "Youth Services Librarian",
            "bio": "Jasmine creates magical storytimes and programs that spark children's imagination and love of reading.",
            "favorite_book": "Charlotte's Web",
            "years_of_service": 15,
            "fun_fact": "Has a collection of 500+ children's books at home",
            "is_visible": True,
            "sort_order": 4,
        },
        {
            "staff_name": "Donna Fay",
            "role": "Elmdale Branch Manager & Cookie Maker",
            "bio": "Donna Fay is famous for her Friday homemade cookies and her warm welcome to Elmdale patrons.",
            "favorite_book": "Bread and Wine",
            "years_of_service": 18,
            "fun_fact": "Makes 200+ cookies every Friday",
            "is_visible": True,
            "sort_order": 5,
        },
    ]

    staff_bios = []
    for staff in staff_data:
        bio = StaffBio(**staff)
        session.add(bio)
        staff_bios.append(bio)

    await session.flush()

    # Ernie sightings
    sighting_data = [
        {
            "location": "Children's Room - Window Perch",
            "activity": "Napping in the sunlight, occasionally batting at dust motes",
            "reported_by": "Jasmine Brown",
        },
        {
            "location": "Main Reading Area - Study Table",
            "activity": "Supervising patrons' reading selections and offering judgmental looks",
            "reported_by": "Patty Lofton",
        },
        {
            "location": "Elmdale Branch - Circulation Desk",
            "activity": "Demanding treats from Donna Fay (and receiving them)",
            "reported_by": "Donna Fay",
        },
        {
            "location": "Main Library - Staff Room",
            "activity": "Investigating lunch boxes and being gently shooed away",
            "reported_by": "Stevie Budd",
        },
        {
            "location": "New Arrivals Shelf",
            "activity": "Sitting on top of books, making them less accessible but infinitely more special",
            "reported_by": "Marlene Richardson",
        },
    ]

    sightings = []
    for sighting in sighting_data:
        ernie = ErnieSighting(
            **sighting,
            spotted_at=datetime.now(timezone.utc) - timedelta(days=random.randint(0, 7))
        )
        session.add(ernie)
        sightings.append(ernie)

    await session.flush()

    # Cookie of the Week (next 4 Fridays)
    cookie_flavors = [
        "Chocolate Chip Grandma's Secret Recipe",
        "Oatmeal Raisin",
        "Sugar Cookie with Icing",
        "Double Chocolate Fudge",
    ]

    cookies = []
    today = datetime.now(timezone.utc).date()
    # Find next Friday
    days_until_friday = (4 - today.weekday()) % 7
    if days_until_friday == 0:
        days_until_friday = 7

    for i, flavor in enumerate(cookie_flavors):
        friday = today + timedelta(days=days_until_friday + (i * 7))
        monday = friday - timedelta(days=4)

        cookie = CookieOfTheWeek(
            flavor=flavor,
            description=f"Fresh homemade {flavor} cookies, available while supplies last!",
            week_of=monday,
            next_friday=friday,
            set_by="Donna Fay",
            is_classic_recipe=(i == 0),  # First one is the classic
        )
        session.add(cookie)
        cookies.append(cookie)

    await session.flush()
    print(f"  Created {len(staff_bios)} staff bios, {len(sightings)} Ernie sightings, {len(cookies)} cookies of the week")


async def main():
    """Run all seed functions."""
    async with AsyncSessionLocal() as session:
        try:
            print("Starting seed data generation for programs and community features...")
            print()

            await seed_programs_and_registrations(session)
            await seed_outreach_partners(session)
            await seed_announcements(session)
            await seed_event_marketing(session)
            await seed_volunteer_hours(session)
            await seed_community_features(session)

            await session.commit()
            print()
            print("Seed complete! Database has been populated with programs, outreach, marketing, and community data.")

        except Exception as e:
            await session.rollback()
            print(f"Error during seeding: {e}")
            import traceback
            traceback.print_exc()
            raise


if __name__ == "__main__":
    asyncio.run(main())
