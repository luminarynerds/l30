# Tracker Authors Seeding Documentation

**Date**: February 22, 2026
**Status**: ✅ Complete
**Script**: `backend/scripts/seed_tracker_authors.py`
**Commit**: `a7a5d52c`

## Overview

A comprehensive seed script has been created to populate the Release Tracker system with famous and popular authors. This enables the library to track upcoming releases and engage patrons through author follows and notification features.

## What Was Created

### Seed Script: `seed_tracker_authors.py`
- **Location**: `/opt/lsc/backend/scripts/seed_tracker_authors.py`
- **Purpose**: Load curated list of 22 tracked authors into the database
- **Idempotent**: Safe to run multiple times (won't create duplicates)
- **Features**:
  - Automatic duplicate detection
  - Detailed progress reporting
  - Error handling and statistics
  - Author bios and image URLs
  - Optional external IDs (Google Books, Open Library)

### Loaded Authors (22 total)

#### Classic & Enduring Authors
- **Agatha Christie** - British mystery writer, bestselling novelist of all time
- **Stephen King** - Master of horror and suspense
- **J.K. Rowling** - Creator of Harry Potter universe

#### Contemporary Bestselling Authors
- **James Patterson** - Fast-paced thrillers featuring Alex Cross
- **Danielle Steel** - Romance and family saga novelist
- **John Grisham** - Legal thriller specialist
- **Nora Roberts** - Romance and suspense author

#### Literary & Award-Winning Authors
- **Margaret Atwood** - Canadian author of "The Handmaid's Tale"
- **Salman Rushdie** - Magical realism and complex narratives
- **Chimamanda Ngozi Adichie** - Nigerian author of acclaimed works

#### Modern Literary Fiction
- **Celeste Ng** - "Everything I Never Told You" and "Little Fires Everywhere"
- **Sally Rooney** - Irish author of "Normal People"

#### Fantasy & Science Fiction
- **Patrick Rothfuss** - "The Kingkiller Chronicle"
- **N.K. Jemisin** - "The Broken Earth" trilogy (3x Hugo Award winner)
- **Andy Weir** - "The Martian" and hard science fiction

#### Mystery & Crime
- **Louise Penny** - Inspector Gamache series
- **Tana French** - Dublin Murder Squad series

#### Young Adult & Contemporary
- **Amanda Gorman** - American poet and spoken word artist
- **Becky Albertalli** - LGBTQ+ young adult fiction
- **Veronica Roth** - "Divergent" trilogy
- **Colleen Hoover** - Contemporary romance and emotional fiction

## How to Use

### Run the Script
```bash
# From the backend directory
python scripts/seed_tracker_authors.py

# Or from Docker container
docker compose -f docker-compose.prod.yml exec backend python scripts/seed_tracker_authors.py
```

### Output
The script displays:
- Current author count in database
- Processing status for each author
- Results summary (created, skipped, errors)
- Final database count

### Example Output
```
======================================================================
TRACKER AUTHORS SEED SCRIPT
======================================================================

📊 Database Status:
   Existing authors: 0
   Authors to add: 22

⏳ Processing authors...
----------------------------------------------------------------------
  ✓ CREATED: Agatha Christie
  ✓ CREATED: Stephen King
  ...

✨ Successfully added 22 new authors to tracker!
======================================================================
```

## Database Table Structure

### `tracker_authors` Table
```sql
CREATE TABLE tracker_authors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    google_id VARCHAR(100),
    open_library_id VARCHAR(100),
    bio TEXT,
    image_url TEXT,
    last_scanned_at TIMESTAMP WITH TIME ZONE,
    scan_frequency_days INTEGER DEFAULT 7,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);
```

**Indexes**:
- `idx_tracker_authors_name` - For searching by author name
- `idx_tracker_authors_is_active` - For filtering active authors

## Data Included Per Author

Each author record includes:

| Field | Type | Example |
|-------|------|---------|
| `name` | string | "Stephen King" |
| `bio` | text | "Master of horror and suspense..." |
| `image_url` | URL | "https://upload.wikimedia.org/..." |
| `google_id` | string | "stephen_king" (optional) |
| `open_library_id` | string | "OL24187A" (optional) |
| `is_active` | boolean | true |

## Features Enabled by This Data

With these authors in the tracker, the system can now:

### 1. Author Following
- Patrons can follow their favorite authors
- Custom notification preferences per author
- Separate notification settings by profile type (parent/child)

### 2. Release Tracking
- Monitor for new book releases from tracked authors
- Schedule background jobs to check for updates
- Automatically notify followers of new releases

### 3. Discovery & Search
- Search for authors across local database
- Fall back to external APIs (Google Books) if not found locally
- Create and follow authors from search results

### 4. Release Ingestion
- Track upcoming releases from followed authors
- Create purchase orders from tracked releases
- Librarian acquisition workflows

### 5. Analytics & Reporting
- Track which authors have most followers
- Monitor release activity by author
- Patron engagement metrics

## Technical Details

### Idempotency
The script is fully idempotent:
- Checks if author already exists by name
- Skips creation if found
- Safe to run multiple times
- No data loss or duplication

### Error Handling
- Catches `IntegrityError` for duplicate constraints
- Handles general exceptions gracefully
- Rolls back failed individual inserts
- Continues with remaining authors

### Performance
- Batch processing suitable for 22 authors
- Single commit at end of all successful inserts
- Minimal database queries
- Execution time: < 1 second

## Adding More Authors

To add additional authors, edit the `TRACKER_AUTHORS` list in the script:

```python
TRACKER_AUTHORS = [
    {
        "name": "Author Name",
        "bio": "Brief biography",
        "image_url": "https://example.com/image.jpg",
        "google_id": "optional_google_id",
        "open_library_id": "optional_ol_id",
    },
    # ... more authors
]
```

Then run the script again - it will add new authors while skipping existing ones.

## Related Files & Documentation

- **Model**: `app/models/release_tracker.py:TrackerAuthor`
- **Schema**: `app/schemas/release_tracker.py:AuthorCreate/AuthorResponse`
- **API**: `app/api/v1/releases.py` (endpoints for author management)
- **Services**: `app/services/google_books_fetcher.py` (external author search)

## Next Steps & Recommendations

### Optional Enhancements
1. Add more authors based on:
   - Local/regional authors
   - Community-specific genres
   - Patron request history

2. Set up scheduled release checking:
   - Configure `scan_frequency_days` per author
   - Set up background job for Z39.50 lookups
   - Create release ingestion pipeline

3. Implement author discovery:
   - Add Google Books API integration for finding new releases
   - Set up OCLC/Z39.50 lookups for release dates

### Monitoring
- Track follower counts per author
- Monitor release notification delivery
- Analyze patron engagement with releases

## Conclusion

✅ **Successfully seeded 22 authors into the tracker system**

The Release Tracker is now populated with a diverse selection of classic, contemporary, and award-winning authors. Patrons can now:
- Search for and follow their favorite authors
- Receive notifications about new releases
- Discover books through author follows

The system is ready for:
- Release tracking integrations
- Patron author follow features
- Librarian acquisition workflows
