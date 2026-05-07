#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed the database with the Ethical AI Assessment Tool rubric.

Source: SDSU Library Sustainability Guide
https://libguides.sdsu.edu/SDSULibrarySustainability/EthicalAIRubric
Created by Sarah Tribelhorn, licensed under CC BY-NC-SA 4.0
"""
import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select
from app.models.rubric import Rubric, RubricCriterion
from app.core.config import get_settings

settings = get_settings()

# Ethical AI Assessment Tool Rubric Data
ETHICAL_AI_RUBRIC = {
    "title": "Ethical AI Assessment Tool",
    "description": (
        "A comprehensive rubric for evaluating AI systems across six key ethical dimensions: "
        "Fairness and Bias, Transparency and Explainability, Privacy and Security, "
        "Environmental Impact, Accountability and Oversight, and Social Impact. "
        "Use this tool to assess AI tools, projects, or systems for ethical considerations."
    ),
    "source_url": "https://libguides.sdsu.edu/SDSULibrarySustainability/EthicalAIRubric",
    "source_attribution": "Ethical AI Assessment Tool by Sarah Tribelhorn is licensed under CC BY-NC-SA 4.0",
    "max_score": 4,
    "min_score": 1,
    "level_labels": {
        "4": "Excellent",
        "3": "Good",
        "2": "Fair",
        "1": "Poor"
    },
    "category": "ai_ethics",
    "tags": ["AI", "ethics", "assessment", "bias", "transparency", "privacy", "sustainability"],
    "access_level": "patron",
    "is_published": True,
    "is_featured": True,
}

ETHICAL_AI_CRITERIA = [
    {
        "name": "Fairness and Bias",
        "description": "Evaluates how well the AI system identifies and mitigates potential biases in data and training, and considers diverse perspectives.",
        "levels": {
            "4": [
                "Identifies and actively mitigates potential biases in data and training",
                "Considers diverse perspectives in development and deployment"
            ],
            "3": [
                "Identifies potential bias but mitigation strategies are limited",
                "Considers some diversity in development"
            ],
            "2": [
                "Some potential for bias is acknowledged but not addressed",
                "Limited consideration of diversity"
            ],
            "1": [
                "No consideration of bias or diversity"
            ]
        },
        "weight": 1,
        "sort_order": 0
    },
    {
        "name": "Transparency and Explainability",
        "description": "Assesses the clarity of the AI's decision-making process and availability of data sources for scrutiny.",
        "levels": {
            "4": [
                "Clear and transparent decision-making process",
                "Explains outcomes in a way humans can understand",
                "Data sources and training methods openly available for scrutiny"
            ],
            "3": [
                "Explains decisions to some extent, but lacks full transparency",
                "Some data sources available for scrutiny"
            ],
            "2": [
                "Limited transparency in decision-making or outcomes",
                "Data sources unavailable for scrutiny"
            ],
            "1": [
                "Opaque decision-making process with no explanation for outcomes",
                "Data sources unavailable for scrutiny"
            ]
        },
        "weight": 1,
        "sort_order": 1
    },
    {
        "name": "Privacy and Security",
        "description": "Evaluates user privacy protections, security measures, and data policies throughout the AI lifecycle.",
        "levels": {
            "4": [
                "Prioritizes user privacy throughout development and deployment",
                "Robust security measures in place to protect data",
                "Clear policy on data collection, storage, and use"
            ],
            "3": [
                "Considers user privacy but may have some limitations",
                "Security measures are present but could be improved",
                "Ambiguous data policy"
            ],
            "2": [
                "Privacy concerns not fully addressed",
                "Security measures are weak or lacking",
                "No data policy"
            ],
            "1": [
                "Disregards user privacy",
                "No security measures in place",
                "No data policy"
            ]
        },
        "weight": 1,
        "sort_order": 2
    },
    {
        "name": "Environmental Impact",
        "description": "Assesses the AI system's energy consumption, resource usage, hardware lifecycle, and environmental transparency.",
        "levels": {
            "4": [
                "Optimizes for low energy consumption, and water and mineral resource usage",
                "Considers the environmental impact of training and deployment",
                "Accounts for materials used for AI hardware",
                "Plan for recycling/repurposing AI-related hardware",
                "Environmental impact and mitigation mining impact disclosed",
                "Data center locations are specified"
            ],
            "3": [
                "Some consideration of environmental impact but improvement opportunities exist",
                "Accounts for some materials used for AI hardware",
                "Some planning for recycling AI-related hardware",
                "Some data center locations are specified"
            ],
            "2": [
                "Limited or no consideration of environmental impact",
                "Does not account for materials used for AI hardware",
                "No planning for recycling AI-related hardware",
                "Data center locations are not specified"
            ],
            "1": [
                "Design and operation contribute negatively to the environment",
                "Does not account for materials used for AI hardware",
                "No planning for recycling AI-related hardware",
                "Data center locations are not specified"
            ]
        },
        "weight": 1,
        "sort_order": 3
    },
    {
        "name": "Accountability and Oversight",
        "description": "Evaluates the mechanisms and protocols for accountability in case of harm or misuse.",
        "levels": {
            "4": [
                "Clear mechanisms and protocols for accountability in case of harm or misuse"
            ],
            "3": [
                "Some accountability mechanisms exist but could be strengthened"
            ],
            "2": [
                "Limited accountability for potential negative impacts"
            ],
            "1": [
                "No clear accountability or oversight processes"
            ]
        },
        "weight": 1,
        "sort_order": 4
    },
    {
        "name": "Social Impact",
        "description": "Assesses whether positive social impact is a primary objective and evaluates transparency about impacts on communities.",
        "levels": {
            "4": [
                "Positive social impact is a primary objective",
                "Considers negative social impacts and has mitigation strategies",
                "Discloses impact on mining communities",
                "Disclosed displacement of communities for storage centers"
            ],
            "3": [
                "Aims for positive social impact but may have some unintended consequences",
                "Discloses some impact on mining and displaced communities"
            ],
            "2": [
                "Limited consideration of social impact, positive or negative",
                "Does not disclose impact on mining and displaced communities"
            ],
            "1": [
                "Design could have negative social consequences without mitigation",
                "Does not disclose impact on mining and displaced communities"
            ]
        },
        "weight": 1,
        "sort_order": 5
    }
]


async def seed_ethical_ai_rubric():
    """Seed the Ethical AI Assessment rubric into the database."""
    database_url = settings.database_url
    if database_url.startswith("postgresql://"):
        database_url = database_url.replace("postgresql://", "postgresql+asyncpg://", 1)

    engine = create_async_engine(database_url, echo=False)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        # Check if rubric already exists
        result = await session.execute(
            select(Rubric).where(Rubric.title == ETHICAL_AI_RUBRIC["title"])
        )
        existing = result.scalar_one_or_none()

        if existing:
            print(f"Rubric '{ETHICAL_AI_RUBRIC['title']}' already exists (ID: {existing.id})")
            print("Skipping seed to avoid duplicates.")
            return existing.id

        # Create rubric
        rubric = Rubric(
            title=ETHICAL_AI_RUBRIC["title"],
            description=ETHICAL_AI_RUBRIC["description"],
            source_url=ETHICAL_AI_RUBRIC["source_url"],
            source_attribution=ETHICAL_AI_RUBRIC["source_attribution"],
            max_score=ETHICAL_AI_RUBRIC["max_score"],
            min_score=ETHICAL_AI_RUBRIC["min_score"],
            level_labels=ETHICAL_AI_RUBRIC["level_labels"],
            category=ETHICAL_AI_RUBRIC["category"],
            tags=ETHICAL_AI_RUBRIC["tags"],
            access_level=ETHICAL_AI_RUBRIC["access_level"],
            is_published=ETHICAL_AI_RUBRIC["is_published"],
            is_featured=ETHICAL_AI_RUBRIC["is_featured"],
        )
        session.add(rubric)
        await session.flush()

        print(f"Created rubric: {rubric.title} (ID: {rubric.id})")

        # Create criteria
        for criterion_data in ETHICAL_AI_CRITERIA:
            criterion = RubricCriterion(
                rubric_id=rubric.id,
                name=criterion_data["name"],
                description=criterion_data["description"],
                levels=criterion_data["levels"],
                weight=criterion_data["weight"],
                sort_order=criterion_data["sort_order"],
            )
            session.add(criterion)
            print(f"  - Added criterion: {criterion.name}")

        await session.commit()
        print(f"\nSuccessfully seeded Ethical AI Assessment rubric with {len(ETHICAL_AI_CRITERIA)} criteria!")
        return rubric.id


if __name__ == "__main__":
    asyncio.run(seed_ethical_ai_rubric())
