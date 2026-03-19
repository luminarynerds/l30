#!/usr/bin/env python3
"""Enrich events, announcements, users, and checkouts."""
import asyncio
import sys
import os
import random
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://l30:password@localhost:5435/l30_library")

from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

utc = timezone.utc

# ---------------------------------------------------------------------------
# Database setup
# ---------------------------------------------------------------------------

DATABASE_URL = os.environ["DATABASE_URL"]
engine = create_async_engine(DATABASE_URL, echo=False)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

# Bcrypt hash for "password123"
PASSWORD_HASH = "$2b$12$LJ3m4ys3Lz0YPmDqQEBXxOxLxMxRqRmBCMIHyNNOYbFpKcFkqUmXi"

NOW = datetime.now(utc)

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def rand_dt(start: datetime, end: datetime) -> datetime:
    """Random datetime between start and end."""
    delta = end - start
    secs = random.randint(0, int(delta.total_seconds()))
    return start + timedelta(seconds=secs)


def rand_time(hour_min: int, hour_max: int) -> tuple[int, int]:
    """Random hour:minute within a range (on quarter-hour boundaries)."""
    h = random.randint(hour_min, hour_max)
    m = random.choice([0, 15, 30, 45])
    return h, m


def rand_phone() -> str:
    return f"({random.randint(200,999)}) {random.randint(200,999)}-{random.randint(1000,9999)}"


# ---------------------------------------------------------------------------
# Data pools
# ---------------------------------------------------------------------------

FIRST_NAMES = [
    "Aaliyah", "Marcus", "Priya", "Tomoko", "Santiago", "Fatima", "Dmitri",
    "Keisha", "Lars", "Mei", "Roberto", "Aisha", "Yuki", "Oleg", "Zara",
    "Hiroshi", "Amara", "Pavel", "Lucia", "Kwame", "Ingrid", "Tariq",
    "Svetlana", "Jin", "Amina", "Mateo", "Freya", "Hassan", "Olivia",
    "Rajesh", "Carmen", "Andre", "Valentina", "Kofi", "Linnea", "Omar",
    "Rosa", "Viktor", "Jade", "Emeka", "Sofia", "Derek", "Luna",
    "Malcolm", "Iris", "Theo", "Grace", "Nadia", "Felix", "Ruby",
    "Darius", "Vera", "Hugo", "Selena", "Arthur", "Ivy", "Leonard",
    "Cora", "Edgar", "Pearl", "Walter", "Hazel", "Dorothy", "Eugene",
    "Mabel", "Frank", "Edith", "Harold", "Esther", "Clarence",
]

LAST_NAMES = [
    "Nakamura", "Okonkwo", "Petrov", "Rodriguez", "Chen", "Al-Hassan",
    "Johansson", "Dubois", "Park", "Williams", "Kowalski", "Nguyen",
    "Ibrahim", "Tanaka", "Garcia", "Mueller", "Singh", "Thompson",
    "Andersson", "Santos", "Kim", "O'Brien", "Vasquez", "Yamamoto",
    "Rivera", "Bergström", "Patel", "Jensen", "Morales", "Sato",
    "Cooper", "Bennett", "Foster", "Hayes", "Brooks", "Sullivan",
    "Reed", "Griffin", "Shaw", "Mitchell", "Barnes", "Crawford",
    "Henderson", "Coleman", "Powell", "Russell", "Flores", "Long",
    "Patterson", "Hughes", "Washington", "Butler", "Simmons", "Foster",
    "Jordan", "Reynolds", "Hamilton", "Graham", "Wallace", "Woods",
    "West", "Cole", "Hunt", "Stone", "Hart", "Mason", "Boyd",
    "Spencer", "Ellis", "Henry",
]

CHILD_FIRST_NAMES = [
    "Lily", "Aiden", "Zoe", "Ethan", "Mia", "Noah", "Chloe", "Liam",
    "Emma", "Oliver", "Ava", "Lucas", "Isabella", "Mason",
]

STAFF_ROLES = ["front_desk", "cataloger", "youth_services", "reference", "manager"]

# ---------------------------------------------------------------------------
# Event definitions
# ---------------------------------------------------------------------------

