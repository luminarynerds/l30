#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Seed demo genealogy training courses."""
import asyncio
import json
from datetime import datetime
from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker

from app.core.config import get_settings
from app.models.genealogy import GenealogyTrainingCourse

settings = get_settings()


# Create engine
async_engine = create_async_engine(settings.database_url)
async_session_maker = async_sessionmaker(async_engine, class_=AsyncSession, expire_on_commit=False)

DEMO_COURSES = [
    {
        "title": "Getting Started with Genealogy",
        "description": "Learn the basics of family history research. Perfect for beginners, this course covers fundamental research techniques, where to find records, and how to organize your family tree.",
        "difficulty_level": "beginner",
        "duration_minutes": 60,
        "next_session_day": "Saturday",
        "next_session_time": "10:00 AM",
        "location": "Community Room A",
        "modules": json.dumps([
            {
                "title": "Introduction to Genealogy",
                "duration": "15 minutes",
                "description": "What is genealogy and why family history matters",
                "key_topics": ["Family history", "Records basics", "Getting started"]
            },
            {
                "title": "Building Your Family Tree",
                "duration": "20 minutes",
                "description": "Structuring information about your ancestors",
                "key_topics": ["Pedigree charts", "Family group sheets", "Direct line vs siblings"]
            },
            {
                "title": "Finding Sources",
                "duration": "25 minutes",
                "description": "Where and how to find genealogical records",
                "key_topics": ["Birth records", "Marriage records", "Death records", "Censuses"]
            }
        ]),
        "prerequisites": "None - beginners welcome!",
        "is_active": True,
        "is_virtual": False,
        "max_enrollment": 20
    },
    {
        "title": "Reading Census Records",
        "description": "Census records are goldmines for genealogists. Learn how to read, interpret, and extract valuable information from U.S. Census records across different decades.",
        "difficulty_level": "beginner",
        "duration_minutes": 45,
        "next_session_day": "Wednesday",
        "next_session_time": "2:00 PM",
        "location": "Conference Room B",
        "modules": json.dumps([
            {
                "title": "What Information is in Censuses",
                "duration": "15 minutes",
                "description": "Overview of census data from 1790-2020",
                "key_topics": ["Names", "Ages", "Occupations", "Birthplaces"]
            },
            {
                "title": "Finding Your Ancestors",
                "duration": "20 minutes",
                "description": "Locating ancestors in census records",
                "key_topics": ["Search strategies", "Name variations", "Migration patterns"]
            },
            {
                "title": "Understanding Census Abbreviations",
                "duration": "10 minutes",
                "description": "Decoding abbreviations and handwriting",
                "key_topics": ["Common abbreviations", "Readable records", "Handwriting tips"]
            }
        ]),
        "prerequisites": "Recommended: Getting Started with Genealogy",
        "is_active": True,
        "is_virtual": False,
        "max_enrollment": 18
    },
    {
        "title": "Vital Records & Vital Statistics",
        "description": "Master the use of birth, marriage, and death records. These vital records are essential for establishing direct lineage and building an accurate family tree.",
        "difficulty_level": "beginner",
        "duration_minutes": 50,
        "next_session_day": "Thursday",
        "next_session_time": "6:00 PM",
        "location": "Virtual (Zoom)",
        "modules": json.dumps([
            {
                "title": "Birth Records",
                "duration": "15 minutes",
                "description": "Finding and using birth records",
                "key_topics": ["Birth certificates", "Where to find them", "What they tell us"]
            },
            {
                "title": "Marriage Records",
                "duration": "17 minutes",
                "description": "Marriage documents and records",
                "key_topics": ["Marriage licenses", "Marriage certificates", "Church records"]
            },
            {
                "title": "Death Records",
                "duration": "18 minutes",
                "description": "Death certificates and obituaries",
                "key_topics": ["Death certificates", "Obituaries", "Cemetery records"]
            }
        ]),
        "prerequisites": "None",
        "is_active": True,
        "is_virtual": True,
        "max_enrollment": 30
    },
    {
        "title": "Immigration Records and Ellis Island",
        "description": "Trace your immigrant ancestors. Learn how to find immigration records, passenger lists, and naturalization papers to discover your family's journey to America.",
        "difficulty_level": "intermediate",
        "duration_minutes": 75,
        "next_session_day": "Monday",
        "next_session_time": "1:00 PM",
        "location": "Research Room",
        "modules": json.dumps([
            {
                "title": "Understanding Immigration Records",
                "duration": "20 minutes",
                "description": "Types of immigration documents and what they contain",
                "key_topics": ["Passenger lists", "Naturalization papers", "Ship records"]
            },
            {
                "title": "Searching Passenger Lists",
                "duration": "25 minutes",
                "description": "How to find and search Ellis Island and port records",
                "key_topics": ["Name spelling variations", "Ship information", "Arrival dates"]
            },
            {
                "title": "Naturalization and Citizenship",
                "duration": "30 minutes",
                "description": "Naturalization process and records",
                "key_topics": ["Declaration of intention", "Final naturalization", "Citizenship papers"]
            }
        ]),
        "prerequisites": "Recommended: Getting Started with Genealogy",
        "is_active": True,
        "is_virtual": False,
        "max_enrollment": 15
    },
    {
        "title": "DNA Testing and Genealogy",
        "description": "Understand DNA testing and how to use genetic results with genealogy research. Learn about DNA types, testing companies, and interpreting results.",
        "difficulty_level": "intermediate",
        "duration_minutes": 60,
        "next_session_day": "Saturday",
        "next_session_time": "1:00 PM",
        "location": "Virtual (Zoom)",
        "modules": json.dumps([
            {
                "title": "DNA Basics for Genealogy",
                "duration": "20 minutes",
                "description": "Understanding DNA types and inheritance",
                "key_topics": ["Autosomal DNA", "mtDNA", "Y-DNA", "How DNA works"]
            },
            {
                "title": "DNA Testing Companies",
                "duration": "15 minutes",
                "description": "Overview of major DNA testing services",
                "key_topics": ["Ancestry.com", "23andMe", "FamilyTreeDNA", "MyHeritage"]
            },
            {
                "title": "Interpreting Your Results",
                "duration": "25 minutes",
                "description": "Making sense of matches and connections",
                "key_topics": ["DNA matches", "Segment comparisons", "Ethnicity estimates"]
            }
        ]),
        "prerequisites": "Recommended: Getting Started with Genealogy",
        "is_active": True,
        "is_virtual": True,
        "max_enrollment": 25
    },
    {
        "title": "Advanced Research Techniques",
        "description": "For experienced researchers looking to break through research brick walls. Learn advanced strategies, working with historical context, and proving relationships.",
        "difficulty_level": "advanced",
        "duration_minutes": 90,
        "next_session_day": "Friday",
        "next_session_time": "7:00 PM",
        "location": "Research Room",
        "modules": json.dumps([
            {
                "title": "Proof Standards and Evidence",
                "duration": "30 minutes",
                "description": "How to evaluate and present genealogical evidence",
                "key_topics": ["FAN principle", "Evidence evaluation", "Proof statements"]
            },
            {
                "title": "Working with Historical Context",
                "duration": "30 minutes",
                "description": "Using history to understand and find ancestors",
                "key_topics": ["Historical events", "Migration patterns", "Economic impacts"]
            },
            {
                "title": "Breaking Through Brick Walls",
                "duration": "30 minutes",
                "description": "Strategies for difficult research problems",
                "key_topics": ["Alternative records", "Collateral lines", "Geographic exploration"]
            }
        ]),
        "prerequisites": "Recommended: At least 2 beginner courses",
        "is_active": True,
        "is_virtual": False,
        "max_enrollment": 12
    },
    {
        "title": "Local Resources and Using the Library",
        "description": "Learn about our genealogy collection and how to use library resources for your research. Includes accessing databases, microfilm, and local history records.",
        "difficulty_level": "beginner",
        "duration_minutes": 40,
        "next_session_day": "Tuesday",
        "next_session_time": "10:00 AM",
        "location": "Local History Room",
        "modules": json.dumps([
            {
                "title": "Library Collection Overview",
                "duration": "15 minutes",
                "description": "What genealogy resources are available",
                "key_topics": ["Books", "Databases", "Microfilm", "Maps"]
            },
            {
                "title": "Using Online Databases",
                "duration": "15 minutes",
                "description": "Accessing genealogy databases through the library",
                "key_topics": ["Database navigation", "Advanced searching", "Printing results"]
            },
            {
                "title": "Local History Materials",
                "duration": "10 minutes",
                "description": "County records and local information",
                "key_topics": ["Local histories", "Town records", "School records"]
            }
        ]),
        "prerequisites": "None",
        "is_active": True,
        "is_virtual": False,
        "max_enrollment": 20
    }
]


