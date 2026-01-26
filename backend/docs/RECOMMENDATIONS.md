# Indie Ebook Recommendation System

## Overview

The recommendation system for indie ebooks implements a "readers also borrowed" collaborative filtering algorithm with genre-based fallback. It helps patrons discover similar books based on borrowing patterns of users with similar tastes.

## Architecture

### Components

1. **Recommendation Service** (`/opt/lsc/backend/app/services/recommendation_service.py`)
   - Core recommendation logic
   - Collaborative filtering algorithm
   - Genre-based fallback
   - In-memory caching layer

2. **API Endpoints** (`/opt/lsc/backend/app/api/v1/indie_authors.py`)
   - `/indie/ebooks/{id}/recommendations` - Get similar books
   - `/indie/recommendations/for-me` - Personalized recommendations

3. **Data Models** (`/opt/lsc/backend/app/models/indie_author.py`)
   - `IndieEbook` - Book metadata with stats
   - `IndieEbookBorrow` - Borrow transactions with ratings
   - `IndieAuthor` - Author information

## Recommendation Algorithms

### 1. Collaborative Filtering (Primary)

**Algorithm:**
```
For ebook X:
1. Find all users who borrowed X
2. Find all other indie ebooks those users borrowed
3. For each candidate book:
   - Count how many users borrowed both X and the candidate (shared_borrows)
   - Get the candidate's average rating
   - Calculate score: (shared_borrows × 2) + (avg_rating × 1)
4. Exclude the original book X
5. Sort by score descending
6. Return top N (default 5)
```

**SQL Implementation:**
```sql
SELECT
    e.id,
    e.title,
    e.author_id,
    a.pen_name,
    COUNT(b.id) as shared_borrow_count,
    e.average_rating,
    (COUNT(b.id) * 2 + COALESCE(e.average_rating, 0)) as score
FROM indie_ebook_borrows b
JOIN indie_ebooks e ON b.ebook_id = e.id
JOIN indie_authors a ON e.author_id = a.id
WHERE b.user_id IN (
    SELECT DISTINCT user_id
    FROM indie_ebook_borrows
    WHERE ebook_id = :target_ebook_id
)
AND b.ebook_id != :target_ebook_id
AND e.submission_status = 'approved'
AND e.lending_enabled = true
GROUP BY e.id, e.title, e.author_id, a.pen_name, e.average_rating
ORDER BY score DESC
LIMIT :limit
```

**When Used:**
- Default algorithm when the target book has at least one borrow
- Most accurate for books with multiple borrowers
- Captures actual user behavior patterns

### 2. Genre-Based Fallback

**Algorithm:**
```
For ebook X:
1. Get the genre of X
2. Find popular books in the same genre
3. For each candidate:
   - Score: (total_borrows × 2) + (avg_rating × 1)
4. Exclude the original book X
5. Sort by score descending
6. Return top N
```

**When Used:**
- When collaborative filtering returns fewer than the requested number of recommendations
- For new books with no borrows
- When a book has borrows but those users haven't borrowed other books

**Hybrid Mode:**
- Combines collaborative recommendations with genre-based recommendations
- Used when collaborative filtering returns some but not enough recommendations
- Fills remaining slots with genre-based suggestions

### 3. Personalized Recommendations

**Algorithm:**
```
For user Y:
1. Get all books user Y has borrowed
2. Find users who borrowed the same books (similar users)
3. Find books borrowed by similar users
4. Aggregate and score: (recommendation_strength × 2) + (avg_rating × 1)
5. Optionally exclude books Y already borrowed
6. Sort by score descending
7. Return top N (default 10)
```

**Fallback:**
- If user has no borrow history, return popular books overall
- Sorted by: (total_borrows × 2) + (avg_rating × 1)

## API Endpoints

### Get Ebook Recommendations

**Endpoint:** `GET /api/v1/indie/ebooks/{ebook_id}/recommendations`

**Description:** Get "readers also borrowed" recommendations for a specific ebook.