def build_events() -> list[dict]:
    """Build ~50 realistic library events spanning past 60 days to next 90 days."""

    events = []
    base_past = NOW - timedelta(days=60)
    base_future = NOW + timedelta(days=90)

    # --- Weekly Story Time (series) ---
    # Past 8 weeks + next 12 weeks = 20 events
    series_id_storytime = "weekly-storytime-2026"
    for week_offset in range(-8, 13):
        # Every Wednesday at 10:30 AM
        wed = NOW + timedelta(weeks=week_offset)
        wed = wed.replace(hour=10, minute=30, second=0, microsecond=0)
        # Adjust to Wednesday (weekday 2)
        wed += timedelta(days=(2 - wed.weekday()) % 7)
        if wed < base_past or wed > base_future:
            continue
        themes = [
            "Under the Sea", "Jungle Adventures", "Space Explorers",
            "Fairy Tales", "Dinosaur Discovery", "Seasons & Weather",
            "Community Helpers", "Animal Friends", "Colors & Shapes",
            "Music & Movement", "Garden Stories", "Bedtime Tales",
            "Pirate Treasure", "Silly Stories", "Bugs & Butterflies",
            "Farm Friends", "Rainy Day Fun", "Super Heroes",
            "Construction Zone", "Outer Space", "Ocean Friends",
        ]
        theme = themes[abs(week_offset) % len(themes)]
        events.append({
            "title": f"Story Time: {theme}",
            "description": f"Join us for our weekly story time featuring books about {theme.lower()}! "
                          f"Songs, fingerplays, and a simple craft follow the stories. "
                          f"Best for ages 3-6, but all are welcome.",
            "start_time": wed,
            "end_time": wed + timedelta(minutes=45),
            "location": "Children's Room",
            "is_virtual": False,
            "audience": "Children",
            "category": "Story Time",
            "tags": ["storytime", "children", "crafts", "early-literacy"],
            "max_attendees": 30,
            "registration_required": False,
            "is_published": True,
            "is_featured": False,
            "series_id": series_id_storytime,
            "series_name": "Weekly Story Time",
            "event_type": "standard",
        })

    # Trim to at most 12 story times
    storytime_events = [e for e in events if e.get("series_id") == series_id_storytime]
    if len(storytime_events) > 12:
        keep = storytime_events[:12]
        events = [e for e in events if e.get("series_id") != series_id_storytime] + keep

    # --- Monthly Book Club (series) ---
    series_id_bookclub = "monthly-bookclub-2026"
    book_club_books = [
        ("The Midnight Library", "Matt Haig"),
        ("Demon Copperhead", "Barbara Kingsolver"),
        ("Lessons in Chemistry", "Bonnie Garmus"),
        ("Tomorrow, and Tomorrow, and Tomorrow", "Gabrielle Zevin"),
        ("The House in the Cerulean Sea", "TJ Klune"),
        ("Remarkably Bright Creatures", "Shelby Van Pelt"),
    ]
    for month_offset in range(-2, 4):
        dt = NOW.replace(day=15) + timedelta(days=30 * month_offset)
        # First Thursday of the month-ish
        dt = dt.replace(day=1, hour=18, minute=30, second=0, microsecond=0)
        dt += timedelta(days=(3 - dt.weekday()) % 7)  # Thursday
        if dt < base_past or dt > base_future:
            continue
        book_title, author = book_club_books[abs(month_offset) % len(book_club_books)]
        events.append({
            "title": f"Book Club: \"{book_title}\"",
            "description": f"This month we're discussing \"{book_title}\" by {author}. "
                          f"Copies are available at the circulation desk. Light refreshments provided. "
                          f"New members always welcome!",
            "start_time": dt,
            "end_time": dt + timedelta(hours=1, minutes=30),
            "location": "Meeting Room A",
            "is_virtual": False,
            "audience": "Adults",
            "category": "Book Club",
            "tags": ["book-club", "discussion", "adults", "fiction"],
            "max_attendees": 20,
            "registration_required": True,
            "is_published": True,
            "is_featured": False,
            "series_id": series_id_bookclub,
            "series_name": "Monthly Book Club",
            "event_type": "standard",
        })

    # --- Author Talks ---
    author_talks = [
        {
            "title": "Author Talk: Margaret Chen on \"The Library of Lost Dreams\"",
            "description": "Local author Margaret Chen reads from her debut novel, a magical realism story "
                          "set in a small-town library. Book signing follows. Copies available for purchase.",
            "audience": "All ages",
            "tags": ["author-talk", "fiction", "local-author", "book-signing"],
        },
        {
            "title": "Author Visit: Dr. James Okafor — \"Hidden Histories\"",
            "description": "Historian and professor Dr. James Okafor presents his new book exploring "
                          "untold stories from our region's past. Q&A session included.",
            "audience": "Adults",
            "tags": ["author-talk", "nonfiction", "history", "lecture"],
        },
        {
            "title": "Children's Author Visit: Lily Tran",
            "description": "Beloved picture book author Lily Tran visits with her latest book "
                          "\"The Brave Little Snail.\" Interactive reading, drawing activity, and signing.",
            "audience": "Children",
            "tags": ["author-talk", "children", "picture-books", "drawing"],
        },
    ]
    for i, talk in enumerate(author_talks):
        offset = random.randint(-30, 60)
        dt = NOW + timedelta(days=offset)
        h, m = rand_time(14, 18)
        dt = dt.replace(hour=h, minute=m, second=0, microsecond=0)
        events.append({
            **talk,
            "start_time": dt,
            "end_time": dt + timedelta(hours=1, minutes=30),
            "location": "Community Room",
            "is_virtual": False,
            "category": "Author Talk",
            "max_attendees": 60,
            "registration_required": True,
            "is_published": True,
            "is_featured": i == 0,  # Feature the first one
            "event_type": "standard",
        })

    # --- Tech Help Workshops ---
    tech_topics = [
        ("Tech Help: Smartphone Basics", "Learn how to navigate your smartphone, send texts, take photos, and use common apps. Bring your device!"),
        ("Tech Help: Email & Online Safety", "Set up and manage email accounts. Learn to spot scams, phishing, and protect your personal information online."),
        ("Tech Help: Video Calling Family", "Master Zoom, FaceTime, and Google Meet to stay connected with loved ones near and far."),
        ("Tech Help: Library eBooks & Audiobooks", "Discover how to borrow free eBooks and audiobooks using Libby, hoopla, and other library apps."),
        ("Tech Help: AI for Everyday Life", "A gentle introduction to AI tools like ChatGPT. What they can do, what they can't, and how to use them wisely."),
    ]
    for i, (title, desc) in enumerate(tech_topics):
        offset = random.randint(-45, 75)
        dt = NOW + timedelta(days=offset)
        dt = dt.replace(hour=14, minute=0, second=0, microsecond=0)
        # Tuesdays
        dt += timedelta(days=(1 - dt.weekday()) % 7)
        events.append({
            "title": title,
            "description": desc + " One-on-one help available. No experience necessary.",
            "start_time": dt,
            "end_time": dt + timedelta(hours=1, minutes=30),
            "location": "Computer Lab",
            "is_virtual": False,
            "audience": "Seniors",
            "category": "Technology",
            "tags": ["tech-help", "seniors", "digital-literacy", "workshop"],
            "max_attendees": 12,
            "registration_required": True,
            "is_published": True,
            "is_featured": False,
            "event_type": "standard",
        })

    # --- Teen Gaming Nights ---
    for i in range(3):
        offset = random.randint(-40, 70)
        dt = NOW + timedelta(days=offset)
        dt = dt.replace(hour=17, minute=0, second=0, microsecond=0)
        # Fridays
        dt += timedelta(days=(4 - dt.weekday()) % 7)
        games = ["Mario Kart Tournament", "Minecraft Build Challenge", "Super Smash Bros Ultimate"]
        events.append({
            "title": f"Teen Gaming Night: {games[i]}",
            "description": f"Teens ages 12-18 are invited for {games[i]}! "
                          f"Snacks provided. Bring your friends! Library gaming consoles available.",
            "start_time": dt,
            "end_time": dt + timedelta(hours=2, minutes=30),
            "location": "Teen Zone",
            "is_virtual": False,
            "audience": "Teens",
            "category": "Gaming",
            "tags": ["gaming", "teens", "social", "tournament"],
            "max_attendees": 24,
            "registration_required": False,
            "is_published": True,
            "is_featured": False,
            "event_type": "standard",
        })

    # --- Craft Programs ---
    craft_events = [
        ("Spring Wreath Making", "Create a beautiful spring wreath using natural and recycled materials. All supplies provided.", "All ages"),
        ("Watercolor for Beginners", "Learn basic watercolor techniques with local artist Maria Santos. Supplies provided.", "Adults"),
        ("Origami Workshop", "Fold your way through classic and modern origami designs. Great for kids and adults.", "All ages"),
        ("Knitting Circle", "Bring your project or start something new. Yarn and needles available for beginners.", "Adults"),
    ]
    for title, desc, audience in craft_events:
        offset = random.randint(-30, 60)
        dt = NOW + timedelta(days=offset)
        h, m = rand_time(10, 15)
        dt = dt.replace(hour=h, minute=m, second=0, microsecond=0)
        # Saturdays
        dt += timedelta(days=(5 - dt.weekday()) % 7)
        events.append({
            "title": title,
            "description": desc,
            "start_time": dt,
            "end_time": dt + timedelta(hours=2),
            "location": "Meeting Room A",
            "is_virtual": False,
            "audience": audience,
            "category": "Crafts",
            "tags": ["crafts", "hands-on", "creative"],
            "max_attendees": 20,
            "registration_required": True,
            "is_published": True,
            "is_featured": False,
            "event_type": "standard",
        })

    # --- Summer Reading Kickoff ---
    sr_dt = NOW + timedelta(days=random.randint(20, 60))
    sr_dt = sr_dt.replace(hour=10, minute=0, second=0, microsecond=0)
    # Saturday
    sr_dt += timedelta(days=(5 - sr_dt.weekday()) % 7)
    events.append({
        "title": "Summer Reading Kickoff Party",
        "description": "Celebrate the start of our Summer Reading Program! Face painting, balloon animals, "
                      "live music by the Littleschitt Community Band, free ice cream, and sign-ups for "
                      "reading challenges for all ages. Outdoor event on the library lawn.",
        "start_time": sr_dt,
        "end_time": sr_dt + timedelta(hours=4),
        "location": "Library Lawn",
        "is_virtual": False,
        "audience": "All ages",
        "category": "Special Event",
        "tags": ["summer-reading", "party", "outdoor", "family", "music"],
        "max_attendees": 200,
        "registration_required": False,
        "is_published": True,
        "is_featured": True,
        "event_type": "standard",
    })

    # --- ESL Conversation Circles ---
    for i in range(3):
        offset = random.randint(-30, 60)
        dt = NOW + timedelta(days=offset)
        dt = dt.replace(hour=11, minute=0, second=0, microsecond=0)
        # Mondays
        dt += timedelta(days=(0 - dt.weekday()) % 7)
        levels = ["Beginner", "Intermediate", "Advanced"]
        events.append({
            "title": f"ESL Conversation Circle — {levels[i]} Level",
            "description": f"Practice English in a welcoming, supportive small group ({levels[i].lower()} level). "
                          f"Led by volunteer tutors. Free. No registration needed — just drop in!",
            "start_time": dt,
            "end_time": dt + timedelta(hours=1),
            "location": "Meeting Room B",
            "is_virtual": False,
            "audience": "Adults",
            "category": "ESL",
            "tags": ["esl", "language", "conversation", "drop-in"],
            "max_attendees": 15,
            "registration_required": False,
            "is_published": True,
            "is_featured": False,
            "event_type": "standard",
        })

    # --- Resume & Job Help ---
    for i in range(2):
        offset = random.randint(-20, 50)
        dt = NOW + timedelta(days=offset)
        dt = dt.replace(hour=13, minute=0, second=0, microsecond=0)
        dt += timedelta(days=(3 - dt.weekday()) % 7)  # Thursday
        titles = ["Resume Workshop: From Blank Page to Interview", "Job Search Strategies & LinkedIn Basics"]
        descs = [
            "Build or polish your resume with guidance from career counselors. Bring a USB drive or email yourself a copy. Computers provided.",
            "Learn effective job search strategies, set up or improve your LinkedIn profile, and practice online applications. One-on-one help available.",
        ]
        events.append({
            "title": titles[i],
            "description": descs[i],
            "start_time": dt,
            "end_time": dt + timedelta(hours=2),
            "location": "Computer Lab",
            "is_virtual": False,
            "audience": "Adults",
            "category": "Career",
            "tags": ["career", "resume", "job-search", "workshop"],
            "max_attendees": 15,
            "registration_required": True,
            "is_published": True,
            "is_featured": False,
            "event_type": "standard",
        })

    # --- Movie Screenings ---
    movies = [
        ("Family Movie: \"Inside Out 2\"", "Rated PG. Popcorn provided!", "All ages"),
        ("Classic Film Friday: \"Casablanca\"", "Free screening of the 1942 classic. Discussion follows.", "Adults"),
    ]
    for title, desc, audience in movies:
        offset = random.randint(-20, 50)
        dt = NOW + timedelta(days=offset)
        dt = dt.replace(hour=18, minute=0, second=0, microsecond=0)
        dt += timedelta(days=(4 - dt.weekday()) % 7)  # Friday
        events.append({
            "title": title,
            "description": desc,
            "start_time": dt,
            "end_time": dt + timedelta(hours=2, minutes=30),
            "location": "Community Room",
            "is_virtual": False,
            "audience": audience,
            "category": "Film",
            "tags": ["movie", "film", "screening", "free"],
            "max_attendees": 50,
            "registration_required": False,
            "is_published": True,
            "is_featured": False,
            "event_type": "standard",
        })

    # --- STEM for Kids ---
    stem_topics = [
        ("STEM Saturday: Rocket Science", "Build and launch paper rockets! Learn about thrust, drag, and Newton's laws. Ages 6-12."),
        ("STEM Saturday: Coding with Scratch", "Create your own video game using Scratch. No coding experience needed. Ages 8-14."),
        ("STEM Saturday: Kitchen Chemistry", "Safe, edible science experiments! Make slime, rock candy, and invisible ink. Ages 5-10."),
    ]
    for title, desc in stem_topics:
        offset = random.randint(-30, 60)
        dt = NOW + timedelta(days=offset)
        dt = dt.replace(hour=10, minute=30, second=0, microsecond=0)
        dt += timedelta(days=(5 - dt.weekday()) % 7)  # Saturday
        events.append({
            "title": title,
            "description": desc,
            "start_time": dt,
            "end_time": dt + timedelta(hours=1, minutes=30),
            "location": "MakerSpace",
            "is_virtual": False,
            "audience": "Children",
            "category": "STEM",
            "tags": ["stem", "science", "kids", "hands-on", "makerspace"],
            "max_attendees": 16,
            "registration_required": True,
            "is_published": True,
            "is_featured": False,
            "event_type": "standard",
        })

    # --- Poetry Open Mic ---
    offset = random.randint(-15, 45)
    dt = NOW + timedelta(days=offset)
    dt = dt.replace(hour=19, minute=0, second=0, microsecond=0)
    dt += timedelta(days=(4 - dt.weekday()) % 7)  # Friday
    events.append({
        "title": "Poetry Open Mic Night",
        "description": "Share your original poetry or a favorite poem in a supportive, snap-friendly atmosphere. "
                      "Sign-up sheet at the door. Hot cocoa and tea provided. All styles welcome.",
        "start_time": dt,
        "end_time": dt + timedelta(hours=2),
        "location": "Community Room",
        "is_virtual": False,
        "audience": "Teens/Adults",
        "category": "Arts",
        "tags": ["poetry", "open-mic", "creative-writing", "performance"],
        "max_attendees": 40,
        "registration_required": False,
        "is_published": True,
        "is_featured": True,
        "event_type": "standard",
    })

    # --- Local History Lectures ---
    history_talks = [
        ("Local History: The Founding of Littleschitt", "Historian Doris Wayland traces the origins of our town from its 1847 founding to incorporation."),
        ("Local History: Railroad Days", "Explore the golden age of rail travel through our region with rare photographs and maps."),
    ]
    for title, desc in history_talks:
        offset = random.randint(-25, 55)
        dt = NOW + timedelta(days=offset)
        dt = dt.replace(hour=14, minute=0, second=0, microsecond=0)
        dt += timedelta(days=(6 - dt.weekday()) % 7)  # Sunday
        events.append({
            "title": title,
            "description": desc,
            "start_time": dt,
            "end_time": dt + timedelta(hours=1, minutes=30),
            "location": "Community Room",
            "is_virtual": False,
            "audience": "Adults",
            "category": "History",
            "tags": ["local-history", "lecture", "heritage"],
            "max_attendees": 45,
            "registration_required": False,
            "is_published": True,
            "is_featured": False,
            "event_type": "standard",
        })

    # --- Baby & Toddler Lap Sit ---
    for i in range(3):
        offset = random.randint(-30, 50)
        dt = NOW + timedelta(days=offset)
        dt = dt.replace(hour=9, minute=30, second=0, microsecond=0)
        dt += timedelta(days=(1 - dt.weekday()) % 7)  # Tuesday
        events.append({
            "title": "Baby & Toddler Lap Sit",
            "description": "A gentle 20-minute program of bouncing rhymes, board books, and songs for babies "
                          "and toddlers (birth to age 3) and their caregivers. Socialization time follows.",
            "start_time": dt,
            "end_time": dt + timedelta(minutes=45),
            "location": "Children's Room",
            "is_virtual": False,
            "audience": "Children (0-3)",
            "category": "Story Time",
            "tags": ["baby", "toddler", "lap-sit", "early-literacy", "caregiver"],
            "max_attendees": 20,
            "registration_required": False,
            "is_published": True,
            "is_featured": False,
            "series_id": "baby-lapsit-2026",
            "series_name": "Baby & Toddler Lap Sit",
            "event_type": "standard",
        })

    # --- Board Game Nights ---
    for i in range(2):
        offset = random.randint(-20, 50)
        dt = NOW + timedelta(days=offset)
        dt = dt.replace(hour=17, minute=30, second=0, microsecond=0)
        dt += timedelta(days=(5 - dt.weekday()) % 7)  # Saturday
        events.append({
            "title": "Board Game Night",
            "description": "Bring your favorite board game or try one of ours! We have Settlers of Catan, "
                          "Ticket to Ride, Codenames, Azul, Wingspan, and many more. Snacks available.",
            "start_time": dt,
            "end_time": dt + timedelta(hours=3),
            "location": "Meeting Room A",
            "is_virtual": False,
            "audience": "All ages",
            "category": "Gaming",
            "tags": ["board-games", "social", "family", "drop-in"],
            "max_attendees": 30,
            "registration_required": False,
            "is_published": True,
            "is_featured": False,
            "event_type": "standard",
        })

    return events


