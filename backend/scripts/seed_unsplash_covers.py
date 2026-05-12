#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Set cover_url to Unsplash images for all catalog items."""
import sys
from pathlib import Path
import asyncio

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select, update
from app.core.database import AsyncSessionLocal
from app.models.catalog import CatalogItem

# Unsplash params: w=400&h=600&fit=crop gives consistent book-cover aspect ratio
U = "https://images.unsplash.com/photo-"
S = "?w=400&h=600&fit=crop"

# Map item ID -> Unsplash photo ID
# Curated per title/genre for visual relevance
COVERS = {
    # === BOOKS: Literary/General Fiction (1-10) ===
    1: f"{U}1544947950-fa07a98d237f{S}",    # The Last Lantern on Birch Street - lantern/street
    2: f"{U}1509266272358-7701da638078{S}", # Murder at the Maple Festival - autumn/festival
    3: f"{U}1507842217343-583bb7270b66{S}", # A Thief Among the Stacks - library stacks
    4: f"{U}1501785888108-af375e61b83c{S}", # Cold River Crossing - winter river
    5: f"{U}1518780664697-55e3ad937233{S}", # The Quiet Neighbor - suburban house
    6: f"{U}1490750967868-88aa4f44baee{S}", # Wildflower Season - wildflowers
    7: f"{U}1507400492013-162706c8c05e{S}", # Second Chance at Starlight - starry sky
    8: f"{U}1517433670267-08bbd4be890f{S}", # The Bakery on Vine - bakery
    9: f"{U}1455390582262-044cdead277a{S}", # Letters Unsent - old letters
    10: f"{U}1506905925346-21bda4d32df4{S}", # Harbor Lights - harbor at dusk

    # === BOOKS: Sci-Fi/Thriller (11-15) ===
    11: f"{U}1451187580459-43490279c0fa{S}", # The Last Signal - radio tower
    12: f"{U}1518709766631-a6a7f45921c3{S}", # Rust and Ruin - abandoned building
    13: f"{U}1550751827-4bd374c3f58b{S}",    # The Memory Market - surreal cityscape
    14: f"{U}1446776811953-b23d57bd21aa{S}", # Orbital Decay - space/orbit
    15: f"{U}1464226184884-fa280b87c399{S}", # Seedbank - seeds/agriculture

    # === BOOKS: Literary Nonfiction/Self-Help (16-20) ===
    16: f"{U}1499209974431-9dddcece7f88{S}", # The Weight of Ordinary Things - still life
    17: f"{U}1509440159596-0249088772ff{S}", # Still Life with Bread Crumbs - bread
    18: f"{U}1529156069898-49953e39b3ac{S}", # Borderlands of Belonging - landscape border
    19: f"{U}1494438639946-1ebd1d20bf85{S}", # The Glass Hours - hourglass
    20: f"{U}1432405972618-c6b0c1d879f7{S}", # What the River Carries - river

    # === BOOKS: Thriller/Mystery (21-25) ===
    21: f"{U}1509281373149-e957c6296406{S}", # Dead Drop - dark alley
    22: f"{U}1485710952428-5405251e0969{S}", # No Safe Distance - binoculars/surveillance
    23: f"{U}1558618666-fcd25c85f82e{S}",    # Blackout Protocol - dark city
    24: f"{U}1589578527966-fdac0f44566c{S}", # The Fourth Witness - courtroom
    25: f"{U}1504307651254-35680f356dfd{S}", # Under False Ground - underground tunnel

    # === BOOKS: Ohio/Regional History (26-30) ===
    26: f"{U}1513828583688-c52600861ec4{S}", # Iron and Fire: Rise of Ohio Industry - steel mill
    27: f"{U}1530281700549-e82e7bf110d6{S}", # The Underground Road - underground railroad
    28: f"{U}1461360228754-6e81c478b882{S}", # Crossroads of Empire - old crossroads
    29: f"{U}1509967419530-da38b4704bc6{S}", # Women of the Western Reserve - historical women
    30: f"{U}1547683905-f686c1d32f2f{S}",    # The Flood That Changed Everything - flood

    # === BOOKS: Nature/Science (31-35) ===
    31: f"{U}1416879595882-3373a0480b5b{S}", # The Hidden Life of Soil - soil/garden
    32: f"{U}1532968961962-8a0cb3a2d4f0{S}", # Stargazing for Beginners - stargazing
    33: f"{U}1534088568595-a066f410bcda{S}", # The Weather Makers - weather/clouds
    34: f"{U}1444464666168-49d633b86797{S}", # Backyard Birds of Ohio - bird
    35: f"{U}1530026405186-ed1f139313f8{S}", # The Gene Explained - DNA/science

    # === BOOKS: Cooking (36-40) ===
    36: f"{U}1466637574441-749b8f19452f{S}", # The Midwestern Table - dinner table
    37: f"{U}1509440159596-0249088772ff{S}", # Bread Every Day - bread loaves
    38: f"{U}1472851294608-062f824d29cc{S}", # Preserving the Harvest - canning jars
    39: f"{U}1547592166-23ac45744acd{S}",    # One Pot Comfort - one pot meal
    40: f"{U}1518843875459-f738682238a6{S}", # Vegetable Gardener's Cookbook - vegetables

    # === BOOKS: Biography/Memoir (41-45) ===
    41: f"{U}1508921340878-0e2eea73e0b1{S}", # Against the Current: Harriet Tubman - river path
    42: f"{U}1481627834876-b7833e8f5570{S}", # The Librarian of Congress - library
    43: f"{U}1501436513145-8171d310299a{S}", # Chasing the Light - sunrise
    44: f"{U}1506905925346-21bda4d32df4{S}", # The Quiet Radical - contemplative
    45: f"{U}1504307651254-35680f356dfd{S}", # Building Something - construction

    # === BOOKS: Self-Help/Personal Development (46-50) ===
    46: f"{U}1506126613408-ece874002e96{S}", # The Art of Slowing Down - peaceful nature
    47: f"{U}1484480974693-6ca0a78fb36b{S}", # Boundaries for Real Life - fence/boundary
    48: f"{U}1554224155-6726b3ff858f{S}",    # Financial Literacy - money/finance
    49: f"{U}1499209974431-9dddcece7f88{S}", # Rebuilding After Burnout - sunrise
    50: f"{U}1503676260728-1c00da094a0b{S}", # The Neurodivergent Edge - colorful brain art

    # === AUDIOBOOKS (51-60) - headphones/audio themed variants ===
    51: f"{U}1478737270239-2f02b77fc618{S}", # Last Lantern (audio) - headphones + book
    52: f"{U}1490750967868-88aa4f44baee{S}", # Wildflower Season (audio) - wildflowers
    53: f"{U}1509281373149-e957c6296406{S}", # Dead Drop (audio) - dark scene
    54: f"{U}1506126613408-ece874002e96{S}", # Art of Slowing Down (audio) - peaceful
    55: f"{U}1518709766631-a6a7f45921c3{S}", # Rust and Ruin (audio) - ruins
    56: f"{U}1529156069898-49953e39b3ac{S}", # Borderlands (audio) - landscape
    57: f"{U}1503676260728-1c00da094a0b{S}", # Neurodivergent Edge (audio) - colorful
    58: f"{U}1509266272358-7701da638078{S}", # Murder at Maple (audio) - autumn
    59: f"{U}1466637574441-749b8f19452f{S}", # Midwestern Table (audio) - dinner
    60: f"{U}1558618666-fcd25c85f82e{S}",    # Blackout Protocol (audio) - dark city

    # === DVDs (61-68) ===
    61: f"{U}1518780664697-55e3ad937233{S}", # Echoes of Home - cozy house
    62: f"{U}1478760329108-5c3ed9d495a0{S}", # Night Shift - night cityscape
    63: f"{U}1472396961693-142e6e269027{S}", # Great Outdoors: National Parks - national park
    64: f"{U}1527224857830-43a7acc85260{S}", # Laugh Track - comedy/laughter
    65: f"{U}1503454537195-1dcabb73ffb9{S}", # Little Wonders - child wonder
    66: f"{U}1513828583688-c52600861ec4{S}", # Iron Valley - steel/industrial
    67: f"{U}1446776811953-b23d57bd21aa{S}", # Starbound - space
    68: f"{U}1509440159596-0249088772ff{S}", # The Art of Bread - bread making

    # === BLU-RAYS (69-72) ===
    69: f"{U}1518780664697-55e3ad937233{S}", # Echoes of Home (BR) - cozy house
    70: f"{U}1472396961693-142e6e269027{S}", # Great Outdoors (BR) - national park
    71: f"{U}1503454537195-1dcabb73ffb9{S}", # Little Wonders (BR) - child wonder
    72: f"{U}1446776811953-b23d57bd21aa{S}", # Starbound (BR) - space

    # === CDs (73-77) ===
    73: f"{U}1493225457124-a3eb161ffa5f{S}", # Ohio Roots - vinyl/music
    74: f"{U}1511379938547-c1f69419868d{S}", # Midnight Serenade - jazz/night
    75: f"{U}1504700610630-7bd262df2a67{S}", # Appalachian Morning - mountain morning
    76: f"{U}1507838153414-b4b713384a76{S}", # Classical Calm - piano/classical
    77: f"{U}1503454537195-1dcabb73ffb9{S}", # Storytime Singalong - children singing

    # === VINYL (78-80) ===
    78: f"{U}1493225457124-a3eb161ffa5f{S}", # Ohio Roots (vinyl) - vinyl records
    79: f"{U}1511379938547-c1f69419868d{S}", # Midnight Serenade (vinyl) - jazz
    80: f"{U}1504700610630-7bd262df2a67{S}", # Appalachian Morning (vinyl) - mountains

    # === MAGAZINES (81-88) ===
    81: f"{U}1504711434969-e33886168d8c{S}", # Time - clock/time
    82: f"{U}1469854523086-cc02fe5d8800{S}", # National Geographic - landscape
    83: f"{U}1529156069898-49953e39b3ac{S}", # People - group of people
    84: f"{U}1558618666-fcd25c85f82e{S}",    # Better Homes & Gardens - garden
    85: f"{U}1530026405186-ed1f139313f8{S}", # Scientific American - science lab
    86: f"{U}1570168007204-dfb528c6958f{S}", # Ohio Magazine - ohio landscape
    87: f"{U}1554224155-6726b3ff858f{S}",    # Consumer Reports - products
    88: f"{U}1503454537195-1dcabb73ffb9{S}", # Highlights for Children - kids activities

    # === GAMES (89-92) ===
    89: f"{U}1566694271453-390536dd1f0d{S}", # Ticket to Ride - board game/trains
    90: f"{U}1611371805429-8b5c1b2c34ba{S}", # Codenames - spy/words
    91: f"{U}1444464666168-49d633b86797{S}", # Wingspan - birds
    92: f"{U}1584036561566-baf8f5f1b144{S}", # Pandemic - globe/medical

    # === EQUIPMENT (93-96) ===
    93: f"{U}1588872657578-7efd1f1555ed{S}", # Chromebook Laptop - laptop
    94: f"{U}1478720568477-152d9b164e26{S}", # Portable Projector - projector
    95: f"{U}1544197150-b99a580bb7a8{S}",    # Mobile WiFi Hotspot - wifi device
    96: f"{U}1532968961962-8a0cb3a2d4f0{S}", # Telescope - telescope/stars

    # === KITS (97-100) ===
    97: f"{U}1503454537195-1dcabb73ffb9{S}",  # Storytime Under the Sea - ocean/kids
    98: f"{U}1517694712202-14dd9538aa97{S}",  # STEM Circuits & Code - coding
    99: f"{U}1513364776144-60967b0f800f{S}",  # Craft Kit: Watercolors - watercolor painting
    100: f"{U}1416879595882-3373a0480b5b{S}", # Garden Starter Kit - garden

    # === GRAPHIC NOVELS: Saga (101-103) ===
    101: f"{U}1531259683007-016a7b628fc3{S}", # Saga Vol 1 - sci-fi art
    102: f"{U}1531259683007-016a7b628fc3{S}", # Saga Vol 2
    103: f"{U}1531259683007-016a7b628fc3{S}", # Saga Vol 3

    # === GRAPHIC NOVELS: Maus (104-106) ===
    104: f"{U}1504711434969-e33886168d8c{S}", # Maus I - historical/dark
    105: f"{U}1504711434969-e33886168d8c{S}", # Maus II
    106: f"{U}1504711434969-e33886168d8c{S}", # Complete Maus

    # === GRAPHIC NOVELS: Sandman (107-109) ===
    107: f"{U}1507400492013-162706c8c05e{S}", # Sandman Vol 1 - dreamy/dark sky
    108: f"{U}1507400492013-162706c8c05e{S}", # Sandman Vol 2
    109: f"{U}1507400492013-162706c8c05e{S}", # Sandman Vol 3

    # === GRAPHIC NOVELS: March (110-112) ===
    110: f"{U}1530281700549-e82e7bf110d6{S}", # March Book One - civil rights
    111: f"{U}1530281700549-e82e7bf110d6{S}", # March Book Two
    112: f"{U}1530281700549-e82e7bf110d6{S}", # March Book Three

    # === GRAPHIC NOVELS: Persepolis (113-115) ===
    113: f"{U}1461360228754-6e81c478b882{S}", # Persepolis - Middle East
    114: f"{U}1461360228754-6e81c478b882{S}", # Persepolis 2
    115: f"{U}1461360228754-6e81c478b882{S}", # Complete Persepolis

    # === CHILDREN'S BOOKS (116-125) ===
    116: f"{U}1446776811953-b23d57bd21aa{S}", # Rocket Girl: Mae Among Stars - space
    117: f"{U}1503676260728-1c00da094a0b{S}", # Fastest Wheelchair in School - colorful
    118: f"{U}1466637574441-749b8f19452f{S}", # Abuela's Magic Kitchen - kitchen/cooking
    119: f"{U}1503454537195-1dcabb73ffb9{S}", # Two Dads and a Dinosaur - playful
    120: f"{U}1507400492013-162706c8c05e{S}", # Stargazer: Navajo Sky Story - stars
    121: f"{U}1503676260728-1c00da094a0b{S}", # My Name Is Not "Hey You" - colorful
    122: f"{U}1507842217343-583bb7270b66{S}", # The Quiet Readers Club - reading
    123: f"{U}1503676260728-1c00da094a0b{S}", # Benny's Hearing Aids - colorful kids
    124: f"{U}1507400492013-162706c8c05e{S}", # Sisters of the Crescent Moon - moon
    125: f"{U}1503676260728-1c00da094a0b{S}", # Wheels, Wings, Wonderful - colorful

    # === CHILDREN'S NONFICTION (126-131) ===
    126: f"{U}1446776811953-b23d57bd21aa{S}", # Mae Among the Stars - space
    127: f"{U}1446776811953-b23d57bd21aa{S}", # Counting on Katherine - space
    128: f"{U}1517694712202-14dd9538aa97{S}", # A Computer Called Katherine - computer
    129: f"{U}1446776811953-b23d57bd21aa{S}", # Hidden Figures - space
    130: f"{U}1446776811953-b23d57bd21aa{S}", # Astronaut Annie - space
    131: f"{U}1446776811953-b23d57bd21aa{S}", # The Darkest Dark - dark sky

    # === LARGE PRINT / YA EDITIONS (132-138) ===
    132: f"{U}1509266272358-7701da638078{S}", # Death on the Nile LP - mystery
    133: f"{U}1509266272358-7701da638078{S}", # Thursday Murder Club LP - mystery
    134: f"{U}1509266272358-7701da638078{S}", # The Maid LP - mystery
    135: f"{U}1530026405186-ed1f139313f8{S}", # Code Breaker YA - science
    136: f"{U}1446776811953-b23d57bd21aa{S}", # Hidden Figures YR - space
    137: f"{U}1416879595882-3373a0480b5b{S}", # Braiding Sweetgrass YA - nature
    138: f"{U}1530026405186-ed1f139313f8{S}", # What If? 2 - science

    # === TOOLS (139-141) ===
    139: f"{U}1504148455328-c376907d081c{S}", # DeWalt Drill #1 - power drill
    140: f"{U}1504148455328-c376907d081c{S}", # DeWalt Drill #2 - power drill
    141: f"{U}1504148455328-c376907d081c{S}", # Bosch Table Saw - power tools

    # === EQUIPMENT (142-163) ===
    142: f"{U}1631549916768-4119b2e5f926{S}", # Blood Pressure Monitor - health device
    145: f"{U}1526170375885-4d8ecf77b99f{S}", # GoPro 11 Kit - action camera
    146: f"{U}1621494547431-c8efc5e0a0d5{S}", # Nature Exploration Kit - nature/binoculars
    147: f"{U}1556761223-4c4282c73f77{S}",    # Pasta Maker Kit - pasta making
    148: f"{U}1513836279014-a89f7a76ae86{S}", # HappyLight Therapy Lamp - light therapy
    149: f"{U}1621303837174-89787a7d4729{S}", # Cake Pan: Castle - cake/baking
    150: f"{U}1621303837174-89787a7d4729{S}", # Cake Pan: Train
    151: f"{U}1621303837174-89787a7d4729{S}", # Cake Pan: Number Set
    152: f"{U}1621303837174-89787a7d4729{S}", # Cake Pan: Sports Ball
    153: f"{U}1510915361894-db8b60106cb1{S}", # Ukulele Starter Kit - ukulele
    154: f"{U}1510915361894-db8b60106cb1{S}", # Ukulele Starter Kit #2
    155: f"{U}1581093458791-9d42e3c7e117{S}", # Radon Test Kit - home testing
    156: f"{U}1473341304170-971dccb5ac1e{S}", # Thermal Imaging Camera - thermal
    157: f"{U}1504148455328-c376907d081c{S}", # Stud Finder Kit - tools
    158: f"{U}1473341304170-971dccb5ac1e{S}", # Sound Level Meter - electronics
    159: f"{U}1516035069371-29a1b244cc32{S}", # Ring Light + Tripod - photography
    160: f"{U}1554068865-24cecd4e34b7{S}",    # Pickleball Set - pickleball
    161: f"{U}1560343776-a83f2fc4a16b{S}",    # Cornhole Board Set - cornhole
    162: f"{U}1526290766257-c015850e0efc{S}", # Inflatable Paddleboard - paddleboard
    163: f"{U}1452587925148-ce544e77e70d{S}", # Sewing Machine - sewing

    # === KITS (164-168) ===
    164: f"{U}1472396961693-142e6e269027{S}", # Ohio State Parks Pass - state park
    165: f"{U}1554907984-15263bfd63bd{S}",    # Museum Pass: Cleveland Museum - art museum
    166: f"{U}1416879595882-3373a0480b5b{S}", # Seed Library: Vegetable - seeds
    167: f"{U}1466692476868-aef1dfb1e735{S}", # Seed Library: Herb - herbs
    168: f"{U}1490750967868-88aa4f44baee{S}", # Seed Library: Pollinator - flowers
}


async def seed():
    print("Updating all catalog items to Unsplash cover URLs...")

    async with AsyncSessionLocal() as session:
        result = await session.execute(select(CatalogItem))
        items = result.scalars().all()

        updated = 0
        skipped = []

        for item in items:
            url = COVERS.get(item.id)
            if url:
                item.cover_url = url
                updated += 1
            else:
                skipped.append(f"  ID {item.id}: {item.title}")

        await session.commit()
        print(f"Updated {updated}/{len(items)} items.")
        if skipped:
            print(f"No mapping for {len(skipped)} items:")
            for s in skipped:
                print(s)


if __name__ == "__main__":
    asyncio.run(seed())
