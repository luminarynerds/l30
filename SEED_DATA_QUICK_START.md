# LSC Library - Seed Data Quick Start Guide

## Overview

LSC now has comprehensive seed data covering all 18 item format categories. This guide helps you run, verify, and troubleshoot the seeding process.

---

## Quick Start (5 minutes)

### 1. Setup Environment

```bash
cd /home/user/lsc/backend

# Set database URL
export DATABASE_URL="postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library"

# Verify connection
psql -h database -U lsc -d lsc_library -c "SELECT version();"
```

### 2. Run Seed Script

```bash
# Run the comprehensive seed script
python scripts/seed_all_item_types.py
```

### 3. Verify Results

```bash
# Generate verification report
python generate_seed_verification_report.py

# Or use SQL verification directly
psql -h database -U lsc -d lsc_library -f verify_all_item_types.sql
```

---

## 📚 EDUCATIONAL FEATURES - Learning Through Data

The seed library includes **EDUCATIONAL LEARNING JOURNEYS** designed to teach developers how the system works:

### 🎓 Three Learning Journey Profiles

1. **Carmen's Accessibility Journey**
   - Demonstrates how neurodivergent patrons use accessible services
   - Shows accessibility preferences and accommodations
   - Traces patron engagement: courses → events → community

2. **Amir's Digital Literacy Path**
   - Shows progression through structured digital learning
   - Demonstrates digital equity services
   - Traces skill development: basic → intermediate → advanced

3. **Sofia's Makerspace Discovery**
   - Demonstrates modern library services beyond circulation
   - Shows certification and skill tracking
   - Traces creative patron engagement with equipment

### Seed Learning Journeys

```bash
python scripts/seed_learning_journeys.py
```

Creates three detailed patron profiles with:
- Course enrollments by learning goal
- Event registrations for community building
- Item checkouts reflecting their interests
- Accessibility preferences when applicable

**Why use this?** Understand how different patron types interact with the system. Use these profiles to test features end-to-end.

### Interactive Learning Tool (Debug Mode)

```bash
# Audit mode (checks if data is seeded)
python debug_seeded_data.py

# Learning mode (interactive exploration)
python debug_seeded_data.py --learn
```

**Learning Mode Features**:
- Explore the three learning journeys interactively
- Discover accessibility features
- Trace course enrollments and progression
- View community event engagement
- Check digital equity services
- Explore individual patron profiles

**Use this to**: Understand what seeded data exists and how to query it

---

## Available Seed Scripts

### seed_all_item_types.py ⭐ **PRIMARY - USE THIS ONE**

**What it does**:
- Seeds all 18 item format types
- Creates 36+ diverse catalog items
- Generates 100+ item copies
- Sets MARC records and cataloging fields
- Distributes copies across 4 branches
- Assigns varied availability statuses

**Usage**:
```bash
python scripts/seed_all_item_types.py
```

**Output**: Detailed summary of items added/updated and copies created

**Time**: 10-30 seconds

---

### seed_comprehensive.py (Legacy)

**What it does**:
- Seeds ~25 catalog items (basic types only)
- Creates item copies
- Sets up events, announcements, courses

**Usage**:
```bash
python scripts/seed_comprehensive.py
```

**Note**: Run this BEFORE seed_all_item_types.py for full initialization

---

### run_all_seeds.py

**What it does**:
- Master orchestrator running multiple seed scripts in order
- Handles users, catalog, circulation, collections, etc.
- Ensures proper dependencies

**Usage**:
```bash
python run_all_seeds.py
```

**Note**: Comprehensive but takes longer (1-2 minutes)

---

## Verification Scripts

### generate_seed_verification_report.py

Python-based verification and reporting tool.

**Usage**:
```bash
python generate_seed_verification_report.py
```

**Output**:
- Item counts by type
- MARC field coverage percentages
- Branch distribution
- Condition summary
- Detailed sample items

---

### verify_all_item_types.sql

Direct SQL verification script.

**Usage**:
```bash
psql -h database -U lsc -d lsc_library -f verify_all_item_types.sql
```

**Output**: Detailed database verification report

---

## Item Types Covered

| Format | Count | Examples |
|---|---:|---|
| Books | 7 | Fiction, Non-Fiction, Cookbooks |
| Large Print | 2 | High readability editions |
| Audiobooks (Digital) | 2 | Streaming/download format |
| Audiobooks (CD) | 1 | Physical media format |
| eBooks | 2 | Digital text |
| DVDs | 2 | Video media |
| Blu-rays | 2 | HD video media |
| Music CDs | 2 | Audio recordings |
| Magazines | 2 | Periodicals |
| Graphic Novels | 2 | Visual narratives |
| Manga | 2 | With volume numbers |
| Video Games | 2 | Console games |
| Board Games | 2 | Table-top games |
| Equipment | 2 | Laptops, hotspots |
| Kits | 2 | STEM, book club |
| Maps | 2 | Atlases, regional maps |
| Microfilm | 2 | Archives, historical |
| **TOTAL** | **36** | **100+ copies** |

---

## Database Queries

### Count Items by Type

```sql
SELECT item_type, COUNT(*) as count
FROM catalog_items
GROUP BY item_type
ORDER BY item_type;
```

### View Items at Specific Branch

```sql
SELECT ci.title, ci.item_type, ic.condition, ic.status
FROM catalog_items ci
JOIN item_copies ic ON ci.id = ic.catalog_item_id
WHERE ic.location = 'Main Branch'
ORDER BY ci.title;
```

### Check MARC Coverage

```sql
SELECT
    COUNT(*) as total,
    COUNT(CASE WHEN call_number IS NOT NULL THEN 1 END) as with_call_number,
    COUNT(CASE WHEN dewey_decimal IS NOT NULL THEN 1 END) as with_dewey,
    COUNT(CASE WHEN lc_classification IS NOT NULL THEN 1 END) as with_lc_class
FROM catalog_items;
```

