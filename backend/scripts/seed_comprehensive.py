#!/usr/bin/env python3
"""
Comprehensive LSC Library Data Seeder - 2026 Edition
Seeds high-impact data for immediate visual impact
"""
import sys
from pathlib import Path
from datetime import datetime, timedelta, timezone, date

backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

from app.core.database import SessionLocal
from app.models.catalog import CatalogItem, ItemType, ItemStatus
from app.models.models import Event

# 2026 Diverse Catalog - Showcasing variety
CATALOG_ITEMS = [
    # Contemporary Fiction - Diverse Authors
    {"title": "The Ministry of Time", "author": "Kaliane Bradley", "item_type": "book", "isbn": "9781668049495",
     "publisher": "Avid Reader Press", "publication_year": 2024, "subjects": "Science Fiction, Time Travel, LGBTQ+",
     "description": "A time-travel romance exploring colonialism and queer identity.", "page_count": 368, "dewey_decimal": "823.92"},

    {"title": "All Fours", "author": "Miranda July", "item_type": "book", "isbn": "9780593732595",
     "publisher": "Riverhead Books", "publication_year": 2024, "subjects": "Fiction, Women's Fiction",
     "description": "A woman upends her life in a roadside motel.", "page_count": 320, "dewey_decimal": "813.6"},

    {"title": "The Serviceberry", "author": "Robin Wall Kimmerer", "item_type": "book", "isbn": "9781982187866",
     "publisher": "Scribner", "publication_year": 2024, "subjects": "Nature, Indigenous Knowledge, Philosophy",
     "description": "From gift economies to reciprocity with the natural world.", "page_count": 160, "dewey_decimal": "304.2"},

    # Neurodivergent Perspectives (LSC specialty)
    {"title": "Unmasking Autism", "author": "Devon Price", "item_type": "book", "isbn": "9780593235232",
     "publisher": "Harmony", "publication_year": 2022, "subjects": "Autism, Neurodiversity, Mental Health",
     "description": "Discovering the new faces of neurodiversity.", "page_count": 288, "dewey_decimal": "616.8588"},

    {"title": "A Different Kind of Normal", "author": "Abigail Balfe", "item_type": "book", "isbn": "9781787636170",
     "publisher": "Icon Books", "publication_year": 2023, "subjects": "ADHD, Neurodiversity, Memoir",
     "description": "Understanding ADHD from personal experience.", "page_count": 256, "dewey_decimal": "616.8589"},

    # Mystery & Thriller
    {"title": "The Women", "author": "Kristin Hannah", "item_type": "book", "isbn": "9781250178633",
     "publisher": "St. Martin's Press", "publication_year": 2024, "subjects": "Historical Fiction, Vietnam War, Women",
     "description": "Women who served in Vietnam and came home to silence.", "page_count": 480, "dewey_decimal": "813.54"},

    {"title": "The Housemaid", "author": "Freida McFadden", "item_type": "book", "isbn": "9781538742570",
     "publisher": "Grand Central", "publication_year": 2022, "subjects": "Thriller, Mystery, Suspense",
     "description": "A psychological thriller about secrets and survival.", "page_count": 336, "dewey_decimal": "813.6"},

    # Audiobooks - Popular Titles
    {"title": "Tomorrow, and Tomorrow, and Tomorrow", "author": "Gabrielle Zevin", "item_type": "audiobook",
     "isbn": "9780593470961", "publisher": "Random House Audio", "publication_year": 2022,
     "subjects": "Fiction, Gaming, Friendship", "description": "Two game designers navigate love and creativity."},

    {"title": "Demon Copperhead", "author": "Barbara Kingsolver", "item_type": "audiobook", "isbn": "9780063251939",
     "publisher": "Harper Audio", "publication_year": 2022, "subjects": "Fiction, Appalachia, Coming-of-age",
     "description": "Pulitzer Prize winner about a boy in foster care."},

    # Non-Fiction - Timely Topics
    {"title": "The Anxious Generation", "author": "Jonathan Haidt", "item_type": "book", "isbn": "9780593655030",
     "publisher": "Penguin Press", "publication_year": 2024, "subjects": "Psychology, Technology, Youth Mental Health",
     "description": "How phone-based childhood is harming young people.", "page_count": 400, "dewey_decimal": "155.5"},

    {"title": "The Wager", "author": "David Grann", "item_type": "book", "isbn": "9780385534260",
     "publisher": "Doubleday", "publication_year": 2023, "subjects": "History, Maritime, Adventure",
     "description": "A shipwreck, mutiny, and murder in the 18th century.", "page_count": 352, "dewey_decimal": "910.4"},

    # Graphic Novels & Comics
    {"title": "Gender Queer", "author": "Maia Kobabe", "item_type": "book", "isbn": "9781549303005",
     "publisher": "Oni Press", "publication_year": 2019, "subjects": "Memoir, LGBTQ+, Gender Identity, Graphic Novel",
     "description": "A memoir exploring gender identity and sexuality.", "page_count": 240, "dewey_decimal": "741.5"},

    {"title": "The Magic Fish", "author": "Trung Le Nguyen", "item_type": "book", "isbn": "9781984851598",
     "publisher": "Random House Graphic", "publication_year": 2020, "subjects": "Graphic Novel, LGBTQ+, Immigration",
     "description": "A boy uses fairy tales to come out to his parents.", "page_count": 224, "dewey_decimal": "741.5"},

    # DVDs - Educational & Entertainment
    {"title": "Everything Everywhere All at Once", "author": "Daniels", "item_type": "dvd", "publisher": "A24",
     "publication_year": 2022, "subjects": "Film, Science Fiction, Family Drama",
     "description": "Oscar winner exploring multiverse and family."},

    {"title": "Autism in Love", "author": "Matt Fuller", "item_type": "dvd", "publisher": "Kino Lorber",
     "publication_year": 2015, "subjects": "Documentary, Autism, Relationships",
     "description": "Four adults on the autism spectrum navigate love."},

    # Canadian Authors
    {"title": "The Strangest Thing", "author": "Tessa McWatt", "item_type": "book", "isbn": "9780735245433",
     "publisher": "Viking", "publication_year": 2023, "subjects": "Canadian Fiction, Identity, Science",
     "description": "A woman explores her multiracial identity through genetics.", "dewey_decimal": "813.6"},

    # Children's & YA
    {"title": "A Kind of Spark", "author": "Elle McNicoll", "item_type": "book", "isbn": "9781524773571",
     "publisher": "Crown Books", "publication_year": 2020, "subjects": "Middle Grade, Autism, Historical Fiction",
     "description": "An autistic girl campaigns for a memorial to accused witches.", "page_count": 240, "dewey_decimal": "823.92"},

    {"title": "The Poet X", "author": "Elizabeth Acevedo", "item_type": "book", "isbn": "9780062662804",
     "publisher": "HarperTeen", "publication_year": 2018, "subjects": "YA, Poetry, Dominican American, Coming-of-age",
     "description": "A girl finds her voice through slam poetry.", "page_count": 357, "dewey_decimal": "811.6"},

    # Local Interest / Small Town Life
    {"title": "The Pull of the Stars", "author": "Emma Donoghue", "item_type": "book", "isbn": "9780316499019",
     "publisher": "Little, Brown", "publication_year": 2020, "subjects": "Historical Fiction, Pandemic, Ireland",
     "description": "A nurse during the 1918 flu pandemic.", "page_count": 304, "dewey_decimal": "813.6"},

    # Indigenous Authors
    {"title": "The Marrow Thieves", "author": "Cherie Dimaline", "item_type": "book", "isbn": "9781770864863",
     "publisher": "DCB", "publication_year": 2017, "subjects": "YA, Indigenous, Dystopian, Canadian",
     "description": "Indigenous people hunted for their bone marrow in a dystopian future.", "dewey_decimal": "813.6"},

    # Wellness & Self-Help
    {"title": "How to Keep House While Drowning", "author": "KC Davis", "item_type": "book", "isbn": "9781668002841",
     "publisher": "Simon Element", "publication_year": 2022, "subjects": "Self-Help, Mental Health, Home Management",
     "description": "Gentle approach to care tasks for those struggling.", "page_count": 176, "dewey_decimal": "640"},

    # Poetry
    {"title": "The Carrying", "author": "Ada Limón", "item_type": "book", "isbn": "9781571315199",
     "publisher": "Milkweed", "publication_year": 2018, "subjects": "Poetry, Nature, Women",
     "description": "National Book Critics Circle Award winner.", "page_count": 112, "dewey_decimal": "811.6"},

    # Business & Technology
    {"title": "The Age of AI", "author": "Henry Kissinger, Eric Schmidt, Daniel Huttenlocher", "item_type": "book",
     "isbn": "9780316273800", "publisher": "Little, Brown", "publication_year": 2021,
     "subjects": "Technology, Artificial Intelligence, Future", "page_count": 272, "dewey_decimal": "006.3"},

    # Cookbooks
    {"title": "Salt, Fat, Acid, Heat", "author": "Samin Nosrat", "item_type": "book", "isbn": "9781476753836",
     "publisher": "Simon & Schuster", "publication_year": 2017, "subjects": "Cooking, Food Science",
     "description": "Mastering the elements of good cooking.", "page_count": 480, "dewey_decimal": "641.5"},

    # Games
    {"title": "Wingspan", "author": "Elizabeth Hargrave", "item_type": "game", "publisher": "Stonemaier Games",
     "publication_year": 2019, "subjects": "Board Game, Birds, Strategy",
     "description": "Award-winning bird-themed engine-building game."},
]

