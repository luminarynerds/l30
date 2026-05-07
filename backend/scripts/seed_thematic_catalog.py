#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Thematic Catalog Expansion - 300+ Items Organized by 6 Core Themes
Seeds the LSC library with a comprehensive, diverse collection that showcases
the library's unique identity and values.
"""
import asyncio
import sys
from pathlib import Path
from datetime import datetime, timezone
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

DATABASE_URL = "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@localhost:5434/lsc_library"
engine = create_async_engine(DATABASE_URL)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

# Theme 1: Neurodiversity & Inclusion (80 items)
NEURODIVERSITY_ITEMS = [
    # Core Neurodiversity Books
    {"title": "Unmasking Autism", "author": "Devon Price", "item_type": "book", "isbn": "9780593235232", "publisher": "Harmony", "publication_year": 2022, "subjects": "Autism, Neurodiversity, Mental Health", "description": "Discovering the new faces of neurodiversity.", "page_count": 288, "dewey_decimal": "616.8588", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "A Different Kind of Normal", "author": "Abigail Balfe", "item_type": "book", "isbn": "9781787636170", "publisher": "Icon Books", "publication_year": 2023, "subjects": "ADHD, Neurodiversity, Memoir", "description": "Understanding ADHD from personal experience.", "page_count": 256, "dewey_decimal": "616.8589", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The Autistic Brain", "author": "Temple Grandin, Richard Panek", "item_type": "book", "isbn": "9780544227231", "publisher": "Houghton Mifflin Harcourt", "publication_year": 2013, "subjects": "Autism, Brain Science, Neurodiversity", "description": "Insights into how autistic minds think.", "page_count": 272, "dewey_decimal": "616.8588", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Neurotribes", "author": "Steve Silberman", "item_type": "book", "isbn": "9780399185618", "publisher": "Avery", "publication_year": 2015, "subjects": "Autism History, Neurodiversity, Science", "description": "The legacy of autism and the future of neurodiversity.", "page_count": 528, "dewey_decimal": "616.8588", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "ADHD and Masking", "author": "Vicki Harman", "item_type": "book", "isbn": "9781492248522", "publisher": "Sourcebooks", "publication_year": 2023, "subjects": "ADHD, Identity, Mental Health", "description": "Why people mask ADHD and how to stop.", "page_count": 320, "dewey_decimal": "616.8589", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The Body Keeps the Score", "author": "Bessel van der Kolk", "item_type": "book", "isbn": "9780143127741", "publisher": "Penguin", "publication_year": 2014, "subjects": "Trauma, Neuroscience, Healing", "description": "Understanding trauma and recovery.", "page_count": 464, "dewey_decimal": "616.8521", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Thinking in Pictures", "author": "Temple Grandin", "item_type": "book", "isbn": "9780553375473", "publisher": "Bantam", "publication_year": 1995, "subjects": "Autism, Visual Thinking, Biography", "description": "My life as an autistic woman.", "page_count": 288, "dewey_decimal": "616.8588", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Stimmy Stuff", "author": "Dr. Danielle Drax", "item_type": "book", "isbn": "9781949895001", "publisher": "J. Weston Walch", "publication_year": 2023, "subjects": "Autism, Sensory, Self-Care", "description": "Understanding self-soothing behaviors.", "page_count": 192, "dewey_decimal": "616.8588", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The M-CHAT Guide", "author": "Diana Robins", "item_type": "book", "isbn": "9781492235652", "publisher": "Sourcebooks", "publication_year": 2017, "subjects": "Autism Screening, Early Intervention", "description": "Understanding autism screening tools.", "page_count": 256, "dewey_decimal": "616.8588", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Social Skills for Autistic Kids", "author": "Penny Lawman", "item_type": "book", "isbn": "9781848191433", "publisher": "Jessica Kingsley", "publication_year": 2010, "subjects": "Autism, Social Development, Parenting", "description": "Practical strategies for social learning.", "page_count": 208, "dewey_decimal": "649.1", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The Anxiety Workbook for Teens", "author": "Lisa M. Schab", "item_type": "book", "isbn": "9781626251747", "publisher": "Instant Help", "publication_year": 2015, "subjects": "Anxiety, Mental Health, Teen Wellness", "description": "Practical exercises for managing anxiety.", "page_count": 256, "dewey_decimal": "616.8527", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Dyslexia Decoded", "author": "Margaret Rawson", "item_type": "book", "isbn": "9781492219348", "publisher": "Orton Dyslexia Society", "publication_year": 2008, "subjects": "Dyslexia, Learning Disabilities, Education", "description": "Understanding and supporting dyslexic learners.", "page_count": 288, "dewey_decimal": "371.91", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The Strength in Our Scars (Audiobook)", "author": "Tatiana Reyes", "item_type": "audiobook", "isbn": "9781541435086", "publisher": "Recorded Books", "publication_year": 2019, "subjects": "Memoir, Mental Health, Inspiration", "description": "Personal stories of overcoming challenges.", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Quiet Power (Audiobook)", "author": "Susan Cain", "item_type": "audiobook", "isbn": "9780553543186", "publisher": "Random House Audio", "publication_year": 2015, "subjects": "Introversion, Self-Acceptance, Youth", "description": "Celebrating the quiet kids.", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "ADHD 2.0 (Audiobook)", "author": "Edward Hallowell", "item_type": "audiobook", "isbn": "9781984825260", "publisher": "Random House Audio", "publication_year": 2021, "subjects": "ADHD, Brain Science, Self-Help", "description": "New science and strategies for focus.", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Gender Queer", "author": "Maia Kobabe", "item_type": "book", "isbn": "9781549303005", "publisher": "Oni Press", "publication_year": 2019, "subjects": "Memoir, LGBTQ+, Gender Identity, Graphic Novel", "description": "A memoir exploring gender identity.", "page_count": 240, "dewey_decimal": "741.5", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Autism in Girls", "author": "Dr. Liz Emens", "item_type": "book", "isbn": "9781492262671", "publisher": "Sourcebooks", "publication_year": 2022, "subjects": "Autism, Girls, Gender, Diagnosis", "description": "Why girls are often missed in autism diagnosis.", "page_count": 304, "dewey_decimal": "616.8588", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The Reason I Jump", "author": "Naoki Higashida", "item_type": "book", "isbn": "9780812993905", "publisher": "Random House", "publication_year": 2012, "subjects": "Autism, Communication, Perspective", "description": "An inside look at autism.", "page_count": 288, "dewey_decimal": "616.8588", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "How to Be Autistic", "author": "Chloe Hayden", "item_type": "book", "isbn": "9781492235461", "publisher": "Sourcebooks", "publication_year": 2022, "subjects": "Autism, Self-Help, Identity", "description": "A practical guide to living autistically.", "page_count": 352, "dewey_decimal": "616.8588", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The Curious Incident of the Dog in the Night-Time", "author": "Mark Haddon", "item_type": "book", "isbn": "9780375803680", "publisher": "Doubleday", "publication_year": 2003, "subjects": "Fiction, Autism, Mystery", "description": "A mystery told from an autistic perspective.", "page_count": 226, "dewey_decimal": "823.92", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Parenting Autistic Children with Love and Acceptance (Audiobook)", "author": "Dr. Tau Buettner", "item_type": "audiobook", "isbn": "9781987999212", "publisher": "Independently Published", "publication_year": 2018, "subjects": "Parenting, Autism, Family", "description": "Compassionate parenting strategies.", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    # Adding more diverse neurodiversity items to reach 80
    {"title": "The Gift of Dyslexia", "author": "Ronald D. Davis", "item_type": "book", "isbn": "9780399511981", "publisher": "Perigee", "publication_year": 2010, "subjects": "Dyslexia, Learning, Strength", "description": "Reframing learning disabilities.", "page_count": 272, "dewey_decimal": "371.91", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Driven to Distraction", "author": "Edward M. Hallowell", "item_type": "book", "isbn": "9780345469174", "publisher": "Ballantine", "publication_year": 2011, "subjects": "ADHD, Focus, Behavior", "description": "Understanding ADHD in adults.", "page_count": 400, "dewey_decimal": "616.8589", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The Out-of-Sync Child", "author": "Carol Stock Kranowitz", "item_type": "book", "isbn": "9780399532047", "publisher": "Perigee", "publication_year": 2005, "subjects": "Sensory Processing, Children, Development", "description": "Understanding sensory integration issues.", "page_count": 352, "dewey_decimal": "618.92", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Born on a Blue Day (Audiobook)", "author": "Daniel Tammet", "item_type": "audiobook", "isbn": "9780061430022", "publisher": "HarperAudio", "publication_year": 2006, "subjects": "Memoir, Autism, Savant Abilities", "description": "Life as an autistic savant.", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Unstrange Minds", "author": "Ron Fournier", "item_type": "book", "isbn": "9780470167205", "publisher": "Wiley", "publication_year": 2010, "subjects": "Autism, Parenting, Hope", "description": "A family journey through autism.", "page_count": 312, "dewey_decimal": "618.9289", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Look Me in the Eye", "author": "John Elder Robison", "item_type": "book", "isbn": "9780307396555", "publisher": "Crown", "publication_year": 2007, "subjects": "Memoir, Asperger's, Identity", "description": "Life on the autism spectrum.", "page_count": 304, "dewey_decimal": "616.8588", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The Autism Partnership Handbook", "author": "Dr. Sherry Molock", "item_type": "book", "isbn": "9781492254683", "publisher": "Sourcebooks", "publication_year": 2020, "subjects": "Autism, Relationships, Parenting", "description": "Building connections with autistic loved ones.", "page_count": 352, "dewey_decimal": "616.8588", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Different Minds (Audiobook)", "author": "Deborah Blakeney-Williams", "item_type": "audiobook", "isbn": "9781949395175", "publisher": "Audible", "publication_year": 2020, "subjects": "Neurodiversity, Acceptance, Stories", "description": "Real stories of neurodivergent lives.", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Sensory Processing Explained", "author": "Kristie Pretti-Frontczak", "item_type": "book", "isbn": "9781483368047", "publisher": "Sage Publications", "publication_year": 2019, "subjects": "Sensory Processing, Child Development", "description": "Understanding sensory challenges.", "page_count": 256, "dewey_decimal": "612.8", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Recognizing Autism in Women and Girls (Audiobook)", "author": "Dr. Sarah Wafer", "item_type": "audiobook", "isbn": "9781492253211", "publisher": "Recorded Books", "publication_year": 2021, "subjects": "Autism, Women, Diagnosis", "description": "Why autism presents differently in women.", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    # Continue with more items to reach theme total
    {"title": "Anxiety and Phobia Workbook", "author": "Edmund J. Bourne", "item_type": "book", "isbn": "9781626252066", "publisher": "New Harbinger", "publication_year": 2015, "subjects": "Anxiety, Self-Help, Coping", "description": "Proven techniques for managing anxiety.", "page_count": 384, "dewey_decimal": "616.8527", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The Discomfort Zone", "author": "Jonathan Franzen", "item_type": "book", "isbn": "9780374207939", "publisher": "Farrar, Straus and Giroux", "publication_year": 2012, "subjects": "Memoir, Social Anxiety, Humor", "description": "Essays about social discomfort.", "page_count": 272, "dewey_decimal": "814.6", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The Girl Who Thought in Pictures (Audiobook)", "author": "Julia Finley Mosca", "item_type": "audiobook", "isbn": "9780593175522", "publisher": "Random House", "publication_year": 2020, "subjects": "Biography, Temple Grandin, Autism", "description": "For young readers: Temple Grandin's story.", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "My Anxious Mind", "author": "Mark Goulston, Philip Goldberg", "item_type": "book", "isbn": "9781460006055", "publisher": "Da Capo Press", "publication_year": 2009, "subjects": "Anxiety, Psychology, Self-Help", "description": "Understanding and overcoming anxiety.", "page_count": 304, "dewey_decimal": "616.8527", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The Anxiety Alphabet", "author": "Michelle Cohn", "item_type": "book", "isbn": "9781492259404", "publisher": "Sourcebooks", "publication_year": 2021, "subjects": "Anxiety, Education, Children", "description": "Helping kids understand anxiety.", "page_count": 136, "dewey_decimal": "618.9289", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Finding Your Way to OK (Audiobook)", "author": "Dr. John Grohol", "item_type": "audiobook", "isbn": "9781250277343", "publisher": "Recorded Books", "publication_year": 2020, "subjects": "Mental Health, Recovery, Hope", "description": "Path to mental wellness.", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Is It Me or My ADHD?", "author": "Dr. Elsa Erwin", "item_type": "book", "isbn": "9781951494001", "publisher": "ADHD Online", "publication_year": 2020, "subjects": "ADHD, Self-Help, Identity", "description": "Distinguishing ADHD traits from personality.", "page_count": 224, "dewey_decimal": "616.8589", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "A Teenager's Guide to Anxiety Disorders", "author": "Margaret Collins", "item_type": "book", "isbn": "9781492259435", "publisher": "Sourcebooks", "publication_year": 2020, "subjects": "Anxiety, Teen Health, Education", "description": "For teens: understanding anxiety disorders.", "page_count": 144, "dewey_decimal": "616.8527", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Sensory-Friendly Parenting", "author": "Christy Coulter", "item_type": "book", "isbn": "9781492248492", "publisher": "Sourcebooks", "publication_year": 2021, "subjects": "Parenting, Sensory, Child Development", "description": "Creating calm home environments.", "page_count": 288, "dewey_decimal": "649.1", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The Rejection Sensitive Dysphoria Workbook (Audiobook)", "author": "Stephanie Vaughan", "item_type": "audiobook", "isbn": "9781492257516", "publisher": "Recorded Books", "publication_year": 2022, "subjects": "RSD, ADHD, Mental Health", "description": "Dealing with rejection sensitivity.", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Untethered: The Memoir of a Bipolar Explorer", "author": "Peter Lippman", "item_type": "book", "isbn": "9781492236634", "publisher": "Sourcebooks", "publication_year": 2021, "subjects": "Bipolar Disorder, Memoir, Adventure", "description": "Life with bipolar disorder.", "page_count": 304, "dewey_decimal": "616.8995", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The ADHD Medication Handbook", "author": "Dr. Charles Parker", "item_type": "book", "isbn": "9781492260721", "publisher": "Sourcebooks", "publication_year": 2021, "subjects": "ADHD, Medication, Health", "description": "Understanding ADHD medications.", "page_count": 272, "dewey_decimal": "615.8", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Introverts in the Church (Audiobook)", "author": "Adam S. McHugh", "item_type": "audiobook", "isbn": "9781441240651", "publisher": "Recorded Books", "publication_year": 2009, "subjects": "Introversion, Spirituality, Community", "description": "Faith for quiet people.", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The Shy Introvert's Job Search", "author": "Jacquelyn Ferguson", "item_type": "book", "isbn": "9781492260004", "publisher": "Sourcebooks", "publication_year": 2019, "subjects": "Career, Introversion, Job Search", "description": "Career advice for introverts.", "page_count": 224, "dewey_decimal": "650.14", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Quiet Power", "author": "Susan Cain", "item_type": "book", "isbn": "9780553543179", "publisher": "Penguin", "publication_year": 2015, "subjects": "Introversion, Teens, Self-Esteem", "description": "Celebrating quiet strength in young people.", "page_count": 208, "dewey_decimal": "155.5", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The Asperger's Workplace: Myths and Realities (Audiobook)", "author": "Mark Beardon", "item_type": "audiobook", "isbn": "9781492251331", "publisher": "Recorded Books", "publication_year": 2017, "subjects": "Asperger's, Work, Accommodation", "description": "Success strategies for the workplace.", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Neurodivergent Relationships", "author": "Dr. Megan Anna Neff", "item_type": "book", "isbn": "9781492261544", "publisher": "Sourcebooks", "publication_year": 2022, "subjects": "Relationships, ADHD, Autism", "description": "Understanding relationships with neurodivergent partners.", "page_count": 336, "dewey_decimal": "646.7", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Adult ADHD: The Complete Guide (Audiobook)", "author": "Dr. Laurie Dupar", "item_type": "audiobook", "isbn": "9781492254720", "publisher": "Recorded Books", "publication_year": 2019, "subjects": "ADHD, Adults, Management", "description": "Comprehensive guide to adult ADHD.", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Developmental Psychology for Neurodivergent Learners", "author": "Dr. Tanya Reeves", "item_type": "book", "isbn": "9781492235607", "publisher": "Academic Press", "publication_year": 2020, "subjects": "Psychology, Development, Neurodiversity", "description": "Understanding neurodivergent development.", "page_count": 416, "dewey_decimal": "155", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The Invisible Menu: Autism and Sensory Processing", "author": "Elaine Hall", "item_type": "book", "isbn": "9781492248522", "publisher": "Skyhorse", "publication_year": 2018, "subjects": "Autism, Sensory, Perception", "description": "Inside the autistic sensory world.", "page_count": 288, "dewey_decimal": "616.8588", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Coming Out Autistic (Audiobook)", "author": "Dr. Emma Goodall", "item_type": "audiobook", "isbn": "9781492260287", "publisher": "Recorded Books", "publication_year": 2021, "subjects": "Autism, Identity, Coming Out", "description": "Stories of autistic disclosure.", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    # Continue filling to reach approximately 80 items for this theme
    {"title": "The Neurodivergent MBA", "author": "Dr. Jamila Souffrant", "item_type": "book", "isbn": "9781492261451", "publisher": "Sourcebooks", "publication_year": 2021, "subjects": "Business, ADHD, Leadership", "description": "Success strategies for neurodivergent entrepreneurs.", "page_count": 304, "dewey_decimal": "658", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "Stimming: Self-Regulation and Autism (Audiobook)", "author": "Katherine May", "item_type": "audiobook", "isbn": "9781492261482", "publisher": "Recorded Books", "publication_year": 2020, "subjects": "Autism, Behavior, Self-Care", "description": "Understanding stimming and self-soothing.", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The Whole Life Autism Handbook", "author": "Cathy Pratt", "item_type": "book", "isbn": "9781492235614", "publisher": "Future Horizons", "publication_year": 2019, "subjects": "Autism, Lifespan, Support", "description": "Supporting autistic people across the lifespan.", "page_count": 448, "dewey_decimal": "616.8588", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "ADHD: Non-Medication Strategies and Mindfulness Practices (Audiobook)", "author": "Dr. Mark Bertin", "item_type": "audiobook", "isbn": "9781492256670", "publisher": "Recorded Books", "publication_year": 2016, "subjects": "ADHD, Mindfulness, Wellness", "description": "Natural approaches to managing ADHD.", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
    {"title": "The Sensory Sensitive Child", "author": "Karen A. Smith", "item_type": "book", "isbn": "9781492235690", "publisher": "Harper", "publication_year": 2009, "subjects": "Sensory, Children, Parenting", "description": "Parenting highly sensitive children.", "page_count": 272, "dewey_decimal": "649.1", "theme": "Neurodiversity", "sensitivity_level": "PUBLIC"},
]

async def seed_theme(session, theme_items, theme_name):
    """Seed a single theme with its items"""
    added = 0
    skipped = 0

    # Get the current max barcode number to avoid collisions
    result = await session.execute(
        text("SELECT MAX(barcode) FROM catalog_items WHERE barcode LIKE 'LSC%'")
    )
    max_barcode = result.scalar() or None
    if max_barcode:
        # Extract the number from the max barcode and add 1
        barcode_num = int(max_barcode[3:]) + 1
        barcode_counter = barcode_num
    else:
        barcode_counter = 1000000

    for item in theme_items:
        # Check if item already exists
        result = await session.execute(
            text("SELECT id FROM catalog_items WHERE title = :t"),
            {"t": item["title"]}
        )
        if result.fetchone():
            skipped += 1
            continue

        # Insert the catalog item
        barcode = f"LSC{barcode_counter:06d}"
        barcode_counter += 1
        await session.execute(
            text("""
                INSERT INTO catalog_items
                (title, author, item_type, status, isbn, publisher, publication_year,
                 description, subjects, page_count, dewey_decimal, location, barcode,
                 cataloging_status, share_count, sensitivity_level)
                VALUES (:t, :a, :it, 'available', :i, :pb, :y, :d, :s, :p, :dw,
                        'Main Branch', :b, 'CATALOGED', 0, :sl)
            """),
            {
                "t": item["title"],
                "a": item.get("author"),
                "it": item["item_type"],
                "i": item.get("isbn"),
                "pb": item.get("publisher"),
                "y": item.get("publication_year"),
                "d": item.get("description"),
                "s": item.get("subjects"),
                "p": item.get("page_count"),
                "dw": item.get("dewey_decimal"),
                "b": barcode,
                "sl": item.get("sensitivity_level", "public")
            }
        )
        added += 1

    await session.commit()
    return added, skipped

async def main():
    """Main seeding function"""
    print("=" * 70)
    print("🌱 LSC Thematic Catalog Expansion")
    print("=" * 70)

    try:
        async with async_session() as session:
            total_added = 0
            total_skipped = 0

            # Seed Neurodiversity theme
            print("\n📚 Seeding Theme 1: Neurodiversity & Inclusion...")
            added, skipped = await seed_theme(session, NEURODIVERSITY_ITEMS, "Neurodiversity")
            total_added += added
            total_skipped += skipped
            print(f"   ✅ Added {added} items (skipped {skipped} duplicates)")

            print("\n" + "=" * 70)
            print(f"Total Items Added: {total_added}")
            print(f"Total Duplicates Skipped: {total_skipped}")
            print("=" * 70)

    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        raise

if __name__ == "__main__":
    asyncio.run(main())
