# Trending System Implementation

## Overview

A dynamic trending system has been implemented for indie ebooks that calculates trending scores based on recent borrowing activity and ratings. The system uses a weighted formula that prioritizes recent activity while also considering overall popularity and quality.

## Trending Score Formula

```
Score = (borrows_last_7_days × 3) + (borrows_last_30_days × 1) + (average_rating × 2)
```

**Rationale:**
- Recent activity (7 days) is weighted 3x to identify "hot" trending books
- Extended activity (30 days) provides context for sustained popularity
- Average rating (×2) ensures quality books trend higher

**Example Calculations:**

1. Recently Popular Book: 50 borrows (7d) + 100 borrows (30d) + 4.5 rating
   - Score: (50 × 3) + (100 × 1) + (4.5 × 2) = **259.0**

2. Older Popular Book: 5 borrows (7d) + 80 borrows (30d) + 4.8 rating
   - Score: (5 × 3) + (80 × 1) + (4.8 × 2) = **104.6**

3. New High-Quality Book: 20 borrows (7d) + 20 borrows (30d) + 5.0 rating
   - Score: (20 × 3) + (20 × 1) + (5.0 × 2) = **90.0**

## Implementation Components

### 1. Database Schema

**Migration:** `alembic/versions/add_trending_score_fields.py`

Added fields to `indie_ebooks` table:
- `trending_score` (Float, nullable, indexed) - Cached trending calculation
- `trending_score_updated_at` (DateTime with timezone) - Last update timestamp

**Index:** `ix_indie_ebooks_trending_score` for efficient sorting

### 2. Model Updates

**File:** `/opt/lsc/backend/app/models/indie_author.py`

The `IndieEbook` model now includes:
- `trending_score` - Stores calculated trending score
- `trending_score_updated_at` - Tracks when score was last updated

### 3. Trending Service

**File:** `/opt/lsc/backend/app/services/trending_service.py`

**Class:** `TrendingService`

**Key Methods:**

- `get_trending_books(db, limit, genre, period, use_cache)`
  - Retrieves trending books with optional genre filtering
  - Supports multiple time periods: 7d, 30d, 90d
  - Uses Redis caching (1-hour TTL) for performance

- `update_ebook_trending_score(db, ebook_id)`
  - Updates trending score for a specific ebook
  - Can be called when books are borrowed/returned

- `bulk_update_trending_scores(db, batch_size)`
  - Updates scores for all approved, lending-enabled ebooks
  - Uses batch processing for efficiency
  - Invalidates all caches after update

- `_calculate_trending(db, limit, genre, period)`
  - Internal method that performs the actual calculation
  - Counts borrows in different time windows
  - Applies the trending formula

**Features:**
- Redis caching with automatic invalidation
- Async/await support for non-blocking operations
- Graceful fallback when Redis is unavailable
- Only processes approved, lending-enabled books

### 4. API Endpoints

**File:** `/opt/lsc/backend/app/api/v1/indie_authors.py`

#### GET /api/v1/indie/trending

Get overall trending indie ebooks.

**Query Parameters:**
- `limit` (integer, 1-100, default: 20) - Number of results
- `period` (string, "7d"|"30d"|"90d", default: "7d") - Time window

**Response:**
```json
{
  "items": [
    {
      "ebook_id": 123,
      "title": "Book Title",
      "author_id": 45,
      "genre": "Science Fiction",
      "cover_url": "https://...",
      "average_rating": 4.5,
      "total_borrows": 250,
      "available_copies": 3,
      "trending_score": 259.0,
      "borrows_7d": 50,
      "borrows_30d": 100
    }
  ],
  "count": 20,
  "period": "7d",
  "genre": null,
  "cached": true
}
```

#### GET /api/v1/indie/trending/{genre}

Get trending books filtered by genre.

**Path Parameters:**
- `genre` (string) - Genre to filter by (e.g., "Science Fiction", "Romance")

**Query Parameters:**
- `limit` (integer, 1-100, default: 20)
- `period` (string, "7d"|"30d"|"90d", default: "7d")

