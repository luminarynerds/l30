"""Seed all remaining SLC fee schedule data into L30.

Covers:
- Card fees (non-resident cards, replacement)
- Room rates and equipment
- Makerspace/Create Space pricing
- Library of Things replacement costs (equipment updates)
- Print pricing
- Supplies for sale

Run: docker compose exec backend python /tmp/seed_slc_fees_full.py
"""

import asyncio
import logging
from decimal import Decimal
from sqlalchemy import text
from app.core.database import AsyncSessionLocal

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")


async def seed_equipment_replacement_costs(db):
    """Update equipment with SLC Library of Things replacement costs."""
    logger.info("Updating equipment replacement costs...")

    # Fix sequence first
    await db.execute(text("SELECT setval('equipment_id_seq', (SELECT COALESCE(MAX(id), 0) FROM equipment))"))

    # Update existing equipment
    updates = [
        ("Chromebook Laptop #1", Decimal("263.00"), Decimal("1.00"), 21),
        ("Chromebook Laptop #2", Decimal("263.00"), Decimal("1.00"), 21),
        ("Library Telescope", Decimal("340.00"), Decimal("1.00"), 7),
    ]
    for name, cost, fine, days in updates:
        await db.execute(text(
            "UPDATE equipment SET replacement_cost = :cost, fine_per_day = :fine, "
            "max_checkout_days = :days WHERE name = :name"
        ), {"name": name, "cost": cost, "fine": fine, "days": days})

    # Add new Library of Things items from SLC
    new_equipment = [
        {
            "name": "Blood Pressure Monitor Kit",
            "description": "Omron blood pressure monitor with arm cuff, case, and power adaptor.",
            "equipment_type": "health",
            "barcode": "EQ-BPM-001",
            "status": "available",
            "condition": "good",
            "max_checkout_days": 21,
            "fine_per_day": Decimal("1.00"),
            "max_renewals": 0,
            "deposit_required": False,
            "deposit_refundable": False,
            "replacement_cost": Decimal("120.00"),
            "requires_agreement": True,
            "included_accessories": "Arm cuff ($30), Case ($20), Power adaptor ($30), Equipment tag ($5)",
        },
        {
            "name": "GoPro 11 Kit",
            "description": "GoPro Hero 11 action camera with battery. 7-day loan.",
            "equipment_type": "camera",
            "barcode": "EQ-GPR-001",
            "status": "available",
            "condition": "good",
            "max_checkout_days": 7,
            "fine_per_day": Decimal("1.00"),
            "max_renewals": 0,
            "deposit_required": True,
            "deposit_refundable": True,
            "replacement_cost": Decimal("385.00"),
            "requires_agreement": True,
            "included_accessories": "GoPro 11 ($385), Battery ($25)",
        },
        {
            "name": "Nature Exploration Kit",
            "description": "Binoculars and field guides for outdoor exploration. 7-day loan.",
            "equipment_type": "outdoor",
            "barcode": "EQ-NAT-001",
            "status": "available",
            "condition": "good",
            "max_checkout_days": 7,
            "fine_per_day": Decimal("1.00"),
            "max_renewals": 0,
            "deposit_required": False,
            "deposit_refundable": False,
            "replacement_cost": Decimal("45.00"),
            "requires_agreement": False,
            "included_accessories": "Binoculars ($15)",
        },
        {
            "name": "Pasta Maker Kit",
            "description": "Manual pasta maker with accessories and recipe book.",
            "equipment_type": "kitchen",
            "barcode": "EQ-PST-001",
            "status": "available",
            "condition": "good",
            "max_checkout_days": 21,
            "fine_per_day": Decimal("1.00"),
            "max_renewals": 0,
            "deposit_required": False,
            "deposit_refundable": False,
            "replacement_cost": Decimal("194.00"),
            "requires_agreement": True,
            "included_accessories": "Manual Pasta Maker ($70), Garlic Press ($46), Rasp Grater ($18), Bench Scraper ($12), Fresh Pasta at Home book ($18), Tote Bag ($15), Cleaning Brush ($1)",
        },
        {
            "name": "HappyLight Therapy Lamp",
            "description": "Light therapy lamp for seasonal affective disorder. 21-day loan.",
            "equipment_type": "health",
            "barcode": "EQ-HLT-001",
            "status": "available",
            "condition": "good",
            "max_checkout_days": 21,
            "fine_per_day": Decimal("1.00"),
            "max_renewals": 1,
            "deposit_required": False,
            "deposit_refundable": False,
            "replacement_cost": Decimal("60.00"),
            "requires_agreement": False,
            "included_accessories": "HappyLight Lamp ($38)",
        },
    ]

    for item in new_equipment:
        # Check if already exists
        result = await db.execute(text(
            "SELECT id FROM equipment WHERE name = :name"
        ), {"name": item["name"]})
        if result.scalar_one_or_none():
            await db.execute(text(
                "UPDATE equipment SET replacement_cost = :replacement_cost, "
                "fine_per_day = :fine_per_day, max_checkout_days = :max_checkout_days, "
                "included_accessories = :included_accessories "
                "WHERE name = :name"
            ), item)
            logger.info(f"  Updated: {item['name']}")
        else:
            await db.execute(text("""
                INSERT INTO equipment (name, description, equipment_type, barcode, status,
                    condition, max_checkout_days, fine_per_day, max_renewals,
                    deposit_required, deposit_refundable, replacement_cost,
                    requires_agreement, included_accessories, total_checkouts, is_high_demand)
                VALUES (:name, :description, :equipment_type, :barcode, :status,
                    :condition, :max_checkout_days, :fine_per_day, :max_renewals,
                    :deposit_required, :deposit_refundable, :replacement_cost,
                    :requires_agreement, :included_accessories, 0, false)
            """), item)
            logger.info(f"  Created: {item['name']}")


