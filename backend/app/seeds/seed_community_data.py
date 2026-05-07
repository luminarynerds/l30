# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Phase 2-4: Community, Learning, Operations data"""
import asyncio
import random
from datetime import datetime, timedelta, timezone
from app.core.database import AsyncSessionLocal
from app.models.book_club import BookClub, BookClubMember, BookClubMeeting, BookClubStatus, BookClubRole, DiscussionStatus
from app.models.announcements import Announcement, AnnouncementPriority
from app.models.room import Room, RoomReservation, RoomType, ReservationStatus
from app.models.staff_picks import StaffPicksList, StaffPicksItem
from app.models.learning_path import LearningPath, PathStatus
from sqlalchemy import text

utc = timezone.utc
def past(days_ago): return datetime.now(utc) - timedelta(days=days_ago, hours=random.randint(0,8))
def future(days_ahead): return datetime.now(utc) + timedelta(days=days_ahead)

MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"]

async def seed_phases_2_4():
    async with AsyncSessionLocal() as session:
        r = await session.execute(text("SELECT count(*) FROM book_clubs"))
        if r.scalar() > 0:
            print("Phases 2-4 already seeded, skipping")
            return

        users_r = await session.execute(text("SELECT id, role FROM users"))
        users = users_r.fetchall()
        patron_ids = [u[0] for u in users if u[1] in ("patron","child")]
        staff_ids = [u[0] for u in users if u[1] not in ("patron","child")]
        all_ids = [u[0] for u in users]

        items_r = await session.execute(text("SELECT id FROM catalog_items WHERE item_type = 'book' LIMIT 50"))
        book_ids = [r[0] for r in items_r.fetchall()]

        branch_r = await session.execute(text("SELECT id, name FROM branches"))
        branches = branch_r.fetchall()
        branch_ids = [b[0] for b in branches]

        # ========== BOOK CLUBS ==========
        print("Seeding book clubs...")
        clubs_data = [
            ("Page Turners", "Monthly fiction book club for adults. We read contemporary and classic fiction.", "monthly"),
            ("Sci-Fi & Fantasy Society", "Exploring speculative fiction from hard sci-fi to epic fantasy.", "monthly"),
            ("True Crime Reads", "Non-fiction true crime and investigative journalism.", "monthly"),
            ("Tiny Readers", "Picture books and early readers for ages 3-6 with caregivers.", "biweekly"),
            ("Teen Book Squad", "YA fiction and graphic novels for ages 13-17.", "monthly"),
            ("Staff Picks Club", "Library staff share their favorite recent reads.", "quarterly"),
        ]
        clubs = []
        for name, desc, freq in clubs_data:
            club = BookClub(
                name=name, description=desc, status=BookClubStatus.active,
                is_public=True, max_members=20, meeting_frequency=freq,
                created_by_id=random.choice(staff_ids),
            )
            club.created_at = past(random.randint(180, 800))
            session.add(club)
            clubs.append(club)
        await session.flush()

        for club in clubs:
            admin = BookClubMember(book_club_id=club.id, user_id=random.choice(staff_ids), role=BookClubRole.admin)
            admin.created_at = club.created_at
            session.add(admin)
            for uid in random.sample(all_ids, min(len(all_ids), random.randint(5, 12))):
                if uid != admin.user_id:
                    m = BookClubMember(book_club_id=club.id, user_id=uid, role=BookClubRole.member)
                    m.created_at = past(random.randint(30, 300))
                    session.add(m)

        for club in clubs:
            for months_ago in range(6, 0, -1):
                month_idx = (datetime.now().month - months_ago - 1) % 12
                meeting = BookClubMeeting(
                    book_club_id=club.id,
                    title=f"{club.name} - {MONTHS[month_idx]} Meeting",
                    meeting_date=past(months_ago * 30),
                    status=DiscussionStatus.completed,
                    catalog_item_id=random.choice(book_ids) if book_ids else None,
                    location="Main Branch - Meeting Room A",
                )
                session.add(meeting)
            meeting = BookClubMeeting(
                book_club_id=club.id,
                title=f"{club.name} - March Meeting",
                meeting_date=future(random.randint(5, 25)),
                status=DiscussionStatus.planned,
                catalog_item_id=random.choice(book_ids) if book_ids else None,
                location="Main Branch - Meeting Room A",
            )
            session.add(meeting)

        # ========== ANNOUNCEMENTS ==========
        print("Seeding announcements...")
        announcements = [
            ("Spring Reading Challenge — Now Open!", "Join our annual Spring Reading Challenge! Read 5 books to earn prizes. Sign up at the front desk or online.", AnnouncementPriority.IMPORTANT, True, True, past(2), future(77)),
            ("New Self-Checkout Stations Available", "We have installed 3 new self-checkout stations at the Main Branch. Try them out next time you visit!", AnnouncementPriority.NORMAL, True, False, past(10), future(30)),
            ("Holiday Hours — Upcoming Closure", "The library will have modified hours for the upcoming holiday weekend. Check the Hours page for details.", AnnouncementPriority.IMPORTANT, True, True, future(30), future(40)),
            ("Free Tax Help Available", "VITA volunteers are offering free tax preparation every Saturday from 10 AM - 2 PM in Meeting Room B. Bring your documents!", AnnouncementPriority.NORMAL, True, False, past(5), future(16)),
            ("Summer Reading Program Volunteers Needed", "Planning ahead! We need teen and adult volunteers for our Summer Reading Program. Apply online or at the front desk.", AnnouncementPriority.NORMAL, False, False, future(15), future(60)),
            ("New Digital Magazine Collection", "Access 3,000+ magazines through Palace Project! No waitlists, instant access. Ask staff for help getting started.", AnnouncementPriority.NORMAL, True, False, past(20), future(60)),
            ("Board Meeting — Public Welcome", "The Library Board meets the third Tuesday of each month at 6 PM. Public comment period at 6:15 PM.", AnnouncementPriority.NORMAL, False, False, past(30), future(365)),
            ("WiFi Upgrade Complete", "Our WiFi network has been upgraded to support faster speeds. Connect to LSCRL-Public for free internet access.", AnnouncementPriority.NORMAL, True, False, past(45), future(90)),
        ]
        for title, content, priority, homepage, banner, starts, ends in announcements:
            ann = Announcement(
                title=title, content=content, priority=priority, active=True,
                show_on_homepage=homepage, show_banner=banner, dismissible=True,
                starts_at=starts, ends_at=ends,
                created_by_id=random.choice(staff_ids),
            )
            session.add(ann)

        # ========== ROOMS ==========
        print("Seeding rooms...")
        rooms_data = [
            ("Study Room A", "Quiet individual study room with desk and lamp", RoomType.study_room, 1, 120, 30),
            ("Study Room B", "Quiet individual study room with desk and lamp", RoomType.study_room, 1, 120, 30),
            ("Study Room C", "Group study room for 2-4 people", RoomType.study_room, 4, 180, 30),
            ("Meeting Room A", "Large meeting room with projector and whiteboard. Seats 20.", RoomType.meeting_room, 20, 240, 60),
            ("Meeting Room B", "Medium meeting room with TV display. Seats 12.", RoomType.meeting_room, 12, 180, 60),
            ("Computer Lab", "10 desktop computers with printing access", RoomType.computer_lab, 10, 120, 30),
            ("Community Room", "Large event space with stage and AV equipment. Seats 80.", RoomType.event_space, 80, 480, 60),
            ("Makerspace", "3D printers, laser cutter, craft supplies", RoomType.meeting_room, 8, 120, 60),
        ]
        rooms = []
        for name, desc, rtype, cap, max_dur, min_dur in rooms_data:
            room = Room(
                name=name, description=desc, room_type=rtype,
                capacity=cap, is_active=True,
                max_duration_minutes=max_dur, min_duration_minutes=min_dur,
                advance_booking_days=30, min_advance_hours=1,
                branch_id=branch_ids[0] if branch_ids else None,
                branch_name=branches[0][1] if branches else "Main Branch",
            )
            session.add(room)
            rooms.append(room)
        await session.flush()

        print("  Creating room reservations...")
        for _ in range(25):
            days_ago = random.randint(1, 180)
            room = random.choice(rooms)
            hour = random.randint(9, 16)
            start = past(days_ago).replace(hour=hour, minute=0, second=0)
            end = start + timedelta(hours=random.randint(1, 3))
            res = RoomReservation(
                room_id=room.id, patron_id=random.choice(patron_ids),
                start_time=start, end_time=end,
                status=ReservationStatus.completed,
                purpose=random.choice(["Study group", "Meeting", "Tutoring", "Book club", "Craft project", "Interview prep"]),
                attendee_count=random.randint(1, room.capacity),
            )
            session.add(res)
        for _ in range(8):
            days_ahead = random.randint(1, 20)
            room = random.choice(rooms)
            hour = random.randint(9, 16)
            start = future(days_ahead).replace(hour=hour, minute=0, second=0)
            end = start + timedelta(hours=random.randint(1, 2))
            res = RoomReservation(
                room_id=room.id, patron_id=random.choice(patron_ids),
                start_time=start, end_time=end,
                status=ReservationStatus.confirmed,
                purpose=random.choice(["Study session", "Group project", "Book club meeting", "Tutoring"]),
                attendee_count=random.randint(1, min(6, room.capacity)),
            )
            session.add(res)

        # ========== STAFF PICKS ==========
        print("Seeding staff picks...")
        picks_lists = [
            ("Winter Warmers", "Cozy reads to curl up with during the cold months"),
            ("Staff Favorites 2025", "Our most-loved books from last year"),
            ("New and Noteworthy", "Recent additions worth checking out"),
            ("Local Authors Spotlight", "Books by authors from our community"),
        ]
        for i, (title, desc) in enumerate(picks_lists):
            pl = StaffPicksList(
                title=title, description=desc,
                created_by_id=random.choice(staff_ids),
                is_active=True, display_order=i+1,
            )
            pl.created_at = past(random.randint(10, 200))
            session.add(pl)
        await session.flush()

        picks_r = await session.execute(text("SELECT id FROM staff_picks_lists"))
        pick_list_ids = [r[0] for r in picks_r.fetchall()]
        for list_id in pick_list_ids:
            selected = random.sample(book_ids, min(len(book_ids), random.randint(4, 8)))
            for order, item_id in enumerate(selected):
                notes = random.choice([
                    "Could not put this down!",
                    "Beautiful writing, deeply moving.",
                    "A must-read for fans of the genre.",
                    "One of the best books I have read this year.",
                    "Perfect for book clubs - lots to discuss.",
                    "Surprising and delightful.",
                    None, None,
                ])
                pi = StaffPicksItem(
                    list_id=list_id, catalog_item_id=item_id,
                    display_order=order+1,
                    staff_notes=notes,
                    added_by_id=random.choice(staff_ids),
                )
                session.add(pi)

        # ========== LEARNING PATHS ==========
        print("Seeding learning paths...")
        paths_data = [
            ("Digital Literacy Basics", "Learn to use computers, email, and the internet safely and effectively.", ["digital literacy","computers","beginners"], 8),
            ("Research Skills for Students", "Master library databases, citation tools, and research strategies.", ["research","students","academic"], 6),
            ("Job Search Toolkit", "Resume writing, interview skills, and online job applications.", ["career","job search","professional"], 10),
            ("Creative Writing Workshop", "From idea to manuscript: fiction, poetry, and memoir.", ["writing","creative","fiction"], 12),
            ("Financial Literacy", "Budgeting, saving, investing, and understanding credit.", ["finance","money","budgeting"], 8),
            ("Genealogy Research", "Trace your family history using library resources and online tools.", ["genealogy","family history","research"], 6),
        ]
        for title, desc, tags, hours in paths_data:
            lp = LearningPath(
                title=title, description=desc,
                status=PathStatus.PUBLISHED, is_public=True,
                tags=str(tags), estimated_hours=hours,
                created_by_id=random.choice(staff_ids),
            )
            lp.created_at = past(random.randint(60, 400))
            session.add(lp)

        await session.commit()
        print("Phases 2-4 complete!")
        for table in ["book_clubs","book_club_members","book_club_meetings","announcements","rooms","room_reservations","staff_picks_lists","staff_picks_items","learning_paths"]:
            r = await session.execute(text(f"SELECT count(*) FROM {table}"))
            print(f"  {table}: {r.scalar()}")

asyncio.run(seed_phases_2_4())
