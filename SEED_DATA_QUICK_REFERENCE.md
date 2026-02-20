# LSC Library Seed Data - Quick Reference

## 📊 Current Status (Feb 20, 2026)
- **Items Seeded**: 25
- **Item Types**: 4 of 16 possible
- **Branches Created**: 0 of 4 needed
- **Coverage**: ~25% complete

## ✅ What's Already Seeded (25 items)

### Books (20)
- Diverse contemporary & classic fiction
- Non-fiction (mental health, history, cooking, philosophy)
- Young Adult (poetry, coming-of-age, dystopian)
- Graphic novels (Gender Queer, The Magic Fish)

**Authors**: Kaliane Bradley, Miranda July, Devon Price, Barbara Kingsolver, and more

### Audiobooks (2)
- "Tomorrow, and Tomorrow, and Tomorrow" (Gabrielle Zevin)
- "Demon Copperhead" (Barbara Kingsolver)

### DVDs (2)
- "Everything Everywhere All at Once" (Oscar winner)
- "Autism in Love" (Documentary)

### Board Games (1)
- "Wingspan" (award-winning bird game)

## ❌ Missing Item Types (Must Add)

1. **Large Print Books** (0/10)
2. **eBooks** (0/6)
3. **CDs/Vinyl** (0/8)
4. **Magazines** (0/6)
5. **Manga** (0/12) ← Japanese comics with volume tracking
6. **Video Games** (1/9) ← Need 8 more
7. **Equipment** (0/5) ← Laptops, hotspots, tablets, cameras
8. **Kits** (0/7) ← STEM, book club, maker kits
9. **Graphic Novels** (0/4+) ← Separate section
10. **Blu-ray** (0/2)
11. **Maps & Atlases** (0/3)
12. **Microfilm** (0/2)

## 🚀 How to Fix It

### Step 1: Create Branches (if needed)
```bash
docker exec lsc-backend python -m app.seeds.cli bootstrap
```

This creates:
- MAIN (central library)
- NORTH1 (northern branch)
- NORTH2 (northeast branch)
- SOUTH1 (southern branch)

### Step 2: Add All Missing Item Types
```bash
docker exec lsc-backend python scripts/seed_comprehensive_all_types.py
```

This adds:
- 10 large print books (accessibility)
- 6 eBooks (digital)
- 8 music items (CDs & vinyl)
- 6 magazines (current issues)
- 12 manga volumes (youth collection)
- 8 video games
- 5 equipment items
- 7 kits (STEM, book clubs, maker)
- 2 Blu-ray films
- 3 maps & atlases
- 2 microfilm items
- 8 more board games

**Result**: 130+ items across 12+ item types

## 📁 Documentation

### For Detailed Info:
1. `SEED_DATA_AUDIT_REPORT.md` - Full audit with priority tiers
2. `SEED_VERIFICATION_SUMMARY.md` - Implementation plan
3. `seed_comprehensive_all_types.py` - Enhanced seeding script

### Location:
```
/opt/lsc/backend/SEED_DATA_AUDIT_REPORT.md
/opt/lsc/backend/SEED_VERIFICATION_SUMMARY.md
/opt/lsc/backend/scripts/seed_comprehensive_all_types.py
```

## 🔍 Check What Exists

### Current Items by Type
```bash
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT item_type, COUNT(*) as count FROM catalog_items GROUP BY item_type ORDER BY count DESC;"
```

### Branches
```bash
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT code, name FROM branches ORDER BY code;"
```

## 📋 Quick Facts

| Aspect | Status | Notes |
|--------|--------|-------|
| **Current Items** | 25 | All cataloged ✅ |
| **Item Types** | 4/16 | Books, audiobooks, DVDs, games |
| **Branches** | 0/4 | Need bootstrap seeder |
| **Large Print** | 0 | Critical for accessibility |
| **eBooks** | 0 | Digital access missing |
| **Manga** | 0 | Youth collection gap |
| **Equipment** | 0 | Laptop/hotspot programs blocked |
| **Metadata** | 80% | ISBN, Dewey, subjects complete |

## 💡 Key Gaps

🚨 **Critical:**
- No branches (items unassigned)
- No accessibility formats (large print, ebooks)
- No equipment for digital access programs
- No kits for community programming

⚠️ **Important:**
- Limited game variety (need 8 more)
- No manga for youth collection
- No music media (CDs, vinyl)
- No reference materials (maps, microfilm)

## 🎯 Next Actions (in order)

1. ✅ Review audit documents
2. ✅ Run `python -m app.seeds.cli bootstrap` (if branches empty)
3. ✅ Run `python scripts/seed_comprehensive_all_types.py`
4. ✅ Verify with query: `SELECT item_type, COUNT(*) FROM catalog_items GROUP BY item_type`
5. ✅ Test frontend displays all types
6. ✅ Distribute items across branches
7. ✅ Vary item status (available, checked out, etc.)

## 📞 Files & Locations

```
Primary Documentation:
  /opt/lsc/backend/SEED_DATA_AUDIT_REPORT.md
  /opt/lsc/backend/SEED_VERIFICATION_SUMMARY.md
  /opt/lsc/SEED_DATA_QUICK_REFERENCE.md (this file)

Seeding Scripts:
  /opt/lsc/backend/scripts/seed_comprehensive_all_types.py (new)
  /opt/lsc/backend/scripts/seed_comprehensive.py (existing)
  /opt/lsc/backend/app/seeds/bootstrap_library_system.py (bootstrap)
```

---

**Last Updated**: 2026-02-20
**Report**: Complete and ready for implementation
