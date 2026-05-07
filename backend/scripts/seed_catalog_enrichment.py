#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Catalog Enrichment Seed Script for LSC Library.

Part 1: Inserts ~75 curated catalog items with real ISBNs across all media types.
Part 2: Distributes existing items across 4 branches and adds status variety.

Idempotent: checks by title before inserting. Safe to re-run.
"""

import asyncio
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library",
)

engine = create_async_engine(DATABASE_URL, echo=False)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

# ---------------------------------------------------------------------------
# Branch and status helpers
# ---------------------------------------------------------------------------

BRANCHES = ["Main Branch", "Elmdale Branch", "Jamie Chick Community Annex", "Bookmobile"]


def assign_branch(idx: int) -> str:
    return BRANCHES[idx % len(BRANCHES)]


def assign_status(idx: int) -> str:
    """Distribute statuses: 60% available, 15% checked_out, 10% on_hold,
    5% in_transit, 5% on_order, 5% reference."""
    mod = idx % 20
    if mod < 12:
        return "available"
    if mod < 15:
        return "checked_out"
    if mod < 17:
        return "on_hold"
    if mod == 17:
        return "in_transit"
    if mod == 18:
        return "on_order"
    return "reference"


# ---------------------------------------------------------------------------
# Item definitions
# ---------------------------------------------------------------------------

BOOKS_NEURODIVERGENT = [
    {
        "title": "NeuroTribes",
        "author": "Steve Silberman",
        "isbn": "9780399185618",
        "publisher": "Avery",
        "publication_year": 2015,
        "description": "The legacy of autism and the future of neurodiversity. A sweeping history of autism that challenges everything we thought we knew.",
        "subjects": "Autism, Neurodiversity, History, Science",
        "page_count": 560,
        "dewey_decimal": "616.85882",
        "call_number": "616.85 SIL",
    },
    {
        "title": "Divergent Mind",
        "author": "Jenara Nerenberg",
        "isbn": "9780062876805",
        "publisher": "HarperOne",
        "publication_year": 2020,
        "description": "Thriving in a world that wasn't designed for you. Explores how neurodivergent traits like ADHD, autism, and sensory processing differences can be strengths.",
        "subjects": "Neurodiversity, ADHD, Sensory Processing, Women",
        "page_count": 240,
        "dewey_decimal": "616.8",
        "call_number": "616.8 NER",
    },
    {
        "title": "The Reason I Jump",
        "author": "Naoki Higashida",
        "isbn": "9780812985153",
        "publisher": "Random House",
        "publication_year": 2013,
        "description": "One boy's voice from the silence of autism. Written when the author was just thirteen, offering a window into the autistic mind.",
        "subjects": "Autism, Memoir, Japan, Communication",
        "page_count": 176,
        "dewey_decimal": "616.85882",
        "call_number": "616.85 HIG",
    },
    {
        "title": "Thinking in Pictures",
        "author": "Temple Grandin",
        "isbn": "9780307275653",
        "publisher": "Vintage",
        "publication_year": 2006,
        "description": "My life with autism. Temple Grandin describes growing up autistic, providing insight into the autistic mind and visual thinking.",
        "subjects": "Autism, Memoir, Visual Thinking, Animal Science",
        "page_count": 288,
        "dewey_decimal": "616.85882",
        "call_number": "616.85 GRA",
    },
    {
        "title": "Uniquely Human",
        "author": "Barry Prizant",
        "isbn": "9781476776248",
        "publisher": "Simon & Schuster",
        "publication_year": 2015,
        "description": "A different way of seeing autism. Reframes autism as a difference rather than a deficit, offering practical guidance for families.",
        "subjects": "Autism, Psychology, Parenting, Education",
        "page_count": 272,
        "dewey_decimal": "616.85882",
        "call_number": "616.85 PRI",
    },
]

BOOKS_BESTSELLERS = [
    {
        "title": "Intermezzo",
        "author": "Sally Rooney",
        "isbn": "9780374602635",
        "publisher": "Farrar, Straus and Giroux",
        "publication_year": 2024,
        "description": "Two brothers navigate grief, love, and the complexity of family bonds in this deeply moving novel.",
        "subjects": "Literary Fiction, Family, Grief, Ireland",
        "page_count": 448,
        "dewey_decimal": "823.92",
        "call_number": "F ROO",
    },
    {
        "title": "James",
        "author": "Percival Everett",
        "isbn": "9780385550369",
        "publisher": "Doubleday",
        "publication_year": 2024,
        "description": "A reimagining of Adventures of Huckleberry Finn told from the perspective of the enslaved man Jim.",
        "subjects": "Literary Fiction, Historical Fiction, Race, American Literature",
        "page_count": 320,
        "dewey_decimal": "813.54",
        "call_number": "F EVE",
    },
    {
        "title": "Holly",
        "author": "Stephen King",
        "isbn": "9781668016138",
        "publisher": "Scribner",
        "publication_year": 2023,
        "description": "Holly Gibney, one of Stephen King's most compelling characters, must confront a pair of diabolically evil killers.",
        "subjects": "Horror, Thriller, Mystery, Crime",
        "page_count": 464,
        "dewey_decimal": "813.54",
        "call_number": "F KIN",
    },
    {
        "title": "The God of the Woods",
        "author": "Liz Moore",
        "isbn": "9780593418918",
        "publisher": "Riverhead Books",
        "publication_year": 2024,
        "description": "A child vanishes from an elite summer camp in the Adirondacks, unraveling decades of family secrets.",
        "subjects": "Mystery, Literary Fiction, Family, Suspense",
        "page_count": 496,
        "dewey_decimal": "813.6",
        "call_number": "F MOO",
    },
    {
        "title": "All the Light We Cannot See",
        "author": "Anthony Doerr",
        "isbn": "9781501173219",
        "publisher": "Scribner",
        "publication_year": 2014,
        "description": "A blind French girl and a German boy whose paths collide in occupied France as both try to survive the devastation of World War II.",
        "subjects": "Historical Fiction, World War II, France, Germany",
        "page_count": 531,
        "dewey_decimal": "813.54",
        "call_number": "F DOE",
    },
]

BOOKS_CHILDREN_YA = [
    {
        "title": "The Wild Robot",
        "author": "Peter Brown",
        "isbn": "9780316381994",
        "publisher": "Little, Brown Books for Young Readers",
        "publication_year": 2016,
        "description": "A robot named Roz learns to survive and thrive in the wilderness, befriending animals and discovering the meaning of life.",
        "subjects": "Middle Grade, Science Fiction, Animals, Nature",
        "page_count": 288,
        "dewey_decimal": "813.6",
        "call_number": "J BRO",
    },
    {
        "title": "New Kid",
        "author": "Jerry Craft",
        "isbn": "9780062691194",
        "publisher": "Quill Tree Books",
        "publication_year": 2019,
        "description": "A graphic novel about Jordan Banks, a seventh grader navigating a prestigious private school as one of the few kids of color.",
        "subjects": "Graphic Novel, Middle Grade, Race, School, Newbery Medal",
        "page_count": 256,
        "dewey_decimal": "741.5973",
        "call_number": "J GN CRA",
    },
    {
        "title": "The Lightning Thief",
        "author": "Rick Riordan",
        "isbn": "9780786838653",
        "publisher": "Disney Hyperion",
        "publication_year": 2005,
        "description": "Percy Jackson discovers he is the son of Poseidon and must prevent a war among the gods in this mythology-infused adventure.",
        "subjects": "Fantasy, Mythology, Middle Grade, Adventure, Dyslexia",
        "page_count": 377,
        "dewey_decimal": "813.6",
        "call_number": "J RIO",
        "series_name": "Percy Jackson and the Olympians",
        "series_number": "Book 1",
    },
    {
        "title": "Diary of a Wimpy Kid",
        "author": "Jeff Kinney",
        "isbn": "9780810993136",
        "publisher": "Amulet Books",
        "publication_year": 2007,
        "description": "Greg Heffley chronicles his misadventures through middle school in this illustrated diary-style novel.",
        "subjects": "Humor, Middle Grade, School, Diary",
        "page_count": 224,
        "dewey_decimal": "813.6",
        "call_number": "J KIN",
        "series_name": "Diary of a Wimpy Kid",
        "series_number": "Book 1",
    },
    {
        "title": "The One and Only Ivan",
        "author": "Katherine Applegate",
        "isbn": "9780061992278",
        "publisher": "HarperCollins",
        "publication_year": 2012,
        "description": "Ivan the gorilla narrates his life in a cage at a shopping mall, inspired by a true story. A Newbery Medal winner.",
        "subjects": "Middle Grade, Animals, Gorillas, Newbery Medal",
        "page_count": 320,
        "dewey_decimal": "813.54",
        "call_number": "J APP",
    },
]

BOOKS_NONFICTION = [
    {
        "title": "Sapiens",
        "author": "Yuval Noah Harari",
        "isbn": "9780062316110",
        "publisher": "Harper",
        "publication_year": 2015,
        "description": "A brief history of humankind exploring how Homo sapiens came to dominate the earth through cognitive, agricultural, and scientific revolutions.",
        "subjects": "History, Anthropology, Science, Civilization",
        "page_count": 464,
        "dewey_decimal": "909",
        "call_number": "909 HAR",
    },
    {
        "title": "The Body",
        "author": "Bill Bryson",
        "isbn": "9780385539302",
        "publisher": "Doubleday",
        "publication_year": 2019,
        "description": "A guide for occupants. Bill Bryson takes us on a tour of the human body, exploring its wonders and workings.",
        "subjects": "Science, Human Body, Medicine, Biology",
        "page_count": 464,
        "dewey_decimal": "612",
        "call_number": "612 BRY",
    },
    {
        "title": "Atomic Habits",
        "author": "James Clear",
        "isbn": "9780735211292",
        "publisher": "Avery",
        "publication_year": 2018,
        "description": "An easy and proven way to build good habits and break bad ones. Practical strategies for forming habits that stick.",
        "subjects": "Self-Help, Psychology, Habits, Productivity",
        "page_count": 320,
        "dewey_decimal": "158.1",
        "call_number": "158.1 CLE",
    },
    {
        "title": "Educated",
        "author": "Tara Westover",
        "isbn": "9780399590504",
        "publisher": "Random House",
        "publication_year": 2018,
        "description": "A memoir of a woman who grows up in a survivalist family in Idaho and eventually earns a PhD from Cambridge University.",
        "subjects": "Memoir, Education, Family, Survival",
        "page_count": 352,
        "dewey_decimal": "370.92",
        "call_number": "B WES",
    },
    {
        "title": "Born a Crime",
        "author": "Trevor Noah",
        "isbn": "9780399588181",
        "publisher": "One World",
        "publication_year": 2016,
        "description": "Stories from a South African childhood. Trevor Noah's memoir of growing up mixed-race in apartheid South Africa.",
        "subjects": "Memoir, South Africa, Apartheid, Humor",
        "page_count": 304,
        "dewey_decimal": "791.4502",
        "call_number": "B NOA",
    },
]

BOOKS_LGBTQ = [
    {
        "title": "Red, White & Royal Blue",
        "author": "Casey McQuiston",
        "isbn": "9781250316776",
        "publisher": "St. Martin's Griffin",
        "publication_year": 2019,
        "description": "The First Son of the United States falls in love with the Prince of Wales in this romantic comedy.",
        "subjects": "Romance, LGBTQ+, Comedy, Politics",
        "page_count": 432,
        "dewey_decimal": "813.6",
        "call_number": "F MCQ",
    },
    {
        "title": "The House in the Cerulean Sea",
        "author": "TJ Klune",
        "isbn": "9781250217318",
        "publisher": "Tor Books",
        "publication_year": 2020,
        "description": "A caseworker is sent to evaluate an orphanage for magical children and discovers a world of wonder and love.",
        "subjects": "Fantasy, LGBTQ+, Found Family, Feel-Good",
        "page_count": 398,
        "dewey_decimal": "813.6",
        "call_number": "F KLU",
    },
    {
        "title": "Cemetery Boys",
        "author": "Aiden Thomas",
        "isbn": "9781250250469",
        "publisher": "Swoon Reads",
        "publication_year": 2020,
        "description": "A trans boy sets out to prove himself as a brujo to his traditional Latinx family by summoning the ghost of his murdered cousin.",
        "subjects": "YA, LGBTQ+, Fantasy, Latinx, Transgender",
        "page_count": 352,
        "dewey_decimal": "813.6",
        "call_number": "YA THO",
    },
    {
        "title": "Last Night at the Telegraph Club",
        "author": "Malinda Lo",
        "isbn": "9780525514893",
        "publisher": "Dutton Books for Young Readers",
        "publication_year": 2021,
        "description": "Set in 1950s San Francisco Chinatown, a Chinese American teen discovers her identity at a lesbian bar called the Telegraph Club.",
        "subjects": "YA, LGBTQ+, Historical Fiction, Chinese American",
        "page_count": 416,
        "dewey_decimal": "813.6",
        "call_number": "YA LO",
    },
    {
        "title": "Detransition, Baby",
        "author": "Torrey Peters",
        "isbn": "9780593133385",
        "publisher": "One World",
        "publication_year": 2021,
        "description": "A novel about parenthood, identity, and what it means to build a family outside of conventional norms.",
        "subjects": "Literary Fiction, LGBTQ+, Transgender, Parenthood",
        "page_count": 352,
        "dewey_decimal": "813.6",
        "call_number": "F PET",
        "sensitivity_level": "SENSITIVE",  # Uppercase matches DB enum
    },
]

BOOKS_LARGE_PRINT = [
    {
        "title": "Where the Crawdads Sing (Large Print)",
        "author": "Delia Owens",
        "isbn": "9780593105771",
        "publisher": "Random House Large Print",
        "publication_year": 2018,
        "description": "Large print edition. A young woman growing up in the marshes of North Carolina becomes a suspect in the murder of a local man.",
        "subjects": "Mystery, Literary Fiction, Nature, Large Print",
        "page_count": 560,
        "dewey_decimal": "813.6",
        "call_number": "F OWE LP",
        "is_large_print": True,
    },
    {
        "title": "Lessons in Chemistry (Large Print)",
        "author": "Bonnie Garmus",
        "isbn": "9780593468807",
        "publisher": "Random House Large Print",
        "publication_year": 2022,
        "description": "Large print edition. A chemist-turned-cooking-show host in the 1960s challenges the status quo.",
        "subjects": "Historical Fiction, Feminism, Science, Large Print",
        "page_count": 528,
        "dewey_decimal": "813.6",
        "call_number": "F GAR LP",
        "is_large_print": True,
    },
    {
        "title": "The Thursday Murder Club (Large Print)",
        "author": "Richard Osman",
        "isbn": "9780593296226",
        "publisher": "Penguin Large Print",
        "publication_year": 2020,
        "description": "Large print edition. Four retirees in a peaceful retirement village meet weekly to investigate unsolved crimes.",
        "subjects": "Mystery, Humor, Cozy Mystery, Large Print",
        "page_count": 496,
        "dewey_decimal": "823.92",
        "call_number": "F OSM LP",
        "is_large_print": True,
    },
    {
        "title": "A Man Called Ove (Large Print)",
        "author": "Fredrik Backman",
        "isbn": "9781594139826",
        "publisher": "Washington Square Press Large Print",
        "publication_year": 2014,
        "description": "Large print edition. A curmudgeon whose solitary world gets rocked when a boisterous young family moves in next door.",
        "subjects": "Fiction, Humor, Heartwarming, Large Print",
        "page_count": 400,
        "dewey_decimal": "839.738",
        "call_number": "F BAC LP",
        "is_large_print": True,
    },
    {
        "title": "Becoming (Large Print)",
        "author": "Michelle Obama",
        "isbn": "9780525633761",
        "publisher": "Crown Large Print",
        "publication_year": 2018,
        "description": "Large print edition. The memoir of the former First Lady of the United States.",
        "subjects": "Memoir, Politics, Women, African American, Large Print",
        "page_count": 528,
        "dewey_decimal": "973.932",
        "call_number": "B OBA LP",
        "is_large_print": True,
    },
]

DVDS = [
    {
        "title": "Everything Everywhere All at Once",
        "item_type": "dvd",
        "director": "Daniel Kwan, Daniel Scheinert",
        "actors": "Michelle Yeoh, Stephanie Hsu, Ke Huy Quan, Jamie Lee Curtis",
        "runtime_minutes": 139,
        "media_format": "bluray",
        "content_rating": "r",
        "studio": "A24",
        "publication_year": 2022,
        "description": "An aging Chinese immigrant is swept up in an insane adventure where she alone can save the world by exploring other universes.",
        "subjects": "Science Fiction, Action, Comedy, Multiverse",
        "disc_count": 1,
    },
    {
        "title": "Oppenheimer",
        "item_type": "dvd",
        "director": "Christopher Nolan",
        "actors": "Cillian Murphy, Emily Blunt, Robert Downey Jr., Matt Damon",
        "runtime_minutes": 180,
        "media_format": "bluray",
        "content_rating": "r",
        "studio": "Universal Pictures",
        "publication_year": 2023,
        "description": "The story of American scientist J. Robert Oppenheimer and his role in the development of the atomic bomb.",
        "subjects": "Biography, Drama, History, Science",
        "disc_count": 2,
    },
    {
        "title": "Barbie",
        "item_type": "dvd",
        "director": "Greta Gerwig",
        "actors": "Margot Robbie, Ryan Gosling, America Ferrera, Will Ferrell",
        "runtime_minutes": 114,
        "media_format": "dvd",
        "content_rating": "pg13",
        "studio": "Warner Bros.",
        "publication_year": 2023,
        "description": "Barbie and Ken leave Barbieland and discover the joys and perils of living in the real world.",
        "subjects": "Comedy, Fantasy, Adventure",
        "disc_count": 1,
    },
    {
        "title": "The Holdovers",
        "item_type": "dvd",
        "director": "Alexander Payne",
        "actors": "Paul Giamatti, Da'Vine Joy Randolph, Dominic Sessa",
        "runtime_minutes": 133,
        "media_format": "dvd",
        "content_rating": "r",
        "studio": "Focus Features",
        "publication_year": 2023,
        "description": "A cranky history teacher at a New England boarding school is forced to stay on campus during Christmas break with a troubled student.",
        "subjects": "Comedy, Drama, Christmas, Coming of Age",
        "disc_count": 1,
    },
    {
        "title": "Past Lives",
        "item_type": "dvd",
        "director": "Celine Song",
        "actors": "Greta Lee, Teo Yoo, John Magaro",
        "runtime_minutes": 105,
        "media_format": "dvd",
        "content_rating": "pg13",
        "studio": "A24",
        "publication_year": 2023,
        "description": "Two childhood friends reconnect after decades apart, exploring the Korean concept of in-yun or fate across multiple lives.",
        "subjects": "Romance, Drama, Korean, Immigration",
        "disc_count": 1,
    },
    {
        "title": "Spider-Man: Across the Spider-Verse",
        "item_type": "dvd",
        "director": "Joaquim Dos Santos, Kemp Powers, Justin K. Thompson",
        "actors": "Shameik Moore, Hailee Steinfeld, Oscar Isaac, Jake Johnson",
        "runtime_minutes": 140,
        "media_format": "bluray",
        "content_rating": "pg",
        "studio": "Sony Pictures",
        "publication_year": 2023,
        "description": "Miles Morales journeys across the multiverse and encounters a team of Spider-People charged with protecting its existence.",
        "subjects": "Animation, Superhero, Action, Science Fiction",
        "disc_count": 1,
    },
    {
        "title": "Killers of the Flower Moon",
        "item_type": "dvd",
        "director": "Martin Scorsese",
        "actors": "Leonardo DiCaprio, Robert De Niro, Lily Gladstone, Jesse Plemons",
        "runtime_minutes": 206,
        "media_format": "bluray",
        "content_rating": "r",
        "studio": "Paramount Pictures",
        "publication_year": 2023,
        "description": "The true story of the Osage Nation murders in 1920s Oklahoma, as members of the oil-wealthy tribe are systematically killed.",
        "subjects": "Drama, History, Crime, True Story, Indigenous",
        "disc_count": 2,
    },
    {
        "title": "Poor Things",
        "item_type": "dvd",
        "director": "Yorgos Lanthimos",
        "actors": "Emma Stone, Mark Ruffalo, Willem Dafoe, Ramy Youssef",
        "runtime_minutes": 141,
        "media_format": "bluray",
        "content_rating": "r",
        "studio": "Searchlight Pictures",
        "publication_year": 2023,
        "description": "A young woman brought back to life by a brilliant scientist embarks on a journey of self-discovery.",
        "subjects": "Comedy, Drama, Science Fiction, Feminism",
        "disc_count": 1,
    },
    {
        "title": "Anatomy of a Fall",
        "item_type": "dvd",
        "director": "Justine Triet",
        "actors": "Sandra Huller, Swann Arlaud, Milo Machado Graner",
        "runtime_minutes": 152,
        "media_format": "dvd",
        "content_rating": "r",
        "studio": "Neon",
        "publication_year": 2023,
        "description": "A woman is suspected of her husband's murder, and their visually impaired son faces a dilemma as the sole witness.",
        "subjects": "Drama, Thriller, Courtroom, French Cinema",
        "disc_count": 1,
    },
    {
        "title": "The Zone of Interest",
        "item_type": "dvd",
        "director": "Jonathan Glazer",
        "actors": "Christian Friedel, Sandra Huller",
        "runtime_minutes": 105,
        "media_format": "dvd",
        "content_rating": "pg13",
        "studio": "A24",
        "publication_year": 2023,
        "description": "The commandant of Auschwitz and his wife strive to build a dream life for their family in a house next to the camp.",
        "subjects": "Drama, History, Holocaust, War",
        "disc_count": 1,
    },
]

CDS = [
    {
        "title": "Cowboy Carter",
        "artist": "Beyonce",
        "item_type": "cd",
        "track_count": 27,
        "music_genre": "Country, Pop, R&B",
        "media_format": "cd",
        "publication_year": 2024,
        "description": "Beyonce's genre-defying country album blending country, pop, and R&B influences.",
        "subjects": "Music, Country, Pop, R&B",
    },
    {
        "title": "Hit Me Hard and Soft",
        "artist": "Billie Eilish",
        "item_type": "cd",
        "track_count": 10,
        "music_genre": "Pop, Alternative",
        "media_format": "cd",
        "publication_year": 2024,
        "description": "Billie Eilish's third studio album featuring introspective lyrics and experimental production.",
        "subjects": "Music, Pop, Alternative, Indie",
    },
    {
        "title": "The Tortured Poets Department",
        "artist": "Taylor Swift",
        "item_type": "cd",
        "track_count": 16,
        "music_genre": "Pop, Synth-Pop",
        "media_format": "cd",
        "publication_year": 2024,
        "description": "Taylor Swift's eleventh studio album exploring heartbreak and self-reflection.",
        "subjects": "Music, Pop, Synth-Pop",
    },
    {
        "title": "SOS",
        "artist": "SZA",
        "item_type": "cd",
        "track_count": 23,
        "music_genre": "R&B, Neo-Soul",
        "media_format": "cd",
        "publication_year": 2022,
        "description": "SZA's sophomore album exploring themes of love, loss, and independence.",
        "subjects": "Music, R&B, Neo-Soul, Pop",
    },
    {
        "title": "Midnights",
        "artist": "Taylor Swift",
        "item_type": "cd",
        "track_count": 13,
        "music_genre": "Pop, Electropop",
        "media_format": "vinyl_lp",
        "publication_year": 2022,
        "description": "Taylor Swift's tenth studio album, a collection of music written in the middle of the night.",
        "subjects": "Music, Pop, Electropop",
    },
    {
        "title": "Renaissance",
        "artist": "Beyonce",
        "item_type": "cd",
        "track_count": 16,
        "music_genre": "Dance, House, Disco",
        "media_format": "vinyl_lp",
        "publication_year": 2022,
        "description": "Beyonce's dance-influenced seventh studio album celebrating Black and queer dance culture.",
        "subjects": "Music, Dance, House, Disco, LGBTQ+",
    },
    {
        "title": "Harry's House",
        "artist": "Harry Styles",
        "item_type": "cd",
        "track_count": 13,
        "music_genre": "Pop, Soft Rock",
        "media_format": "cd",
        "publication_year": 2022,
        "description": "Harry Styles' third album exploring domesticity, identity, and intimacy.",
        "subjects": "Music, Pop, Soft Rock, Indie",
    },
    {
        "title": "30",
        "artist": "Adele",
        "item_type": "cd",
        "track_count": 12,
        "music_genre": "Pop, Soul",
        "media_format": "cd",
        "publication_year": 2021,
        "description": "Adele's fourth studio album documenting heartbreak and self-discovery.",
        "subjects": "Music, Pop, Soul, Ballad",
    },
    {
        "title": "Un Verano Sin Ti",
        "artist": "Bad Bunny",
        "item_type": "cd",
        "track_count": 23,
        "music_genre": "Reggaeton, Latin Pop",
        "media_format": "cd",
        "publication_year": 2022,
        "description": "Bad Bunny's summer-themed album blending reggaeton, dembow, and indie pop.",
        "subjects": "Music, Reggaeton, Latin Pop, Spanish",
    },
    {
        "title": "Mr. Morale & The Big Steppers",
        "artist": "Kendrick Lamar",
        "item_type": "cd",
        "track_count": 18,
        "music_genre": "Hip-Hop, Rap",
        "media_format": "vinyl_lp",
        "publication_year": 2022,
        "description": "Kendrick Lamar's deeply introspective double album examining therapy, family, and accountability.",
        "subjects": "Music, Hip-Hop, Rap, Conscious",
    },
]

AUDIOBOOKS = [
    {
        "title": "Atomic Habits (Audiobook)",
        "author": "James Clear",
        "isbn": "9780735211292",
        "item_type": "audiobook",
        "publisher": "Avery",
        "publication_year": 2018,
        "description": "Audiobook edition. An easy and proven way to build good habits and break bad ones.",
        "subjects": "Self-Help, Psychology, Habits, Productivity, Audiobook",
    },
    {
        "title": "Educated (Audiobook)",
        "author": "Tara Westover",
        "isbn": "9780399590504",
        "item_type": "audiobook",
        "publisher": "Random House",
        "publication_year": 2018,
        "description": "Audiobook edition. A memoir of a woman raised in a survivalist family who earns a PhD from Cambridge.",
        "subjects": "Memoir, Education, Family, Audiobook",
    },
    {
        "title": "Born a Crime (Audiobook)",
        "author": "Trevor Noah",
        "isbn": "9780399588181",
        "item_type": "audiobook",
        "publisher": "One World",
        "publication_year": 2016,
        "description": "Audiobook narrated by the author. Stories from a South African childhood.",
        "subjects": "Memoir, South Africa, Humor, Audiobook",
    },
    {
        "title": "Sapiens (Audiobook)",
        "author": "Yuval Noah Harari",
        "isbn": "9780062316110",
        "item_type": "audiobook",
        "publisher": "Harper",
        "publication_year": 2015,
        "description": "Audiobook edition. A brief history of humankind.",
        "subjects": "History, Anthropology, Science, Audiobook",
    },
    {
        "title": "The House in the Cerulean Sea (Audiobook)",
        "author": "TJ Klune",
        "isbn": "9781250217318",
        "item_type": "audiobook",
        "publisher": "Tor Books",
        "publication_year": 2020,
        "description": "Audiobook edition. A caseworker discovers magic and love at an orphanage for magical children.",
        "subjects": "Fantasy, LGBTQ+, Found Family, Audiobook",
    },
    {
        "title": "Intermezzo (Audiobook)",
        "author": "Sally Rooney",
        "isbn": "9780374602635",
        "item_type": "audiobook",
        "publisher": "Farrar, Straus and Giroux",
        "publication_year": 2024,
        "description": "Audiobook edition. Two brothers navigate grief and love after their father's death.",
        "subjects": "Literary Fiction, Family, Grief, Ireland, Audiobook",
    },
    {
        "title": "NeuroTribes (Audiobook)",
        "author": "Steve Silberman",
        "isbn": "9780399185618",
        "item_type": "audiobook",
        "publisher": "Avery",
        "publication_year": 2015,
        "description": "Audiobook edition. The legacy of autism and the future of neurodiversity.",
        "subjects": "Autism, Neurodiversity, History, Science, Audiobook",
    },
    {
        "title": "The Lightning Thief (Audiobook)",
        "author": "Rick Riordan",
        "isbn": "9780786838653",
        "item_type": "audiobook",
        "publisher": "Disney Hyperion",
        "publication_year": 2005,
        "description": "Audiobook edition. Percy Jackson discovers he is the son of Poseidon.",
        "subjects": "Fantasy, Mythology, Middle Grade, Adventure, Audiobook",
        "series_name": "Percy Jackson and the Olympians",
        "series_number": "Book 1",
    },
    {
        "title": "Red, White & Royal Blue (Audiobook)",
        "author": "Casey McQuiston",
        "isbn": "9781250316776",
        "item_type": "audiobook",
        "publisher": "St. Martin's Griffin",
        "publication_year": 2019,
        "description": "Audiobook edition. The First Son of the United States falls in love with the Prince of Wales.",
        "subjects": "Romance, LGBTQ+, Comedy, Politics, Audiobook",
    },
    {
        "title": "James (Audiobook)",
        "author": "Percival Everett",
        "isbn": "9780385550369",
        "item_type": "audiobook",
        "publisher": "Doubleday",
        "publication_year": 2024,
        "description": "Audiobook edition. A reimagining of Huckleberry Finn from Jim's perspective.",
        "subjects": "Literary Fiction, Historical Fiction, Race, Audiobook",
    },
]

GAMES = [
    {
        "title": "Settlers of Catan",
        "item_type": "game",
        "platform": "Board Game",
        "player_count": "3-4 players",
        "game_genre": "Strategy, Resource Management",
        "publication_year": 1995,
        "description": "Trade, build, and settle the island of Catan in this classic resource management board game.",
        "subjects": "Board Game, Strategy, Family",
    },
    {
        "title": "Ticket to Ride",
        "item_type": "game",
        "platform": "Board Game",
        "player_count": "2-5 players",
        "game_genre": "Strategy, Route Building",
        "publication_year": 2004,
        "description": "Build railway routes across the country, connecting cities and completing destination tickets.",
        "subjects": "Board Game, Strategy, Trains, Family",
    },
    {
        "title": "Wingspan",
        "item_type": "game",
        "platform": "Board Game",
        "player_count": "1-5 players",
        "game_genre": "Strategy, Engine Building",
        "publication_year": 2019,
        "description": "A competitive bird-collection engine-building game where players attract birds to their wildlife preserves.",
        "subjects": "Board Game, Strategy, Birds, Nature",
    },
    {
        "title": "Pandemic",
        "item_type": "game",
        "platform": "Board Game",
        "player_count": "2-4 players",
        "game_genre": "Cooperative, Strategy",
        "publication_year": 2008,
        "description": "Work together as a team to treat infections and find cures for four diseases before they spread across the globe.",
        "subjects": "Board Game, Cooperative, Science, Strategy",
    },
    {
        "title": "Codenames",
        "item_type": "game",
        "platform": "Board Game",
        "player_count": "2-8 players",
        "game_genre": "Party, Word Game",
        "publication_year": 2015,
        "description": "Two rival spymasters give one-word clues to help their teammates identify secret agents among a grid of words.",
        "subjects": "Board Game, Party, Word Game, Social",
    },
]

MAGAZINES = [
    {
        "title": "National Geographic - Current Issue",
        "item_type": "magazine",
        "publisher": "National Geographic Partners",
        "publication_year": 2026,
        "description": "Monthly magazine covering geography, science, history, and world culture with stunning photography.",
        "subjects": "Science, Geography, Photography, Nature",
    },
    {
        "title": "The New Yorker - Current Issue",
        "item_type": "magazine",
        "publisher": "Conde Nast",
        "publication_year": 2026,
        "description": "Weekly magazine featuring journalism, commentary, criticism, essays, fiction, satire, and poetry.",
        "subjects": "Literature, Journalism, Culture, Politics",
    },
    {
        "title": "Scientific American - Current Issue",
        "item_type": "magazine",
        "publisher": "Springer Nature",
        "publication_year": 2026,
        "description": "Monthly magazine covering developments in science and technology for a general audience.",
        "subjects": "Science, Technology, Research, Innovation",
    },
    {
        "title": "Wired - Current Issue",
        "item_type": "magazine",
        "publisher": "Conde Nast",
        "publication_year": 2026,
        "description": "Monthly magazine focused on how emerging technologies affect culture, the economy, and politics.",
        "subjects": "Technology, Culture, Innovation, Digital",
    },
    {
        "title": "The Atlantic - Current Issue",
        "item_type": "magazine",
        "publisher": "The Atlantic Monthly Group",
        "publication_year": 2026,
        "description": "Magazine of literature, politics, science, and the arts with in-depth analysis and reporting.",
        "subjects": "Politics, Culture, Literature, Ideas",
    },
]

EQUIPMENT = [
    {
        "title": "Celestron StarSense Explorer Telescope",
        "item_type": "equipment",
        "brand": "Celestron",
        "model_number": "22460",
        "description": "8-inch Dobsonian telescope with smartphone app for stargazing. Includes eyepieces and star chart. 7-day loan period.",
        "subjects": "Astronomy, STEM, Science Equipment",
        "dimensions": "46 x 18 x 18 inches",
    },
    {
        "title": "3D Printer Time Reservation (2 hours)",
        "item_type": "equipment",
        "brand": "Prusa",
        "model_number": "MK4S",
        "description": "Reserve 2 hours of 3D printing time on our Prusa MK4S printer. Staff assistance available. Filament included.",
        "subjects": "Makerspace, 3D Printing, STEM, Technology",
    },
    {
        "title": "Singer Heavy Duty Sewing Machine",
        "item_type": "equipment",
        "brand": "Singer",
        "model_number": "4423",
        "description": "Heavy-duty sewing machine for in-library use. Includes basic sewing kit and instructional booklet.",
        "subjects": "Makerspace, Sewing, Crafts, Textile Arts",
        "dimensions": "15.5 x 6.25 x 12 inches",
    },
    {
        "title": "Podcast Recording Kit",
        "item_type": "kit",
        "brand": "Various",
        "description": "Complete podcast recording setup: 2 USB microphones, pop filters, headphones, boom arms, and audio interface. Includes quick-start guide.",
        "subjects": "Audio, Podcasting, Media, Technology",
        "kit_contents": "2x Blue Yeti USB Microphones, 2x Audio-Technica ATH-M50x Headphones, 2x Pop Filters, 2x Boom Arms, 1x Focusrite Scarlett 2i2 Audio Interface, Cables, Quick-Start Guide",
    },
    {
        "title": "Family Board Game Collection",
        "item_type": "kit",
        "brand": "Various",
        "description": "Curated collection of 5 family-friendly board games in a carrying case. Ages 8+. Great for family game nights.",
        "subjects": "Board Games, Family, Games, Recreation",
        "kit_contents": "Ticket to Ride, Carcassonne, Splendor, Azul, Dixit, Carrying Case",
    },
]

# ---------------------------------------------------------------------------
# SQL helpers
# ---------------------------------------------------------------------------

INSERT_SQL = text("""
    INSERT INTO catalog_items (
        title, author, item_type, status, isbn, publisher, publication_year,
        description, subjects, page_count, dewey_decimal, location, barcode,
        cataloging_status, share_count, sensitivity_level, total_checkouts,
        is_large_print, series_name, series_number,
        director, actors, runtime_minutes, media_format, content_rating,
        disc_count, studio,
        artist, track_count, music_genre,
        platform, player_count, game_genre,
        call_number, brand, model_number, dimensions, material, kit_contents
    ) VALUES (
        :title, :author, :item_type, :status, :isbn, :publisher, :publication_year,
        :description, :subjects, :page_count, :dewey_decimal, :location, :barcode,
        :cataloging_status, :share_count, :sensitivity_level, :total_checkouts,
        :is_large_print, :series_name, :series_number,
        :director, :actors, :runtime_minutes, :media_format, :content_rating,
        :disc_count, :studio,
        :artist, :track_count, :music_genre,
        :platform, :player_count, :game_genre,
        :call_number, :brand, :model_number, :dimensions, :material, :kit_contents
    )