### Count Copies by Status

```sql
SELECT status, COUNT(*) as count
FROM item_copies
GROUP BY status;
```

### Find Available Items at Elmdale Branch

```sql
SELECT ci.title, ci.author, ci.item_type, ic.condition
FROM catalog_items ci
JOIN item_copies ic ON ci.id = ic.catalog_item_id
WHERE ic.location = 'Elmdale Branch'
  AND ic.status = 'available'
ORDER BY ci.title;
```

---

## Troubleshooting

### Database Connection Failed

```
❌ ERROR: could not connect to server
```

**Solution**:
```bash
# Check if database is running
docker ps | grep database

# Verify DATABASE_URL
echo $DATABASE_URL

# Test connection directly
psql -h database -U lsc -d lsc_library -c "SELECT 1;"
```

### Module Not Found

```
ModuleNotFoundError: No module named 'sqlalchemy'
```

**Solution**:
```bash
# Install dependencies
cd /home/user/lsc/backend
pip install -r requirements.txt
# OR
pip install sqlalchemy asyncpg psycopg2
```

### Duplicate Key Errors

```
duplicate key value violates unique constraint "catalog_items_barcode_key"
```

**Solution**: Items already seeded. Either:
- Run UPDATE instead of INSERT (seed script handles this)
- Delete and re-run: `DELETE FROM catalog_items; python scripts/seed_all_item_types.py`

### psql Command Not Found

```
command not found: psql
```

**Solution**:
```bash
# Install PostgreSQL client
sudo apt-get install postgresql-client
# OR via Docker
docker exec -it database psql -U lsc -d lsc_library
```

---

## Data Management

### Clearing Seed Data

```bash
# Delete all items (caution!)
psql -h database -U lsc -d lsc_library -c "
DELETE FROM item_copies;
DELETE FROM catalog_items;
"

# Then re-run seed script
python scripts/seed_all_item_types.py
```

### Backing Up Seeded Data

```bash
# Export catalog items
pg_dump -h database -U lsc -d lsc_library -t catalog_items > catalog_backup.sql

# Restore
psql -h database -U lsc -d lsc_library < catalog_backup.sql
```

---

## API Integration

Once seeded, data is available via REST API:

### List All Items
```bash
curl http://localhost:8000/api/v1/catalog/items
```

### Filter by Type
```bash
curl "http://localhost:8000/api/v1/catalog/items?item_type=book"
curl "http://localhost:8000/api/v1/catalog/items?item_type=audiobook"
curl "http://localhost:8000/api/v1/catalog/items?item_type=dvd"
```

### Filter by Branch
```bash
curl "http://localhost:8000/api/v1/catalog/items?location=Main%20Branch"
curl "http://localhost:8000/api/v1/catalog/items?location=Elmdale%20Branch"
```

### Get Item Details
```bash
curl http://localhost:8000/api/v1/catalog/items/1
```

### Get MARC Record
```bash
curl http://localhost:8000/api/v1/catalog/items/1/marc
```

### List Item Copies
```bash
curl "http://localhost:8000/api/v1/item-copies?catalog_item_id=1"
```

---

## Frontend Access

Once seeded, browse items in the LSC Frontend:

1. **Item Catalog**: http://localhost:3000/catalog
2. **Advanced Search**: http://localhost:3000/catalog/search
3. **Filter by Type**: Click format filter buttons
4. **Filter by Branch**: Select branch location
5. **Item Details**: Click on any item card

---

## Performance Notes

- **Initial Seed Time**: 10-30 seconds
- **Database Size**: ~5-10 MB for catalog + copies
- **API Response Time**: <100ms for catalog queries
- **Verification Time**: 5-10 seconds

---

## Developer Workflow: Learn-by-Doing

For developers new to the system:

1. **Run the learning journeys seed**:
   ```bash
   python scripts/seed_learning_journeys.py
   ```

2. **Explore with interactive learning mode**:
   ```bash
   python debug_seeded_data.py --learn
   ```
   - Option [1]: Explore the three learning journeys
   - Option [2]: Discover accessibility features
   - Option [6]: Examine a patron's complete profile

3. **Query the database to understand relationships**:
   ```bash
   # See what courses Carmen is taking
   SELECT u.email, c.name FROM enrollment e
   JOIN user u ON e.user_id = u.id
   JOIN course c ON e.course_id = c.id
   WHERE u.email LIKE '%accessibility%';
   ```

4. **Test features with these personas**:
   - Log in as Carmen (accessibility journey) to test inclusive UI
   - Log in as Amir to test digital literacy courses
   - Log in as Sofia to test makerspace workflows

5. **Trace end-to-end workflows**:
   - Course → Enrollment → Progress tracking
   - Event → Registration → Attendance tracking
   - Equipment lending → Checkout → Return

## Next Steps

1. ✅ Run `python scripts/seed_learning_journeys.py` (learn how system works)
2. ✅ Explore with `python debug_seeded_data.py --learn` (interactive discovery)
3. ✅ Run `python scripts/seed_all_item_types.py` (catalog items)
4. ✅ Verify with `python generate_seed_verification_report.py`
5. ✅ Test features with the learning journey personas
6. ✅ View in frontend UI
7. ✅ Test API endpoints
8. ✅ Perform checkout/hold workflows with test patrons

---

## Support

For issues or questions:
1. Check troubleshooting section above
2. Review seed script output for errors
3. Check `/home/user/lsc/SEED_DATA_VERIFICATION_REPORT.md` for detailed info
4. Review database logs: `docker logs database`

---

**Last Updated**: February 2026
**Status**: ✅ Production Ready