**Parameters:**
- `ebook_id` (path, required): ID of the ebook
- `limit` (query, optional): Number of recommendations (1-20, default: 5)

**Response:**
```json
{
  "ebook_id": 123,
  "ebook_title": "The Mystery of the Lost Code",
  "recommendations": [
    {
      "ebook_id": 456,
      "title": "Digital Detective",
      "author_id": 78,
      "author_pen_name": "Jane Smith",
      "score": 15.5,
      "borrow_count": 7,
      "avg_rating": 4.5,
      "genre": "Mystery",
      "cover_url": "https://...",
      "available_copies": 3,
      "total_copies": 5,
      "content_rating": "general"
    }
  ],
  "recommendation_type": "collaborative",
  "count": 5
}
```

**Recommendation Types:**
- `collaborative` - Based purely on user borrowing patterns
- `genre_fallback` - Based purely on genre popularity
- `hybrid` - Mix of collaborative and genre-based

**Example Usage:**
```bash
# Get 5 recommendations for ebook 123
curl -X GET "http://localhost:8000/api/v1/indie/ebooks/123/recommendations?limit=5"

# Get 10 recommendations
curl -X GET "http://localhost:8000/api/v1/indie/ebooks/123/recommendations?limit=10"
```

### Get Personalized Recommendations

**Endpoint:** `GET /api/v1/indie/recommendations/for-me`

**Description:** Get personalized recommendations based on the user's borrow history.

**Authentication:** Required

**Parameters:**
- `limit` (query, optional): Number of recommendations (1-50, default: 10)
- `exclude_borrowed` (query, optional): Exclude already borrowed books (default: true)

**Response:**
```json
{
  "user_id": 789,
  "recommendations": [
    {
      "ebook_id": 456,
      "title": "Digital Detective",
      "author_id": 78,
      "author_pen_name": "Jane Smith",
      "score": 23.2,
      "borrow_count": 11,
      "avg_rating": 4.6,
      "genre": "Mystery",
      "cover_url": "https://...",
      "available_copies": 2,
      "total_copies": 5,
      "content_rating": "general"
    }
  ],
  "count": 10,
  "based_on": "user_history"
}
```

**Based On Values:**
- `user_history` - Based on user's borrowing patterns
- `popular` - Based on popular books (fallback for new users)

**Example Usage:**
```bash
# Get personalized recommendations
curl -X GET "http://localhost:8000/api/v1/indie/recommendations/for-me" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Get 20 recommendations including already borrowed books
curl -X GET "http://localhost:8000/api/v1/indie/recommendations/for-me?limit=20&exclude_borrowed=false" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Enhanced Ebook Detail Endpoint

**Endpoint:** `GET /api/v1/indie/catalog/{ebook_id}`

**New Parameter:**
- `include_recommendations` (query, optional): Include recommendations inline (default: false)

**Note:** While the parameter exists, recommendations are currently best accessed via the dedicated endpoint for better performance and flexibility.

## Performance Optimization

### Caching Strategy

**In-Memory Cache:**
- Cache key format: `ebook_rec_{ebook_id}_{limit}`
- TTL: 1 hour (3600 seconds)
- Automatic cache invalidation on TTL expiry
- Manual cache clearing available via service method

**Cache Benefits:**
- Reduces database queries for popular books
- Improves response times by 10-50x
- Minimal memory footprint (recommendations are small objects)

**Cache Clearing:**
```python
from app.services.recommendation_service import get_recommendation_service

service = get_recommendation_service()

# Clear cache for specific ebook
service.clear_cache(ebook_id=123)