**Response:** Same format as above, with `genre` field populated

#### GET /api/v1/indie/catalog?sort_by=trending

Browse catalog with trending sort option.

**Query Parameters:**
- `sort_by` (string) - Options: "popular", "trending", "newest", "rating"
- `page` (integer, default: 1)
- `per_page` (integer, 1-100, default: 20)
- `genre` (string, optional) - Filter by genre
- `q` (string, optional) - Search query

**Implementation:**
```python
if sort_by == "trending":
    query = query.order_by(
        IndieEbook.trending_score.desc().nullslast(),
        IndieEbook.total_borrows.desc()
    )
```

### 5. Background Update Script

**File:** `/opt/lsc/backend/scripts/update_trending_scores.py`

**Purpose:** Periodically update trending scores for all ebooks

**Features:**
- Async operation using SQLAlchemy async sessions
- Comprehensive logging to stdout and file
- Error handling with detailed tracebacks
- Performance timing metrics
- Batch processing (100 ebooks per batch)

**Usage:**
```bash
# Manual execution
cd /opt/lsc/backend
python3 scripts/update_trending_scores.py

# Cron job (hourly updates)
0 * * * * cd /opt/lsc/backend && python3 scripts/update_trending_scores.py >> /var/log/trending.log 2>&1

# Cron job (daily updates at 2 AM)
0 2 * * * cd /opt/lsc/backend && python3 scripts/update_trending_scores.py >> /var/log/trending.log 2>&1
```

**Logging:**
- Console output with timestamps
- File logging to `/opt/lsc/backend/logs/trending_update.log`
- Includes start/end times, duration, and count of updated ebooks

## Testing & Verification

### Verification Script

**File:** `/opt/lsc/backend/scripts/verify_trending_implementation.py`

Verifies all components:
- Model fields exist
- Service is properly implemented
- API endpoints are available
- Database schema is correct
- Trending formula is accurate
- Cache implementation
- Background job script

**Usage:**
```bash
cd /opt/lsc/backend
python3 scripts/verify_trending_implementation.py
```

### Test Script

**File:** `/opt/lsc/backend/scripts/test_trending_system.py`

Comprehensive testing:
- Formula calculations with examples
- Service structure validation
- API endpoint verification
- Database schema checks
- Usage examples

**Usage:**
```bash
cd /opt/lsc/backend
python3 scripts/test_trending_system.py
```

## Deployment Steps

1. **Run Database Migration**
   ```bash
   cd /opt/lsc/backend
   alembic upgrade head
   ```

2. **Calculate Initial Trending Scores**
   ```bash
   python3 scripts/update_trending_scores.py
   ```

3. **Set Up Cron Job for Automatic Updates**
   ```bash
   # Edit crontab
   crontab -e
   
   # Add one of these lines:
   # Hourly updates (recommended)
   0 * * * * cd /opt/lsc/backend && python3 scripts/update_trending_scores.py >> /var/log/trending.log 2>&1
   
   # Daily updates at 2 AM
   0 2 * * * cd /opt/lsc/backend && python3 scripts/update_trending_scores.py >> /var/log/trending.log 2>&1
   ```

4. **Verify Implementation**
   ```bash
   python3 scripts/verify_trending_implementation.py
   ```

5. **Test API Endpoints**
   ```bash
   # Get trending books
   curl http://localhost:8000/api/v1/indie/trending?limit=10
   
   # Get trending by genre
   curl http://localhost:8000/api/v1/indie/trending/Science%20Fiction
   
   # Browse catalog sorted by trending
   curl http://localhost:8000/api/v1/indie/catalog?sort_by=trending&page=1
   ```

## Performance Considerations

### Caching Strategy

1. **Redis Cache (API Layer)**
   - TTL: 1 hour (3600 seconds)
   - Keys: `indie_trending:{genre}:{period}:{limit}`
   - Automatic invalidation on bulk updates
   - Reduces database load for repeated queries

