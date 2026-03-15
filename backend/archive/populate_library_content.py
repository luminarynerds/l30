#!/usr/bin/env python3
"""Populate library content (books, audiobooks, DVDs, events).

Required environment variables:
- DATABASE_URL: PostgreSQL connection string (required - no default hardcoded value)
"""
import sys, os
sys.path.insert(0, "/app")
from datetime import datetime, timedelta
import asyncio
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

# DATABASE_URL must be provided - no hardcoded fallback for security
DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    print("ERROR: DATABASE_URL environment variable is required")
    print("Please set DATABASE_URL before running this script")
    sys.exit(1)
engine = create_async_engine(DATABASE_URL)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

BOOKS = [
    {"title": "The Midnight Library", "author": "Matt Haig", "isbn": "9780525559474", "year": 2020, "desc": "Between life and death there is a library.", "subjects": "Fiction, Fantasy", "pages": 304},
    {"title": "Where the Crawdads Sing", "author": "Delia Owens", "isbn": "9780735219090", "year": 2018, "desc": "A murder mystery in the marshlands.", "subjects": "Fiction, Mystery", "pages": 384},
    {"title": "The House in the Cerulean Sea", "author": "TJ Klune", "isbn": "9781250217288", "year": 2020, "desc": "A story about found family.", "subjects": "Fiction, Fantasy", "pages": 398},
    {"title": "Circe", "author": "Madeline Miller", "isbn": "9780316556347", "year": 2018, "desc": "Greek mythology retelling.", "subjects": "Fiction, Mythology", "pages": 400},
    {"title": "Project Hail Mary", "author": "Andy Weir", "isbn": "9780593135204", "year": 2021, "desc": "An astronaut must save Earth.", "subjects": "Sci-Fi", "pages": 496},
    {"title": "The Invisible Life of Addie LaRue", "author": "V.E. Schwab", "isbn": "9780765387561", "year": 2020, "desc": "A woman cursed to be forgotten.", "subjects": "Fiction, Fantasy", "pages": 448},
    {"title": "Piranesi", "author": "Susanna Clarke", "isbn": "9781635575637", "year": 2020, "desc": "A man in an infinite house.", "subjects": "Fantasy, Mystery", "pages": 272},
    {"title": "The Thursday Murder Club", "author": "Richard Osman", "isbn": "9781984880963", "year": 2020, "desc": "Retirees investigate cold cases.", "subjects": "Mystery, Humor", "pages": 400},
    {"title": "Anxious People", "author": "Fredrik Backman", "isbn": "9781501160837", "year": 2020, "desc": "A failed bank robber takes hostages.", "subjects": "Fiction, Humor", "pages": 352},
    {"title": "The Night Circus", "author": "Erin Morgenstern", "isbn": "9780385534635", "year": 2011, "desc": "Two magicians compete at a circus.", "subjects": "Fantasy, Romance", "pages": 512},
    {"title": "Braiding Sweetgrass", "author": "Robin Wall Kimmerer", "isbn": "9781571313560", "year": 2013, "desc": "Indigenous wisdom.", "subjects": "Non-Fiction, Nature", "pages": 408},
    {"title": "Atomic Habits", "author": "James Clear", "isbn": "9780735211292", "year": 2018, "desc": "Build good habits.", "subjects": "Self-Help", "pages": 320},
    {"title": "The Body Keeps the Score", "author": "Bessel van der Kolk", "isbn": "9780143127741", "year": 2014, "desc": "Healing trauma.", "subjects": "Psychology", "pages": 464},
    {"title": "Educated", "author": "Tara Westover", "isbn": "9780399590504", "year": 2018, "desc": "A memoir of education.", "subjects": "Memoir", "pages": 352},
    {"title": "Sapiens", "author": "Yuval Noah Harari", "isbn": "9780062316110", "year": 2015, "desc": "Brief history of humankind.", "subjects": "History", "pages": 464},
    {"title": "The Wild Robot", "author": "Peter Brown", "isbn": "9780316381994", "year": 2016, "desc": "Robot survives in wilderness.", "subjects": "Childrens, Sci-Fi", "pages": 288},
    {"title": "Diary of a Wimpy Kid Hot Mess", "author": "Jeff Kinney", "isbn": "9781419766947", "year": 2024, "desc": "Gregs latest adventures.", "subjects": "Childrens, Humor", "pages": 224},
    {"title": "Dog Man Big Jim Begins", "author": "Dav Pilkey", "isbn": "9781338896435", "year": 2024, "desc": "Dog Man adventure.", "subjects": "Childrens, Graphic Novel", "pages": 240},
    {"title": "Percy Jackson Lightning Thief", "author": "Rick Riordan", "isbn": "9780786838653", "year": 2005, "desc": "Boy discovers he is a demigod.", "subjects": "Childrens, Fantasy", "pages": 377},
    {"title": "Wings of Fire Dragonet Prophecy", "author": "Tui T. Sutherland", "isbn": "9780545349239", "year": 2012, "desc": "Dragons end a war.", "subjects": "Childrens, Fantasy", "pages": 336},
    {"title": "The Hunger Games", "author": "Suzanne Collins", "isbn": "9780439023528", "year": 2008, "desc": "Teens fight in dystopian games.", "subjects": "YA, Dystopian", "pages": 384},
    {"title": "Six of Crows", "author": "Leigh Bardugo", "isbn": "9781627792127", "year": 2015, "desc": "Outcasts attempt heist.", "subjects": "YA, Fantasy", "pages": 480},
    {"title": "The Hate U Give", "author": "Angie Thomas", "isbn": "9780062498533", "year": 2017, "desc": "Teen witnesses police violence.", "subjects": "YA, Contemporary", "pages": 464},
    {"title": "Children of Blood and Bone", "author": "Tomi Adeyemi", "isbn": "9781250170972", "year": 2018, "desc": "West African fantasy.", "subjects": "YA, Fantasy", "pages": 544},
    {"title": "A Good Girls Guide to Murder", "author": "Holly Jackson", "isbn": "9781984896391", "year": 2019, "desc": "Teen investigates murder.", "subjects": "YA, Mystery", "pages": 400},
]

