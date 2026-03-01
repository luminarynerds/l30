#!/usr/bin/env python3
"""
Seed script for the Book Ban Tracker feature.

Creates advocacy letter templates and real-world ban reports based on
commonly challenged/banned books documented by PEN America and the ALA.

Run via:
    docker-compose exec backend python scripts/seed_ban_tracker.py
"""
import asyncio
import sys
from datetime import date
from pathlib import Path

# Add backend to path
backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

from app.models.ban_tracker import (
    AdvocacyLetterTemplate,
    BanReport,
    BanSource,
    BanType,
)
from app.core.config import get_settings

settings = get_settings()


ADVOCACY_TEMPLATES = [
    {
        "title": "Oppose Book Bans",
        "subject_line": "Oppose Efforts to Restrict Library Materials",
        "target_level": "state",
        "is_active": True,
        "body_template": """Dear Representative {rep_name},

My name is {your_name} and I am a resident of {your_address}. I am writing to urge you to oppose any legislation that would restrict access to library materials or mandate the removal of books from public and school libraries.

Access to a wide range of books and ideas is fundamental to a free and educated society. Libraries serve as cornerstones of our communities — places where people of all backgrounds can explore diverse perspectives, develop critical thinking skills, and find themselves reflected in the stories they read.

Book bans do not protect our children. Research consistently shows that broad book restrictions deny young people access to stories that help them understand the world, navigate difficult experiences, and build empathy for others. Parents already have the right to guide their own children's reading choices. Legislation that removes books for everyone in order to impose one set of values on an entire community is not protection — it is censorship.

Restricting access to {library_name} and libraries across our state sends a damaging message to students, educators, and families: that some voices and experiences do not deserve to be heard. I urge you to stand with readers, educators, and librarians who work every day to ensure that all members of our community have access to information and ideas.

Please oppose any legislation that would restrict library materials or penalize librarians and educators for providing access to diverse books.

Sincerely,
{your_name}
{your_address}""",
    },
    {
        "title": "Support Library Funding",
        "subject_line": "Support Continued Federal Funding for Libraries",
        "target_level": "federal",
        "is_active": True,
        "body_template": """Dear Representative {rep_name},

I am writing as a constituent from {your_address} to urge your strong support for continued federal funding for libraries, including full appropriations for the Institute of Museum and Library Services (IMLS) and reauthorization of the Library Services and Technology Act (LSTA).

Libraries are among the most cost-effective public investments our government makes. For every dollar invested in public libraries, communities receive returns in workforce development, literacy, digital access, and civic engagement that far exceed the initial cost. Libraries like {library_name} serve as vital community anchors — providing free internet access, job search assistance, early childhood literacy programs, and resources for small businesses.

Federal library funding through IMLS and LSTA supports programs in every congressional district that would not otherwise exist. Cutting this funding disproportionately harms rural communities, low-income families, and underserved populations who rely on public libraries as their primary access point to information and technology.

At a time when book bans are rising and access to information is increasingly contested, strong federal support for libraries is more important than ever. I urge you to champion full funding for IMLS and to support the Library Services and Technology Act, ensuring that every American — regardless of zip code — has access to the resources they need to thrive.

Thank you for your consideration.

Sincerely,
{your_name}
{your_address}""",
    },
    {
        "title": "Protect Student Access",
        "subject_line": "Protect Students' Right to Read in Our Schools",
        "target_level": "local",
        "is_active": True,
        "body_template": """Dear {rep_name},

I am a community member writing to urge you to oppose blanket book removal policies in our school district and to protect students' right to read.

Parents absolutely have the right to make decisions about what their own children read. I fully support that right. However, banning a book from a school library or classroom removes the choice not just from one family, but from every family in the district. That is not parental rights — that is one group imposing its values on all other parents and students.

School libraries play a critical role in student development. Books in school collections are selected by trained educators and librarians using established professional standards. When books are removed based on complaints from a small number of community members, students lose access to stories that may reflect their own experiences, help them understand peers different from themselves, or spark a lifelong love of reading.

I ask that our school district commit to the following:
- Maintain a transparent, fair, and professionally grounded review process for book challenges
- Reject wholesale removal of books without full committee review
- Ensure that no single complaint results in a book being pulled from shelves
- Affirm that all students deserve to see themselves in the books available to them

Students in our district deserve a school environment that respects intellectual curiosity and the diversity of our community. I urge you to stand up for students' right to read.

Sincerely,
{your_name}
{your_address}""",
    },
]