async def seed_room_equipment(db):
    """Seed room equipment and rental rates based on SLC schedule."""
    logger.info("Seeding room equipment rates...")

    equipment_items = [
        {"name": "Chairs", "equipment_code": "CHAIR", "total_quantity": 100, "requires_staff_setup": False,
         "description": "Standard stacking chairs. $1 each."},
        {"name": "Round Tables", "equipment_code": "TABLE_ROUND", "total_quantity": 10, "requires_staff_setup": True,
         "description": "Round tables, seats 8. $7 each."},
        {"name": "Banquet Tables", "equipment_code": "TABLE_BANQUET", "total_quantity": 15, "requires_staff_setup": True,
         "description": "6-foot rectangular banquet tables. $7 each."},
        {"name": "Theater Seating (301)", "equipment_code": "THEATER_301", "total_quantity": 1, "requires_staff_setup": True,
         "description": "301-seat theater configuration. $300."},
        {"name": "Projector/Screen", "equipment_code": "PROJECTOR", "total_quantity": 3, "requires_staff_setup": True,
         "description": "Portable projector with screen. $50."},
        {"name": "Microphones", "equipment_code": "MIC", "total_quantity": 4, "requires_staff_setup": True,
         "description": "Wireless microphones. No charge."},
        {"name": "32\" TV Monitor", "equipment_code": "TV_32", "total_quantity": 2, "requires_staff_setup": True,
         "description": "32-inch TV on rolling cart. $20."},
        {"name": "Stage/Risers", "equipment_code": "STAGE", "total_quantity": 1, "requires_staff_setup": True,
         "description": "Portable stage risers. $25."},
        {"name": "Grand Piano", "equipment_code": "PIANO", "total_quantity": 1, "requires_staff_setup": False,
         "description": "Grand piano (in Community Room). $50."},
        {"name": "Amphitheater Fencing", "equipment_code": "FENCE", "total_quantity": 1, "requires_staff_setup": True,
         "description": "Perimeter fencing for outdoor amphitheater. $350."},
    ]

    # Clear and re-seed
    await db.execute(text("DELETE FROM room_equipment"))
    for item in equipment_items:
        await db.execute(text("""
            INSERT INTO room_equipment (name, description, equipment_code, total_quantity,
                is_active, requires_staff_setup, setup_instructions)
            VALUES (:name, :description, :equipment_code, :total_quantity,
                true, :requires_staff_setup, NULL)
        """), item)
    logger.info(f"  Created {len(equipment_items)} room equipment items")


async def seed_rooms(db):
    """Update room hourly rates. SLC: $125/hr standard, $50/hr non-profit."""
    logger.info("Updating rooms with SLC rates...")

    # Fix sequence
    await db.execute(text("SELECT setval('rooms_id_seq', (SELECT COALESCE(MAX(id), 0) FROM rooms))"))

    # Update Community Room description with rate info
    await db.execute(text("""
        UPDATE rooms SET description = description || E'\n\nRates: $125/hr standard, $50/hr non-profit.'
        WHERE name = 'Community Room' AND description NOT LIKE '%Rates:%'
    """))

    # Add amphitheater if not exists
    result = await db.execute(text("SELECT id FROM rooms WHERE name LIKE '%Amphitheater%'"))
    if not result.scalar_one_or_none():
        await db.execute(text("""
            INSERT INTO rooms (name, description, room_type, capacity, is_active,
                requires_approval, max_duration_minutes, min_duration_minutes,
                advance_booking_days, wheelchair_accessible)
            VALUES ('Outdoor Amphitheater',
                'Outdoor performance space. Rates: $50/hr standard, $25/hr non-profit.',
                'event_space', 200, true, true, 480, 60, 30, true)
        """))
        logger.info("  Created: Outdoor Amphitheater")

    logger.info("  Done")


