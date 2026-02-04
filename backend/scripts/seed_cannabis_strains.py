#!/usr/bin/env python3
"""
Seed popular cannabis strains into the database.

This script populates the cannabis_strains table with real, well-known strains
for educational purposes. All strains are legal to discuss and document in
jurisdictions where cannabis is legal (21+).
"""

import asyncio
import sys
from datetime import datetime

sys.path.insert(0, '/opt/lsc/backend')

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings
from app.models.cannabis_strain import CannabisStrain, StrainType, GrowDifficulty

settings = get_settings()


POPULAR_STRAINS = [
    # Indica Strains
    {
        "name": "Granddaddy Purple",
        "strain_type": StrainType.INDICA,
        "thc_percentage": 20.0,
        "cbd_percentage": 0.1,
        "terpene_profile": ["myrcene", "pinene", "caryophyllene"],
        "effects": ["relaxing", "sleepy", "euphoric"],
        "flavor_notes": ["grape", "berry", "sweet"],
        "medical_uses": ["insomnia", "pain", "stress"],
        "grow_difficulty": GrowDifficulty.MODERATE,
        "flowering_time_days": 60,
        "yield_per_plant_grams": 60.0,
        "description": "Classic indica strain known for deep purple hues and relaxing effects. Great for evening use.",
    },
    {
        "name": "Northern Lights",
        "strain_type": StrainType.INDICA,
        "thc_percentage": 16.0,
        "cbd_percentage": 0.2,
        "terpene_profile": ["myrcene", "caryophyllene", "pinene"],
        "effects": ["relaxing", "happy", "sleepy"],
        "flavor_notes": ["earthy", "sweet", "pine"],
        "medical_uses": ["insomnia", "pain", "depression"],
        "grow_difficulty": GrowDifficulty.EASY,
        "flowering_time_days": 45,
        "yield_per_plant_grams": 50.0,
        "description": "Legendary indica strain. Popular for beginners. Produces a peaceful, dreamy high.",
    },
    # Sativa Strains
    {
        "name": "Sour Diesel",
        "strain_type": StrainType.SATIVA,
        "thc_percentage": 19.0,
        "cbd_percentage": 0.1,
        "terpene_profile": ["limonene", "caryophyllene", "humulene"],
        "effects": ["energizing", "focused", "uplifted"],
        "flavor_notes": ["diesel", "citrus", "pungent"],
        "medical_uses": ["depression", "fatigue", "stress"],
        "grow_difficulty": GrowDifficulty.DIFFICULT,
        "flowering_time_days": 70,
        "yield_per_plant_grams": 70.0,
        "description": "Famous sativa with pungent diesel aroma. Known for energetic, cerebral effects.",
    },
    {
        "name": "Jack Herer",
        "strain_type": StrainType.SATIVA,
        "thc_percentage": 18.0,
        "cbd_percentage": 0.1,
        "terpene_profile": ["pinene", "caryophyllene", "myrcene"],
        "effects": ["creative", "focused", "uplifted"],
        "flavor_notes": ["citrus", "pine", "spice"],
        "medical_uses": ["depression", "fatigue", "headache"],
        "grow_difficulty": GrowDifficulty.MODERATE,
        "flowering_time_days": 50,
        "yield_per_plant_grams": 55.0,
        "description": "Named after legendary cannabis activist. Uplifting sativa with citrus notes.",
    },
    # Hybrid Strains
    {
        "name": "Blue Dream",
        "strain_type": StrainType.HYBRID_SATIVA,
        "thc_percentage": 17.0,
        "cbd_percentage": 0.1,
        "terpene_profile": ["myrcene", "pinene", "caryophyllene"],
        "effects": ["relaxing", "happy", "creative"],
        "flavor_notes": ["berry", "sweet", "pine"],
        "medical_uses": ["depression", "pain", "stress"],
        "grow_difficulty": GrowDifficulty.MODERATE,
        "flowering_time_days": 65,
        "yield_per_plant_grams": 65.0,
        "description": "Sativa-dominant hybrid. Blends relaxation with creative energy. Perfect for daytime use.",
    },
    {
        "name": "OG Kush",
        "strain_type": StrainType.HYBRID_INDICA,
        "thc_percentage": 19.0,
        "cbd_percentage": 0.1,
        "terpene_profile": ["caryophyllene", "myrcene", "limonene"],
        "effects": ["relaxing", "happy", "sleepy"],
        "flavor_notes": ["earthy", "pine", "citrus"],
        "medical_uses": ["pain", "insomnia", "stress"],
        "grow_difficulty": GrowDifficulty.MODERATE,
        "flowering_time_days": 55,
        "yield_per_plant_grams": 60.0,
        "description": "Legendary indica-hybrid. Strong body effects with euphoric high. Pungent aroma.",
    },
    {
        "name": "Girl Scout Cookies",
        "strain_type": StrainType.HYBRID_INDICA,
        "thc_percentage": 19.0,
        "cbd_percentage": 0.1,
        "terpene_profile": ["caryophyllene", "humulene", "myrcene"],
        "effects": ["euphoric", "happy", "relaxing"],
        "flavor_notes": ["sweet", "earthy", "minty"],
        "medical_uses": ["depression", "pain", "stress"],
        "grow_difficulty": GrowDifficulty.DIFFICULT,
        "flowering_time_days": 60,
        "yield_per_plant_grams": 55.0,
        "description": "Popular hybrid with sweet cookie aroma. Strong euphoric effects and relaxation.",
    },
    {
        "name": "Hybrid Classic Mix",
        "strain_type": StrainType.HYBRID,
        "thc_percentage": 15.0,
        "cbd_percentage": 0.5,
        "terpene_profile": ["myrcene", "caryophyllene", "limonene"],
        "effects": ["balanced", "happy", "calm"],
        "flavor_notes": ["mixed", "natural", "herbal"],
        "medical_uses": ["general_wellness", "balance", "mild_relief"],
        "grow_difficulty": GrowDifficulty.EASY,
        "flowering_time_days": 50,
        "yield_per_plant_grams": 50.0,
        "description": "Balanced hybrid for educational purposes. Good example of 50/50 indica-sativa blend.",
    },
    # Popular Strains with Higher CBD
    {
        "name": "Charlotte's Web",
        "strain_type": StrainType.HYBRID_SATIVA,
        "thc_percentage": 0.5,
        "cbd_percentage": 17.0,
        "terpene_profile": ["myrcene", "pinene", "caryophyllene"],
        "effects": ["calm", "focused", "relaxing"],
        "flavor_notes": ["earthy", "sweet", "herbal"],
        "medical_uses": ["seizures", "epilepsy", "anxiety", "inflammation"],
        "grow_difficulty": GrowDifficulty.MODERATE,
        "flowering_time_days": 65,
        "yield_per_plant_grams": 60.0,
        "description": "High-CBD strain. Originally bred for medical use. Minimal psychoactive effects.",
    },
    {
        "name": "Harlequin",
        "strain_type": StrainType.HYBRID_SATIVA,
        "thc_percentage": 7.0,
        "cbd_percentage": 10.0,
        "terpene_profile": ["myrcene", "humulene", "caryophyllene"],
        "effects": ["calm", "focused", "uplifted"],
        "flavor_notes": ["earthy", "mango", "sweet"],
        "medical_uses": ["pain", "anxiety", "inflammation"],
        "grow_difficulty": GrowDifficulty.MODERATE,
        "flowering_time_days": 60,
        "yield_per_plant_grams": 55.0,
        "description": "CBD-rich strain with mild THC. Good for daytime medical use.",
    },
]