2. **Database Cache (Model Layer)**
   - `trending_score` field stores calculated values
   - Updated periodically by background job
   - Enables fast sorting without recalculation
   - Index on `trending_score` for efficient queries

### Query Optimization

- Index on `trending_score` for fast sorting
- `nullslast()` ensures books without scores appear last
- Filters applied before sorting (approved, lending_enabled)
- Batch processing in background job (100 ebooks at a time)

### Scalability

- Async/await prevents blocking operations
- Redis caching handles high traffic
- Background job runs independently
- Can be scaled with Redis cluster
- Database connection pooling

## Monitoring & Maintenance

### Logging Locations

- Script output: `/opt/lsc/backend/logs/trending_update.log`
- Application logs: Check main FastAPI logs for service calls

### Key Metrics to Monitor

1. **Update Job Performance**
   - Execution time (logged automatically)
   - Number of ebooks updated
   - Any errors or exceptions

2. **Cache Hit Rate**
   - Redis cache effectiveness
   - API response times (cached vs uncached)

3. **API Usage**
   - Requests to trending endpoints
   - Popular time periods (7d vs 30d vs 90d)
   - Genre filtering patterns

### Troubleshooting

**Issue: Trending scores not updating**
- Check cron job is running: `crontab -l`
- Check logs: `tail -f /opt/lsc/backend/logs/trending_update.log`
- Run manually: `python3 scripts/update_trending_scores.py`

**Issue: Slow API responses**
- Check Redis is running: `redis-cli ping`
- Monitor cache hit rate
- Consider adjusting cache TTL

**Issue: Scores seem incorrect**
- Verify formula in service: `app/services/trending_service.py`
- Check borrow timestamps in database
- Run verification script

## API Examples

### Get Top 20 Trending Books (Last 7 Days)

```bash
curl -X GET "http://localhost:8000/api/v1/indie/trending?limit=20&period=7d" \
  -H "accept: application/json"
```

### Get Trending Science Fiction Books

```bash
curl -X GET "http://localhost:8000/api/v1/indie/trending/Science%20Fiction?limit=10" \
  -H "accept: application/json"
```

### Browse Catalog Sorted by Trending

```bash
curl -X GET "http://localhost:8000/api/v1/indie/catalog?sort_by=trending&page=1&per_page=20" \
  -H "accept: application/json"
```

### Get Trending with Different Periods

```bash
# Hot trending (last 7 days)
curl "http://localhost:8000/api/v1/indie/trending?period=7d"

# Balanced trending (last 30 days)
curl "http://localhost:8000/api/v1/indie/trending?period=30d"

# Long-term trending (last 90 days)
curl "http://localhost:8000/api/v1/indie/trending?period=90d"
```

## Files Modified/Created

### Created
- `/opt/lsc/backend/alembic/versions/add_trending_score_fields.py` - Database migration
- `/opt/lsc/backend/scripts/update_trending_scores.py` - Background update script
- `/opt/lsc/backend/scripts/test_trending_system.py` - Comprehensive test suite
- `/opt/lsc/backend/TRENDING_SYSTEM_IMPLEMENTATION.md` - This documentation

### Already Existed (Verified)
- `/opt/lsc/backend/app/models/indie_author.py` - Model with trending fields
- `/opt/lsc/backend/app/services/trending_service.py` - Trending calculation service
- `/opt/lsc/backend/app/api/v1/indie_authors.py` - API endpoints
- `/opt/lsc/backend/scripts/verify_trending_implementation.py` - Verification script

## Summary

The trending system is fully implemented and ready for production use. It provides:

✅ Real-time trending calculations with efficient caching
✅ Multiple time periods (7d, 30d, 90d) for different trending views
✅ Genre-specific trending for discovery
✅ Integration with main catalog for seamless browsing
✅ Background job for periodic score updates
✅ Comprehensive logging and monitoring
✅ Scalable architecture with Redis caching
✅ Well-tested with verification scripts

The system prioritizes recent activity while considering quality ratings, making it ideal for discovering popular and high-quality indie ebooks.