# ---------------------------------------------------------------------------
# Announcements
# ---------------------------------------------------------------------------

def build_announcements() -> list[dict]:
    """Build ~20 realistic library announcements."""

    announcements = []

    # Active / Current
    announcements.extend([
        {
            "title": "Summer Hours Begin June 1",
            "content": "Starting June 1, the library will operate on summer hours: "
                      "Monday-Thursday 9 AM - 8 PM, Friday 9 AM - 6 PM, Saturday 10 AM - 4 PM, "
                      "Sunday CLOSED. Regular hours resume after Labor Day.",
            "priority": "normal",
            "active": True,
            "starts_at": NOW + timedelta(days=30),
            "ends_at": NOW + timedelta(days=120),
            "show_on_homepage": True,
            "show_banner": False,
            "dismissible": True,
            "target_audience": "all",
            "created_by_name": "Sarah Mitchell",
        },
        {
            "title": "New Self-Checkout Kiosks Now Available",
            "content": "We've installed two new self-checkout kiosks near the main entrance. "
                      "Check out and return items quickly on your own. Staff is always happy to help "
                      "if you prefer the traditional checkout experience.",
            "priority": "normal",
            "active": True,
            "starts_at": NOW - timedelta(days=5),
            "ends_at": NOW + timedelta(days=60),
            "show_on_homepage": True,
            "show_banner": False,
            "dismissible": True,
            "target_audience": "patrons",
            "created_by_name": "Admin User",
        },
        {
            "title": "Wi-Fi Network Upgraded",
            "content": "Our public Wi-Fi has been upgraded to Wi-Fi 6 for faster, more reliable "
                      "internet access throughout the building. Network name: LibraryPublic. "
                      "No password needed — just accept the terms of use.",
            "priority": "normal",
            "active": True,
            "starts_at": NOW - timedelta(days=14),
            "ends_at": None,
            "show_on_homepage": True,
            "show_banner": False,
            "dismissible": True,
            "target_audience": "all",
            "created_by_name": "Derek Cooper",
        },
        {
            "title": "Summer Reading Program Registration Opens May 15",
            "content": "Sign up for our 2026 Summer Reading Program — \"Read Beyond the Beaten Path\"! "
                      "Prizes, reading logs, and special events for all ages. "
                      "Register online or at the circulation desk starting May 15.",
            "priority": "important",
            "active": True,
            "starts_at": NOW + timedelta(days=10),
            "ends_at": NOW + timedelta(days=90),
            "show_on_homepage": True,
            "show_banner": True,
            "dismissible": True,
            "target_audience": "patrons",
            "created_by_name": "Keisha Williams",
        },
        {
            "title": "Meeting Room Policy Update",
            "content": "Effective immediately, meeting rooms can be booked up to 30 days in advance "
                      "(previously 14 days). Non-profit organizations may book up to 60 days ahead. "
                      "Book online through your library account or call the front desk.",
            "priority": "normal",
            "active": True,
            "starts_at": NOW - timedelta(days=3),
            "ends_at": None,
            "show_on_homepage": True,
            "show_banner": False,
            "dismissible": True,
            "target_audience": "all",
            "created_by_name": "Sarah Mitchell",
        },
    ])

    # Staff-only
    announcements.extend([
        {
            "title": "Staff Training: New ILS Features — March 25",
            "content": "All staff are required to attend training on the new integrated library system features. "
                      "Two sessions available: 9 AM and 2 PM in the staff break room. Sign up on the shared calendar. "
                      "Topics: batch processing, new hold shelf workflow, patron merge tool.",
            "priority": "important",
            "active": True,
            "starts_at": NOW + timedelta(days=6),
            "ends_at": NOW + timedelta(days=7),
            "show_on_homepage": False,
            "show_banner": False,
            "dismissible": False,
            "target_audience": "staff",
            "created_by_name": "Sarah Mitchell",
        },
        {
            "title": "Reminder: Timesheet Deadline Friday",
            "content": "Please submit your timesheets by end of day Friday. Late submissions delay payroll processing.",
            "priority": "normal",
            "active": True,
            "starts_at": NOW,
            "ends_at": NOW + timedelta(days=5),
            "show_on_homepage": False,
            "show_banner": False,
            "dismissible": True,
            "target_audience": "staff",
            "created_by_name": "Admin User",
        },
    ])

    # Upcoming / Scheduled
    announcements.extend([
        {
            "title": "Memorial Day Closure — May 26",
            "content": "The library will be CLOSED on Monday, May 26 for Memorial Day. "
                      "The book drop will remain open. We reopen Tuesday at 9 AM.",
            "priority": "important",
            "active": True,
            "starts_at": NOW + timedelta(days=40),
            "ends_at": NOW + timedelta(days=42),
            "show_on_homepage": True,
            "show_banner": True,
            "dismissible": True,
            "target_audience": "all",
            "created_by_name": "Sarah Mitchell",
        },
        {
            "title": "Friends of the Library Book Sale — April 12-13",
            "content": "Don't miss the semi-annual book sale! Thousands of gently used books, DVDs, and "
                      "audiobooks at bargain prices. Saturday 9 AM - 4 PM, Sunday 12 PM - 3 PM (bag sale!). "
                      "Proceeds support library programs.",
            "priority": "normal",
            "active": True,
            "starts_at": NOW + timedelta(days=20),
            "ends_at": NOW + timedelta(days=25),
            "show_on_homepage": True,
            "show_banner": False,
            "dismissible": True,
            "target_audience": "all",
            "created_by_name": "Keisha Williams",
        },
        {
            "title": "New eBook Collection: Graphic Novels",
            "content": "We've added over 200 graphic novels and manga titles to our digital collection! "
                      "Access them free with your library card through Libby. Titles include popular series "
                      "like Saga, Heartstopper, and Dog Man.",
            "priority": "normal",
            "active": True,
            "starts_at": NOW + timedelta(days=5),
            "ends_at": NOW + timedelta(days=45),
            "show_on_homepage": True,
            "show_banner": False,
            "dismissible": True,
            "target_audience": "patrons",
            "created_by_name": "Admin User",
        },
    ])

    # Past / Archived
    announcements.extend([
        {
            "title": "Presidents' Day Closure",
            "content": "The library was closed Monday, February 17 for Presidents' Day.",
            "priority": "normal",
            "active": False,
            "starts_at": NOW - timedelta(days=40),
            "ends_at": NOW - timedelta(days=38),
            "show_on_homepage": False,
            "show_banner": False,
            "dismissible": True,
            "target_audience": "all",
            "created_by_name": "Sarah Mitchell",
        },
        {
            "title": "Winter Storm Closure — February 8",
            "content": "Due to the winter storm warning, the library closed early at 2 PM on February 8. "
                      "Stay safe and warm!",
            "priority": "urgent",
            "active": False,
            "starts_at": NOW - timedelta(days=45),
            "ends_at": NOW - timedelta(days=44),
            "show_on_homepage": False,
            "show_banner": False,
            "dismissible": False,
            "target_audience": "all",
            "created_by_name": "Sarah Mitchell",
        },
        {
            "title": "Tax Form Pickup Available (Through April 15)",
            "content": "Federal and state tax forms are available at the reference desk. "
                      "Free tax preparation help for qualifying individuals is available Saturdays in March.",
            "priority": "normal",
            "active": False,
            "starts_at": NOW - timedelta(days=60),
            "ends_at": NOW - timedelta(days=5),
            "show_on_homepage": False,
            "show_banner": False,
            "dismissible": True,
            "target_audience": "patrons",
            "created_by_name": "Admin User",
        },
        {
            "title": "Printer Maintenance Complete",
            "content": "Public printers are back online after scheduled maintenance. "
                      "Color printing is now available on all three stations.",
            "priority": "normal",
            "active": False,
            "starts_at": NOW - timedelta(days=30),
            "ends_at": NOW - timedelta(days=28),
            "show_on_homepage": False,
            "show_banner": False,
            "dismissible": True,
            "target_audience": "all",
            "created_by_name": "Derek Cooper",
        },
    ])

    # Urgent / Banner
    announcements.extend([
        {
            "title": "Elevator Out of Service — Use Stairs or Request Assistance",
            "content": "The elevator is temporarily out of service for repair. "
                      "Staff can retrieve items from other floors for patrons who need accessibility assistance. "
                      "We apologize for the inconvenience.",
            "priority": "urgent",
            "active": True,
            "starts_at": NOW - timedelta(days=2),
            "ends_at": NOW + timedelta(days=5),
            "show_on_homepage": True,
            "show_banner": True,
            "dismissible": False,
            "target_audience": "all",
            "created_by_name": "Admin User",
        },
        {
            "title": "New Seed Library in the Garden Area",
            "content": "Our community seed library is now open! Borrow seeds for your garden and "
                      "return seeds from your harvest at the end of the season. Located near the "
                      "garden entrance. Ask a librarian for details.",
            "priority": "normal",
            "active": True,
            "starts_at": NOW - timedelta(days=7),
            "ends_at": NOW + timedelta(days=120),
            "show_on_homepage": True,
            "show_banner": False,
            "dismissible": True,
            "target_audience": "all",
            "created_by_name": "Keisha Williams",
        },
        {
            "title": "Volunteer Appreciation Week — Thank You!",
            "content": "This week we celebrate our amazing volunteers who contributed over 2,000 hours "
                      "of service last year. Thank you for making our library programs possible!",
            "priority": "normal",
            "active": True,
            "starts_at": NOW - timedelta(days=1),
            "ends_at": NOW + timedelta(days=6),
            "show_on_homepage": True,
            "show_banner": False,
            "dismissible": True,
            "target_audience": "all",
            "created_by_name": "Sarah Mitchell",
        },
    ])

    return announcements


