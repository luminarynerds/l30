# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Phase 1: Core Library Data - Catalog, Circulation, Fines"""
import asyncio
import random
from datetime import datetime, timedelta, timezone
from app.core.database import AsyncSessionLocal
from app.models.catalog import CatalogItem, ItemType, ItemStatus, CatalogingStatus, SensitivityLevel
from app.models.circulation import Checkout, Hold, CheckoutStatus, HoldStatus
from app.models.fine import Fine, FineType, FineStatus
from sqlalchemy import text

utc = timezone.utc

def past(days_ago, hour=10):
    return datetime.now(utc) - timedelta(days=days_ago, hours=random.randint(0,8))

def future(days_ahead):
    return datetime.now(utc) + timedelta(days=days_ahead)

BOOKS = [
    ("The Midnight Library", "Matt Haig", "9780525559474", "Viking", 2020, "Between life and death there is a library. Fiction, Philosophy", "fiction,philosophy,contemporary"),
    ("Project Hail Mary", "Andy Weir", "9780593135204", "Ballantine", 2021, "A lone astronaut must save humanity. Science Fiction", "scifi,space,adventure"),
    ("Educated", "Tara Westover", "9780399590504", "Random House", 2018, "A memoir of growing up in a survivalist family. Memoir", "memoir,education,nonfiction"),
    ("The House in the Cerulean Sea", "TJ Klune", "9781250217318", "Tor", 2020, "A caseworker discovers magic and family. Fantasy, LGBTQ+", "fantasy,lgbtq,fiction"),
    ("Atomic Habits", "James Clear", "9780735211292", "Avery", 2018, "Tiny changes, remarkable results. Self-help", "selfhelp,productivity,nonfiction"),
    ("Klara and the Sun", "Kazuo Ishiguro", "9780571364879", "Faber", 2021, "An AI observes human nature. Literary Fiction", "literary,scifi,ai"),
    ("The Vanishing Half", "Brit Bennett", "9780525536291", "Riverhead", 2020, "Twin sisters choose different lives. Literary Fiction", "literary,race,family"),
    ("Circe", "Madeline Miller", "9780316556347", "Little Brown", 2018, "The witch of mythology tells her story. Fantasy, Mythology", "fantasy,mythology,feminist"),
    ("The Body Keeps the Score", "Bessel van der Kolk", "9780143127741", "Penguin", 2014, "Brain, mind, and body in healing trauma. Psychology", "psychology,health,nonfiction"),
    ("Piranesi", "Susanna Clarke", "9781635575941", "Bloomsbury", 2020, "A man lives in a house of infinite halls. Fantasy, Mystery", "fantasy,mystery,literary"),
    ("Mexican Gothic", "Silvia Moreno-Garcia", "9780525620785", "Del Rey", 2020, "A glamorous socialite investigates a haunted house. Horror, Gothic", "horror,gothic,latinx"),
    ("Where the Crawdads Sing", "Delia Owens", "9780735219106", "Putnam", 2018, "A girl raised in the marshes becomes a murder suspect. Mystery", "mystery,nature,literary"),
    ("Becoming", "Michelle Obama", "9781524763138", "Crown", 2018, "The former First Lady tells her story. Memoir, Politics", "memoir,politics,nonfiction"),
    ("The Seven Husbands of Evelyn Hugo", "Taylor Jenkins Reid", "9781501161933", "Atria", 2017, "A Hollywood icon reveals her life story. Historical Fiction", "historical,lgbtq,hollywood"),
    ("Sapiens", "Yuval Noah Harari", "9780062316110", "Harper", 2015, "A brief history of humankind. History, Science", "history,science,nonfiction"),
    ("Normal People", "Sally Rooney", "9781984822185", "Hogarth", 2018, "Two Irish teens navigate love and class. Literary Fiction", "literary,romance,irish"),
    ("The Song of Achilles", "Madeline Miller", "9780062060624", "Ecco", 2012, "A retelling of the Iliad. Fantasy, LGBTQ+", "fantasy,mythology,lgbtq"),
    ("Dune", "Frank Herbert", "9780441013593", "Ace", 1965, "A desert planet holds the key to the universe. Science Fiction", "scifi,classic,epic"),
    ("Station Eleven", "Emily St. John Mandel", "9780385353304", "Knopf", 2014, "Civilization collapses, art endures. Literary Fiction, Dystopian", "literary,dystopian,pandemic"),
    ("The Invisible Life of Addie LaRue", "V.E. Schwab", "9780765387561", "Tor", 2020, "A woman makes a deal to live forever but be forgotten. Fantasy", "fantasy,romance,historical"),
    ("Anxious People", "Fredrik Backman", "9781501160837", "Atria", 2020, "A failed bank robber takes hostages at an apartment viewing. Fiction, Humor", "fiction,humor,swedish"),
    ("The Priory of the Orange Tree", "Samantha Shannon", "9781635570298", "Bloomsbury", 2019, "Queens and dragonriders battle an ancient evil. Epic Fantasy", "fantasy,epic,feminist"),
    ("Convenience Store Woman", "Sayaka Murata", "9780802128256", "Grove", 2016, "A woman finds meaning working at a convenience store. Literary Fiction, Japanese", "literary,japanese,fiction"),
    ("The Overstory", "Richard Powers", "9780393356687", "Norton", 2018, "Nine Americans whose lives are changed by trees. Literary Fiction, Nature", "literary,nature,environment"),
    ("Recursion", "Blake Crouch", "9781524759780", "Crown", 2019, "Memory makes reality. Thriller, Science Fiction", "thriller,scifi,mystery"),
    ("The Great Alone", "Kristin Hannah", "9780312577230", "St. Martins", 2018, "A family moves to Alaska in the 1970s. Historical Fiction", "historical,alaska,family"),
    ("An American Marriage", "Tayari Jones", "9781616201340", "Algonquin", 2018, "A marriage tested by a wrongful conviction. Literary Fiction", "literary,race,marriage"),
    ("Pachinko", "Min Jin Lee", "9781455563937", "Grand Central", 2017, "Four generations of a Korean family in Japan. Historical Fiction, Epic", "historical,korean,epic"),
    ("The Testaments", "Margaret Atwood", "9780385543781", "Nan A. Talese", 2019, "The sequel to The Handmaid Tale. Dystopian, Feminist", "dystopian,feminist,sequel"),
    ("Such a Fun Age", "Kiley Reid", "9780525541905", "Putnam", 2019, "A young Black babysitter is accused of kidnapping. Contemporary Fiction", "contemporary,race,fiction"),
    ("Little Fires Everywhere", "Celeste Ng", "9780735224315", "Penguin", 2017, "A planned community unravels. Literary Fiction, Drama", "literary,suburban,family"),
    ("The Water Dancer", "Ta-Nehisi Coates", "9780399590597", "One World", 2019, "A young man discovers a magical power during slavery. Historical Fantasy", "historical,fantasy,slavery"),
    ("Daisy Jones and the Six", "Taylor Jenkins Reid", "9781524798628", "Ballantine", 2019, "The rise and fall of a 1970s rock band. Historical Fiction, Music", "historical,music,fiction"),
    ("Children of Time", "Adrian Tchaikovsky", "9780316452502", "Orbit", 2015, "Humanity seeks a new home among evolved spiders. Science Fiction", "scifi,evolution,space"),
    ("The Dutch House", "Ann Patchett", "9780062963673", "Harper", 2019, "Siblings bound by a house they lost. Literary Fiction, Family", "literary,family,fiction"),
    ("Interior Chinatown", "Charles Yu", "9780307907196", "Pantheon", 2020, "A background character becomes the lead. Satire, Asian-American", "satire,asianamerican,fiction"),
    ("Hamnet", "Maggie OFarrell", "9780525657606", "Knopf", 2020, "The story behind Shakespeare lost son. Historical Fiction", "historical,shakespeare,literary"),
    ("The City We Became", "N.K. Jemisin", "9780316509848", "Orbit", 2020, "New York City comes alive to fight an ancient evil. Urban Fantasy", "fantasy,urban,diverse"),
    ("Transcendent Kingdom", "Yaa Gyasi", "9780525658184", "Knopf", 2020, "A Ghanaian-American woman grapples with faith and science. Literary Fiction", "literary,immigrant,science"),
    ("The Thursday Murder Club", "Richard Osman", "9780241425442", "Viking", 2020, "Four retirees meet weekly to investigate cold cases. Mystery, Humor", "mystery,humor,cozy"),
    ("Red White and Royal Blue", "Casey McQuiston", "9781250316776", "St. Martins", 2019, "The First Son falls for a British prince. Romance, LGBTQ+", "romance,lgbtq,political"),
    ("The Starless Sea", "Erin Morgenstern", "9780385541213", "Doubleday", 2019, "A graduate student discovers a secret underground library. Fantasy", "fantasy,library,literary"),
    ("My Year of Rest and Relaxation", "Ottessa Moshfegh", "9780525522133", "Penguin", 2018, "A woman tries to sleep through a year. Literary Fiction, Dark Comedy", "literary,darkcomedy,fiction"),
    ("Olive Kitteridge", "Elizabeth Strout", "9780812971835", "Random House", 2008, "A retired teacher in coastal Maine. Literary Fiction, Short Stories", "literary,maine,stories"),
    ("The Guest List", "Lucy Foley", "9780062868930", "William Morrow", 2020, "A wedding on a remote Irish island turns deadly. Thriller, Mystery", "thriller,mystery,wedding"),
    ("Shuggie Bain", "Douglas Stuart", "9780802148049", "Grove", 2020, "A boy grows up in 1980s Glasgow. Literary Fiction, Booker Prize", "literary,scottish,booker"),
    ("Detransition Baby", "Torrey Peters", "9780593133378", "One World", 2021, "Three women navigate motherhood and identity. Literary Fiction, Trans", "literary,trans,motherhood"),
    ("The Warmth of Other Suns", "Isabel Wilkerson", "9780679763888", "Vintage", 2010, "The Great Migration story. History, Nonfiction", "history,migration,nonfiction"),
    ("All the Light We Cannot See", "Anthony Doerr", "9781476746586", "Scribner", 2014, "A blind French girl and a German boy in WWII. Historical Fiction", "historical,wwii,literary"),
    ("Demon Copperhead", "Barbara Kingsolver", "9780063251922", "Harper", 2022, "A modern Appalachian David Copperfield. Literary Fiction, Pulitzer", "literary,appalachia,pulitzer"),
]