# Clear all cache
service.clear_cache()
```

**Production Considerations:**
- Consider Redis for distributed caching
- Implement cache warming for popular books
- Add cache metrics and monitoring

### Query Optimization

1. **Proper Indexing:**
   - Index on `ebook_id` in borrows table
   - Index on `user_id` in borrows table
   - Index on `genre` in ebooks table
   - Index on `submission_status` and `lending_enabled`

2. **Query Patterns:**
   - Use subqueries for user filtering
   - Group by and aggregate in single query
   - Eager load relationships with `selectinload()`

3. **Database-Level Optimization:**
   - Denormalized fields: `total_borrows`, `average_rating`
   - Updated via triggers or application logic on borrow/return

## Edge Cases Handled

### No Borrows
- **Scenario:** New book with zero borrows
- **Solution:** Genre-based fallback immediately
- **Response:** `recommendation_type: "genre_fallback"`

### No Similar Books
- **Scenario:** Book has borrows but borrowers haven't borrowed other books
- **Solution:** Genre-based fallback
- **Response:** `recommendation_type: "genre_fallback"`

### Insufficient Collaborative Results
- **Scenario:** Collaborative filtering returns 2 books, limit is 5
- **Solution:** Fill remaining 3 with genre-based recommendations
- **Response:** `recommendation_type: "hybrid"`

### No Genre Specified
- **Scenario:** Book has no genre assigned
- **Solution:** Return popular books across all genres
- **Response:** Works seamlessly

### No Books Available
- **Scenario:** All similar books are fully borrowed
- **Solution:** Include in recommendations with `available_copies: 0`
- **Note:** UI can show waitlist option

### New User (No History)
- **Scenario:** User requests personalized recommendations with no borrows
- **Solution:** Return popular books
- **Response:** `based_on: "popular"`

## Testing

### Run Tests

```bash
# Make script executable
chmod +x /opt/lsc/backend/scripts/test_recommendations.py