async def seed_makerspace_pricing(db):
    """Seed makerspace consumables with SLC Create Space pricing."""
    logger.info("Seeding makerspace consumable pricing...")

    consumables = [
        {"name": "Sublimation Paper 8.5x11", "category": "sublimation", "material_type": "paper",
         "unit": "sheets", "price_per_unit": Decimal("0.40"), "cost_per_unit": Decimal("0.15"),
         "quantity_in_stock": Decimal("200"), "reorder_threshold": Decimal("50")},
        {"name": "Sublimation Paper 11x17", "category": "sublimation", "material_type": "paper",
         "unit": "sheets", "price_per_unit": Decimal("0.50"), "cost_per_unit": Decimal("0.20"),
         "quantity_in_stock": Decimal("100"), "reorder_threshold": Decimal("25")},
        {"name": "3D Printing Filament (PLA)", "category": "3d_printing", "material_type": "filament",
         "unit": "grams", "price_per_unit": Decimal("0.06"), "cost_per_unit": Decimal("0.02"),
         "quantity_in_stock": Decimal("5000"), "reorder_threshold": Decimal("1000")},
        {"name": "Lamination Film", "category": "lamination", "material_type": "film",
         "unit": "feet", "price_per_unit": Decimal("0.30"), "cost_per_unit": Decimal("0.10"),
         "quantity_in_stock": Decimal("500"), "reorder_threshold": Decimal("100")},
        {"name": "Button Blanks (1-inch)", "category": "button_maker", "material_type": "metal",
         "unit": "pieces", "price_per_unit": Decimal("0.25"), "cost_per_unit": Decimal("0.08"),
         "quantity_in_stock": Decimal("300"), "reorder_threshold": Decimal("100")},
    ]

    for item in consumables:
        result = await db.execute(text(
            "SELECT id FROM makerspace_consumables WHERE name = :name"
        ), {"name": item["name"]})
        if result.scalar_one_or_none():
            await db.execute(text(
                "UPDATE makerspace_consumables SET price_per_unit = :price_per_unit, "
                "cost_per_unit = :cost_per_unit WHERE name = :name"
            ), item)
            logger.info(f"  Updated: {item['name']}")
        else:
            await db.execute(text("""
                INSERT INTO makerspace_consumables (name, category, material_type,
                    unit, price_per_unit, cost_per_unit, quantity_in_stock,
                    reorder_threshold, reorder_quantity, is_active)
                VALUES (:name, :category, :material_type,
                    :unit, :price_per_unit, :cost_per_unit, :quantity_in_stock,
                    :reorder_threshold, 100, true)
            """), item)
            logger.info(f"  Created: {item['name']}")

    # Update makerspace resources with hourly costs
    resource_rates = [
        ("Laser Cutter", Decimal("6.00"), Decimal("0.00")),  # $0.10/min = $6/hr
    ]
    for name, hourly, setup in resource_rates:
        await db.execute(text(
            "UPDATE makerspace_resources SET hourly_cost = :hourly, setup_fee = :setup "
            "WHERE name LIKE :pattern"
        ), {"hourly": hourly, "setup": setup, "pattern": f"%{name}%"})


async def seed_print_pricing(db):
    """Update print pricing to match SLC large format rates."""
    logger.info("Updating print pricing...")

    # Deactivate old pricing, create SLC-based
    await db.execute(text("UPDATE print_pricing SET is_active = false"))

    # Standard printing based on SLC rates
    await db.execute(text("""
        INSERT INTO print_pricing (blackwhite_price_per_page, color_price_per_page,
            discount_percentage_for_bulk, bulk_threshold_pages, minimum_charge,
            double_sided_discount_percentage, copy_machine_surcharge_percentage,
            is_active, effective_from, notes)
        VALUES (0.10, 0.75, 10, 50, 0.10, 0, 0, true, NOW(),
            'Standard pricing. Large format: 11x17=$1.50, 13x19=$2.00 per side.')
    """))
    logger.info("  Created standard print pricing")