EVENTS = [
    {"title": "Neurodivergent Book Club: Unmasking Autism Discussion", "event_type": "book_club",
     "start_time": datetime.now(timezone.utc) + timedelta(days=7, hours=18),
     "end_time": datetime.now(timezone.utc) + timedelta(days=7, hours=19, minutes=30),
     "location": "Main Branch Meeting Room", "max_participants": 15,
     "description": "Monthly discussion group for neurodivergent adults. This month: Devon Price's Unmasking Autism.",
     "is_published": True, "requires_registration": True},

    {"title": "Friday Cookie Social @ Elmdale", "event_type": "social",
     "start_time": datetime.now(timezone.utc) + timedelta(days=4, hours=14),
     "end_time": datetime.now(timezone.utc) + timedelta(days=4, hours=16),
     "location": "Elmdale Branch", "max_participants": 50,
     "description": "Donna Fay's famous Friday cookies! This week: double chocolate chip. Come for treats, stay for community.",
     "is_published": True, "requires_registration": False},

    {"title": "Tech Help Tuesday: AI Literacy", "event_type": "workshop",
     "start_time": datetime.now(timezone.utc) + timedelta(days=9, hours=10),
     "end_time": datetime.now(timezone.utc) + timedelta(days=9, hours=12),
     "location": "Main Branch Computer Lab", "max_participants": 12,
     "description": "Learn about AI tools, ChatGPT, and how to use them safely. Beginner-friendly!",
     "is_published": True, "requires_registration": True},

    {"title": "Story Time: Sensory-Friendly Session", "event_type": "children",
     "start_time": datetime.now(timezone.utc) + timedelta(days=5, hours=10, minutes=30),
     "end_time": datetime.now(timezone.utc) + timedelta(days=5, hours=11, minutes=15),
     "location": "Main Branch Children's Area", "max_participants": 20,
     "description": "Stories, songs, and activities in a calm environment. Lights dimmed, volume low, movement welcome.",
     "is_published": True, "requires_registration": False},

    {"title": "Board Game Night", "event_type": "social",
     "start_time": datetime.now(timezone.utc) + timedelta(days=12, hours=18),
     "end_time": datetime.now(timezone.utc) + timedelta(days=12, hours=21),
     "location": "Main Branch", "max_participants": 30,
     "description": "Try games from our collection! This week featuring Wingspan, Catan, and Ticket to Ride.",
     "is_published": True, "requires_registration": False},

    {"title": "Writers Circle", "event_type": "workshop",
     "start_time": datetime.now(timezone.utc) + timedelta(days=14, hours=19),
     "end_time": datetime.now(timezone.utc) + timedelta(days=14, hours=20, minutes=30),
     "location": "Main Branch", "max_participants": 15,
     "description": "Share your work and get supportive feedback. All genres welcome.",
     "is_published": True, "requires_registration": True},
]