def _normalize_modules(raw_modules: str, max_len: int = 500) -> str:
    """Return a compact JSON string that fits the DB modules column."""
    if not raw_modules:
        return "[]"

    if len(raw_modules) <= max_len:
        return raw_modules

    try:
        parsed = json.loads(raw_modules)
    except Exception:
        return raw_modules[:max_len]

    compact = []
    for module in parsed if isinstance(parsed, list) else []:
        if isinstance(module, dict):
            compact.append({
                "title": module.get("title", "Module"),
                "duration": module.get("duration", ""),
            })

    encoded = json.dumps(compact, separators=(",", ":"))
    if len(encoded) <= max_len:
        return encoded

    while compact and len(encoded) > max_len:
        compact.pop()
        encoded = json.dumps(compact, separators=(",", ":"))

    return encoded if len(encoded) <= max_len else encoded[:max_len]


async def seed_courses():
    """Seed genealogy training courses."""
    async with async_session_maker() as session:
        # Check if courses already exist
        result = await session.execute(select(GenealogyTrainingCourse))
        existing = result.scalars().all()

        if existing:
            print(f"ℹ Found {len(existing)} existing courses. Skipping seed...")
            return

        # Insert demo courses
        courses_to_add = []
        for course_data in DEMO_COURSES:
            payload = dict(course_data)
            payload["modules"] = _normalize_modules(payload.get("modules", "[]"))
            course = GenealogyTrainingCourse(**payload)
            courses_to_add.append(course)

        session.add_all(courses_to_add)
        await session.commit()

        print(f"✓ Successfully seeded {len(courses_to_add)} genealogy training courses")


if __name__ == "__main__":
    try:
        asyncio.run(seed_courses())
        print("\n✓ Course seeding completed")
    except Exception as e:
        print(f"\n✗ Error seeding courses: {e}")
        import traceback
        traceback.print_exc()
        exit(1)
