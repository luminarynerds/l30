# Indie Ebook Trending System

## Overview

The trending system dynamically calculates and displays trending indie ebooks based on recent borrowing activity and ratings. It uses a weighted formula that prioritizes recent activity while also considering book quality (ratings).

## Architecture

### Components

1. **Trending Service** (`/opt/lsc/backend/app/services/trending_service.py`)
   - Calculates trending scores using the formula
   - Manages Redis caching for performance
   - Provides bulk update functionality

2. **Database Fields** (IndieEbook model)
   - `trending_score` (Float, indexed): Cached trending score
   - `trending_score_updated_at` (DateTime): Last update timestamp

3. **API Endpoints** (`/opt/lsc/backend/app/api/v1/indie_catalog.py`)
   - `GET /indie/trending` - Overall trending books
   - `GET /indie/trending?genre=...` - Genre-specific trending
   - `GET /indie/catalog?sort_by=trending` - Catalog sorted by trending

4. **Background Job** (`/opt/lsc/backend/scripts/update_trending_scores.py`)
   - Updates all trending scores periodically
   - Should be run via cron (e.g., hourly)

## Trending Score Formula

```
trending_score = (borrows_last_7_days × 3) + (borrows_last_30_days × 1) + (average_rating × 2)
```

### Formula Rationale

- **7-day borrows × 3**: Recent activity is weighted heavily to catch fast-rising books
- **30-day borrows × 1**: Provides context for sustained popularity
- **Average rating × 2**: Quality factor ensures good books are surfaced

### Example Calculation

Book: "The Digital Frontier"
- 15 borrows in last 7 days
- 45 borrows in last 30 days
- Average rating: 4.5 stars

```
trending_score = (15 × 3) + (45 × 1) + (4.5 × 2)
               = 45 + 45 + 9
               = 99
```

## Caching Strategy

### Redis Cache

- **Cache Key Format**: `indie_trending:{genre}:{period}:{limit}`
- **TTL**: 1 hour (3600 seconds)
- **Invalidation**: Automatic on bulk update

### Database Cache

- The `trending_score` field stores the calculated score
- Updated by the background job or on-demand
- Allows fast sorting in catalog queries

## API Usage

### Get Overall Trending Books

```bash
GET /api/v1/indie/trending?limit=20&period=7d
```

**Query Parameters:**
- `limit` (default: 20, max: 100): Number of results
- `period` (default: 7d): Time window (7d, 30d, 90d)

**Response:**
```json
{
  "items": [
    {
      "ebook_id": 123,
      "title": "The Digital Frontier",
      "author_id": 45,
      "genre": "Science Fiction",
      "cover_url": "https://...",
      "average_rating": 4.5,
      "total_borrows": 234,
      "available_copies": 2,
      "trending_score": 99.0,
      "borrows_7d": 15,
      "borrows_30d": 45,
      "calculated_at": "2026-01-26T10:30:00Z"
    }
  ],
  "count": 20,
  "period": "7d",
  "genre": null,
  "cached": true
}
```

### Get Trending by Genre

```bash
GET /api/v1/indie/trending?genre=Science%20Fiction&limit=10&period=30d
```

### Sort Catalog by Trending

```bash
GET /api/v1/indie/catalog?sort_by=trending&page=1&per_page=20
```

## Background Job Setup

### Manual Execution

```bash
cd /opt/lsc/backend
python scripts/update_trending_scores.py
```

### Cron Setup

Add to crontab for hourly updates:

```bash
# Update trending scores every hour
0 * * * * cd /opt/lsc/backend && python scripts/update_trending_scores.py >> /var/log/trending_update.log 2>&1
```

### Alternative Schedule Options

```bash
# Every 30 minutes
*/30 * * * * ...

# Every 6 hours
0 */6 * * * ...

# Daily at 2 AM
0 2 * * * ...
```

## Performance Considerations

### Cache Hit Rate

- First request: Calculates from database (~50-200ms)
- Cached requests: Returns from Redis (~5-10ms)
- **10-40x speedup** with cache

### Database Optimization