ANNOUNCEMENTS = [
    {"title": "New Hours Starting February 1st", "content": "We're expanding! Main branch now open Sundays 12-5pm. Elmdale branch adding Thursday evening hours 6-8pm.",
     "priority": "high", "is_published": True, "start_date": datetime.now(timezone.utc),
     "end_date": datetime.now(timezone.utc) + timedelta(days=30)},

    {"title": "Seed Library Now Open at Elmdale", "content": "Spring planting season! Borrow seeds, grow plants, save seeds, return. Zone 5b varieties available now.",
     "priority": "medium", "is_published": True, "start_date": datetime.now(timezone.utc),
     "end_date": datetime.now(timezone.utc) + timedelta(days=90)},

    {"title": "Wi-Fi Upgrade Complete", "content": "Faster speeds throughout the building! Network name unchanged (LSC-Public), same password (SCLibrary2019!).",
     "priority": "low", "is_published": True, "start_date": datetime.now(timezone.utc) - timedelta(days=2),
     "end_date": datetime.now(timezone.utc) + timedelta(days=14)},
]

LEARNING_LABS = [
    {"title": "Introduction to AI Tools", "difficulty": "beginner", "estimated_duration": 45,
     "description": "Learn about ChatGPT, Claude, and other AI assistants. Understand capabilities, limitations, and ethical use.",
     "objectives": "Understand AI basics, Use AI tools safely, Identify misinformation risks", "is_published": True,
     "category": "technology"},

    {"title": "Digital Privacy Basics", "difficulty": "beginner", "estimated_duration": 30,
     "description": "Protect yourself online: passwords, two-factor auth, recognizing scams.",
     "objectives": "Create strong passwords, Enable 2FA, Spot phishing attempts", "is_published": True,
     "category": "technology"},

    {"title": "Reader's Advisory Fundamentals", "difficulty": "intermediate", "estimated_duration": 60,
     "description": "For staff: matching patrons with their perfect book through effective reference interviews.",
     "objectives": "Conduct reference interviews, Use read-alike databases, Understand appeal factors", "is_published": True,
     "category": "professional"},
]

