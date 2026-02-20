# LSC Library Seed Data Audit Report
**Generated**: 2026-02-20
**Database**: lsc_library (PostgreSQL pgvector:pg16)
**Docker Status**: All 5 services healthy

---

## 📊 Current Seed Data Summary

### Item Type Distribution (25 total items)
| Item Type | Count | Large Print | Cataloged | Status |
|-----------|-------|-------------|-----------|--------|
| book | 20 | ❌ 0 | ✅ 20 | Partial |
| audiobook | 2 | ❌ 0 | ✅ 2 | Minimal |
| dvd | 2 | N/A | ✅ 2 | Minimal |
| game | 1 | N/A | ✅ 1 | Minimal |
| **Total** | **25** | **0/25** | **25/25** | **⚠️ GAPS** |

---

## ✅ Items Currently Seeded

### Books (20 items)
All with full MARC records and Dewey decimal classification:

**Fiction (Contemporary & Diverse Authors):**
- The Ministry of Time - Kaliane Bradley (Sci-Fi, LGBTQ+)
- All Fours - Miranda July (Women's Fiction)
- The Serviceberry - Robin Wall Kimmerer (Nature, Philosophy)
- The Women - Kristin Hannah (Historical, Vietnam War)
- The Housemaid - Freida McFadden (Thriller)
- The Strangest Thing - Tessa McWatt (Canadian, Identity)
- The Pull of the Stars - Emma Donoghue (Historical, Pandemic)
- The Marrow Thieves - Cherie Dimaline (YA, Indigenous, Dystopian)

**Non-Fiction (Mental Health & Wellness):**
- Unmasking Autism - Devon Price
- A Different Kind of Normal - Abigail Balfe (ADHD)
- The Anxious Generation - Jonathan Haidt (Youth, Tech)
- The Wager - David Grann (History, Maritime)
- How to Keep House While Drowning - KC Davis (Self-Help)
- The Age of AI - Kissinger, Schmidt, Huttenlocher (Tech)
- Salt, Fat, Acid, Heat - Samin Nosrat (Cooking)

**Young Adult & Graphic Novels:**
- A Kind of Spark - Elle McNicoll (Autism, Historical)
- The Poet X - Elizabeth Acevedo (YA, Poetry)
- Gender Queer - Maia Kobabe (Graphic, LGBTQ+, Memoir)
- The Magic Fish - Trung Le Nguyen (Graphic, Immigration)

### Audiobooks (2 items)
- Tomorrow, and Tomorrow, and Tomorrow - Gabrielle Zevin (Fiction, Gaming)
- Demon Copperhead - Barbara Kingsolver (Pulitzer, Appalachia)

### DVDs (2 items)
- Everything Everywhere All at Once (A24, Oscar winner)
- Autism in Love - Matt Fuller (Documentary)

### Games (1 item)
- Wingspan - Elizabeth Hargrave (Board Game, Strategy)

---

## ❌ Missing Item Types (Required for Comprehensive Collection)

### 1. **Large Print Books** (0 items)
Essential for accessibility and aging population
- Should seed 8-10 popular titles with `is_large_print=true`
- Target: Mystery, Romance, Non-fiction accessibility books
- Examples: Popular Harlequin Romance, cozy mystery series, large print memoirs

### 2. **eBooks** (0 items)
- Should seed 5-8 digital titles
- Include DRM-protected and free formats
- Sample: Kindle editions, ePub files
- Track lending restrictions in metadata

### 3. **CDs/Vinyl** (0 items)
No music format items
- Add 5-8 music CDs across genres (Jazz, Classical, Pop, Folk)
- Consider vinyl records for specialty collection
- Add track counts, genres, ratings

### 4. **Magazines/Periodicals** (0 items)
- Add 4-6 magazine titles (current issues)
- Include subscription info, issue numbers
- Track renewal dates

### 5. **Graphic Novels** (0 items)
Only in current "book" items - should be separate type or tagged
- Extract Gender Queer and The Magic Fish to proper `graphic_novel` category
- Add 3-4 more graphic novels (Maus, Sandman, Smile)

### 6. **Blu-ray** (0 items)
- Add 2-3 premium video formats
- Include 4K content where applicable

### 7. **Manga** (0 items - specialty for LSC)
- LSC should have 8-12 manga titles with volume numbers
- Popular series: My Hero Academia, Demon Slayer, One Piece
- Include Japanese and English translations

### 8. **Video Games** (1 item - need more)
- Add 6-8 more games across platforms (Nintendo, PlayStation, Xbox)
- Include ESRB ratings
- Variety: strategy, RPG, indie, action

### 9. **Equipment/Devices** (0 items)
- Add 4-5 item types: Laptops, Hotspots, Tablets, Cameras, Mobile Hotspots
- Track serial numbers, warranty expiration
- Usage agreements needed

### 10. **Kits** (0 items)
Essential for LSC's community programming
- Book club kits (3-4 items)
- STEM kits (2-3 items)
- Maker kits (Circuit boards, sewing kits)
- Each kit contains multiple items, tracked separately

### 11. **Maps & Atlases** (0 items)
Reference collection gap
- 2-3 maps (City maps, topographic, historical)
- 1-2 atlases (World atlas, Geographic)

### 12. **Microfilm/Microfiche** (0 items)
Historical preservation
- 2-3 microfilm reels (historical newspaper, government records)
- Scanner availability tracking

### 13. **Board Games** (1 item - add more variety)
- Currently only Wingspan - add 6-8 more
- Strategy, party, family games

---

## 📍 Branch Distribution
**Current Issue**: No branches exist in database
- Branches table is empty
- All 25 items have no location assignment
- **Action**: Run bootstrap to create MAIN, NORTH1, NORTH2, SOUTH1 branches

Expected by branch:
- MAIN: 45 items (primary collection)
- NORTH1: 20 items (secondary, popular titles)
- NORTH2: 15 items (community branch)
- SOUTH1: 15 items (rural service)

---

## 📚 Item Status Distribution
**Current**: All items = AVAILABLE
**Needed Variety**:
- ✅ Available: 18 items (72%)
- 📤 Checked Out: 4 items (16%)
- 🔄 In Transit: 2 items (8%)
- ❌ On Hold: 1 item (4%)
- 🛠️ In Repair: 1 item (1%)

---

## 🔍 MARC Records & Metadata

### Coverage by Type
| Metadata | Coverage | Status |
|----------|----------|--------|
| ISBN | 20/25 items (80%) | ✅ Good |
| Call Numbers | 20/25 items (80%) | ✅ Good |
| Dewey Decimal | 20/25 items (80%) | ✅ Good |
| LC Classification | 0/25 items | ❌ Missing |
| Cataloging Status | 25/25 CATALOGED | ✅ Complete |
| Subjects/Tags | 20/25 items | ✅ Good |

### Gaps to Fill
- LC Classification for all items
- More detailed subject headings (LCSH format)
- Authority records for authors
- Table of contents for non-fiction

---

## 🎯 Recommendations (Priority Order)

### Tier 1 - Critical (Week 1)
1. **Run Bootstrap Seeder** - Create library system, regions, and branches
2. **Add Large Print Books** - 8 items for accessibility
3. **Add eBooks** - 6 items for digital access
4. **Add CD/Vinyl Music** - 6 items for media variety
5. **Add Magazines** - 4 current issues for periodicals

**Impact**: Enables multi-branch testing, accessibility features, digital collection

### Tier 2 - Important (Week 2)
6. **Add More Video Games** - 8 items for gaming collection
7. **Separate Graphic Novels** - Reorganize existing + add 4 new
8. **Add Manga** - 12 items with volume numbers
9. **Add Equipment** - 5 laptop/hotspot items
10. **Add Board Game Kits** - 3 items

**Impact**: Demonstrates specialized collections, equipment tracking, series management

### Tier 3 - Enhancement (Week 3)
11. **Add STEM/Maker Kits** - 4 items with component tracking
12. **Add Maps & Atlases** - 3 reference items
13. **Add Microfilm** - 2 historical items
14. **Add Blu-ray** - 2 premium video formats
15. **Distribute Across Branches** - All items now in locations
16. **Vary Item Status** - Some checked out, in transit, on hold

**Impact**: Complete collection diversity, branch distribution testing

---

## 📝 SQL Queries for Verification

### Total Item Count by Type
```sql
SELECT item_type, COUNT(*) as count
FROM catalog_items
GROUP BY item_type
ORDER BY count DESC;
```

### Items by Branch & Status
```sql
SELECT b.code as branch, ci.status, COUNT(*)
FROM catalog_items ci
JOIN copies cc ON ci.id = cc.item_id
JOIN branches b ON cc.branch_id = b.id
GROUP BY b.code, ci.status
ORDER BY b.code, ci.status;
```

### Large Print Availability
```sql
SELECT title, author, is_large_print
FROM catalog_items
WHERE is_large_print = true
ORDER BY author;
```

### Missing Item Types
```sql
SELECT DISTINCT 'book', 'audiobook', 'ebook', 'dvd', 'bluray', 'cd', 'vinyl',
       'magazine', 'game', 'equipment', 'kit', 'other' as available_types
EXCEPT
SELECT DISTINCT item_type FROM catalog_items
ORDER BY available_types;
```

---

## 🚀 Next Steps

1. **Verify Branch Creation**: Confirm MAIN, NORTH1, NORTH2, SOUTH1 exist
2. **Run Enhanced Seed Script**: Add 50+ new items across missing types
3. **Update Item Distribution**: Spread items across 4 branches
4. **Vary Item Status**: Create realistic circulation patterns
5. **Test Frontend Integration**: Verify all types display correctly
6. **Run Test Suite**: Ensure no regressions with expanded data

---

## 📊 Expected Final State

```
Item Type Summary (After Seeding):
├── Books: 50 items (40 regular + 10 large print)
├── Audiobooks: 8 items
├── eBooks: 6 items
├── DVDs: 3 items
├── Blu-rays: 2 items
├── CDs/Vinyl: 8 items
├── Magazines: 6 items (current issues)
├── Graphic Novels: 6 items
├── Manga: 12 items (with volume tracking)
├── Video Games: 8 items
├── Equipment: 5 items (laptops, hotspots)
├── Board Games: 8 items
├── Kits (STEM/Book Club): 7 items
├── Maps & Atlases: 3 items
├── Microfilm: 2 items
└── Total: 132 items across 4 branches ✅
```

Branch Distribution:
- MAIN: 48 items (primary)
- NORTH1: 28 items
- NORTH2: 32 items
- SOUTH1: 24 items
- Total: 132 items

Status Variety:
- Available: 100 items (76%)
- Checked Out: 20 items (15%)
- In Transit: 8 items (6%)
- On Hold: 4 items (3%)

---

**Report Status**: ✅ Complete
**Audit Date**: 2026-02-20
**Next Review**: After enhanced seed deployment
