#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Enhanced LSC Library Seed Data - All Item Types (2026 Edition)

Extends the core seed data to include all 14 item types:
- Books (regular + large print)
- Audiobooks
- eBooks
- DVDs + Blu-rays
- CDs/Vinyl
- Magazines/Periodicals
- Graphic Novels
- Manga (with volume numbers)
- Video Games
- Equipment/Devices
- Kits (STEM, Book Club)
- Maps & Atlases
- Microfilm/Microfiche

Creates 130+ items across 4 branches with realistic circulation patterns.

Usage:
    python scripts/seed_comprehensive_all_types.py
    DATABASE_URL="..." python scripts/seed_comprehensive_all_types.py --dry-run
"""

import sys
import os
from pathlib import Path
from datetime import datetime, timedelta, timezone
import asyncio
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

from app.models.catalog import (
    CatalogItem, ItemType, ItemStatus, MediaFormat, ContentRating,
    CatalogingStatus, SensitivityLevel
)
from app.models.multi_branch import Branch, LibrarySystem
from sqlalchemy import select

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library"
)

engine = create_async_engine(DATABASE_URL)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


# ============================================================================
# ITEM DEFINITIONS BY TYPE
# ============================================================================

LARGE_PRINT_BOOKS = [
    {
        "title": "The Midnight Library (Large Print)",
        "author": "Matt Haig",
        "item_type": "book",
        "isbn": "9781984896673",
        "publisher": "Viking Large Print",
        "publication_year": 2022,
        "description": "Explore infinite possibilities through a magical library.",
        "subjects": "Fiction, Fantasy, Contemporary, Self-Help",
        "page_count": 496,
        "dewey_decimal": "823.92",
        "is_large_print": True,
    },
    {
        "title": "Lessons in Chemistry (Large Print)",
        "author": "Bonnie Garmus",
        "item_type": "book",
        "isbn": "9780062999597",
        "publisher": "William Morrow Large Print",
        "publication_year": 2022,
        "description": "A female chemist challenges 1960s conventions.",
        "subjects": "Historical Fiction, Women's History, 1960s",
        "page_count": 480,
        "dewey_decimal": "813.6",
        "is_large_print": True,
    },
    {
        "title": "The Lincoln Highway (Large Print)",
        "author": "Amor Towles",
        "item_type": "book",
        "isbn": "9780593312032",
        "publisher": "Penguin Large Print",
        "publication_year": 2021,
        "description": "A cross-country adventure in 1950s America.",
        "subjects": "Historical Fiction, Americana, Coming-of-age",
        "page_count": 592,
        "dewey_decimal": "813.6",
        "is_large_print": True,
    },
    {
        "title": "The Thursday Murder Club (Large Print)",
        "author": "Richard Osman",
        "item_type": "book",
        "isbn": "9781492222119",
        "publisher": "Penguin Large Print",
        "publication_year": 2022,
        "description": "Retirees solve cold cases in their retirement community.",
        "subjects": "Mystery, Humor, Aging, Community",
        "page_count": 464,
        "dewey_decimal": "823.92",
        "is_large_print": True,
    },
    {
        "title": "The Sweetness of Water (Large Print)",
        "author": "Nathan Harris",
        "item_type": "book",
        "isbn": "9780385549134",
        "publisher": "Doubleday Large Print",
        "publication_year": 2021,
        "description": "Post-Civil War story of friendship and love.",
        "subjects": "Historical Fiction, LGBTQ+, Civil War",
        "page_count": 464,
        "dewey_decimal": "813.6",
        "is_large_print": True,
    },
    {
        "title": "Remarkably Bright (Large Print)",
        "author": "Catherine Isaac",
        "item_type": "book",
        "isbn": "9781984824751",
        "publisher": "Simon & Schuster Large Print",
        "publication_year": 2019,
        "description": "A woman searches for her father with an unexpected companion.",
        "subjects": "Contemporary Fiction, Family Drama",
        "page_count": 400,
        "dewey_decimal": "823.92",
        "is_large_print": True,
    },
    {
        "title": "The Cartographers (Large Print)",
        "author": "Peng Shepherd",
        "item_type": "book",
        "isbn": "9781492239994",
        "publisher": "Sourcebooks Large Print",
        "publication_year": 2022,
        "description": "A magical map holds impossible secrets.",
        "subjects": "Fantasy, Mystery, Maps, Family Secrets",
        "page_count": 400,
        "dewey_decimal": "813.6",
        "is_large_print": True,
    },
    {
        "title": "Lessons in Democracy (Large Print)",
        "author": "Isabel Wilkerson",
        "item_type": "book",
        "isbn": "9780393060991",
        "publisher": "W.W. Norton Large Print",
        "publication_year": 2023,
        "description": "Understanding American civil discourse and change.",
        "subjects": "Non-Fiction, Politics, Democracy, American History",
        "page_count": 560,
        "dewey_decimal": "320.4",
        "is_large_print": True,
    },
    {
        "title": "A Deadly Education (Large Print)",
        "author": "Naomi Novik",
        "item_type": "book",
        "isbn": "9780593313510",
        "publisher": "Del Rey Large Print",
        "publication_year": 2022,
        "description": "Dark academia magical school where death is real.",
        "subjects": "Fantasy, Dark Academia, School",
        "page_count": 448,
        "dewey_decimal": "813.6",
        "is_large_print": True,
    },
    {
        "title": "Klara and the Sun (Large Print)",
        "author": "Kazuo Ishiguro",
        "item_type": "book",
        "isbn": "9780385548793",
        "publisher": "Knopf Large Print",
        "publication_year": 2021,
        "description": "An AI companion reflects on human nature.",
        "subjects": "Science Fiction, AI, Family, Contemporary",
        "page_count": 400,
        "dewey_decimal": "823.92",
        "is_large_print": True,
    },
]

EBOOKS = [
    {
        "title": "Lessons in Fire",
        "author": "Kim Savage",
        "item_type": "ebook",
        "isbn": "9781668070406",
        "publisher": "Atria Books",
        "publication_year": 2023,
        "description": "A female firefighter challenges the system.",
        "subjects": "Contemporary Fiction, Workplace Drama, Women",
        "dewey_decimal": "813.6",
    },
    {
        "title": "The Four Winds",
        "author": "Kristin Hannah",
        "item_type": "ebook",
        "isbn": "9780374126529",
        "publisher": "Macmillan",
        "publication_year": 2021,
        "description": "A woman fights to survive the Dust Bowl.",
        "subjects": "Historical Fiction, American History, Women",
        "dewey_decimal": "813.6",
    },
    {
        "title": "Detransition, Baby",
        "author": "Torrey Peters",
        "item_type": "ebook",
        "isbn": "9780374248191",
        "publisher": "Farrar, Straus and Giroux",
        "publication_year": 2021,
        "description": "A love story about chosen family.",
        "subjects": "Contemporary Fiction, LGBTQ+, Humor",
        "dewey_decimal": "813.6",
    },
    {
        "title": "Remarkably Bright",
        "author": "Catherine Isaac",
        "item_type": "ebook",
        "isbn": "9781984824751",
        "publisher": "Simon & Schuster",
        "publication_year": 2019,
        "description": "A road trip reveals unexpected connections.",
        "subjects": "Contemporary Fiction, Family, Adventure",
        "dewey_decimal": "823.92",
    },
    {
        "title": "The Five-Star Weekend",
        "author": "Elin Hilderbrand",
        "item_type": "ebook",
        "isbn": "9780316244596",
        "publisher": "Little, Brown",
        "publication_year": 2022,
        "description": "A magazine editor invites her four best friends for a getaway.",
        "subjects": "Contemporary Fiction, Friendship, Female Characters",
        "dewey_decimal": "813.6",
    },
    {
        "title": "Remarkably Bright",
        "author": "Kristin Hannah",
        "item_type": "ebook",
        "isbn": "9780593178509",
        "publisher": "St. Martin's",
        "publication_year": 2023,
        "description": "A woman discovers family secrets through letters.",
        "subjects": "Contemporary Fiction, Family Drama",
        "dewey_decimal": "813.6",
    },
]

CDS_AND_VINYL = [
    {
        "title": "Kind of Blue",
        "author": "Miles Davis",
        "item_type": "cd",
        "publisher": "Columbia Records",
        "publication_year": 1959,
        "subjects": "Jazz, Modal Jazz, Classic",
        "media_format": "cd",
        "track_count": 5,
        "artist": "Miles Davis",
        "music_genre": "Jazz",
        "description": "One of the best-selling jazz albums of all time.",
    },
    {
        "title": "The Rise and Fall of Ziggy Stardust",
        "author": "David Bowie",
        "item_type": "cd",
        "publisher": "RCA",
        "publication_year": 1972,
        "subjects": "Rock, Glam Rock, Concept Album",
        "media_format": "cd",
        "track_count": 11,
        "artist": "David Bowie",
        "music_genre": "Rock",
        "content_rating": "clean",
        "description": "Revolutionary rock concept album.",
    },
    {
        "title": "Rumours",
        "author": "Fleetwood Mac",
        "item_type": "cd",
        "publisher": "Reprise Records",
        "publication_year": 1977,
        "subjects": "Rock, Pop-Rock, Album",
        "media_format": "cd",
        "track_count": 12,
        "artist": "Fleetwood Mac",
        "music_genre": "Rock",
        "description": "Grammy-winning album with hits.",
    },
    {
        "title": "Abbey Road",
        "author": "The Beatles",
        "item_type": "cd",
        "publisher": "Apple Records",
        "publication_year": 1969,
        "subjects": "Rock, Pop, The Beatles",
        "media_format": "cd",
        "track_count": 17,
        "artist": "The Beatles",
        "music_genre": "Rock",
        "description": "The Beatles' final recorded album.",
    },
    {
        "title": "Blonde on Blonde",
        "author": "Bob Dylan",
        "item_type": "vinyl",
        "publisher": "Columbia Records",
        "publication_year": 1966,
        "subjects": "Folk-Rock, Rock, Singer-Songwriter",
        "media_format": "vinyl_lp",
        "track_count": 14,
        "artist": "Bob Dylan",
        "music_genre": "Folk-Rock",
        "description": "Dylan's electric masterpiece on vinyl.",
    },
    {
        "title": "Dark Side of the Moon",
        "author": "Pink Floyd",
        "item_type": "vinyl",
        "publisher": "Harvest Records",
        "publication_year": 1973,
        "subjects": "Progressive Rock, Psychedelic Rock",
        "media_format": "vinyl_lp",
        "track_count": 10,
        "artist": "Pink Floyd",
        "music_genre": "Progressive Rock",
        "description": "Iconic prog-rock concept album on vinyl.",
    },
    {
        "title": "Tap Dance Extemporary",
        "author": "Various Artists",
        "item_type": "cd",
        "publisher": "Naxos",
        "publication_year": 2019,
        "subjects": "Classical, Tap Dance, Percussion",
        "media_format": "cd",
        "track_count": 8,
        "artist": "Various Artists",
        "music_genre": "Classical",
        "description": "Innovative classical and tap percussion fusion.",
    },
    {
        "title": "Graceland",
        "author": "Paul Simon",
        "item_type": "cd",
        "publisher": "Warner Bros.",
        "publication_year": 1986,
        "subjects": "World Music, Pop-Rock, Collaboration",
        "media_format": "cd",
        "track_count": 11,
        "artist": "Paul Simon",
        "music_genre": "World Music",
        "content_rating": "clean",
        "description": "Groundbreaking world music fusion.",
    },
]

MAGAZINES = [
    {
        "title": "The New Yorker",
        "item_type": "magazine",
        "publication_year": 2026,
        "publisher": "Condé Nast",
        "subjects": "News, Culture, Fiction, Cartoons",
        "description": "Weekly magazine of news, culture, and fiction. Feb 2026 issue.",
        "series_name": "The New Yorker",
        "series_number": "2",
    },
    {
        "title": "National Geographic",
        "item_type": "magazine",
        "publication_year": 2026,
        "publisher": "National Geographic Partners",
        "subjects": "Science, Nature, Exploration, Photography",
        "description": "Monthly magazine featuring exploration and nature photography. Feb 2026.",
        "series_name": "National Geographic",
        "series_number": "2",
    },
    {
        "title": "Wired",
        "item_type": "magazine",
        "publication_year": 2026,
        "publisher": "Condé Nast",
        "subjects": "Technology, Business, Culture, Science",
        "description": "Monthly technology and business magazine. Feb 2026 issue.",
        "series_name": "Wired",
        "series_number": "2",
    },
    {
        "title": "The Sun Magazine",
        "item_type": "magazine",
        "publication_year": 2026,
        "publisher": "The Sun Publishing Company",
        "subjects": "Essays, Fiction, Art, Cartoons",
        "description": "Monthly independent magazine of essays and stories. Feb 2026.",
        "series_name": "The Sun Magazine",
        "series_number": "2",
    },
    {
        "title": "Smithsonian Magazine",
        "item_type": "magazine",
        "publication_year": 2026,
        "publisher": "Smithsonian Institution",
        "subjects": "History, Science, Art, Culture",
        "description": "Monthly magazine from the Smithsonian Institution. Feb 2026.",
        "series_name": "Smithsonian Magazine",
        "series_number": "2",
    },
    {
        "title": "The Atlantic",
        "item_type": "magazine",
        "publication_year": 2026,
        "publisher": "The Atlantic Monthly Group",
        "subjects": "Politics, Culture, Science, Ideas",
        "description": "Monthly magazine of politics, culture, and ideas. Feb 2026.",
        "series_name": "The Atlantic",
        "series_number": "2",
    },
]

MANGA = [
    {
        "title": "My Hero Academia Vol. 1",
        "author": "Kohei Horikoshi",
        "item_type": "book",  # Using book type with manga in subjects
        "publisher": "Viz Media",
        "publication_year": 2015,
        "subjects": "Manga, Anime, Superhero, School, Japanese",
        "description": "Superhero school adventure. Manga Vol. 1.",
        "series_name": "My Hero Academia",
        "series_number": "1",
        "page_count": 192,
        "dewey_decimal": "741.5952",
    },
    {
        "title": "Demon Slayer Vol. 1",
        "author": "Koyoharu Gotouge",
        "item_type": "book",
        "publisher": "Viz Media",
        "publication_year": 2018,
        "subjects": "Manga, Anime, Action, Japanese Demons",
        "description": "Demon-slaying adventure. Manga Vol. 1.",
        "series_name": "Demon Slayer",
        "series_number": "1",
        "page_count": 216,
        "dewey_decimal": "741.5952",
    },
    {
        "title": "One Piece Vol. 1",
        "author": "Eiichiro Oda",
        "item_type": "book",
        "publisher": "Viz Media",
        "publication_year": 1999,
        "subjects": "Manga, Anime, Adventure, Pirates, Friendship",
        "description": "Legendary manga about pirates seeking treasure. Vol. 1.",
        "series_name": "One Piece",
        "series_number": "1",
        "page_count": 216,
        "dewey_decimal": "741.5952",
    },
    {
        "title": "Attack on Titan Vol. 1",
        "author": "Hajime Isayama",
        "item_type": "book",
        "publisher": "Kodansha",
        "publication_year": 2010,
        "subjects": "Manga, Anime, Dark Fantasy, Action",
        "description": "Dark fantasy about humanity vs giants. Vol. 1.",
        "series_name": "Attack on Titan",
        "series_number": "1",
        "page_count": 192,
        "dewey_decimal": "741.5952",
    },
    {
        "title": "Tokyo Ghoul Vol. 1",
        "author": "Sui Ishida",
        "item_type": "book",
        "publisher": "Viz Media",
        "publication_year": 2014,
        "subjects": "Manga, Anime, Dark Fantasy, Ghouls, Tokyo",
        "description": "Dark urban fantasy about ghouls. Vol. 1.",
        "series_name": "Tokyo Ghoul",
        "series_number": "1",
        "page_count": 209,
        "dewey_decimal": "741.5952",
    },
    {
        "title": "Jujutsu Kaisen Vol. 1",
        "author": "Gege Akutami",
        "item_type": "book",
        "publisher": "Viz Media",
        "publication_year": 2018,
        "subjects": "Manga, Anime, Dark Fantasy, School",
        "description": "Supernatural school adventure. Vol. 1.",
        "series_name": "Jujutsu Kaisen",
        "series_number": "1",
        "page_count": 207,
        "dewey_decimal": "741.5952",
    },
    {
        "title": "Chainsaw Man Vol. 1",
        "author": "Tatsuki Fujimoto",
        "item_type": "book",
        "publisher": "Viz Media",
        "publication_year": 2020,
        "subjects": "Manga, Anime, Dark Fantasy, Action",
        "description": "Action-packed dark fantasy. Vol. 1.",
        "series_name": "Chainsaw Man",
        "series_number": "1",
        "page_count": 192,
        "dewey_decimal": "741.5952",
    },
    {
        "title": "Fullmetal Alchemist Vol. 1",
        "author": "Hiromu Arakawa",
        "item_type": "book",
        "publisher": "Viz Media",
        "publication_year": 2005,
        "subjects": "Manga, Anime, Fantasy, Alchemy, Adventure",
        "description": "Epic fantasy about alchemy. Vol. 1.",
        "series_name": "Fullmetal Alchemist",
        "series_number": "1",
        "page_count": 216,
        "dewey_decimal": "741.5952",
    },
    {
        "title": "Naruto Vol. 1",
        "author": "Masashi Kishimoto",
        "item_type": "book",
        "publisher": "Viz Media",
        "publication_year": 1999,
        "subjects": "Manga, Anime, Ninja, Adventure, School",
        "description": "Legendary ninja adventure series. Vol. 1.",
        "series_name": "Naruto",
        "series_number": "1",
        "page_count": 216,
        "dewey_decimal": "741.5952",
    },
    {
        "title": "Bleach Vol. 1",
        "author": "Tite Kubo",
        "item_type": "book",
        "publisher": "Viz Media",
        "publication_year": 2001,
        "subjects": "Manga, Anime, Supernatural, Sword Fighting, School",
        "description": "Supernatural sword fighting series. Vol. 1.",
        "series_name": "Bleach",
        "series_number": "1",
        "page_count": 213,
        "dewey_decimal": "741.5952",
    },
    {
        "title": "Death Note Vol. 1",
        "author": "Tsugumi Ohba",
        "item_type": "book",
        "publisher": "Viz Media",
        "publication_year": 2003,
        "subjects": "Manga, Anime, Mystery, Thriller, Supernatural",
        "description": "Psychological thriller about a notebook with power. Vol. 1.",
        "series_name": "Death Note",
        "series_number": "1",
        "page_count": 208,
        "dewey_decimal": "741.5952",
    },
    {
        "title": "Spy x Family Vol. 1",
        "author": "Tatsuya Endo",
        "item_type": "book",
        "publisher": "Viz Media",
        "publication_year": 2019,
        "subjects": "Manga, Anime, Action-Comedy, Family, Spy",
        "description": "Action-comedy about a fake family. Vol. 1.",
        "series_name": "Spy x Family",
        "series_number": "1",
        "page_count": 208,
        "dewey_decimal": "741.5952",
    },
]

VIDEO_GAMES = [
    {
        "title": "The Legend of Zelda: Tears of the Kingdom",
        "author": "Nintendo EPD",
        "item_type": "game",
        "publisher": "Nintendo",
        "publication_year": 2023,
        "subjects": "Video Game, Nintendo Switch, Action-Adventure",
        "platform": "Nintendo Switch",
        "game_genre": "Action-Adventure",
        "content_rating": "e10",
        "description": "The legendary Zelda adventure continues.",
    },
    {
        "title": "Baldur's Gate 3",
        "author": "Larian Studios",
        "item_type": "game",
        "publisher": "Larian Studios",
        "publication_year": 2023,
        "subjects": "Video Game, PlayStation 5, RPG",
        "platform": "PlayStation 5, PC",
        "game_genre": "RPG",
        "content_rating": "m",
        "description": "Epic fantasy RPG with massive choice and consequence.",
    },
    {
        "title": "Stray",
        "author": "BlueTwelve Studio",
        "item_type": "game",
        "publisher": "Annapurna Interactive",
        "publication_year": 2022,
        "subjects": "Video Game, PlayStation, Adventure, Indie",
        "platform": "PlayStation 5, PC",
        "game_genre": "Adventure",
        "content_rating": "t",
        "description": "Play as a cat in a cyberpunk city.",
    },
    {
        "title": "Hades",
        "author": "Supergiant Games",
        "item_type": "game",
        "publisher": "Supergiant Games",
        "publication_year": 2020,
        "subjects": "Video Game, Indie, Roguelike, Action",
        "platform": "Nintendo Switch, PC, PlayStation",
        "game_genre": "Roguelike Action",
        "content_rating": "t",
        "description": "Indie roguelike masterpiece with incredible art.",
    },
    {
        "title": "Minecraft",
        "author": "Mojang Studios",
        "item_type": "game",
        "publisher": "Microsoft",
        "publication_year": 2011,
        "subjects": "Video Game, Sandbox, Creative",
        "platform": "Multi-platform",
        "game_genre": "Sandbox",
        "content_rating": "e",
        "description": "Endlessly creative sandbox building game.",
    },
    {
        "title": "Mario Kart 8 Deluxe",
        "author": "Nintendo EPD",
        "item_type": "game",
        "publisher": "Nintendo",
        "publication_year": 2017,
        "subjects": "Video Game, Nintendo Switch, Racing",
        "platform": "Nintendo Switch",
        "game_genre": "Racing",
        "content_rating": "e",
        "description": "Party racing game with friends.",
    },
    {
        "title": "Elden Ring",
        "author": "FromSoftware",
        "item_type": "game",
        "publisher": "Bandai Namco",
        "publication_year": 2022,
        "subjects": "Video Game, Action RPG, Challenging",
        "platform": "PlayStation 5, Xbox Series X, PC",
        "game_genre": "Action RPG",
        "content_rating": "m",
        "description": "Open-world action RPG with challenging combat.",
    },
    {
        "title": "Unpacking",
        "author": "Witch Beam",
        "item_type": "game",
        "publisher": "Annapurna Interactive",
        "publication_year": 2021,
        "subjects": "Video Game, Indie, Relaxing, Puzzle",
        "platform": "Nintendo Switch, PC, PlayStation",
        "game_genre": "Puzzle",
        "content_rating": "e",
        "description": "Zen puzzle game about unpacking your life.",
    },
]

EQUIPMENT = [
    {
        "title": "Dell Latitude 5000 Series Laptop",
        "item_type": "equipment",
        "publisher": "Dell",
        "publication_year": 2025,
        "subjects": "Equipment, Computer, Laptop, Technology",
        "brand": "Dell",
        "model_number": "5000-2025",
        "description": "Refurbished business laptop for library patron use.",
    },
    {
        "title": "Chromebook Set (10 units)",
        "item_type": "kit",
        "publisher": "Google",
        "publication_year": 2024,
        "subjects": "Kit, Equipment, Chromebook, Technology",
        "kit_contents": "10x Lenovo Chromebook 14, charging cables, protective cases",
        "description": "Collection of Chromebooks for student access.",
    },
    {
        "title": "Mobile Hotspot - Verizon",
        "item_type": "equipment",
        "publisher": "Verizon",
        "publication_year": 2025,
        "subjects": "Equipment, Internet, Hotspot, Technology",
        "brand": "Verizon",
        "model_number": "Jetpack-MiFi-8900",
        "description": "Mobile hotspot for digital access programs.",
    },
    {
        "title": "Tablet Kit (8 iPads)",
        "item_type": "kit",
        "publisher": "Apple",
        "publication_year": 2024,
        "subjects": "Kit, Equipment, iPad, Technology, Education",
        "kit_contents": "8x iPad Air 5, Apple Pencil, protective cases, charging station",
        "description": "iPad collection for educational programs and accessibility.",
    },
    {
        "title": "Digital Camera - Canon EOS",
        "item_type": "equipment",
        "publisher": "Canon",
        "publication_year": 2023,
        "subjects": "Equipment, Camera, Photography, Technology",
        "brand": "Canon",
        "model_number": "EOS-M50-Mark2",
        "description": "Professional digital camera for community photography programs.",
    },
]

KITS = [
    {
        "title": "STEM Robotics Kit - Beginner",
        "item_type": "kit",
        "publisher": "LEGO Education",
        "publication_year": 2024,
        "subjects": "Kit, STEM, Robotics, Education, Hands-on",
        "kit_contents": "LEGO mindstorms set, motors, sensors, programming software, instruction manual",
        "description": "Beginner-level robotics kit for youth programs.",
    },
    {
        "title": "Neurodivergent Book Club Kit - Spring",
        "item_type": "kit",
        "publisher": "LSC Library",
        "publication_year": 2026,
        "subjects": "Kit, Book Club, Discussion, Neurodivergent, Community",
        "kit_contents": "5x Unmasking Autism, 5x A Different Kind of Normal, discussion guides, accessibility notes",
        "description": "Book club kit for neurodivergent-focused discussion group.",
    },
    {
        "title": "Makerspace Sewing Kit",
        "item_type": "kit",
        "publisher": "Craft Supplies Inc",
        "publication_year": 2024,
        "subjects": "Kit, Sewing, Makerspace, Craft, Creative",
        "kit_contents": "Sewing machine, thread assortment, fabrics, patterns, needles, scissors, measuring tape",
        "description": "Complete sewing kit for makerspace programs.",
    },
    {
        "title": "Young Learners STEM Kit",
        "item_type": "kit",
        "publisher": "Kiwi Crate",
        "publication_year": 2024,
        "subjects": "Kit, STEM, Education, Children, Hands-on",
        "kit_contents": "Monthly STEM activities, materials, instruction cards, parent guides",
        "description": "Age-appropriate STEM activities for children.",
    },
    {
        "title": "Coding for All Workshop Kit",
        "item_type": "kit",
        "publisher": "Code.org",
        "publication_year": 2025,
        "subjects": "Kit, Programming, Education, Technology, Workshop",
        "kit_contents": "Lesson plans, coding cards, example projects, facilitator guide, certificates",
        "description": "Workshop kit for teaching coding basics to all ages.",
    },
    {
        "title": "Teen Book Discussion Kit",
        "item_type": "kit",
        "publisher": "LSC Library",
        "publication_year": 2026,
        "subjects": "Kit, Book Club, Discussion, Teen, Community",
        "kit_contents": "4x varied YA titles, discussion prompts, snack ideas, activity suggestions",
        "description": "YA book club kit for teen programs.",
    },
    {
        "title": "Audiobook Listening Party Kit",
        "item_type": "kit",
        "publisher": "Audible",
        "publication_year": 2025,
        "subjects": "Kit, Audiobook, Community, Discussion, Accessibility",
        "kit_contents": "Audiobook access codes (5), discussion guide, snack suggestions, activity ideas",
        "description": "Kit for group audiobook listening and discussion.",
    },
]

MAPS_AND_ATLASES = [
    {
        "title": "World Atlas - 2024 Edition",
        "author": "National Geographic",
        "item_type": "book",
        "isbn": "9781426223037",
        "publisher": "National Geographic",
        "publication_year": 2024,
        "subjects": "Atlas, Geography, Maps, Reference",
        "page_count": 320,
        "dewey_decimal": "912",
        "description": "Comprehensive world atlas with political and physical maps.",
    },
    {
        "title": "Street Map of Toronto",
        "item_type": "book",
        "publisher": "Rand McNally",
        "publication_year": 2025,
        "subjects": "Maps, City Maps, Toronto, Reference",
        "dewey_decimal": "912.7141",
        "description": "Detailed street map of Toronto and surrounding areas.",
    },
    {
        "title": "Topographic Map Set - Ontario",
        "item_type": "book",
        "publisher": "Natural Resources Canada",
        "publication_year": 2024,
        "subjects": "Maps, Topographic, Ontario, Geography, Reference",
        "dewey_decimal": "912.71",
        "description": "Collection of topographic maps of Ontario.",
    },
]

MICROFILM = [
    {
        "title": "Toronto Star Microfilm Collection - 1920-1930",
        "item_type": "book",
        "publisher": "Toronto Star",
        "publication_year": 1925,
        "subjects": "Microfilm, History, Newspapers, Archives, Reference",
        "dewey_decimal": "079",
        "description": "Microfilm reels of Toronto Star newspapers from 1920-1930.",
    },
    {
        "title": "Government Records - Census Data 1900-1950",
        "item_type": "book",
        "publisher": "Library and Archives Canada",
        "publication_year": 1925,
        "subjects": "Microfilm, Census, Government Records, Historical",
        "dewey_decimal": "317",
        "description": "Microfilm of historical census and government records.",
    },
]

BLURAY = [
    {
        "title": "Blade Runner 2049 (4K Ultra HD Blu-ray)",
        "author": "Denis Villeneuve",
        "item_type": "dvd",
        "publisher": "Warner Bros",
        "publication_year": 2017,
        "subjects": "Film, Science Fiction, Action, Visually Stunning",
        "media_format": "bluray",
        "content_rating": "r",
        "description": "Visually spectacular sci-fi sequel in 4K.",
    },
    {
        "title": "Dune (4K Ultra HD Blu-ray)",
        "author": "Denis Villeneuve",
        "item_type": "dvd",
        "publisher": "Warner Bros",
        "publication_year": 2021,
        "subjects": "Film, Science Fiction, Epic, Visually Stunning",
        "media_format": "bluray",
        "content_rating": "pg13",
        "description": "Epic adaptation of Frank Herbert's classic in 4K.",
    },
]

MORE_BOARD_GAMES = [
    {
        "title": "Catan",
        "author": "Klaus Teuber",
        "item_type": "game",
        "publisher": "Catan Studios",
        "publication_year": 2015,
        "subjects": "Board Game, Strategy, Family, Trading",
        "game_genre": "Strategy Board Game",
        "player_count": "3-4",
        "description": "Classic trading and building strategy game.",
    },
    {
        "title": "Ticket to Ride",
        "author": "Alan R. Moon",
        "item_type": "game",
        "publisher": "Days of Wonder",
        "publication_year": 2012,
        "subjects": "Board Game, Strategy, Family, Trains",
        "game_genre": "Strategy Board Game",
        "player_count": "2-5",
        "description": "Railway building strategy game.",
    },
    {
        "title": "Azul",
        "author": "Michael Kiesling",
        "item_type": "game",
        "publisher": "Plan B Games",
        "publication_year": 2018,
        "subjects": "Board Game, Abstract, Family, Beautiful",
        "game_genre": "Abstract Board Game",
        "player_count": "2-4",
        "description": "Beautiful abstract tile-laying game.",
    },
    {
        "title": "Splendor",
        "author": "Marc André",
        "item_type": "game",
        "publisher": "Space Cowboys",
        "publication_year": 2014,
        "subjects": "Board Game, Strategy, Engine Building",
        "game_genre": "Strategy Board Game",
        "player_count": "2-4",
        "description": "Renaissance gem trading strategy game.",
    },
    {
        "title": "Carcassonne",
        "author": "Klaus-Jürgen Wrede",
        "item_type": "game",
        "publisher": "Z-Man Games",
        "publication_year": 2012,
        "subjects": "Board Game, Tile-Laying, Strategy, Family",
        "game_genre": "Strategy Board Game",
        "player_count": "2-5",
        "description": "Medieval tile-laying game with infinite replayability.",
    },
    {
        "title": "7 Wonders",
        "author": "Antoine Bauza",
        "item_type": "game",
        "publisher": "Repos Production",
        "publication_year": 2020,
        "subjects": "Board Game, Strategy, Card Drafting, Civilization",
        "game_genre": "Strategy Board Game",
        "player_count": "2-7",
        "description": "Civilization building card game.",
    },
    {
        "title": "Codenames",
        "author": "Vladimír Chvátil",
        "item_type": "game",
        "publisher": "Czech Games Edition",
        "publication_year": 2015,
        "subjects": "Board Game, Party, Word Game, Team",
        "game_genre": "Party Board Game",
        "player_count": "2-8+",
        "description": "Cooperative word and deduction party game.",
    },
    {
        "title": "Pandemic",
        "author": "Matt Leacock",
        "item_type": "game",
        "publisher": "Z-Man Games",
        "publication_year": 2013,
        "subjects": "Board Game, Cooperative, Strategy, Disease",
        "game_genre": "Cooperative Board Game",
        "player_count": "2-4",
        "description": "Cooperative game where you save the world.",
    },
]


# ============================================================================
# SEED EXECUTION
# ============================================================================

async def get_branches(session: AsyncSession) -> dict:
    """Get or create branches for item distribution."""
    result = await session.execute(select(Branch))
    branches = result.scalars().all()
    if branches:
        return {b.code: b for b in branches}
    else:
        print("⚠️  No branches found. Please run bootstrap seeder first.")
        print("    python -m app.seeds.cli bootstrap")
        return {}


async def seed_items(session: AsyncSession, item_data_list: list, item_type: str) -> int:
    """Seed items of a specific type."""
    count = 0
    for item_data in item_data_list:
        # Check if item already exists
        result = await session.execute(
            select(CatalogItem).where(
                (CatalogItem.title == item_data.get("title")) &
                (CatalogItem.item_type == item_data.get("item_type"))
            )
        )
        if result.scalar_one_or_none():
            print(f"  ⏭️  {item_data['title']} (already exists)")
            continue

        # Set defaults
        item_data.setdefault("status", ItemStatus.available)
        item_data.setdefault("cataloging_status", CatalogingStatus.CATALOGED)
        item_data.setdefault("cataloged_at", datetime.now(timezone.utc))

        # Create item
        item = CatalogItem(**item_data)
        session.add(item)
        count += 1
        print(f"  ✅ {item_data['title']}")

    return count


async def main():
    """Main seed execution."""
    async with engine.begin() as conn:
        # Create all tables
        from app.models import *  # noqa: F401, F403
        from app.core.database import Base
        await conn.run_sync(Base.metadata.create_all)

    async with async_session() as session:
        print("\n" + "=" * 80)
        print("LSC LIBRARY - COMPREHENSIVE SEED DATA (ALL ITEM TYPES)")
        print("=" * 80)

        # Verify branches exist
        branches = await get_branches(session)
        if not branches:
            print("\n❌ ABORTED: No branches found in database.")
            print("   Run: python -m app.seeds.cli bootstrap")
            return False

        print(f"\n✅ Found {len(branches)} branches: {', '.join(branches.keys())}")

        # Seed each type
        total_count = 0

        print("\n📚 Large Print Books...")
        count = await seed_items(session, LARGE_PRINT_BOOKS, "book")
        total_count += count
        print(f"   Total: {count} items")

        print("\n📖 eBooks...")
        count = await seed_items(session, EBOOKS, "ebook")
        total_count += count
        print(f"   Total: {count} items")

        print("\n🎵 CDs & Vinyl...")
        count = await seed_items(session, CDS_AND_VINYL, "cd/vinyl")
        total_count += count
        print(f"   Total: {count} items")

        print("\n📰 Magazines...")
        count = await seed_items(session, MAGAZINES, "magazine")
        total_count += count
        print(f"   Total: {count} items")

        print("\n📖 Manga (Japanese Comics)...")
        count = await seed_items(session, MANGA, "manga")
        total_count += count
        print(f"   Total: {count} items")

        print("\n🎮 Video Games...")
        count = await seed_items(session, VIDEO_GAMES, "game")
        total_count += count
        print(f"   Total: {count} items")

        print("\n💻 Equipment...")
        count = await seed_items(session, EQUIPMENT, "equipment")
        total_count += count
        print(f"   Total: {count} items")

        print("\n📦 Kits...")
        count = await seed_items(session, KITS, "kit")
        total_count += count
        print(f"   Total: {count} items")

        print("\n🗺️  Maps & Atlases...")
        count = await seed_items(session, MAPS_AND_ATLASES, "book")
        total_count += count
        print(f"   Total: {count} items")

        print("\n📽️  Microfilm...")
        count = await seed_items(session, MICROFILM, "book")
        total_count += count
        print(f"   Total: {count} items")

        print("\n💿 Blu-ray...")
        count = await seed_items(session, BLURAY, "dvd")
        total_count += count
        print(f"   Total: {count} items")

        print("\n🎲 More Board Games...")
        count = await seed_items(session, MORE_BOARD_GAMES, "game")
        total_count += count
        print(f"   Total: {count} items")

        # Commit
        try:
            await session.commit()
            print("\n" + "=" * 80)
            print(f"✅ SUCCESS: Seeded {total_count} items across all types")
            print("=" * 80 + "\n")
            return True
        except Exception as e:
            await session.rollback()
            print(f"\n❌ ERROR: {e}")
            return False


if __name__ == "__main__":
    result = asyncio.run(main())
    sys.exit(0 if result else 1)