# ---------------------------------------------------------------------------
# Users
# ---------------------------------------------------------------------------

def build_users(existing_emails: set[str]) -> list[dict]:
    """Build ~70 new users (50 patron, 10 child, 5 staff, 3 admin/director, 2 homebound)."""

    users = []
    used_emails: set[str] = set(existing_emails)
    used_names: set[tuple[str, str]] = set()

    def make_email(first: str, last: str) -> str:
        base = f"{first.lower()}.{last.lower().replace(' ', '')}@littleschitt.com"
        if base not in used_emails:
            used_emails.add(base)
            return base
        # Append a number
        for i in range(2, 100):
            alt = f"{first.lower()}.{last.lower().replace(' ', '')}{i}@littleschitt.com"
            if alt not in used_emails:
                used_emails.add(alt)
                return alt
        return base  # fallback

    def pick_name(pool_first: list[str], pool_last: list[str]) -> tuple[str, str]:
        for _ in range(200):
            fn = random.choice(pool_first)
            ln = random.choice(pool_last)
            if (fn, ln) not in used_names:
                used_names.add((fn, ln))
                return fn, ln
        # Fallback with number suffix
        fn = random.choice(pool_first)
        ln = random.choice(pool_last)
        return fn, ln

    cities = [
        ("123 Main St", "Littleschitt", "IL", "61234"),
        ("456 Oak Ave", "Littleschitt", "IL", "61234"),
        ("789 Elm Dr", "Littleschitt", "IL", "61234"),
        ("321 Maple Ln", "Littleschitt", "IL", "61235"),
        ("654 Birch Ct", "Elmdale", "IL", "61240"),
        ("987 Pine Rd", "Riverside", "IL", "61250"),
        ("147 Cedar Way", "Littleschitt", "IL", "61234"),
        ("258 Walnut St", "Littleschitt", "IL", "61234"),
        ("369 Spruce Ave", "Littleschitt", "IL", "61234"),
        ("111 Park Blvd", "Littleschitt", "IL", "61234"),
    ]

    # 50 PATRON users
    for _ in range(50):
        fn, ln = pick_name(FIRST_NAMES, LAST_NAMES)
        addr = random.choice(cities)
        card_num = f"L30-{random.randint(100000, 999999)}"
        users.append({
            "email": make_email(fn, ln),
            "password_hash": PASSWORD_HASH,
            "first_name": fn,
            "last_name": ln,
            "role": "PATRON",
            "is_active": True,
            "patron_status": "ACTIVE",
            "library_card": card_num,
            "phone": rand_phone(),
            "address_line1": addr[0],
            "city": addr[1],
            "state": addr[2],
            "zip_code": addr[3],
        })

    # 10 CHILD users
    for _ in range(10):
        fn, ln = pick_name(CHILD_FIRST_NAMES, LAST_NAMES)
        card_num = f"L30-C{random.randint(10000, 99999)}"
        users.append({
            "email": make_email(fn, ln),
            "password_hash": PASSWORD_HASH,
            "first_name": fn,
            "last_name": ln,
            "role": "CHILD",
            "is_active": True,
            "patron_status": "ACTIVE",
            "library_card": card_num,
            "patron_type": "child",
        })

    # 5 STAFF users
    staff_names = [
        ("Rachel", "Fernandez"), ("Marcus", "Webb"), ("June", "Nakamura"),
        ("Trevor", "Banks"), ("Amira", "Hassan"),
    ]
    for fn, ln in staff_names:
        if (fn, ln) in used_names:
            continue
        used_names.add((fn, ln))
        users.append({
            "email": make_email(fn, ln),
            "password_hash": PASSWORD_HASH,
            "first_name": fn,
            "last_name": ln,
            "role": "STAFF",
            "staff_role": random.choice(STAFF_ROLES),
            "is_active": True,
            "patron_status": "ACTIVE",
        })

    # 3 ADMIN/DIRECTOR users
    admin_names = [
        ("Patricia", "Langley", "ADMIN"),
        ("David", "Okafor", "DIRECTOR"),
        ("Susan", "Chen-Ramirez", "ADMIN"),
    ]
    for fn, ln, role in admin_names:
        if (fn, ln) in used_names:
            continue
        used_names.add((fn, ln))
        users.append({
            "email": make_email(fn, ln),
            "password_hash": PASSWORD_HASH,
            "first_name": fn,
            "last_name": ln,
            "role": role,
            "is_active": True,
            "patron_status": "ACTIVE",
        })

    # 2 HOMEBOUND users
    homebound_names = [("Mabel", "Henderson"), ("Walter", "Griffin")]
    for fn, ln in homebound_names:
        if (fn, ln) in used_names:
            continue
        used_names.add((fn, ln))
        card_num = f"L30-H{random.randint(10000, 99999)}"
        users.append({
            "email": make_email(fn, ln),
            "password_hash": PASSWORD_HASH,
            "first_name": fn,
            "last_name": ln,
            "role": "HOMEBOND",
            "is_active": True,
            "patron_status": "ACTIVE",
            "library_card": card_num,
        })

    return users