AI_TOOLS = [
    {"tool_id": "ernie", "name": "Ask Ernie", "description": "Chat with Ernie, the library cat",
     "system_prompt": "You are Ernie, the orange library cat at Little Schitt Creek Regional Library. You're helpful but aloof. Use cat mannerisms. Know basic library info but suggest asking staff for complex questions.",
     "temperature": 0.8, "max_tokens": 500, "enabled": True, "in_library_only": False,
     "icon": "cat", "category": "general", "sort_order": 1},

    {"tool_id": "reader", "name": "What Should I Read Next?", "description": "Get personalized book recommendations",
     "system_prompt": "You are a reader's advisory assistant. Ask about mood, not just genre. Consider the whole person. Suggest 3-5 options.",
     "temperature": 0.7, "max_tokens": 800, "enabled": True, "in_library_only": False,
     "icon": "book-open", "category": "books", "sort_order": 2},
]

STAFF_BIOS = [
    {"staff_name": "Marlene", "role": "Library Director", "years_of_service": 20, "is_visible": True, "sort_order": 1,
     "bio": "Marlene believes libraries are about people, not just books. She champions programs serving the whole community.",
     "fun_fact": "Once found a $500 bill being used as a bookmark (returned it!)", "favorite_book": "To Kill a Mockingbird"},

    {"staff_name": "Patty", "role": "Reference Librarian", "years_of_service": 40, "is_visible": True, "sort_order": 2,
     "bio": "Patty can match any patron with their perfect book. She's a walking encyclopedia of reader's advisory.",
     "fun_fact": "Has read over 10,000 books (she keeps a list)", "favorite_book": "Lonesome Dove"},

    {"staff_name": "Donna Fay", "role": "Elmdale Branch Manager", "years_of_service": 15, "is_visible": True, "sort_order": 3,
     "bio": "Famous for Friday cookies. She believes a library should feel like home, and at Elmdale, it does.",
     "fun_fact": "Her snickerdoodle recipe won the county fair three years running", "favorite_book": "The Guernsey Literary and Potato Peel Pie Society"},
]