DVDS = [
    ("Everything Everywhere All at Once", "Daniel Kwan", "4099101", 2022, "A laundromat owner discovers the multiverse. Sci-fi Comedy", "scifi,comedy,oscar"),
    ("Parasite", "Bong Joon-ho", "4099102", 2019, "A poor family infiltrates a wealthy household. Thriller, Drama", "thriller,korean,oscar"),
    ("The Banshees of Inisherin", "Martin McDonagh", "4099103", 2022, "Two friends on a remote Irish island. Drama, Dark Comedy", "drama,irish,darkcomedy"),
    ("Nomadland", "Chloe Zhao", "4099104", 2020, "A woman lives as a modern-day nomad. Drama, Oscar", "drama,oscar,american"),
    ("CODA", "Sian Heder", "4099105", 2021, "A hearing child of deaf parents pursues music. Drama, Family", "drama,family,deaf"),
    ("Dune Part One", "Denis Villeneuve", "4099106", 2021, "A noble family is drawn into a war for a desert planet. Sci-fi Epic", "scifi,epic,adaptation"),
    ("The Power of the Dog", "Jane Campion", "4099107", 2021, "A domineering rancher torments his brother. Western, Drama", "western,drama,literary"),
    ("Encanto", "Byron Howard", "4099108", 2021, "A Colombian girl in a magical family. Animation, Musical", "animation,musical,disney"),
    ("Belfast", "Kenneth Branagh", "4099109", 2021, "A boy grows up in 1960s Belfast. Drama, Biographical", "drama,irish,biographical"),
    ("The French Dispatch", "Wes Anderson", "4099110", 2021, "A love letter to journalism. Comedy, Anthology", "comedy,anthology,anderson"),
]