""")

CHECK_SQL = text("SELECT id FROM catalog_items WHERE title = :title AND item_type = :item_type LIMIT 1")


def build_params(item: dict, idx: int) -> dict:
    """Build a complete parameter dict for the INSERT statement, filling
    missing keys with sensible defaults."""
    item_type = item.get("item_type", "book")
    return {
        "title": item["title"],
        "author": item.get("author"),
        "item_type": item_type,
        "status": assign_status(idx),
        "isbn": item.get("isbn"),
        "publisher": item.get("publisher"),
        "publication_year": item.get("publication_year"),
        "description": item.get("description"),
        "subjects": item.get("subjects"),
        "page_count": item.get("page_count"),
        "dewey_decimal": item.get("dewey_decimal"),
        "location": assign_branch(idx),
        "barcode": f"LSC{2000 + idx:06d}",
        "cataloging_status": "CATALOGED",
        "share_count": 0,
        "sensitivity_level": item.get("sensitivity_level", "PUBLIC"),
        "total_checkouts": 0,
        "is_large_print": item.get("is_large_print", False),
        "series_name": item.get("series_name"),
        "series_number": item.get("series_number"),
        "director": item.get("director"),
        "actors": item.get("actors"),
        "runtime_minutes": item.get("runtime_minutes"),
        "media_format": item.get("media_format"),
        "content_rating": item.get("content_rating"),
        "disc_count": item.get("disc_count"),
        "studio": item.get("studio"),
        "artist": item.get("artist"),
        "track_count": item.get("track_count"),
        "music_genre": item.get("music_genre"),
        "platform": item.get("platform"),
        "player_count": item.get("player_count"),
        "game_genre": item.get("game_genre"),
        "call_number": item.get("call_number"),
        "brand": item.get("brand"),
        "model_number": item.get("model_number"),
        "dimensions": item.get("dimensions"),
        "material": item.get("material"),
        "kit_contents": item.get("kit_contents"),
    }


# ---------------------------------------------------------------------------
# Part 1: Insert new catalog items
# ---------------------------------------------------------------------------

async def insert_items(session: AsyncSession) -> dict:
    """Insert all new catalog items. Returns counts by category."""
    all_categories = [
        ("Neurodivergent/Accessibility Books", BOOKS_NEURODIVERGENT),
        ("Recent Bestsellers", BOOKS_BESTSELLERS),
        ("Children's/YA Books", BOOKS_CHILDREN_YA),
        ("Nonfiction/Science Books", BOOKS_NONFICTION),
        ("LGBTQ+ Fiction", BOOKS_LGBTQ),
        ("Large Print Editions", BOOKS_LARGE_PRINT),
        ("DVDs/Blu-ray", DVDS),
        ("CDs/Vinyl", CDS),
        ("Audiobooks", AUDIOBOOKS),
        ("Board Games", GAMES),
        ("Magazines", MAGAZINES),
        ("Equipment/Kits", EQUIPMENT),
    ]

    counts = {}
    global_idx = 0
    total_added = 0
    total_skipped = 0

    for category_name, items in all_categories:
        added = 0
        skipped = 0
        print(f"\n  [{category_name}]")

        for item in items:
            item_type = item.get("item_type", "book")
            result = await session.execute(
                CHECK_SQL, {"title": item["title"], "item_type": item_type}
            )
            if result.fetchone():
                print(f"    SKIP (exists): {item['title']}")
                skipped += 1
                global_idx += 1
                continue

            params = build_params(item, global_idx)
            try:
                await session.execute(INSERT_SQL, params)
                await session.flush()
                status_str = params["status"]
                branch_str = params["location"]
                print(f"    ADD: {item['title']} [{status_str}] -> {branch_str}")
                added += 1
            except Exception as exc:
                await session.rollback()
                print(f"    ERROR: {item['title']} - {type(exc).__name__}: {exc}")
                skipped += 1

            global_idx += 1

        counts[category_name] = {"added": added, "skipped": skipped}
        total_added += added
        total_skipped += skipped

    await session.commit()
    counts["_total"] = {"added": total_added, "skipped": total_skipped}
    return counts


# ---------------------------------------------------------------------------
# Part 2: Enrich and distribute existing items
# ---------------------------------------------------------------------------

async def enrich_existing(session: AsyncSession) -> dict:
    """Distribute existing items across branches and add status variety."""
    stats = {}

    # Assign locations to items with NULL location
    result = await session.execute(text("""
        UPDATE catalog_items SET location = CASE
            WHEN id % 4 = 0 THEN 'Main Branch'
            WHEN id % 4 = 1 THEN 'Elmdale Branch'
            WHEN id % 4 = 2 THEN 'Jamie Chick Community Annex'
            ELSE 'Bookmobile'
        END WHERE location IS NULL
    """))
    stats["null_location_fixed"] = result.rowcount
    print(f"\n  Fixed NULL locations: {result.rowcount} items")

    # Spread Main Branch items to other branches
    result = await session.execute(text("""
        UPDATE catalog_items SET location = 'Elmdale Branch'
        WHERE location = 'Main Branch' AND id % 4 = 1
    """))
    stats["moved_downtown"] = result.rowcount
    print(f"  Moved to Elmdale Branch: {result.rowcount} items")

    result = await session.execute(text("""
        UPDATE catalog_items SET location = 'Jamie Chick Community Annex'
        WHERE location = 'Main Branch' AND id % 4 = 2
    """))
    stats["moved_east"] = result.rowcount
    print(f"  Moved to Jamie Chick Community Annex: {result.rowcount} items")

    result = await session.execute(text("""
        UPDATE catalog_items SET location = 'Bookmobile'
        WHERE location = 'Main Branch' AND id % 4 = 3
    """))
    stats["moved_north"] = result.rowcount
    print(f"  Moved to Bookmobile: {result.rowcount} items")

    # Add status variety
    result = await session.execute(text("""
        UPDATE catalog_items SET status = 'in_transit'
        WHERE status = 'available' AND id % 20 = 7
    """))
    stats["set_in_transit"] = result.rowcount
    print(f"  Set in_transit: {result.rowcount} items")

    result = await session.execute(text("""
        UPDATE catalog_items SET status = 'on_order'
        WHERE status = 'available' AND id % 25 = 11
    """))
    stats["set_on_order"] = result.rowcount
    print(f"  Set on_order: {result.rowcount} items")

    result = await session.execute(text("""
        UPDATE catalog_items SET status = 'reference'
        WHERE status = 'available' AND id % 30 = 13
    """))
    stats["set_reference"] = result.rowcount
    print(f"  Set reference: {result.rowcount} items")

    await session.commit()
    return stats


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

async def main():
    print("=" * 60)
    print("LSC Library - Catalog Enrichment Seed")
    print("=" * 60)

    async with async_session() as session:
        # Part 1: Insert new items
        print("\n--- Part 1: Inserting New Catalog Items ---")
        insert_counts = await insert_items(session)

        # Part 2: Enrich existing items
        print("\n--- Part 2: Enriching Existing Items ---")
        enrich_stats = await enrich_existing(session)

        # Final count
        result = await session.execute(text("SELECT COUNT(*) FROM catalog_items"))
        total = result.scalar()

        # Branch distribution
        result = await session.execute(text("""
            SELECT location, COUNT(*) as cnt
            FROM catalog_items
            GROUP BY location
            ORDER BY location
        """))
        branch_counts = result.fetchall()

        # Status distribution
        result = await session.execute(text("""
            SELECT status, COUNT(*) as cnt
            FROM catalog_items
            GROUP BY status
            ORDER BY cnt DESC
        """))
        status_counts = result.fetchall()

        # Type distribution
        result = await session.execute(text("""
            SELECT item_type, COUNT(*) as cnt
            FROM catalog_items
            GROUP BY item_type
            ORDER BY cnt DESC
        """))
        type_counts = result.fetchall()

    # Print summary
    print("\n" + "=" * 60)
    print("SUMMARY")
    print("=" * 60)

    totals = insert_counts.pop("_total", {"added": 0, "skipped": 0})
    print(f"\nNew items added: {totals['added']}")
    print(f"Skipped (already exist): {totals['skipped']}")

    print("\nBy category:")
    for category, counts in insert_counts.items():
        print(f"  {category}: +{counts['added']} added, {counts['skipped']} skipped")

    print("\nEnrichment updates:")
    print(f"  NULL locations fixed: {enrich_stats.get('null_location_fixed', 0)}")
    print(f"  Moved to Downtown: {enrich_stats.get('moved_downtown', 0)}")
    print(f"  Moved to East: {enrich_stats.get('moved_east', 0)}")
    print(f"  Moved to North: {enrich_stats.get('moved_north', 0)}")
    print(f"  Set in_transit: {enrich_stats.get('set_in_transit', 0)}")
    print(f"  Set on_order: {enrich_stats.get('set_on_order', 0)}")
    print(f"  Set reference: {enrich_stats.get('set_reference', 0)}")

    print(f"\nTotal catalog items: {total}")

    print("\nBranch distribution:")
    for row in branch_counts:
        loc = row[0] or "(no location)"
        print(f"  {loc}: {row[1]}")

    print("\nStatus distribution:")
    for row in status_counts:
        print(f"  {row[0]}: {row[1]}")

    print("\nType distribution:")
    for row in type_counts:
        print(f"  {row[0]}: {row[1]}")

    print("\n" + "=" * 60)
    print("Catalog enrichment complete.")
    print("=" * 60)


if __name__ == "__main__":
    asyncio.run(main())