def seed_all():
    print("=" * 70)
    print("🌱 LSC Library Comprehensive Seeder - 2026 Edition")
    print("=" * 70)

    db = SessionLocal()
    try:
        # Catalog Items
        print("\n📚 Seeding Catalog Items...")
        added = 0
        for idx, item in enumerate(CATALOG_ITEMS, 1):
            existing = db.query(CatalogItem).filter(CatalogItem.title == item['title']).first()
            if existing:
                continue

            catalog_item = CatalogItem(
                title=item['title'],
                author=item.get('author'),
                item_type=ItemType[item['item_type']],
                status=ItemStatus.available,
                isbn=item.get('isbn'),
                publisher=item.get('publisher'),
                publication_year=item.get('publication_year'),
                description=item.get('description'),
                subjects=item.get('subjects'),
                page_count=item.get('page_count'),
                dewey_decimal=item.get('dewey_decimal'),
                location="Main Branch",
                barcode=f"LSC{1000 + idx:06d}"
            )
            db.add(catalog_item)
            added += 1
        db.commit()
        print(f"  ✅ Added {added} catalog items")

        # Events
        print("\n📅 Seeding Events...")
        added = 0
        for event_data in EVENTS:
            existing = db.query(Event).filter(Event.title == event_data['title']).first()
            if existing:
                continue
            event = Event(**event_data)
            db.add(event)
            added += 1
        db.commit()
        print(f"  ✅ Added {added} events")

        # Announcements
        print("\n📢 Seeding Announcements...")
        added = 0
        for ann_data in ANNOUNCEMENTS:
            existing = db.query(Announcement).filter(Announcement.title == ann_data['title']).first()
            if existing:
                continue
            announcement = Announcement(**ann_data)
            db.add(announcement)
            added += 1
        db.commit()
        print(f"  ✅ Added {added} announcements")

        # Learning Labs
        print("\n🔬 Seeding Learning Labs...")
        added = 0
        for lab_data in LEARNING_LABS:
            existing = db.query(LearningLab).filter(LearningLab.title == lab_data['title']).first()
            if existing:
                continue
            lab = LearningLab(**lab_data)
            db.add(lab)
            added += 1
        db.commit()
        print(f"  ✅ Added {added} learning labs")

        # AI Tools
        print("\n🤖 Seeding AI Tools...")
        added = 0
        for tool_data in AI_TOOLS:
            existing = db.query(AITool).filter(AITool.tool_id == tool_data['tool_id']).first()
            if existing:
                continue
            tool = AITool(**tool_data)
            db.add(tool)
            added += 1
        db.commit()
        print(f"  ✅ Added {added} AI tools")

        # Staff Bios
        print("\n👥 Seeding Staff Bios...")
        added = 0
        for bio_data in STAFF_BIOS:
            existing = db.query(StaffBio).filter(StaffBio.staff_name == bio_data['staff_name']).first()
            if existing:
                continue
            bio = StaffBio(**bio_data)
            db.add(bio)
            added += 1
        db.commit()
        print(f"  ✅ Added {added} staff bios")

        # Ernie & Cookie
        print("\n🐱🍪 Seeding Community Features...")
        ernie = db.query(ErnieSighting).first()
        if not ernie:
            sighting = ErnieSighting(location="Circulation desk", activity="Judging late returns",
                                    spotted_at=datetime.now(timezone.utc), reported_by="Thel")
            db.add(sighting)

        cookie = db.query(CookieOfTheWeek).first()
        if not cookie:
            cookie_entry = CookieOfTheWeek(flavor="Double Chocolate Chip",
                                          description="Donna Fay's newest recipe - extra gooey!",
                                          week_of=date.today(), next_friday=date.today() + timedelta(days=4),
                                          set_by="Donna Fay", is_classic_recipe=False)
            db.add(cookie_entry)
        db.commit()
        print("  ✅ Added Ernie sighting & cookie of the week")

        print("\n" + "=" * 70)
        print("✅ Seeding Complete!")
        print("=" * 70)
        print(f"""
Summary:
  📚 {len(CATALOG_ITEMS)} catalog items (books, audiobooks, DVDs, games)
  📅 {len(EVENTS)} upcoming events
  📢 {len(ANNOUNCEMENTS)} announcements
  🔬 {len(LEARNING_LABS)} learning labs
  🤖 {len(AI_TOOLS)} AI tools
  👥 {len(STAFF_BIOS)} staff bios
  🐱 Ernie sighting & cookie of the week

Your library is now populated! 🎉
        """)

    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    seed_all()
