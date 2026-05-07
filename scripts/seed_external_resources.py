#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed external resources from data.org into the database.
Usage: python scripts/seed_external_resources.py
"""

import asyncio
import sys
from pathlib import Path

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent.parent / "backend"))

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.models.learning import ExternalResource

# Data.org resources data
EXTERNAL_RESOURCES = [
    {
        "title": "Data Values Course",
        "description": "Interactive, foundational training on responsible and ethical data use, helping practitioners apply principles that build trust, fairness, and human-centered data practices.",
        "source_url": "https://data.org/resources/data-values-course/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/12/data-values-course-1200x579.jpg",
        "provider": "data.org",
        "resource_type": "course",
        "difficulty": "beginner",
        "topics": ["Ethics", "Data Management"],
        "access_level": "patron",
        "estimated_minutes": 120,
        "source_organization": "Global Partnership for Sustainable Development Data (GPSDD)",
        "is_featured": True,
    },
    {
        "title": "Decoding AI Governance: A Toolkit for Navigating Evolving Norms, Standards, and Rules",
        "description": "A practical toolkit that helps practitioners, policymakers, and advocates understand and navigate the evolving landscape of AI policy, norms, and standards to support coherent, responsible AI governance.",
        "source_url": "https://data.org/resources/decoding-ai-governance-a-toolkit-for-navigating-evolving-norms-standards-and-rules/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/12/governance-maze-1200x555.jpg",
        "provider": "data.org",
        "resource_type": "toolkit",
        "difficulty": "intermediate",
        "topics": ["Governance", "AI"],
        "access_level": "patron",
        "source_organization": "Partnership on AI",
    },
    {
        "title": "Nonprofit AI Impact Hub",
        "description": "A learning and discovery platform offering curated AI resources, tools, and guidance to help mission-driven organizations explore, adopt, and use artificial intelligence responsibly to advance impact.",
        "source_url": "https://data.org/resources/nonprofit-ai-impact-hub/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/12/pexels-googledeepmind-17484970-1200x923.jpg",
        "provider": "data.org",
        "resource_type": "toolkit",
        "difficulty": "beginner",
        "topics": ["AI"],
        "access_level": "patron",
        "source_organization": "Canadian Centre for Nonprofit Digital Resilience",
    },
    {
        "title": "PARIS21 Academy (P21A)",
        "description": "A global e-learning hub that equips data professionals, decision makers, and development practitioners with practical training on data planning, communication, and statistical capacity to drive evidence-based decision making for sustainable development.",
        "source_url": "https://data.org/resources/paris21-academy-p21a/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/12/paris-21-courses-1200x675.jpg",
        "provider": "data.org",
        "resource_type": "course",
        "difficulty": "intermediate",
        "topics": ["Leadership", "Data Management"],
        "access_level": "patron",
        "estimated_minutes": 240,
        "source_organization": "Paris21",
        "is_featured": True,
    },
    {
        "title": "Working with Artificial Intelligence Toolkit",
        "description": "This AI Toolkit is a practical guidance hub that helps communications professionals understand, explore, and responsibly integrate artificial intelligence into their strategic work.",
        "source_url": "https://data.org/resources/working-with-artificial-intelligence-toolkit/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/12/pexels-googledeepmind-17483868-1200x675.jpg",
        "provider": "data.org",
        "resource_type": "toolkit",
        "difficulty": "beginner",
        "topics": ["AI"],
        "access_level": "patron",
        "source_organization": "The Communications Network (ComNet)",
    },
    {
        "title": "Adopting Responsible Data for Social Impact",
        "description": "This course introduces practical approaches for integrating responsible data management throughout a program's lifecycle, from collection and consent to analysis, storage, and reporting.",
        "source_url": "https://data.org/resources/adopting-responsible-data-for-social-impact/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/11/Adopting-Responsible-Data-1200x628.png",
        "provider": "data.org",
        "resource_type": "course",
        "difficulty": "beginner",
        "topics": ["Ethics", "Data Management"],
        "access_level": "patron",
        "estimated_minutes": 180,
        "source_organization": "data.org",
    },
    {
        "title": "Managing Change: Implementing Responsible Data Management",
        "description": "This course equips learners with the knowledge and skills to integrate responsible data management (RDM) practices within their organizations.",
        "source_url": "https://data.org/resources/managing-change-implementing-responsible-data-management/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/11/Managing-Change-Implementing-Responsible-Data-Management-1200x628.png",
        "provider": "data.org",
        "resource_type": "course",
        "difficulty": "beginner",
        "topics": ["Data Management"],
        "access_level": "patron",
        "estimated_minutes": 150,
        "source_organization": "data.org",
    },
    {
        "title": "Responsible AI",
        "description": "This course offers five free lessons that help people understand how to use and manage AI in fair, transparent, and ethical ways.",
        "source_url": "https://data.org/resources/responsible-ai/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/11/Responsible-AI-1200x628.png",
        "provider": "data.org",
        "resource_type": "course",
        "difficulty": "beginner",
        "topics": ["AI", "Ethics"],
        "access_level": "patron",
        "estimated_minutes": 120,
        "source_organization": "All Tech Is Human",
        "is_featured": True,
    },
    {
        "title": "AI Skills Training",
        "description": "This course provides nonprofit teams with free, self-paced modules in AI fundamentals, prompt engineering, and ethical applications so they can responsibly integrate AI into their mission work.",
        "source_url": "https://data.org/resources/ai-skills-training/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/11/man-in-front-of-computer.png",
        "provider": "data.org",
        "resource_type": "course",
        "difficulty": "beginner",
        "topics": ["AI"],
        "access_level": "patron",
        "estimated_minutes": 180,
        "source_organization": "CyberPeace Institute, Microsoft",
    },
    {
        "title": "Nonprofit Data Visualization: Resources for Effective & Ethical Data-Driven Storytelling",
        "description": "This article presents a curated set of resources and best practices for designing data visualizations that are effective, accessible, and ethically grounded.",
        "source_url": "https://data.org/resources/nonprofit-data-visualization-resources-for-effective-ethical-data-driven-storytelling/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/11/Data-Visualization-1200x628.png",
        "provider": "data.org",
        "resource_type": "article",
        "difficulty": "beginner",
        "topics": ["Data Visualization"],
        "access_level": "patron",
        "estimated_minutes": 30,
        "source_organization": "Constructive",
    },
    {
        "title": "5 Critical Skills Leaders Need in the Age of AI",
        "description": "This article outlines the essential leadership capabilities in an AI-driven world, emphasizing how data-savvy, people-centered, and ethically grounded leaders can guide organizations to thrive.",
        "source_url": "https://data.org/resources/5-critical-skills-leaders-need-in-the-age-of-ai/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/11/Leadership-Skills-in-AI-1200x628.png",
        "provider": "data.org",
        "resource_type": "article",
        "difficulty": "intermediate",
        "topics": ["Leadership", "AI"],
        "access_level": "patron",
        "estimated_minutes": 20,
        "source_organization": "Harvard Business Review",
    },
    {
        "title": "Measuring What Matters: A City-Focused Guide to Health Data and Changemaking",
        "description": "This is a practical guide that helps communities and organizations use data to inform decisions, advance equity, and turn insights into meaningful action.",
        "source_url": "https://data.org/resources/measuring-what-matters-a-city-focused-guide-to-health-data-and-changemaking/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/11/Measuring-What-Matters-1200x628.png",
        "provider": "data.org",
        "resource_type": "playbook",
        "difficulty": "intermediate",
        "topics": ["Application", "Data Management"],
        "access_level": "patron",
        "source_organization": "City Health Dashboard",
    },
    {
        "title": "AI and Digital Transformation in Government",
        "description": "This course is for anyone working in public service, whether at local, national or regional levels, who wants to build confidence and capability in using digital technologies and AI.",
        "source_url": "https://data.org/resources/ai-and-digital-transformation-in-government/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/11/AI-Course-Government-Oxford-1200x628.png",
        "provider": "data.org",
        "resource_type": "course",
        "difficulty": "beginner",
        "topics": ["AI", "Governance"],
        "access_level": "patron",
        "estimated_minutes": 200,
        "source_organization": "UNESCO's Programme on AI for the Public Sector",
    },
    {
        "title": "Online Privacy for Nonprofits: A Guide to Better Practices",
        "description": "A resource to help nonprofits adopt smarter privacy practices online - from collecting less data to choosing tools that protect supporters' information.",
        "source_url": "https://data.org/resources/online-privacy-for-nonprofits-a-guide-to-better-practices-2/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/10/online-privacy-1200x800.jpg",
        "provider": "data.org",
        "resource_type": "article",
        "difficulty": "intermediate",
        "topics": ["Privacy", "Data Management"],
        "access_level": "patron",
        "estimated_minutes": 25,
        "source_organization": "Electronic Frontier Foundation",
    },
    {
        "title": "What AI Says About Your Nonprofit Online-And What You Can Do About It",
        "description": "A helpful guide on how generative AI may misrepresent nonprofits and practical steps organizations can take to improve accuracy and build trust.",
        "source_url": "https://data.org/resources/what-ai-says-about-your-nonprofit-online-and-what-you-can-do-about-it/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/10/ai-nonprofits-online-kate-073025-1200x657.png",
        "provider": "data.org",
        "resource_type": "article",
        "difficulty": "beginner",
        "topics": ["AI"],
        "access_level": "patron",
        "estimated_minutes": 20,
        "source_organization": "Candid",
    },
    {
        "title": "Designing Trust",
        "description": "A practical playbook to using human-centered design to build fair, inclusive, and trustworthy datasets for clinical AI models.",
        "source_url": "https://data.org/resources/designing-trust/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/10/trust-1200x686.jpg",
        "provider": "data.org",
        "resource_type": "playbook",
        "difficulty": "intermediate",
        "topics": ["Quality", "AI", "Ethics"],
        "access_level": "patron",
        "source_organization": "PATH",
    },
    {
        "title": "How to Tell a Story with Your Data",
        "description": "A quick guide to transforming cluttered default charts into clear, engaging visuals that highlight key insights and drive better decisions.",
        "source_url": "https://data.org/resources/how-to-tell-a-story-with-your-data/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/10/data-storytelling-1200x600.jpg",
        "provider": "data.org",
        "resource_type": "article",
        "difficulty": "beginner",
        "topics": ["Data Visualization"],
        "access_level": "patron",
        "estimated_minutes": 15,
        "source_organization": "NTEN",
    },
    {
        "title": "Ctrl+Alt+Ethics",
        "description": "This resource is an ethics-first framework that helps nonprofit leaders decide when and how to use AI while protecting trust, equity, and mission.",
        "source_url": "https://data.org/resources/ctrlaltethics/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/10/spitfire-1200x805.png",
        "provider": "data.org",
        "resource_type": "article",
        "difficulty": "intermediate",
        "topics": ["AI", "Ethics"],
        "access_level": "patron",
        "estimated_minutes": 30,
        "source_organization": "Spitfire Strategies",
    },
    {
        "title": "Unlocking AI for Nonprofits",
        "description": "This course equips nonprofits with free, practical training to adopt AI responsibly while advancing their missions.",
        "source_url": "https://data.org/resources/unlocking-ai-for-nonprofits/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2024/10/AI-for-nonprofits-1200x829.jpg",
        "provider": "data.org",
        "resource_type": "course",
        "difficulty": "beginner",
        "topics": ["AI"],
        "access_level": "patron",
        "estimated_minutes": 200,
        "source_organization": "NetHope",
        "is_featured": True,
    },
    {
        "title": "The Africa Climate and Health Data Capacity Accelerator Network (Africa CAN)",
        "description": "This playbook aims to offer insights and inspiration for anyone interested in using data science to tackle complex and interrelated climate and health challenges.",
        "source_url": "https://data.org/playbooks/africa-can/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/08/CAN-Africa-Playbook-Hero-1200x800.png",
        "provider": "data.org",
        "resource_type": "playbook",
        "difficulty": "intermediate",
        "topics": ["Partnerships", "Data Management"],
        "access_level": "patron",
        "source_organization": "Global Partnership for Sustainable Development Data (GPSDD), data.org",
    },
    {
        "title": "AI for Nonprofits",
        "description": "A shared knowledge exchange to help nonprofits ethically and effectively adopt AI.",
        "source_url": "https://data.org/resources/ai-for-nonprofits/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/08/AI4NP.png",
        "provider": "data.org",
        "resource_type": "toolkit",
        "difficulty": "beginner",
        "topics": ["AI"],
        "access_level": "patron",
        "source_organization": "NTEN",
    },
    {
        "title": "Leveraging AI in Strategic & Product Discovery",
        "description": "This resource explains how mission-driven organizations can use AI to enhance product discovery and user research while maintaining ethical and human-centered design principles.",
        "source_url": "https://data.org/resources/leveraging-ai-in-strategic-product-discovery/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/07/AI-and-product-1200x800.jpg",
        "provider": "data.org",
        "resource_type": "article",
        "difficulty": "intermediate",
        "topics": ["AI"],
        "access_level": "patron",
        "estimated_minutes": 25,
        "source_organization": "Forum One",
    },
    {
        "title": "AI Skills for Nonprofits",
        "description": "This course is a free, self-paced training that helps nonprofit professionals learn how to use AI responsibly and effectively to advance their missions.",
        "source_url": "https://data.org/resources/ai-skills-for-nonprofits/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/07/AI-skills-1200x800.jpg",
        "provider": "data.org",
        "resource_type": "course",
        "difficulty": "beginner",
        "topics": ["AI"],
        "access_level": "patron",
        "estimated_minutes": 180,
        "source_organization": "NetHope",
    },
    {
        "title": "Data for Decisions Bootcamp",
        "description": "This resource is a free, self-paced online course that teaches people how to do practical social science research using videos, quizzes, and hands-on Stata exercises.",
        "source_url": "https://data.org/resources/data-for-decisions-bootcamp/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/07/data-decisions-1200x800.jpg",
        "provider": "data.org",
        "resource_type": "course",
        "difficulty": "beginner",
        "topics": ["Data Management"],
        "access_level": "patron",
        "estimated_minutes": 240,
        "source_organization": "IDinsight",
    },
]


async def seed_resources():
    """Seed external resources into the database."""
    # Create async engine
    engine = create_async_engine(
        settings.database_url,
        echo=False,
        future=True,
    )

    # Create session factory
    async_session = sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )

    try:
        async with async_session() as session:
            print("🌱 Seeding external resources...")

            # Check how many already exist
            from sqlalchemy import func, select
            result = await session.execute(select(func.count(ExternalResource.id)))
            existing_count = result.scalar()

            if existing_count > 0:
                print(f"⚠️  Found {existing_count} existing resources. Skipping seed to avoid duplicates.")
                print("   To reseed, manually delete records from external_resources table first.")
                return

            # Add all resources
            resources = [ExternalResource(**resource) for resource in EXTERNAL_RESOURCES]
            session.add_all(resources)
            await session.commit()

            print(f"✅ Successfully seeded {len(EXTERNAL_RESOURCES)} external resources!")
            print(f"   - Featured resources: {sum(1 for r in EXTERNAL_RESOURCES if r.get('is_featured'))}")
            print(f"   - Beginner resources: {sum(1 for r in EXTERNAL_RESOURCES if r.get('difficulty') == 'beginner')}")
            print(f"   - Intermediate resources: {sum(1 for r in EXTERNAL_RESOURCES if r.get('difficulty') == 'intermediate')}")
            print(f"   - Resource types: {set(r.get('resource_type') for r in EXTERNAL_RESOURCES)}")

    except Exception as e:
        print(f"❌ Error seeding resources: {e}")
        raise
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed_resources())