AUDIOBOOKS = [
    ("Greenlights", "Matthew McConaughey", "9780593139134", "Random House Audio", 2020, "An unconventional memoir. Narrated by the author", "memoir,celebrity,humor"),
    ("The Sandman", "Neil Gaiman", "9781549184000", "Audible", 2020, "Full-cast audio drama of the graphic novel series", "fantasy,drama,fullcast"),
    ("Born a Crime", "Trevor Noah", "9781549110337", "Audible", 2016, "Growing up in South Africa. Narrated by the author", "memoir,comedy,southafrica"),
    ("Daisy Jones and the Six", "Taylor Jenkins Reid", "9780525641094", "Random House Audio", 2019, "Full-cast performance of the rock novel", "fiction,music,fullcast"),
    ("World War Z", "Max Brooks", "9780739366479", "Random House Audio", 2006, "Full-cast oral history of the zombie war", "horror,scifi,fullcast"),
    ("Lincoln in the Bardo", "George Saunders", "9780739880326", "Random House Audio", 2017, "166-person full-cast recording. Literary Fiction", "literary,fullcast,historical"),
    ("Becoming", "Michelle Obama", "9781524774790", "Random House Audio", 2018, "Narrated by the author. Memoir", "memoir,politics,nonfiction"),
    ("The Hitchhiker Guide to the Galaxy", "Douglas Adams", "9780739332078", "Random House Audio", 1979, "Classic sci-fi comedy narrated by Stephen Fry", "scifi,comedy,classic"),
]