DVDS = [
    {"title": "Everything Everywhere All at Once", "author": "Daniels", "year": 2022, "subjects": "Action, Comedy"},
    {"title": "Spirited Away", "author": "Hayao Miyazaki", "year": 2001, "subjects": "Animation, Fantasy"},
    {"title": "The Shawshank Redemption", "author": "Frank Darabont", "year": 1994, "subjects": "Drama"},
    {"title": "Encanto", "author": "Byron Howard", "year": 2021, "subjects": "Animation, Family"},
    {"title": "Dune Part One", "author": "Denis Villeneuve", "year": 2021, "subjects": "Sci-Fi"},
    {"title": "Coco", "author": "Lee Unkrich", "year": 2017, "subjects": "Animation, Family"},
    {"title": "Planet Earth III", "author": "BBC Studios", "year": 2023, "subjects": "Documentary"},
    {"title": "The Dark Knight", "author": "Christopher Nolan", "year": 2008, "subjects": "Action"},
    {"title": "Inside Out 2", "author": "Kelsey Mann", "year": 2024, "subjects": "Animation"},
    {"title": "Oppenheimer", "author": "Christopher Nolan", "year": 2023, "subjects": "Drama, History"},
]

AUDIOBOOKS = [
    {"title": "Becoming Audiobook", "author": "Michelle Obama", "isbn": "9780525633754", "year": 2018, "subjects": "Memoir"},
    {"title": "The Martian Audiobook", "author": "Andy Weir R.C. Bray", "isbn": "9781491526002", "year": 2014, "subjects": "Sci-Fi"},
    {"title": "Born a Crime Audiobook", "author": "Trevor Noah", "isbn": "9780399588198", "year": 2016, "subjects": "Memoir, Humor"},
    {"title": "Where Wild Things Are Audio", "author": "Maurice Sendak", "isbn": "9780061457425", "year": 2009, "subjects": "Childrens"},
    {"title": "Harry Potter Sorcerers Stone Audio", "author": "J.K. Rowling Jim Dale", "isbn": "9780807281956", "year": 1999, "subjects": "Childrens, Fantasy"},
]