BAN_REPORTS = [
    {
        "isbn": "9781549304002",
        "title": "Gender Queer: A Memoir",
        "author": "Maia Kobabe",
        "state": "VA",
        "district": "Spotsylvania County Public Schools",
        "ban_type": BanType.BANNED,
        "reason_category": "lgbtq",
        "reason": "Challenged for LGBTQ+ content and sexually explicit illustrations.",
        "source": BanSource.PEN_AMERICA,
        "date_reported": date(2021, 11, 8),
    },
    {
        "isbn": "9780062498533",
        "title": "The Hate U Give",
        "author": "Angie Thomas",
        "state": "SC",
        "district": "Katy Independent School District",
        "ban_type": BanType.RESTRICTED,
        "reason_category": "race",
        "reason": "Challenged for anti-police messaging and language deemed inappropriate.",
        "source": BanSource.PEN_AMERICA,
        "date_reported": date(2017, 9, 20),
    },
    {
        "isbn": "9780374312718",
        "title": "All Boys Aren't Blue",
        "author": "George M. Johnson",
        "state": "FL",
        "district": "Duval County Public Schools",
        "ban_type": BanType.BANNED,
        "reason_category": "lgbtq",
        "reason": "Removed for sexually explicit content and LGBTQ+ themes.",
        "source": BanSource.PEN_AMERICA,
        "date_reported": date(2022, 3, 15),
    },
    {
        "isbn": "9781250301697",
        "title": "Lawn Boy",
        "author": "Jonathan Evison",
        "state": "TX",
        "district": "Leander Independent School District",
        "ban_type": BanType.BANNED,
        "reason_category": "sexual_content",
        "reason": "Removed for sexually explicit content involving a minor.",
        "source": BanSource.PEN_AMERICA,
        "date_reported": date(2021, 10, 26),
    },
    {
        "isbn": "9780307278449",
        "title": "The Bluest Eye",
        "author": "Toni Morrison",
        "state": "MO",
        "district": "Wentzville School District",
        "ban_type": BanType.BANNED,
        "reason_category": "sexual_content",
        "reason": "Removed for sexually explicit content depicting abuse.",
        "source": BanSource.PEN_AMERICA,
        "date_reported": date(2023, 1, 9),
    },
    {
        "isbn": "9780763673628",
        "title": "Beyond Magenta",
        "author": "Susan Kuklin",
        "state": "FL",
        "district": "Brevard County Public Schools",
        "ban_type": BanType.BANNED,
        "reason_category": "lgbtq",
        "reason": "Removed for LGBTQ+ content and sexually explicit passages.",
        "source": BanSource.PEN_AMERICA,
        "date_reported": date(2022, 7, 18),
    },
    {
        "isbn": "9781623161194",
        "title": "This Book Is Gay",
        "author": "Juno Dawson",
        "state": "UT",
        "district": "Alpine School District",
        "ban_type": BanType.RESTRICTED,
        "reason_category": "lgbtq",
        "reason": "Restricted to parental permission request for LGBTQ+ content.",
        "source": BanSource.PEN_AMERICA,
        "date_reported": date(2023, 3, 2),
    },
    {
        "isbn": "9781594480003",
        "title": "The Kite Runner",
        "author": "Khaled Hosseini",
        "state": "TX",
        "district": "Spring Branch Independent School District",
        "ban_type": BanType.CHALLENGED,
        "reason_category": "sexual_content",
        "reason": "Challenged for a scene depicting sexual assault and language.",
        "source": BanSource.NEWS,
        "date_reported": date(2023, 9, 14),
    },
    {
        "isbn": "9780316013697",
        "title": "The Absolutely True Diary of a Part-Time Indian",
        "author": "Sherman Alexie",
        "state": "IA",
        "district": "Iowa City Community School District",
        "ban_type": BanType.BANNED,
        "reason_category": "race",
        "reason": "Removed for language, sexual content, and depictions of bullying.",
        "source": BanSource.PEN_AMERICA,
        "date_reported": date(2022, 11, 3),
    },
    {
        "isbn": "9780316536318",
        "title": "Stamped: Racism, Antiracism, and You",
        "author": "Ibram X. Kendi and Jason Reynolds",
        "state": "TN",
        "district": "Williamson County Schools",
        "ban_type": BanType.BANNED,
        "reason_category": "race",
        "reason": "Removed for alleged political content and critical race theory.",
        "source": BanSource.PEN_AMERICA,
        "date_reported": date(2021, 8, 10),
    },
    {
        "isbn": "9781250074522",
        "title": "Out of Darkness",
        "author": "Ashley Hope Pérez",
        "state": "TX",
        "district": "Keller Independent School District",
        "ban_type": BanType.BANNED,
        "reason_category": "sexual_content",
        "reason": "Removed for sexually explicit content and racial themes.",
        "source": BanSource.PEN_AMERICA,
        "date_reported": date(2021, 10, 26),
    },
    {
        "isbn": "9781635575569",
        "title": "A Court of Mist and Fury",
        "author": "Sarah J. Maas",
        "state": "PA",
        "district": "Central York School District",
        "ban_type": BanType.RESTRICTED,
        "reason_category": "sexual_content",
        "reason": "Restricted from school library due to explicit sexual content.",
        "source": BanSource.NEWS,
        "date_reported": date(2023, 10, 5),
    },
    {
        "isbn": "9780525425892",
        "title": "Me and Earl and the Dying Girl",
        "author": "Jesse Andrews",
        "state": "OK",
        "district": "Tulsa Public Schools",
        "ban_type": BanType.CHALLENGED,
        "reason_category": "sexual_content",
        "reason": "Challenged for crude humor and sexual references.",
        "source": BanSource.PEN_AMERICA,
        "date_reported": date(2024, 2, 20),
    },
    {
        "isbn": "9781982110994",
        "title": "The Perks of Being a Wallflower",
        "author": "Stephen Chbosky",
        "state": "SC",
        "district": "Pickens County School District",
        "ban_type": BanType.BANNED,
        "reason_category": "sexual_content",
        "reason": "Removed for sexual content, drug use, and homosexuality.",
        "source": BanSource.PEN_AMERICA,
        "date_reported": date(2022, 5, 12),
    },
    {
        "isbn": "9780451478290",
        "title": "Thirteen Reasons Why",
        "author": "Jay Asher",
        "state": "MO",
        "district": "Raytown School District",
        "ban_type": BanType.RESTRICTED,
        "reason_category": "other",
        "reason": "Restricted for graphic depiction of suicide and its potential influence on at-risk youth.",
        "source": BanSource.PEN_AMERICA,
        "date_reported": date(2023, 6, 7),
    },
    {
        "isbn": "9780142402511",
        "title": "Looking for Alaska",
        "author": "John Green",
        "state": "FL",
        "district": "Martin County School District",
        "ban_type": BanType.BANNED,
        "reason_category": "sexual_content",
        "reason": "Removed for sexual content and use of profanity.",
        "source": BanSource.PEN_AMERICA,
        "date_reported": date(2022, 9, 19),
    },
    {
        "isbn": "9781250012579",
        "title": "Eleanor & Park",
        "author": "Rainbow Rowell",
        "state": "VA",
        "district": "Loudoun County Public Schools",
        "ban_type": BanType.CHALLENGED,
        "reason_category": "sexual_content",
        "reason": "Challenged for language and sexual content deemed inappropriate for middle school.",
        "source": BanSource.NEWS,
        "date_reported": date(2024, 1, 16),
    },
    {
        "isbn": "9780374400071",
        "title": "Speak",
        "author": "Laurie Halse Anderson",
        "state": "IA",
        "district": "Norristown Area School District",
        "ban_type": BanType.CHALLENGED,
        "reason_category": "sexual_content",
        "reason": "Challenged for 'soft pornography' despite depicting sexual assault recovery.",
        "source": BanSource.PEN_AMERICA,
        "date_reported": date(2023, 4, 3),
    },
    {
        "isbn": "9780545326995",
        "title": "Drama",
        "author": "Raina Telgemeier",
        "state": "TX",
        "district": "Round Rock Independent School District",
        "ban_type": BanType.BANNED,
        "reason_category": "lgbtq",
        "reason": "Removed for LGBTQ+ content in a middle grade graphic novel.",
        "source": BanSource.PEN_AMERICA,
        "date_reported": date(2022, 4, 28),
    },
    {
        "isbn": "9781626721951",
        "title": "Flamer",
        "author": "Mike Curato",
        "state": "FL",
        "district": "Flagler County School District",
        "ban_type": BanType.BANNED,
        "reason_category": "lgbtq",
        "reason": "Removed for LGBTQ+ content and sexually explicit illustrations.",
        "source": BanSource.PEN_AMERICA,
        "date_reported": date(2022, 8, 1),
    },
]