CDS = [
    ("Kind of Blue", "Miles Davis", None, "Columbia", 1959, "The best-selling jazz album of all time", "jazz,classic,instrumental"),
    ("Abbey Road", "The Beatles", None, "Apple", 1969, "Classic rock masterpiece", "rock,classic,british"),
    ("Blue", "Joni Mitchell", None, "Reprise", 1971, "Landmark folk album", "folk,classic,singer-songwriter"),
    ("Lemonade", "Beyonce", None, "Parkwood", 2016, "Visual album exploring infidelity and Black womanhood", "pop,rnb,contemporary"),
    ("To Pimp a Butterfly", "Kendrick Lamar", None, "Top Dawg", 2015, "Genre-defying hip-hop masterpiece", "hiphop,jazz,contemporary"),
]

MAGAZINES = [
    ("National Geographic - March 2026", None, None, "National Geographic", 2026, "Climate and conservation special issue", "science,nature,photography"),
    ("The New Yorker - Feb 24 2026", None, None, "Conde Nast", 2026, "Fiction and commentary", "literary,culture,news"),
    ("Wired - Spring 2026", None, None, "Conde Nast", 2026, "Technology and the future", "technology,science,culture"),
    ("Library Journal - March 2026", None, None, "Media Source", 2026, "Professional library news and reviews", "library,professional,reviews"),
    ("Analog Science Fiction - Mar/Apr 2026", None, None, "Penny Publications", 2026, "Science fiction short stories", "scifi,fiction,magazine"),
]