now = datetime.now()
EVENTS = [
    {"title": "Storytime for Toddlers", "desc": "Stories and songs for ages 2-4.", "start": now + timedelta(days=3, hours=10), "end": now + timedelta(days=3, hours=11), "loc": "Childrens Room", "audience": "Toddlers", "cat": "Story Time", "max": 20, "reg": False},
    {"title": "Preschool Storytime", "desc": "Stories for ages 3-5.", "start": now + timedelta(days=5, hours=10), "end": now + timedelta(days=5, hours=11), "loc": "Childrens Room", "audience": "Preschool", "cat": "Story Time", "max": 25, "reg": False},
    {"title": "Mystery Book Club", "desc": "Discuss The Thursday Murder Club.", "start": now + timedelta(days=10, hours=18), "end": now + timedelta(days=10, hours=20), "loc": "Meeting Room A", "audience": "Adults", "cat": "Book Club", "max": 15, "reg": True},
    {"title": "Teen Book Club Six of Crows", "desc": "Fantasy book club for teens.", "start": now + timedelta(days=14, hours=16), "end": now + timedelta(days=14, hours=17), "loc": "Teen Zone", "audience": "Teens", "cat": "Book Club", "max": 12, "reg": True},
    {"title": "Classics Book Club Pride and Prejudice", "desc": "Monthly classics discussion.", "start": now + timedelta(days=21, hours=14), "end": now + timedelta(days=21, hours=15), "loc": "Meeting Room B", "audience": "Adults", "cat": "Book Club", "max": 20, "reg": True},
    {"title": "Tech Help Smartphone Basics", "desc": "One-on-one smartphone help.", "start": now + timedelta(days=7, hours=13), "end": now + timedelta(days=7, hours=15), "loc": "Computer Lab", "audience": "Adults", "cat": "Technology", "max": 8, "reg": True},
    {"title": "Intro to 3D Printing", "desc": "Learn 3D printing basics.", "start": now + timedelta(days=18, hours=14), "end": now + timedelta(days=18, hours=16), "loc": "Makerspace", "audience": "Teens Adults", "cat": "Technology", "max": 10, "reg": True},
    {"title": "Author Visit Local Writers", "desc": "Meet local history authors.", "start": now + timedelta(days=25, hours=18), "end": now + timedelta(days=25, hours=20), "loc": "Main Hall", "audience": "All Ages", "cat": "Author Event", "max": 75, "reg": False},
    {"title": "Seed Library Launch", "desc": "Celebrate our seed library!", "start": now + timedelta(days=30, hours=11), "end": now + timedelta(days=30, hours=14), "loc": "Community Garden", "audience": "All Ages", "cat": "Community", "max": None, "reg": False},
    {"title": "Summer Reading Kickoff", "desc": "Games face painting and fun!", "start": now + timedelta(days=45, hours=10), "end": now + timedelta(days=45, hours=14), "loc": "Library Lawn", "audience": "All Ages", "cat": "Special Event", "max": None, "reg": False},
    {"title": "Knitting Circle", "desc": "Bring your project and chat.", "start": now + timedelta(days=4, hours=13), "end": now + timedelta(days=4, hours=15), "loc": "Quiet Reading Room", "audience": "Adults", "cat": "Crafts", "max": 12, "reg": False},
    {"title": "Teen Art Lab Watercolor", "desc": "Learn watercolor techniques.", "start": now + timedelta(days=12, hours=15), "end": now + timedelta(days=12, hours=17), "loc": "Teen Zone", "audience": "Teens", "cat": "Crafts", "max": 15, "reg": True},
    {"title": "Creative Writing Workshop", "desc": "Write with fellow writers.", "start": now + timedelta(days=35, hours=18), "end": now + timedelta(days=35, hours=20), "loc": "Meeting Room A", "audience": "Adults", "cat": "Workshop", "max": 15, "reg": True},
    {"title": "LEGO Build Night", "desc": "Family LEGO building.", "start": now + timedelta(days=8, hours=17), "end": now + timedelta(days=8, hours=19), "loc": "Childrens Room", "audience": "Families", "cat": "Family Event", "max": None, "reg": False},
    {"title": "Family Movie Night Encanto", "desc": "Popcorn provided!", "start": now + timedelta(days=20, hours=18), "end": now + timedelta(days=20, hours=20), "loc": "Main Hall", "audience": "Families", "cat": "Family Event", "max": 80, "reg": False},
]