async def seed_cannabis_strains():
    """Seed popular cannabis strains into the database."""

    engine = create_async_engine(settings.database_url, echo=False)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    try:
        async with async_session() as session:
            print(f"🌿 Seeding {len(POPULAR_STRAINS)} cannabis strains...\n")

            created_count = 0
            skipped_count = 0

            for strain_data in POPULAR_STRAINS:
                # Check if strain already exists
                from sqlalchemy import select
                existing = await session.execute(
                    select(CannabisStrain).where(CannabisStrain.name == strain_data["name"])
                )

                if existing.scalars().first():
                    print(f"⏭️  Skipping '{strain_data['name']}' (already exists)")
                    skipped_count += 1
                    continue

                # Create slug from name
                slug = strain_data["name"].lower().replace(" ", "-")

                # Create new strain
                strain = CannabisStrain(
                    name=strain_data["name"],
                    slug=slug,
                    strain_type=strain_data["strain_type"],
                    thc_min=strain_data["thc_percentage"] * 0.9,  # Assume ±10% variance
                    thc_max=strain_data["thc_percentage"] * 1.1,
                    cbd_min=strain_data["cbd_percentage"] * 0.8,
                    cbd_max=strain_data["cbd_percentage"] * 1.2,
                    effects=strain_data["effects"],
                    flavor_profiles=strain_data["flavor_notes"],
                    medical_uses=strain_data["medical_uses"],
                    grow_difficulty=strain_data["grow_difficulty"],
                    flowering_time_min=int(strain_data["flowering_time_days"] * 0.9),
                    flowering_time_max=int(strain_data["flowering_time_days"] * 1.1),
                    yield_indoor=f"{int(strain_data['yield_per_plant_grams']*0.8)}-{int(strain_data['yield_per_plant_grams']*1.2)}g",
                    description=strain_data["description"],
                    is_published=True,
                    average_rating=4.2,
                )

                session.add(strain)
                created_count += 1
                print(f"✅ Created: {strain_data['name']} ({strain_data['strain_type'].value}, {strain_data['thc_percentage']}% THC)")

            # Commit all changes
            await session.commit()

            print(f"\n{'='*60}")
            print(f"✅ Cannabis strain seeding complete!")
            print(f"   Created: {created_count} new strains")
            print(f"   Skipped: {skipped_count} existing strains")
            print(f"   Total in database: {created_count + skipped_count}")
            print(f"{'='*60}")

    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed_cannabis_strains())