# ---------------------------------------------------------------------------
# Seed functions
# ---------------------------------------------------------------------------

async def seed_events(session: AsyncSession, existing_event_count: int) -> list[int]:
    """Insert events and return their IDs."""
    target = 50
    if existing_event_count >= target:
        print(f"  Events: already have {existing_event_count} (>= {target}), skipping.")
        return []

    events = build_events()
    # Limit to what we need
    to_insert = events[:max(0, target - existing_event_count)]
    if not to_insert:
        print("  Events: nothing to insert.")
        return []

    print(f"  Events: inserting {len(to_insert)} events...")
    inserted_ids: list[int] = []

    for batch_start in range(0, len(to_insert), 10):
        batch = to_insert[batch_start:batch_start + 10]
        for ev in batch:
            tags_val = ev.get("tags")
            tags_literal = "NULL"
            if tags_val:
                escaped = [t.replace("'", "''") for t in tags_val]
                tags_literal = "ARRAY[" + ",".join(f"'{t}'" for t in escaped) + "]::varchar(50)[]"

            sql = text(f"""
                INSERT INTO events (
                    title, description, start_time, end_time, location,
                    is_virtual, audience, category, tags,
                    max_attendees, registration_required, is_published,
                    is_featured, series_id, series_name, event_type, share_count
                ) VALUES (
                    :title, :description, :start_time, :end_time, :location,
                    :is_virtual, :audience, :category, {tags_literal},
                    :max_attendees, :registration_required, :is_published,
                    :is_featured, :series_id, :series_name, :event_type, 0
                ) RETURNING id
            """)
            result = await session.execute(sql, {
                "title": ev["title"],
                "description": ev.get("description"),
                "start_time": ev["start_time"],
                "end_time": ev.get("end_time"),
                "location": ev.get("location"),
                "is_virtual": ev.get("is_virtual", False),
                "audience": ev.get("audience"),
                "category": ev.get("category"),
                "max_attendees": ev.get("max_attendees"),
                "registration_required": ev.get("registration_required", False),
                "is_published": ev.get("is_published", True),
                "is_featured": ev.get("is_featured", False),
                "series_id": ev.get("series_id"),
                "series_name": ev.get("series_name"),
                "event_type": ev.get("event_type", "standard"),
            })
            row = result.fetchone()
            if row:
                inserted_ids.append(row[0])
        await session.flush()

    print(f"  Events: inserted {len(inserted_ids)} events (IDs {min(inserted_ids)}-{max(inserted_ids)}).")
    return inserted_ids


