"""Phase 5: Indie Authors & Ebooks + Additional patron activity"""
import asyncio
import random
from datetime import datetime, timedelta, timezone
from app.core.database import AsyncSessionLocal
from app.models.indie_author import IndieAuthor, IndieEbook
from app.models.gamification import Achievement, UserAchievement, UserStats
from sqlalchemy import text

utc = timezone.utc
def past(days_ago): return datetime.now(utc) - timedelta(days=days_ago, hours=random.randint(0,8))
def future(days_ahead): return datetime.now(utc) + timedelta(days=days_ahead)

async def seed_phase5():
    async with AsyncSessionLocal() as session:
        r = await session.execute(text("SELECT count(*) FROM indie_authors"))
        if r.scalar() > 0:
            print("Phase 5 already seeded, skipping")
            return

        users_r = await session.execute(text("SELECT id, role FROM users"))
        users = users_r.fetchall()
        patron_ids = [u[0] for u in users if u[1] in ("PATRON","CHILD")]
        staff_ids = [u[0] for u in users if u[1] not in ("PATRON","CHILD")]

        # ========== INDIE AUTHORS ==========
        print("Seeding indie authors...")
        # Create 2 patron users as indie authors
        authors_data = [
            (patron_ids[0], "River Blackwood", "verified", "approved", "Literary fiction exploring small-town life and hidden histories."),
            (patron_ids[1], "Casey Holliday", "verified", "approved", "Cozy mysteries set in libraries and bookshops."),
        ]
        authors = []
        for user_id, pen_name, v_status, a_status, bio in authors_data:
            author = IndieAuthor(
                user_id=user_id,
                pen_name=pen_name,
                bio=bio,
                verification_status=v_status,
                application_status=a_status,
                agreement_accepted=True,
                agreement_accepted_at=past(200),
                verification_score=85,
                trust_level=2,
            )
            author.created_at = past(random.randint(180, 400))
            session.add(author)
            authors.append(author)
        await session.flush()

        # ========== INDIE EBOOKS ==========
        print("Seeding indie ebooks...")
        ebooks_data = [
            (authors[0].id, "The Last Branch", "A librarian discovers that the old books in the basement hold secrets about the town's founding. When the library faces demolition, she races to uncover the truth.", "epub", "approved", "literary_fiction", "fiction,library,mystery,small-town", 62000, "general"),
            (authors[0].id, "Whisper Creek", "In a small Ontario town, three generations of women confront the silence that has defined their family. A story about what we inherit and what we choose.", "epub", "approved", "literary_fiction", "fiction,family,canadian,literary", 78000, "general"),
            (authors[0].id, "Map of Forgotten Things", "An archivist cataloging a deceased collector's estate finds a map that doesn't match any known geography. Following it leads her to question everything she knows.", "epub", "approved", "literary_fiction", "fiction,mystery,archives,literary", 55000, "general"),
            (authors[1].id, "Murder in the Stacks", "When a rare book goes missing from the Schitt Creek library and the last person to check it out turns up dead, librarian Maple Chen must solve the case before the next overdue notice.", "epub", "approved", "mystery", "mystery,cozy,library,fiction", 48000, "general"),
            (authors[1].id, "The Dewey Decimal of Death", "A visiting author is found murdered during a book signing at the library. With suspects ranging from jealous writers to obsessive fans, Maple Chen is on the case again.", "epub", "approved", "mystery", "mystery,cozy,library,fiction", 52000, "general"),
            (authors[1].id, "Checked Out Permanently", "The library's new self-checkout system keeps flagging books that were never borrowed. When Maple investigates, she discovers a decades-old scheme hidden in the catalog.", "epub", "submitted", "mystery", "mystery,cozy,library,fiction", 45000, "general"),
        ]
        for author_id, title, desc, fmt, status, genre, subjects, words, rating in ebooks_data:
            ebook = IndieEbook(
                author_id=author_id,
                title=title,
                description=desc,
                file_format=fmt,
                submission_status=status,
                genre=genre,
                subjects=subjects,
                word_count=words,
                content_rating="g",
                language="English",
                ai_quality_score=random.randint(72, 95) if status == "approved" else None,
                staff_reviewer_id=random.choice(staff_ids) if status == "approved" else None,
            )
            ebook.created_at = past(random.randint(30, 200))
            session.add(ebook)

        # ========== ACHIEVEMENTS ==========
        print("Seeding achievements...")
        achievements_data = [
            ("first-checkout", "First Checkout", "Checked out your first item", 10, "book-open", "exploration", False),
            ("bookworm", "Bookworm", "Checked out 10 items", 50, "book-marked", "exploration", False),
            ("bibliophile", "Bibliophile", "Checked out 50 items", 200, "library", "exploration", False),
            ("event-goer", "Event Goer", "Attended your first library event", 15, "calendar", "exploration", False),
            ("social-reader", "Social Reader", "Joined a book club", 25, "users", "exploration", False),
            ("room-booker", "Room Booker", "Reserved a room for the first time", 10, "door-open", "exploration", False),
            ("digital-explorer", "Digital Explorer", "Borrowed your first ebook", 15, "tablet", "exploration", False),
            ("seven-day-streak", "Week Warrior", "Visited the library 7 days in a row", 30, "flame", "streak", False),
            ("course-complete", "Course Graduate", "Completed your first learning path", 100, "graduation-cap", "course", False),
            ("lab-rat", "Lab Rat", "Completed your first AI lab", 20, "flask-conical", "lab", False),
            ("night-owl", "Night Owl", "Placed a hold after 10 PM", 5, "moon", "secret", True),
            ("speed-reader", "Speed Reader", "Returned a book within 24 hours of checkout", 15, "zap", "secret", True),
        ]
        for slug, name, desc, xp, icon, cat, secret in achievements_data:
            ach = Achievement(
                slug=slug, name=name, description=desc,
                xp_value=xp, icon=icon, category=cat, is_secret=secret,
            )
            session.add(ach)
        await session.flush()

        # Award some achievements to patrons
        ach_r = await session.execute(text("SELECT id, slug FROM achievements"))
        achievements = {r[1]: r[0] for r in ach_r.fetchall()}

        common_achievements = ["first-checkout", "bookworm", "event-goer", "room-booker"]
        for pid in patron_ids:
            earned = random.sample(common_achievements, random.randint(1, len(common_achievements)))
            for slug in earned:
                ua = UserAchievement(
                    user_id=pid,
                    achievement_id=achievements[slug],
                    earned_at=past(random.randint(10, 300)),
                )
                session.add(ua)

        # ========== USER STATS ==========
        print("Seeding user stats...")
        for pid in patron_ids:
            stats = UserStats(
                user_id=pid,
                total_xp=random.randint(20, 500),
                current_streak=random.randint(0, 12),
                longest_streak=random.randint(3, 30),
                lessons_completed=random.randint(0, 15),
                courses_completed=random.randint(0, 3),
                labs_completed=random.randint(0, 5),
                last_activity_date=past(random.randint(0, 14)).date(),
            )
            session.add(stats)

        # ========== MORE EVENTS (upcoming) ==========
        print("Seeding additional events...")
        from app.models.event import Event
        upcoming_events = [
            ("Storytime Saturday", "Join us for stories, songs, and crafts! Ages 3-6.", future(2), future(2) + timedelta(hours=1), "Children's Area", "children", "storytime,kids,family", 20),
            ("Teen Gaming Night", "PS5, Switch, and board games. Ages 13-17. Snacks provided.", future(4), future(4) + timedelta(hours=2), "Community Room", "teens", "gaming,teens,social", 30),
            ("Author Talk: Local Writers Panel", "Three local authors discuss their writing process and answer questions.", future(8), future(8) + timedelta(hours=1.5), "Community Room", "adults", "author,writing,local", 50),
            ("Resume Workshop", "Get help polishing your resume with our career counselor.", future(6), future(6) + timedelta(hours=2), "Computer Lab", "adults", "career,resume,workshop", 10),
            ("Seed Library Opening Day", "Start your garden! Free seeds and gardening advice from Master Gardeners.", future(12), future(12) + timedelta(hours=3), "Main Entrance", "all_ages", "garden,seeds,spring", None),
            ("Intro to 3D Printing", "Learn the basics of 3D printing in our Makerspace. No experience needed.", future(9), future(9) + timedelta(hours=2), "Makerspace", "adults", "makerspace,3dprinting,technology", 8),
            ("Book Sale Preview Night", "Friends of the Library members get early access to our spring book sale.", future(15), future(15) + timedelta(hours=2), "Community Room", "adults", "booksale,friends,fundraising", None),
            ("Coding Club for Kids", "Learn Scratch programming! Ages 8-12. Laptops provided.", future(5), future(5) + timedelta(hours=1.5), "Computer Lab", "children", "coding,kids,technology", 12),
            ("Genealogy Help Desk", "One-on-one help with Ancestry.com and other genealogy resources.", future(3), future(3) + timedelta(hours=3), "Reference Desk", "adults", "genealogy,research,family", None),
            ("Film Screening: Documentary Night", "Monthly documentary screening and discussion. This month: library stories from around the world.", future(10), future(10) + timedelta(hours=2.5), "Community Room", "adults", "film,documentary,discussion", 40),
            ("Pajama Storytime", "Come in your PJs for bedtime stories and hot cocoa. Ages 3-8.", future(7), future(7) + timedelta(hours=1), "Children's Area", "children", "storytime,kids,evening", 25),
            ("Digital Privacy Workshop", "Learn to protect your data online. Bring your own device.", future(14), future(14) + timedelta(hours=1.5), "Computer Lab", "adults", "privacy,digital,security", 15),
        ]
        for title, desc, start, end, loc, audience, tags, max_att in upcoming_events:
            event = Event(
                title=title, description=desc,
                start_time=start, end_time=end,
                location=loc, audience=audience, tags=tags.split(","),
                max_attendees=max_att,
                is_published=True, is_featured=random.random() < 0.3,
                registration_required=max_att is not None,
            )
            session.add(event)

        await session.commit()
        print("Phase 5 complete!")
        for table in ["indie_authors", "indie_ebooks", "achievements", "user_achievements", "user_stats", "events"]:
            r = await session.execute(text(f"SELECT count(*) FROM {table}"))
            print(f"  {table}: {r.scalar()}")

asyncio.run(seed_phase5())