async def seed_card_fees(db):
    """Store card fee schedule. Uses fee_waiver_eligibility or a config approach."""
    logger.info("Noting card fee schedule...")
    # Card fees are typically configuration, not table data.
    # Check if there's a settings/config table
    result = await db.execute(text(
        "SELECT table_name FROM information_schema.tables "
        "WHERE table_name IN ('system_settings', 'library_settings', 'fee_config', 'fee_schedule')"
    ))
    config_tables = [r[0] for r in result.fetchall()]

    if not config_tables:
        # Store in library_card_applications description or just log
        logger.info("  Card fees (reference only - no dedicated config table):")
        logger.info("    New Card: Free")
        logger.info("    Replacement: $1.00")
        logger.info("    Non-Resident 1mo: $15, 3mo: $45, 6mo: $90, 1yr: $180")
        logger.info("    Additional family: $5/person")
    else:
        logger.info(f"  Found config table: {config_tables}")


async def seed_supplies_for_sale(db):
    """Seed supplies available for purchase (book bags, flash drives, etc.)."""
    logger.info("Seeding supplies for sale...")

    # These could go in makerspace_consumables or a generic supplies table
    # Using makerspace_consumables with category='supplies_for_sale'
    supplies = [
        {"name": "Book Bag", "category": "supplies_for_sale", "material_type": "bag",
         "unit": "pieces", "price_per_unit": Decimal("2.00"), "cost_per_unit": Decimal("0.75"),
         "quantity_in_stock": Decimal("50"), "reorder_threshold": Decimal("10")},
        {"name": "Flash Drive (16GB)", "category": "supplies_for_sale", "material_type": "electronics",
         "unit": "pieces", "price_per_unit": Decimal("7.00"), "cost_per_unit": Decimal("3.00"),
         "quantity_in_stock": Decimal("30"), "reorder_threshold": Decimal("10")},
        {"name": "Earbuds", "category": "supplies_for_sale", "material_type": "electronics",
         "unit": "pieces", "price_per_unit": Decimal("5.00"), "cost_per_unit": Decimal("1.50"),
         "quantity_in_stock": Decimal("40"), "reorder_threshold": Decimal("10")},
        {"name": "SD Card (32GB)", "category": "supplies_for_sale", "material_type": "electronics",
         "unit": "pieces", "price_per_unit": Decimal("10.00"), "cost_per_unit": Decimal("4.00"),
         "quantity_in_stock": Decimal("20"), "reorder_threshold": Decimal("5")},
    ]

    for item in supplies:
        result = await db.execute(text(
            "SELECT id FROM makerspace_consumables WHERE name = :name"
        ), {"name": item["name"]})
        if result.scalar_one_or_none():
            await db.execute(text(
                "UPDATE makerspace_consumables SET price_per_unit = :price_per_unit "
                "WHERE name = :name"
            ), item)
            logger.info(f"  Updated: {item['name']}")
        else:
            await db.execute(text("""
                INSERT INTO makerspace_consumables (name, category, material_type,
                    unit, price_per_unit, cost_per_unit, quantity_in_stock,
                    reorder_threshold, reorder_quantity, is_active)
                VALUES (:name, :category, :material_type,
                    :unit, :price_per_unit, :cost_per_unit, :quantity_in_stock,
                    :reorder_threshold, 20, true)
            """), item)
            logger.info(f"  Created: {item['name']}")


async def main():
    logger.info("=" * 60)
    logger.info("SLC FEE SCHEDULE - FULL DATA SEED")
    logger.info("=" * 60)

    async with AsyncSessionLocal() as db:
        await seed_equipment_replacement_costs(db)
        await db.commit()

        await seed_room_equipment(db)
        await db.commit()

        await seed_rooms(db)
        await db.commit()

        await seed_makerspace_pricing(db)
        await db.commit()

        await seed_print_pricing(db)
        await db.commit()

        await seed_card_fees(db)
        await db.commit()

        await seed_supplies_for_sale(db)
        await db.commit()

        # Summary
        logger.info("\n" + "=" * 60)
        logger.info("SUMMARY")
        logger.info("=" * 60)

        result = await db.execute(text("SELECT COUNT(*) FROM equipment"))
        logger.info(f"Equipment items: {result.scalar()}")

        result = await db.execute(text("SELECT COUNT(*) FROM room_equipment"))
        logger.info(f"Room equipment: {result.scalar()}")

        result = await db.execute(text("SELECT COUNT(*) FROM makerspace_consumables"))
        logger.info(f"Makerspace consumables: {result.scalar()}")

        result = await db.execute(text("SELECT COUNT(*) FROM print_pricing WHERE is_active = true"))
        logger.info(f"Active print pricing: {result.scalar()}")

        result = await db.execute(text("SELECT COUNT(*) FROM rooms"))
        logger.info(f"Rooms: {result.scalar()}")

        logger.info("\nDone!")


if __name__ == "__main__":
    asyncio.run(main())