async def seed_event_registrations(
    session: AsyncSession,
    event_ids: list[int],
    patron_user_ids: list[int],
    existing_reg_count: int,
) -> int:
    """Generate registrations for past events."""
    if not event_ids or not patron_user_ids:
        print("  Registrations: no event IDs or patron IDs, skipping.")
        return 0

    # Get past event IDs from the ones we just inserted
    result = await session.execute(
        text("SELECT id, start_time FROM events WHERE id = ANY(:ids) AND start_time < :now"),
        {"ids": event_ids, "now": NOW},
    )
    past_events = result.fetchall()

    if not past_events:
        print("  Registrations: no past events found among inserted events, skipping.")
        return 0

    # Build a name cache from existing users
    result = await session.execute(
        text("SELECT id, first_name, last_name, email FROM users WHERE id = ANY(:ids)"),
        {"ids": patron_user_ids},
    )
    user_rows = result.fetchall()
    user_map = {r[0]: (f"{r[1]} {r[2]}", r[3]) for r in user_rows}

    count = 0
    for event_id, start_time in past_events:
        num_regs = random.randint(5, 25)
        chosen_users = random.sample(patron_user_ids, min(num_regs, len(patron_user_ids)))
        for uid in chosen_users:
            if uid not in user_map:
                continue
            name, email = user_map[uid]
            reg_dt = start_time - timedelta(days=random.randint(1, 14))
            status = random.choices(["confirmed", "cancelled", "waitlisted"], weights=[85, 10, 5])[0]
            await session.execute(
                text("""
                    INSERT INTO event_registrations (event_id, patron_name, patron_email, registered_at, status, reminder_requested)
                    VALUES (:event_id, :patron_name, :patron_email, :registered_at, :status, :reminder)
                """),
                {
                    "event_id": event_id,
                    "patron_name": name,
                    "patron_email": email,
                    "registered_at": reg_dt,
                    "status": status,
                    "reminder": random.choice([True, False]),
                },
            )
            count += 1
    await session.flush()
    print(f"  Registrations: inserted {count} registrations for {len(past_events)} past events.")
    return count


async def seed_announcements(session: AsyncSession, existing_count: int) -> int:
    """Insert announcements."""
    target = 20
    if existing_count >= target:
        print(f"  Announcements: already have {existing_count} (>= {target}), skipping.")
        return 0

    announcements = build_announcements()
    to_insert = announcements[:max(0, target - existing_count)]
    if not to_insert:
        print("  Announcements: nothing to insert.")
        return 0

    print(f"  Announcements: inserting {len(to_insert)}...")
    count = 0
    for ann in to_insert:
        await session.execute(
            text("""
                INSERT INTO announcements (
                    title, content, priority, active,
                    starts_at, ends_at,
                    show_on_homepage, show_banner, dismissible,
                    target_audience, created_by_name
                ) VALUES (
                    :title, :content, CAST(:priority AS announcementpriority), :active,
                    :starts_at, :ends_at,
                    :show_on_homepage, :show_banner, :dismissible,
                    :target_audience, :created_by_name
                )
            """),
            {
                "title": ann["title"],
                "content": ann["content"],
                "priority": ann["priority"],
                "active": ann["active"],
                "starts_at": ann.get("starts_at"),
                "ends_at": ann.get("ends_at"),
                "show_on_homepage": ann.get("show_on_homepage", True),
                "show_banner": ann.get("show_banner", False),
                "dismissible": ann.get("dismissible", True),
                "target_audience": ann.get("target_audience"),
                "created_by_name": ann.get("created_by_name"),
            },
        )
        count += 1
    await session.flush()
    print(f"  Announcements: inserted {count}.")
    return count