async def populate():
    print("\n=== Populating LSC Library ===")
    
    async with async_session() as session:
        print("\nAdding books...")
        added = 0
        for i, b in enumerate(BOOKS, 1):
            r = await session.execute(text("SELECT id FROM catalog_items WHERE title = :t"), {"t": b["title"]})
            if r.fetchone(): continue
            await session.execute(text("INSERT INTO catalog_items (title, author, item_type, status, isbn, publication_year, description, subjects, page_count, barcode, location) VALUES (:t, :a, 'book', 'available', :i, :y, :d, :s, :p, :b, 'Main Stacks')"),
                {"t": b["title"], "a": b["author"], "i": b.get("isbn"), "y": b.get("year"), "d": b.get("desc"), "s": b.get("subjects"), "p": b.get("pages"), "b": f"LSC-BK-{70000+i}"})
            added += 1
        await session.commit()
        print(f"  Added {added} books")
    
    async with async_session() as session:
        print("\nAdding DVDs...")
        added = 0
        for i, d in enumerate(DVDS, 1):
            r = await session.execute(text("SELECT id FROM catalog_items WHERE title = :t AND item_type = 'dvd'"), {"t": d["title"]})
            if r.fetchone(): continue
            await session.execute(text("INSERT INTO catalog_items (title, author, item_type, status, publication_year, subjects, barcode, location) VALUES (:t, :a, 'dvd', 'available', :y, :s, :b, 'AV Collection')"),
                {"t": d["title"], "a": d["author"], "y": d.get("year"), "s": d.get("subjects"), "b": f"LSC-DVD-{80000+i}"})
            added += 1
        await session.commit()
        print(f"  Added {added} DVDs")
    
    async with async_session() as session:
        print("\nAdding audiobooks...")
        added = 0
        for i, a in enumerate(AUDIOBOOKS, 1):
            r = await session.execute(text("SELECT id FROM catalog_items WHERE title = :t AND item_type = 'audiobook'"), {"t": a["title"]})
            if r.fetchone(): continue
            await session.execute(text("INSERT INTO catalog_items (title, author, item_type, status, isbn, publication_year, subjects, barcode, location) VALUES (:t, :a, 'audiobook', 'available', :i, :y, :s, :b, 'AV Collection')"),
                {"t": a["title"], "a": a["author"], "i": a.get("isbn"), "y": a.get("year"), "s": a.get("subjects"), "b": f"LSC-AB-{90000+i}"})
            added += 1
        await session.commit()
        print(f"  Added {added} audiobooks")
    
    async with async_session() as session:
        print("\nAdding events...")
        added = 0
        for e in EVENTS:
            r = await session.execute(text("SELECT id FROM events WHERE title = :t AND start_time > NOW()"), {"t": e["title"]})
            if r.fetchone(): continue
            await session.execute(text("INSERT INTO events (title, description, start_time, end_time, location, audience, category, max_attendees, registration_required, is_published) VALUES (:t, :d, :s, :e, :l, :a, :c, :m, :r, true)"),
                {"t": e["title"], "d": e["desc"], "s": e["start"], "e": e["end"], "l": e["loc"], "a": e["audience"], "c": e["cat"], "m": e.get("max"), "r": e["reg"]})
            added += 1
        await session.commit()
        print(f"  Added {added} events")
    
    print("\n=== Verification ===")
    async with async_session() as session:
        r = await session.execute(text("SELECT item_type, COUNT(*) FROM catalog_items GROUP BY item_type ORDER BY item_type"))
        print("\nCatalog:")
        for row in r:
            print(f"  {row[0]}: {row[1]}")
        r = await session.execute(text("SELECT COUNT(*) FROM events WHERE start_time > NOW()"))
        print(f"\nUpcoming Events: {r.fetchone()[0]}")
    print("\nDone!")

if __name__ == "__main__":
    asyncio.run(populate())