# Run tests
cd /opt/lsc/backend
python3 scripts/test_recommendations.py
```

### Manual Testing

#### 1. Test Collaborative Recommendations

```bash
# Replace 123 with an actual ebook ID
curl -X GET "http://localhost:8000/api/v1/indie/ebooks/123/recommendations?limit=5"
```

**Expected:**
- Returns 5 recommendations
- `recommendation_type` is "collaborative" if book has borrows
- `recommendation_type` is "genre_fallback" if book is new
- Each recommendation has all required fields

#### 2. Test Personalized Recommendations

```bash
# Login first to get token
TOKEN=$(curl -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password"}' | jq -r '.access_token')

# Get recommendations
curl -X GET "http://localhost:8000/api/v1/indie/recommendations/for-me?limit=10" \
  -H "Authorization: Bearer $TOKEN"
```

#### 3. Test Cache Performance

```bash
# First call (no cache)
time curl -X GET "http://localhost:8000/api/v1/indie/ebooks/123/recommendations?limit=5"

# Second call (cached)
time curl -X GET "http://localhost:8000/api/v1/indie/ebooks/123/recommendations?limit=5"
```

**Expected:** Second call should be significantly faster.

### Unit Tests

Create tests in `/opt/lsc/backend/tests/test_recommendations.py`:

```python
import pytest
from app.services.recommendation_service import get_recommendation_service

@pytest.mark.asyncio
async def test_collaborative_recommendations(db_session):
    """Test collaborative filtering."""
    service = get_recommendation_service()
    recommendations, rec_type = await service.get_recommendations_for_ebook(
        ebook_id=1,
        db=db_session,
        limit=5,
        use_cache=False
    )
    assert len(recommendations) <= 5
    assert rec_type in ["collaborative", "genre_fallback", "hybrid"]

@pytest.mark.asyncio
async def test_personalized_recommendations(db_session):
    """Test personalized recommendations."""
    service = get_recommendation_service()
    recommendations = await service.get_personalized_recommendations(
        user_id=1,
        db=db_session,
        limit=10
    )
    assert len(recommendations) <= 10
```

## Monitoring and Analytics

### Key Metrics to Track

1. **Recommendation Quality:**
   - Click-through rate on recommendations
   - Borrow rate of recommended books
   - Time spent viewing recommendations

2. **Performance Metrics:**
   - Average response time
   - Cache hit rate
   - Database query time

3. **Usage Metrics:**
   - API call frequency
   - Most recommended books
   - Recommendation type distribution

### Logging

The service logs important events:

```python
# Cache hits
logger.debug(f"Cache hit for ebook {ebook_id}")

# Fallback usage
logger.info(f"Collaborative filtering returned {len(recs)} for ebook {ebook_id}, using genre fallback")

# Errors
logger.warning(f"Ebook {ebook_id} not found or not approved")
```

## Future Enhancements

### Short Term

1. **Content-Based Filtering:**
   - Use book descriptions and subjects
   - NLP similarity scoring
   - Combine with collaborative filtering

2. **Rating-Based Weighting:**
   - Give higher weight to highly-rated borrows
   - Consider user's rating patterns

3. **Temporal Decay:**
   - Recent borrows weighted more heavily
   - Trending books prioritized

### Medium Term

1. **Advanced Caching:**
   - Move to Redis for distributed caching
   - Cache warming for popular books
   - Smart cache invalidation

2. **A/B Testing:**
   - Test different scoring algorithms
   - Optimize weights (currently 2:1 for borrows:rating)
   - Test recommendation count

3. **User Preferences:**
   - Filter by content rating
   - Exclude certain genres
   - Preferred languages

### Long Term

1. **Machine Learning:**
   - Train models on user behavior
   - Matrix factorization
   - Deep learning embeddings

2. **Social Features:**
   - Follow other users
   - See what friends are reading
   - Community recommendations

3. **Author Recommendations:**
   - "If you liked X, try other books by this author"
   - Author similarity based on writing style

## Security Considerations

1. **Rate Limiting:**
   - Apply rate limits to prevent abuse
   - Already implemented via `@limiter.limit()`

2. **Authentication:**
   - Personalized recommendations require auth
   - Public recommendations don't require auth

3. **Data Privacy:**
   - Aggregate only - no individual user data exposed
   - Borrow patterns are anonymized

## Database Schema Requirements

### Indexes Required

```sql
-- Borrows table
CREATE INDEX idx_borrows_ebook ON indie_ebook_borrows(ebook_id);
CREATE INDEX idx_borrows_user ON indie_ebook_borrows(user_id);
CREATE INDEX idx_borrows_ebook_user ON indie_ebook_borrows(ebook_id, user_id);

-- Ebooks table
CREATE INDEX idx_ebooks_genre ON indie_ebooks(genre);
CREATE INDEX idx_ebooks_status ON indie_ebooks(submission_status);
CREATE INDEX idx_ebooks_lending ON indie_ebooks(lending_enabled);
CREATE INDEX idx_ebooks_borrows ON indie_ebooks(total_borrows DESC);
```

### Denormalized Fields

These fields are updated when borrows/ratings change:

- `IndieEbook.total_borrows` - Total lifetime borrows
- `IndieEbook.current_borrows` - Current active borrows
- `IndieEbook.average_rating` - Average user rating
- `IndieEbook.rating_count` - Number of ratings

## Troubleshooting

### No Recommendations Returned

**Possible Causes:**
1. Ebook not approved or lending disabled
2. No other approved ebooks exist
3. Database connection issues

**Solutions:**
- Check ebook status
- Verify approved books exist
- Check database logs

### Slow Response Times

**Possible Causes:**
1. Cache disabled or expired
2. Missing database indexes
3. Too many books in genre

**Solutions:**
- Enable caching
- Add recommended indexes
- Optimize query limits

### Incorrect Recommendations

**Possible Causes:**
1. Stale denormalized data
2. Algorithm weights need tuning
3. Insufficient data for collaborative filtering

**Solutions:**
- Rebuild denormalized fields
- Adjust scoring weights
- Check borrow data quality

## Support

For issues or questions:
- Check logs: `/opt/lsc/backend/logs/app.log`
- Run tests: `python3 scripts/test_recommendations.py`
- Contact: Backend team
