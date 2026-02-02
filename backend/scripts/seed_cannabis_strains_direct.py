#!/usr/bin/env python3
"""
Seed popular cannabis strains directly via SQL.
"""

import asyncio
import json
import os
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@127.0.0.1:5434/lsc_library")

STRAINS = [
    ("Granddaddy Purple", "indica", 20.0, 0.1, ["myrcene", "pinene", "caryophyllene"], ["relaxing", "sleepy", "euphoric"], ["grape", "berry", "sweet"], ["insomnia", "pain", "stress"], "moderate", 60, 60.0, "Classic indica strain known for deep purple hues and relaxing effects. Great for evening use."),
    ("Northern Lights", "indica", 16.0, 0.2, ["myrcene", "caryophyllene", "pinene"], ["relaxing", "happy", "sleepy"], ["earthy", "sweet", "pine"], ["insomnia", "pain", "depression"], "easy", 45, 50.0, "Legendary indica strain. Popular for beginners. Produces a peaceful, dreamy high."),
    ("Sour Diesel", "sativa", 19.0, 0.1, ["limonene", "caryophyllene", "humulene"], ["energizing", "focused", "uplifted"], ["diesel", "citrus", "pungent"], ["depression", "fatigue", "stress"], "difficult", 70, 70.0, "Famous sativa with pungent diesel aroma. Known for energetic, cerebral effects."),
    ("Jack Herer", "sativa", 18.0, 0.1, ["pinene", "caryophyllene", "myrcene"], ["creative", "focused", "uplifted"], ["citrus", "pine", "spice"], ["depression", "fatigue", "headache"], "moderate", 50, 55.0, "Named after legendary cannabis activist. Uplifting sativa with citrus notes."),
    ("Blue Dream", "hybrid_sativa", 17.0, 0.1, ["myrcene", "pinene", "caryophyllene"], ["relaxing", "happy", "creative"], ["berry", "sweet", "pine"], ["depression", "pain", "stress"], "moderate", 65, 65.0, "Sativa-dominant hybrid. Blends relaxation with creative energy. Perfect for daytime use."),
    ("OG Kush", "hybrid_indica", 19.0, 0.1, ["caryophyllene", "myrcene", "limonene"], ["relaxing", "happy", "sleepy"], ["earthy", "pine", "citrus"], ["pain", "insomnia", "stress"], "moderate", 55, 60.0, "Legendary indica-hybrid. Strong body effects with euphoric high. Pungent aroma."),
    ("Girl Scout Cookies", "hybrid_indica", 19.0, 0.1, ["caryophyllene", "humulene", "myrcene"], ["euphoric", "happy", "relaxing"], ["sweet", "earthy", "minty"], ["depression", "pain", "stress"], "difficult", 60, 55.0, "Popular hybrid with sweet cookie aroma. Strong euphoric effects and relaxation."),
    ("Charlotte's Web", "hybrid_sativa", 0.5, 17.0, ["myrcene", "pinene", "caryophyllene"], ["calm", "focused", "relaxing"], ["earthy", "sweet", "herbal"], ["seizures", "epilepsy", "anxiety", "inflammation"], "moderate", 65, 60.0, "High-CBD strain. Originally bred for medical use. Minimal psychoactive effects."),
    ("Harlequin", "hybrid_sativa", 7.0, 10.0, ["myrcene", "humulene", "caryophyllene"], ["calm", "focused", "uplifted"], ["earthy", "mango", "sweet"], ["pain", "anxiety", "inflammation"], "moderate", 60, 55.0, "CBD-rich strain with mild THC. Good for daytime medical use."),
    ("Hybrid Classic Mix", "hybrid", 15.0, 0.5, ["myrcene", "caryophyllene", "limonene"], ["balanced", "happy", "calm"], ["mixed", "natural", "herbal"], ["general_wellness", "balance", "mild_relief"], "easy", 50, 50.0, "Balanced hybrid for educational purposes. Good example of 50/50 indica-sativa blend."),
]

async def seed_strains():
    engine = create_async_engine(DATABASE_URL, echo=False)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    try:
        async with async_session() as session:
            print(f"🌿 Seeding {len(STRAINS)} cannabis strains...\n")

            for name, strain_type, thc, cbd, terpenes, effects, flavors, medical, difficulty, flowering, yield_grams, description in STRAINS:
                try:
                    await session.execute(text("""
                        INSERT INTO cannabis_strains
                        (name, strain_type, thc_percentage, cbd_percentage, terpene_profile, effects, flavor_notes, medical_uses, grow_difficulty, flowering_time_days, yield_per_plant_grams, description, is_popular, average_rating, created_at, updated_at)
                        VALUES (:name, :strain_type, :thc, :cbd, :terpenes, :effects, :flavors, :medical, :difficulty, :flowering, :yield_grams, :description, true, 4.2, NOW(), NOW())
                        ON CONFLICT (name) DO NOTHING
                    """), {
                        "name": name,
                        "strain_type": strain_type,
                        "thc": thc,
                        "cbd": cbd,
                        "terpenes": json.dumps(terpenes),
                        "effects": json.dumps(effects),
                        "flavors": json.dumps(flavors),
                        "medical": json.dumps(medical),
                        "difficulty": difficulty,
                        "flowering": flowering,
                        "yield_grams": yield_grams,
                        "description": description,
                    })
                    print(f"✅ {name} ({strain_type}, {thc}% THC)")
                except Exception as e:
                    print(f"⚠️  {name}: {str(e)}")

            await session.commit()
            print(f"\n{'='*60}")
            print(f"✅ Seeding complete!")
            print(f"{'='*60}")

    finally:
        await engine.dispose()

if __name__ == "__main__":
    asyncio.run(seed_strains())