async def seed_phase1():
    async with AsyncSessionLocal() as session:
        # Check if already seeded
        result = await session.execute(text("SELECT count(*) FROM catalog_items"))
        if result.scalar() > 5:
            print("Phase 1 already seeded, skipping")
            return

        print("Phase 1: Seeding catalog items...")
        items = []

        # Books
        for i, (title, author, isbn, pub, year, desc, subj) in enumerate(BOOKS):
            item = CatalogItem(
                title=title, author=author, isbn=isbn, publisher=pub,
                publication_year=year, description=desc, subjects=subj,
                item_type=ItemType.book, status=ItemStatus.available,
                cataloging_status=CatalogingStatus.CATALOGED,
                sensitivity_level=SensitivityLevel.PUBLIC,
                call_number=f"FIC {author.split()[-1][:3].upper()} {year}" if i < 30 else f"NF {random.randint(100,999)}.{random.randint(10,99)}",
                barcode=f"L30-BK-{1000+i}",
            )
            item.created_at = past(random.randint(90, 900))
            items.append(item)

        # DVDs
        for i, (title, director, barcode_num, year, desc, subj) in enumerate(DVDS):
            item = CatalogItem(
                title=title, author=director, publisher="Studio",
                publication_year=year, description=desc, subjects=subj,
                item_type=ItemType.dvd, status=ItemStatus.available,
                cataloging_status=CatalogingStatus.CATALOGED,
                sensitivity_level=SensitivityLevel.PUBLIC,
                call_number=f"DVD {director.split()[-1][:3].upper()}",
                barcode=f"L30-DVD-{2000+i}",
            )
            item.created_at = past(random.randint(30, 400))
            items.append(item)

        # Audiobooks
        for i, (title, author, isbn, pub, year, desc, subj) in enumerate(AUDIOBOOKS):
            item = CatalogItem(
                title=f"{title} (Audiobook)", author=author, isbn=isbn,
                publisher=pub, publication_year=year, description=desc, subjects=subj,
                item_type=ItemType.audiobook, status=ItemStatus.available,
                cataloging_status=CatalogingStatus.CATALOGED,
                sensitivity_level=SensitivityLevel.PUBLIC,
                barcode=f"L30-AB-{3000+i}",
            )
            item.created_at = past(random.randint(30, 300))
            items.append(item)

        # CDs
        for i, (title, artist, isbn, pub, year, desc, subj) in enumerate(CDS):
            item = CatalogItem(
                title=title, author=artist, publisher=pub,
                publication_year=year, description=desc, subjects=subj,
                item_type=ItemType.cd, status=ItemStatus.available,
                cataloging_status=CatalogingStatus.CATALOGED,
                sensitivity_level=SensitivityLevel.PUBLIC,
                barcode=f"L30-CD-{4000+i}",
            )
            item.created_at = past(random.randint(60, 600))
            items.append(item)

        # Magazines
        for i, (title, author, isbn, pub, year, desc, subj) in enumerate(MAGAZINES):
            item = CatalogItem(
                title=title, publisher=pub,
                publication_year=year, description=desc, subjects=subj,
                item_type=ItemType.magazine, status=ItemStatus.available,
                cataloging_status=CatalogingStatus.CATALOGED,
                sensitivity_level=SensitivityLevel.PUBLIC,
                barcode=f"L30-MAG-{5000+i}",
            )
            item.created_at = past(random.randint(5, 30))
            items.append(item)

        for item in items:
            session.add(item)
        await session.flush()

        print(f"  Created {len(items)} catalog items")

        # Get user and item IDs
        users_result = await session.execute(text("SELECT id, role FROM users"))
        users = users_result.fetchall()
        patron_ids = [u[0] for u in users if u[1] in ("patron", "child")]
        staff_ids = [u[0] for u in users if u[1] not in ("patron", "child")]

        items_result = await session.execute(text("SELECT id FROM catalog_items WHERE item_type = 'book'"))
        book_ids = [r[0] for r in items_result.fetchall()]

        all_items_result = await session.execute(text("SELECT id FROM catalog_items"))
        all_item_ids = [r[0] for r in all_items_result.fetchall()]

        # Active checkouts (8 items currently checked out)
        print("  Creating circulation data...")
        checked_out_items = random.sample(book_ids[:40], 8)
        for item_id in checked_out_items:
            co = Checkout(
                user_id=random.choice(patron_ids),
                item_id=item_id,
                checked_out_at=past(random.randint(1, 18)),
                due_date=future(random.randint(1, 14)),
                status=CheckoutStatus.active,
            )
            session.add(co)
            await session.execute(text(f"UPDATE catalog_items SET status = 'checked_out' WHERE id = {item_id}"))

        # Past checkouts (50 returned items over last 2 years)
        for _ in range(50):
            days_ago = random.randint(14, 700)
            co = Checkout(
                user_id=random.choice(patron_ids),
                item_id=random.choice(all_item_ids),
                checked_out_at=past(days_ago),
                due_date=past(days_ago - 14),
                returned_at=past(days_ago - random.randint(7, 20)),
                status=CheckoutStatus.returned,
            )
            session.add(co)

        # 3 overdue items
        overdue_items = random.sample([i for i in book_ids if i not in checked_out_items], 3)
        for item_id in overdue_items:
            co = Checkout(
                user_id=random.choice(patron_ids),
                item_id=item_id,
                checked_out_at=past(random.randint(25, 40)),
                due_date=past(random.randint(1, 10)),
                status=CheckoutStatus.overdue,
            )
            session.add(co)
            await session.execute(text(f"UPDATE catalog_items SET status = 'checked_out' WHERE id = {item_id}"))

        # Active holds (5)
        branches_result = await session.execute(text("SELECT id FROM branches LIMIT 4"))
        branch_ids = [r[0] for r in branches_result.fetchall()]
        if branch_ids:
            hold_items = random.sample([i for i in book_ids if i not in checked_out_items and i not in overdue_items], 5)
            for pos, item_id in enumerate(hold_items):
                h = Hold(
                    user_id=random.choice(patron_ids),
                    item_id=item_id,
                    status=HoldStatus.pending,
                    position=pos + 1,
                    pickup_location_id=random.choice(branch_ids),
                    created_at=past(random.randint(1, 14)),
                )
                session.add(h)

        # Fines (3 unpaid, 5 paid historical)
        print("  Creating fines...")
        for i in range(3):
            fine = Fine(
                user_id=random.choice(patron_ids),
                amount=round(random.uniform(0.50, 15.00), 2),
                fine_type=FineType.overdue,
                status=FineStatus.unpaid,
                description="Overdue materials fee",
            )
            fine.created_at = past(random.randint(5, 30))
            session.add(fine)

        for i in range(5):
            fine = Fine(
                user_id=random.choice(patron_ids),
                amount=round(random.uniform(0.25, 8.00), 2),
                fine_type=FineType.overdue,
                status=FineStatus.paid,
                description="Overdue materials fee",
                paid_at=past(random.randint(10, 200)),
            )
            fine.created_at = past(random.randint(30, 400))
            session.add(fine)

        await session.commit()
        print("Phase 1 complete!")
        
        # Final counts
        for table in ["catalog_items", "checkouts", "holds", "fines"]:
            r = await session.execute(text(f"SELECT count(*) FROM {table}"))
            print(f"  {table}: {r.scalar()}")

asyncio.run(seed_phase1())