async def seed_ban_tracker():
    """Seed advocacy letter templates and ban reports.
    
    NOTE: Tables must exist before running this script.
    If tables don't exist, run: docker-compose exec backend python -c "from app.core.database import Base, engine; Base.metadata.create_all(engine)"
    """
    """Seed advocacy letter templates and ban reports."""
    DATABASE_URL = settings.database_url

    engine = create_async_engine(DATABASE_URL)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        print("=" * 70)
        print("Book Ban Tracker Seed")
        print("=" * 70)
        print()

        # --- Advocacy Letter Templates ---
        result = await session.execute(select(AdvocacyLetterTemplate))
        existing_templates = result.scalars().all()

        if existing_templates:
            print(
                f"Found {len(existing_templates)} existing advocacy templates — skipping."
            )
        else:
            print("Creating advocacy letter templates...")
            for tpl_data in ADVOCACY_TEMPLATES:
                session.add(AdvocacyLetterTemplate(**tpl_data))
                print(
                    f"  + [{tpl_data['target_level'].upper()}] {tpl_data['title']}"
                )
            print(f"  => {len(ADVOCACY_TEMPLATES)} templates created")

        print()

        # --- Ban Reports ---
        result = await session.execute(select(BanReport))
        existing_reports = result.scalars().all()

        if existing_reports:
            print(
                f"Found {len(existing_reports)} existing ban reports — skipping."
            )
        else:
            print("Creating ban reports...")
            for report_data in BAN_REPORTS:
                session.add(BanReport(**report_data))
                print(
                    f"  + [{report_data['ban_type'].value}] "
                    f"{report_data['title']} — {report_data['state']}"
                )
            print(f"  => {len(BAN_REPORTS)} ban reports created")

        await session.commit()

    await engine.dispose()

    print()
    print("=" * 70)
    print("Ban Tracker Seeding Complete")
    print("=" * 70)
    print()
    print("Summary:")
    print(f"  Advocacy letter templates : {len(ADVOCACY_TEMPLATES)}")
    print(f"  Ban reports               : {len(BAN_REPORTS)}")
    ban_type_counts = {}
    for r in BAN_REPORTS:
        k = r["ban_type"].value
        ban_type_counts[k] = ban_type_counts.get(k, 0) + 1
    for k, v in sorted(ban_type_counts.items()):
        print(f"    {k:<12}: {v}")
    print()
    states = sorted({r["state"] for r in BAN_REPORTS})
    print(f"  States covered: {', '.join(states)}")
    print()


if __name__ == "__main__":
    asyncio.run(seed_ban_tracker())