async def seed_users(session: AsyncSession, existing_count: int) -> list[int]:
    """Insert users and return new user IDs."""
    target = 170  # aiming for ~100+ total but with headroom
    if existing_count >= target:
        print(f"  Users: already have {existing_count} (>= {target}), skipping.")
        return []

    # Get existing emails to avoid duplicates
    result = await session.execute(text("SELECT email FROM users"))
    existing_emails = {row[0] for row in result.fetchall()}

    # Also get existing library card numbers
    result = await session.execute(text("SELECT library_card FROM users WHERE library_card IS NOT NULL"))
    existing_cards = {row[0] for row in result.fetchall()}

    users = build_users(existing_emails)
    # Filter out any that might clash on library_card
    filtered = []
    for u in users:
        card = u.get("library_card")
        if card and card in existing_cards:
            u["library_card"] = f"L30-{random.randint(600000, 999999)}"
            if u["library_card"] in existing_cards:
                u.pop("library_card", None)
        filtered.append(u)

    to_insert = filtered[:max(0, target - existing_count)]
    if not to_insert:
        print("  Users: nothing to insert.")
        return []

    print(f"  Users: inserting {len(to_insert)}...")
    new_ids: list[int] = []
    for u in to_insert:
        result = await session.execute(
            text("""
                INSERT INTO users (
                    email, password_hash, first_name, last_name,
                    role, staff_role, is_active, patron_status,
                    library_card, phone,
                    address_line1, city, state, zip_code,
                    patron_type,
                    estate_followup_required, notice_preference, address_status,
                    address_returned_mail_count, ui_mode, parental_consent_given,
                    reading_minutes_owed, reading_minutes_logged,
                    failed_login_attempts, email_verified,
                    track_reading_history, discreet_receipts,
                    allow_staff_access_to_history, notification_frequency,
                    totp_enabled, recovery_email_verified,
                    security_alert_new_login, security_alert_changes,
                    onboarding_skipped, show_tooltips, show_feature_highlights,
                    room_reservation_no_show_count
                ) VALUES (
                    :email, :password_hash, :first_name, :last_name,
                    CAST(:role AS userrole), :staff_role, :is_active, CAST(:patron_status AS patronstatus),
                    :library_card, :phone,
                    :address_line1, :city, :state, :zip_code,
                    :patron_type,
                    false, CAST('EMAIL' AS noticepreference), CAST('UNVERIFIED' AS addressstatus),
                    0, 'full', false,
                    0, 0,
                    0, false,
                    false, true,
                    false, 'instant',
                    false, false,
                    true, true,
                    false, true, true,
                    0
                ) RETURNING id
            """),
            {
                "email": u["email"],
                "password_hash": u["password_hash"],
                "first_name": u["first_name"],
                "last_name": u["last_name"],
                "role": u["role"],
                "staff_role": u.get("staff_role"),
                "is_active": u.get("is_active", True),
                "patron_status": u.get("patron_status", "ACTIVE"),
                "library_card": u.get("library_card"),
                "phone": u.get("phone"),
                "address_line1": u.get("address_line1"),
                "city": u.get("city"),
                "state": u.get("state"),
                "zip_code": u.get("zip_code"),
                "patron_type": u.get("patron_type"),
            },
        )
        row = result.fetchone()
        if row:
            new_ids.append(row[0])
    await session.flush()
    print(f"  Users: inserted {len(new_ids)} (IDs {min(new_ids)}-{max(new_ids)}).")
    return new_ids


async def seed_checkouts(
    session: AsyncSession,
    existing_count: int,
    user_ids: list[int],
    catalog_item_ids: list[int],
) -> int:
    """Insert ~400 checkouts with realistic distribution."""
    target = 1200
    if existing_count >= target:
        print(f"  Checkouts: already have {existing_count} (>= {target}), skipping.")
        return 0
    to_add = min(400, target - existing_count)

    if not user_ids or not catalog_item_ids:
        print("  Checkouts: no user or catalog item IDs available, skipping.")
        return 0

    # Distribution: ~300 returned, ~80 active, ~20 overdue
    returned_count = int(to_add * 0.75)
    active_count = int(to_add * 0.20)
    overdue_count = to_add - returned_count - active_count

    six_months_ago = NOW - timedelta(days=180)
    count = 0

    # Get item_ids that already have an active/overdue checkout (unique partial index)
    result = await session.execute(
        text("SELECT item_id FROM checkouts WHERE status IN ('active', 'overdue') AND item_id IS NOT NULL")
    )
    active_item_ids: set[int] = {r[0] for r in result.fetchall()}
    # Available items for active/overdue checkouts
    available_for_active = [i for i in catalog_item_ids if i not in active_item_ids]

    print(f"  Checkouts: inserting ~{to_add} ({returned_count} returned, {active_count} active, {overdue_count} overdue)...")
    print(f"    Items available for active checkout: {len(available_for_active)} of {len(catalog_item_ids)}")

    # --- Returned checkouts (no unique constraint issues) ---
    for _ in range(returned_count):
        uid = random.choice(user_ids)
        item_id = random.choice(catalog_item_ids)
        checkout_dt = rand_dt(six_months_ago, NOW - timedelta(days=15))
        loan_days = random.choice([14, 21, 28])
        due_dt = checkout_dt + timedelta(days=loan_days)

        # Most returns are on time, some late
        if random.random() < 0.80:
            return_dt = due_dt - timedelta(days=random.randint(0, 5))
        else:
            return_dt = due_dt + timedelta(days=random.randint(1, 10))
        # Ensure return is after checkout
        if return_dt <= checkout_dt:
            return_dt = checkout_dt + timedelta(days=1)

        await session.execute(
            text("""
                INSERT INTO checkouts (user_id, item_id, status, checked_out_at, due_date, returned_at, renewal_count, last_overdue_days_processed)
                VALUES (:uid, :item_id, 'returned'::checkoutstatus, :checked_out_at, :due_date, :returned_at, :renewals, 0)
            """),
            {
                "uid": uid,
                "item_id": item_id,
                "checked_out_at": checkout_dt,
                "due_date": due_dt,
                "returned_at": return_dt,
                "renewals": random.choices([0, 1, 2], weights=[60, 30, 10])[0],
            },
        )
        count += 1
        if count % 100 == 0:
            await session.flush()

    # --- Active checkouts (must use unique item_id per active checkout) ---
    actual_active = min(active_count, len(available_for_active))
    if actual_active < active_count:
        print(f"    Reducing active checkouts from {active_count} to {actual_active} (limited by available items)")
    chosen_active_items = random.sample(available_for_active, actual_active)
    for item_id in chosen_active_items:
        uid = random.choice(user_ids)
        checkout_dt = rand_dt(NOW - timedelta(days=25), NOW - timedelta(days=1))
        loan_days = random.choice([14, 21, 28])
        due_dt = checkout_dt + timedelta(days=loan_days)
        # Make sure due_date is in the future
        if due_dt <= NOW:
            due_dt = NOW + timedelta(days=random.randint(1, 20))

        await session.execute(
            text("""
                INSERT INTO checkouts (user_id, item_id, status, checked_out_at, due_date, returned_at, renewal_count, last_overdue_days_processed)
                VALUES (:uid, :item_id, 'active'::checkoutstatus, :checked_out_at, :due_date, NULL, :renewals, 0)
            """),
            {
                "uid": uid,
                "item_id": item_id,
                "checked_out_at": checkout_dt,
                "due_date": due_dt,
                "renewals": random.choices([0, 1], weights=[70, 30])[0],
            },
        )
        active_item_ids.add(item_id)
        count += 1

    # --- Overdue checkouts (also need unique item_id) ---
    remaining_available = [i for i in catalog_item_ids if i not in active_item_ids]
    actual_overdue = min(overdue_count, len(remaining_available))
    if actual_overdue < overdue_count:
        print(f"    Reducing overdue checkouts from {overdue_count} to {actual_overdue} (limited by available items)")
    chosen_overdue_items = random.sample(remaining_available, actual_overdue)
    for item_id in chosen_overdue_items:
        uid = random.choice(user_ids)
        checkout_dt = rand_dt(NOW - timedelta(days=60), NOW - timedelta(days=20))
        loan_days = random.choice([14, 21])
        due_dt = checkout_dt + timedelta(days=loan_days)
        # Ensure due_date is in the past
        if due_dt >= NOW:
            due_dt = NOW - timedelta(days=random.randint(1, 15))
        # Ensure due_date > checked_out_at
        if due_dt <= checkout_dt:
            checkout_dt = due_dt - timedelta(days=loan_days)

        overdue_days = (NOW - due_dt).days
        await session.execute(
            text("""
                INSERT INTO checkouts (user_id, item_id, status, checked_out_at, due_date, returned_at, renewal_count, last_overdue_days_processed)
                VALUES (:uid, :item_id, 'overdue'::checkoutstatus, :checked_out_at, :due_date, NULL, :renewals, :overdue_days)
            """),
            {
                "uid": uid,
                "item_id": item_id,
                "checked_out_at": checkout_dt,
                "due_date": due_dt,
                "renewals": 0,
                "overdue_days": max(0, overdue_days),
            },
        )
        active_item_ids.add(item_id)
        count += 1

    await session.flush()
    print(f"  Checkouts: inserted {count} total.")
    return count