1. **Indexed Fields**: `trending_score` is indexed for fast sorting
2. **Precomputed Scores**: Background job keeps database cache fresh
3. **Efficient Queries**: Uses count queries on borrow records

### Scaling Recommendations

- For **< 1,000 books**: Run updates every hour
- For **1,000-10,000 books**: Run updates every 2-4 hours
- For **> 10,000 books**: Consider incremental updates

## Database Migration

The migration adds the new fields to the `indie_ebooks` table:

```bash
# Apply migration
cd /opt/lsc/backend
alembic upgrade head
```

Migration file: `/opt/lsc/backend/alembic/versions/add_trending_score_fields.py`

## Testing

### Run Demo Script

```bash
cd /opt/lsc/backend
python scripts/test_trending_demo.py
```

This script will:
1. Display top trending books for each period
2. Show formula breakdown
3. Demonstrate cache performance
4. Update database scores
5. Show genre-specific trending

### Manual Testing

```bash
# Get trending books
curl http://localhost:8000/api/v1/indie/trending

# Get trending in specific genre
curl http://localhost:8000/api/v1/indie/trending/Mystery

# Catalog sorted by trending
curl http://localhost:8000/api/v1/indie/catalog?sort_by=trending
```

## Integration Points

### When to Update Trending Scores

1. **Automatic**: Background job runs periodically
2. **On Borrow**: Optional - update specific book's score
3. **On Return**: Optional - update specific book's score

### Optional: Real-time Updates

To update a specific book's trending score immediately:

```python
from app.services.trending_service import get_trending_service
from app.core.database import AsyncSessionLocal

async with AsyncSessionLocal() as db:
    trending_service = get_trending_service()
    await trending_service.update_ebook_trending_score(db, ebook_id=123)
```

Add this to the borrow/return endpoints if real-time accuracy is needed.

## Monitoring

### Key Metrics

- Cache hit rate
- Average calculation time
- Number of trending books per period
- Most trending genres

### Logging

The service logs:
- Cache hits/misses
- Calculation durations
- Bulk update statistics
- Errors and warnings

## Troubleshooting

### No Trending Results

**Symptom**: Empty trending list

**Possible Causes:**
1. No recent borrows in database
2. All trending scores are zero
3. Cache issues

**Solution:**
```bash
# Force recalculation
python scripts/update_trending_scores.py

# Clear cache
redis-cli KEYS "indie_trending:*" | xargs redis-cli DEL
```

### Slow Performance

**Symptom**: Trending endpoints take >500ms

**Possible Causes:**
1. Cache not working
2. Redis connection issues
3. Large database

**Solution:**
1. Check Redis connectivity
2. Verify cache TTL is set
3. Run background job to pre-populate DB cache

### Incorrect Scores

**Symptom**: Scores don't match expected values

**Possible Causes:**
1. Stale cached data
2. Time zone issues
3. Incorrect borrow counts

**Solution:**
```bash
# Recalculate with cache disabled
# Then run bulk update to fix DB
python scripts/update_trending_scores.py
```

## Future Enhancements

### Potential Improvements

1. **Personalized Trending**: Weight by user's genre preferences
2. **Velocity Tracking**: Detect rapidly rising books
3. **Decay Function**: Gradually reduce older borrows' impact
4. **Multiple Algorithms**: A/B test different formulas
5. **Machine Learning**: Predict trending books before they peak

### Advanced Features

- **Trending Notifications**: Alert users to trending books in their interests
- **Trending Widgets**: Embeddable trending lists
- **Trending Analytics**: Historical trending data and charts
- **Genre Momentum**: Detect trending genres, not just books

## API Rate Limiting

The trending endpoints use the same rate limits as other catalog endpoints. No special rate limiting is applied since results are cached.

## Security Considerations

- Trending calculation does not expose PII
- All queries filter for approved, lending-enabled books only
- Cache keys do not include user-specific data
- Background job requires database credentials only

## Conclusion

The trending system provides a robust, performant way to surface popular indie ebooks based on recent activity. With Redis caching and precomputed database scores, it can handle high traffic while providing fresh, relevant results to users.

For questions or issues, check the logs at `/var/log/trending_update.log` or contact the development team.