async def seed_holds(
    session: AsyncSession,
    existing_count: int,
    user_ids: list[int],
    catalog_item_ids: list[int],
) -> int:
    """Insert ~50 holds with mixed statuses."""
    target = 110
    if existing_count >= target:
        print(f"  Holds: already have {existing_count} (>= {target}), skipping.")
        return 0
    to_add = min(50, target - existing_count)

    if not user_ids or not catalog_item_ids:
        print("  Holds: no user or catalog item IDs available, skipping.")
        return 0

    # Distribution: 20 pending, 10 ready, 10 fulfilled, 5 cancelled, 5 expired
    statuses_pool = (
        ["pending"] * 20
        + ["ready"] * 10
        + ["fulfilled"] * 10
        + ["cancelled"] * 5
        + ["expired"] * 5
    )
    random.shuffle(statuses_pool)
    statuses_pool = statuses_pool[:to_add]

    # Get existing active (pending/ready) holds to avoid unique-index conflicts
    result = await session.execute(
        text("SELECT user_id, item_id FROM holds WHERE status IN ('pending', 'ready')")
    )
    existing_active = {(r[0], r[1]) for r in result.fetchall()}

    count = 0
    position_counter: dict[int, int] = {}  # item_id -> next position

    print(f"  Holds: inserting ~{to_add}...")

    for status in statuses_pool:
        # Pick a user/item combo that doesn't conflict with active unique index
        for _ in range(50):
            uid = random.choice(user_ids)
            item_id = random.choice(catalog_item_ids)
            if status in ("pending", "ready"):
                if (uid, item_id) not in existing_active:
                    existing_active.add((uid, item_id))
                    break
            else:
                break
        else:
            continue  # couldn't find a non-conflicting combo

        created_dt = rand_dt(NOW - timedelta(days=90), NOW - timedelta(days=1))
        position = position_counter.get(item_id, 1)
        position_counter[item_id] = position + 1

        params: dict = {
            "uid": uid,
            "item_id": item_id,
            "status": status,
            "position": position,
            "created_at": created_dt,
            "notified_at": None,
            "expires_at": None,
            "cancelled_at": None,
            "cancellation_reason": None,
            "cancelled_by": None,
            "patron_on_way": False,
            "no_show_count": 0,
        }

        if status == "ready":
            params["notified_at"] = created_dt + timedelta(days=random.randint(1, 7))
            params["expires_at"] = params["notified_at"] + timedelta(days=7)
        elif status == "fulfilled":
            params["notified_at"] = created_dt + timedelta(days=random.randint(1, 5))
        elif status == "cancelled":
            params["cancelled_at"] = created_dt + timedelta(days=random.randint(1, 14))
            params["cancellation_reason"] = random.choice([
                "No longer needed",
                "Found it elsewhere",
                "Changed my mind",
                None,
            ])
            params["cancelled_by"] = random.choice(["patron", "staff", "system"])
        elif status == "expired":
            params["notified_at"] = created_dt + timedelta(days=random.randint(1, 5))
            params["expires_at"] = params["notified_at"] + timedelta(days=7)
            params["no_show_count"] = random.randint(1, 2)

        await session.execute(
            text("""
                INSERT INTO holds (
                    user_id, item_id, status, position, created_at, updated_at,
                    notified_at, expires_at,
                    cancelled_at, cancellation_reason, cancelled_by,
                    patron_on_way, no_show_count
                ) VALUES (
                    :uid, :item_id, CAST(:status AS holdstatus), :position, :created_at, :created_at,
                    :notified_at, :expires_at,
                    :cancelled_at, :cancellation_reason, :cancelled_by,
                    :patron_on_way, :no_show_count
                )
            """),
            params,
        )
        count += 1

    await session.flush()
    print(f"  Holds: inserted {count}.")
    return count


# ---------------------------------------------------------------------------
# Sequence repair
# ---------------------------------------------------------------------------

async def fix_sequences(session: AsyncSession) -> None:
    """Reset id sequences to max(id) + 1 for all touched tables."""
    tables = ["users", "events", "announcements", "checkouts", "holds", "event_registrations"]
    for table in tables:
        await session.execute(
            text(f"SELECT setval('{table}_id_seq', COALESCE((SELECT MAX(id) FROM {table}), 1))")
        )
    print("  Sequences: reset for all seeded tables.")


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

async def main() -> None:
    print("=" * 60)
    print("  L30 Seed Enrichment — Events, Announcements, Users, Checkouts")
    print("=" * 60)

    async with async_session() as session:
        async with session.begin():
            # --- Gather existing counts ---
            counts: dict[str, int] = {}
            for table in ["users", "events", "announcements", "checkouts", "holds", "event_registrations"]:
                result = await session.execute(text(f"SELECT count(*) FROM {table}"))
                counts[table] = result.scalar() or 0

            print(f"\n  Existing counts:")
            for t, c in counts.items():
                print(f"    {t}: {c}")

            # --- Gather existing FK reference pools ---
            result = await session.execute(
                text("SELECT id FROM users WHERE role IN ('PATRON', 'CHILD', 'HOMEBOND') AND is_active = true")
            )
            patron_ids = [r[0] for r in result.fetchall()]

            result = await session.execute(text("SELECT id FROM catalog_items"))
            catalog_ids = [r[0] for r in result.fetchall()]

            print(f"    patron/child IDs available: {len(patron_ids)}")
            print(f"    catalog item IDs available: {len(catalog_ids)}")

            # --- Seed in order ---
            print("\n--- Seeding Users ---")
            new_user_ids = await seed_users(session, counts["users"])
            # Refresh patron pool
            if new_user_ids:
                result = await session.execute(
                    text("SELECT id FROM users WHERE role IN ('PATRON', 'CHILD', 'HOMEBOND') AND is_active = true AND id = ANY(:ids)"),
                    {"ids": new_user_ids},
                )
                new_patron_ids = [r[0] for r in result.fetchall()]
                patron_ids.extend(new_patron_ids)

            print("\n--- Seeding Events ---")
            new_event_ids = await seed_events(session, counts["events"])

            print("\n--- Seeding Event Registrations ---")
            await seed_event_registrations(session, new_event_ids, patron_ids, counts["event_registrations"])

            print("\n--- Seeding Announcements ---")
            await seed_announcements(session, counts["announcements"])

            print("\n--- Seeding Checkouts ---")
            await seed_checkouts(session, counts["checkouts"], patron_ids, catalog_ids)

            print("\n--- Seeding Holds ---")
            await seed_holds(session, counts["holds"], patron_ids, catalog_ids)

            print("\n--- Fixing Sequences ---")
            await fix_sequences(session)

        # session.begin() auto-commits on clean exit

    await engine.dispose()

    print("\n" + "=" * 60)
    print("  Seed enrichment complete!")
    print("=" * 60)


if __name__ == "__main__":
    asyncio.run(main())
