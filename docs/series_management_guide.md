# Series Management Features - Implementation Guide

## Overview

The LSC system now includes comprehensive series management features that help patrons stay engaged with book series they love. These features include:

1. **Reading Order Tracking** - Explicit sequence tracking for books within series
2. **Reading History** - Track which books patrons have read and their ratings
3. **Series Completion Tracking** - Monitor patron progress through series
4. **Series Waitlists** - Allow patrons to request upcoming releases
5. **Smart Recommendations** - Personalized series suggestions
6. **Series Notifications** - Alerts for new releases and availability
7. **Series Popularity Metrics** - Track trending and popular series

## Database Schema

### Core Tables

#### `series_reading_order`
Maintains explicit reading order for books within series.

**Key Fields:**
- `series_title` - Name of the series
- `bibframe_work_id` - Reference to BIBFRAME work
- `sequence_number` - Position in series (supports decimals for prequels: 0.5, 1, 2, etc.)
- `book_title` - Title of the specific book
- `is_recommended_starting_point` - Whether this is a recommended entry point
- `series_type` - Type (main_series, subseries, spin_off, anthology, etc.)

**Unique Constraints:**
- `series_title + sequence_number` must be unique

#### `patron_reading_history`
Tracks individual book reads by patrons.

**Key Fields:**
- `user_id` - Patron ID
- `bibframe_work_id` - Book reference
- `is_completed` - Whether patron finished the book
- `rating` - 0-5 star rating
- `review` - Patron's written review
- `format_read` - Format (print, ebook, audiobook)
- `favorite` - Whether patron marked as favorite

#### `series_completion`
Aggregated progress tracking for each patron's series reading.

**Key Fields:**
- `user_id` - Patron ID
- `series_title` - Series name
- `books_read` - Number of books read in series
- `total_books_in_series` - Total books in series
- `next_book_number` - Sequence of next unread book
- `is_completed` - Whether patron completed series
- `is_following` - Whether patron is actively tracking series
- `preferred` - Whether patron's favorite series

#### `series_waitlist`
Patron waitlist for upcoming series releases.

**Key Fields:**
- `user_id` - Patron ID
- `series_title` - Series name
- `next_book_sequence` - Expected sequence number
- `next_book_title` - Expected title
- `expected_publication_date` - Anticipated release date
- `status` - active, notified, fulfilled, cancelled, expired
- `notification_method` - email, sms, or both

#### `series_recommendations`
Personalized series suggestions for patrons.

**Key Fields:**
- `user_id` - Patron ID
- `series_title` - Recommended series
- `reason` - Recommendation reason (similar_genre, same_author, reading_history, etc.)
- `confidence_score` - 0.0-1.0 confidence score
- `viewed`, `clicked`, `added_to_wishlist`, `started_series` - Engagement metrics

#### `series_notification_rules`
Customizable rules for series update notifications.

**Key Fields:**
- `user_id` - Patron ID
- `series_title` - Series to monitor
- `trigger_type` - new_release, next_available, series_complete, popular_series
- `notification_method` - email, sms, or both
- `frequency` - immediate, daily, weekly, monthly
- `is_active` - Whether rule is enabled

#### `series_popularity`
Popularity metrics for series (denormalized for fast queries).

**Key Fields:**
- `series_title` - Series name
- `patron_followers` - Number of followers
- `patron_completion_count` - How many patrons completed series
- `average_rating` - Average rating across all reads
- `total_checkouts` - Total circulation count
- `is_trending` - Whether in trending list
- `trend_score` - Recent activity score

## API Endpoints

### Reading Order

```http
GET /api/v1/series/reading-order/{series_title}
```
Get complete reading order for a series.

**Query Parameters:**
- `limit` - Maximum results (default: all)

**Response:**
```json
[
  {
    "id": 1,
    "series_title": "Harry Potter",
    "sequence_number": 1,
    "book_title": "Harry Potter and the Philosopher's Stone",
    "publication_year": 1997,
    "is_recommended_starting_point": true,
    "verified": true
  }
]
```

```http
GET /api/v1/series/{series_title}/info
```
Get comprehensive information about a series including patron's progress.

**Response:**
```json
{
  "series_title": "Harry Potter",
  "total_books": 7,
  "books": [...],
  "starting_points": [...],
  "patron_progress": {
    "books_read": 3,
    "total_books_in_series": 7,
    "next_book_title": "Harry Potter and the Goblet of Fire",
    "completion_percentage": 42.9
  },
  "patron_on_waitlist": false
}
```

### Reading History

```http
POST /api/v1/series/reading-history
Content-Type: application/json

{
  "bibframe_work_id": 123,
  "is_completed": true,
  "rating": 4.5,
  "review": "Great book!",
  "format_read": "print"
}
```
Log a book read by current patron.

```http
GET /api/v1/series/reading-history
```
Get current patron's reading history.

```http
GET /api/v1/series/reading-history/{series_title}
```
Get current patron's books read in a specific series.

```http
POST /api/v1/series/reading-history/{work_id}/favorite
```
Mark a book as favorite.

### Series Completion

```http
GET /api/v1/series/completion/{series_title}
```
Get current patron's progress in a series.

**Response:**
```json
{
  "series_title": "Harry Potter",
  "books_read": 3,
  "total_books_in_series": 7,
  "last_book_read_title": "Harry Potter and the Prisoner of Azkaban",
  "next_book_title": "Harry Potter and the Goblet of Fire",
  "is_completed": false,
  "is_following": true,
  "preferred": true,
  "completion_percentage": 42.9
}
```

```http
GET /api/v1/series/completion
```
Get current patron's progress in all series they're following.

```http
PATCH /api/v1/series/completion/{series_title}
Content-Type: application/json

{
  "is_following": true,
  "preferred": true
}
```
Update series completion tracking (follow/unfollow, mark as preferred).

### Waitlist

```http
POST /api/v1/series/waitlist
Content-Type: application/json

{
  "series_title": "Harry Potter",
  "next_book_sequence": 8,
  "next_book_title": "Harry Potter and the Cursed Child",
  "notification_method": "email"
}
```
Add current patron to series waitlist.

```http
GET /api/v1/series/waitlist
```
Get current patron's active waitlist entries.

```http
DELETE /api/v1/series/waitlist/{waitlist_id}
```
Remove patron from waitlist.

### Recommendations

```http
GET /api/v1/series/recommendations?limit=10
```
Get personalized series recommendations for current patron.

**Response:**
```json
[
  {
    "id": 1,
    "series_title": "Percy Jackson",
    "reason": "similar_genre",
    "confidence_score": 0.85,
    "viewed": false,
    "clicked": false
  }
]
```

```http
POST /api/v1/series/recommendations/{rec_id}/view
```
Track that patron viewed a recommendation.

```http
POST /api/v1/series/recommendations/{rec_id}/click
```
Track that patron clicked on a recommendation.

### Notifications

```http
POST /api/v1/series/notifications/rules
Content-Type: application/json

{
  "series_title": "Harry Potter",
  "trigger_type": "new_release",
  "notification_method": "email",
  "frequency": "immediate"
}
```
Create a notification rule for series updates.

**Trigger Types:**
- `new_release` - Any new book in series
- `next_available` - Next unread book becomes available
- `series_complete` - All books available
- `popular_series` - Updates on popular series
- `custom_date` - Custom date-based trigger

```http
GET /api/v1/series/notifications/rules
```
Get current patron's notification rules.

```http
PATCH /api/v1/series/notifications/rules/{rule_id}
Content-Type: application/json

{
  "is_active": false,
  "notification_method": "sms",
  "frequency": "weekly"
}
```
Update a notification rule.

```http
DELETE /api/v1/series/notifications/rules/{rule_id}
```
Delete a notification rule.

### Suggestions & Dashboard

```http
GET /api/v1/series/suggestions/next-books
```
Get suggestions for next books in series patron is reading.

**Response:**
```json
{
  "suggestions": [
    {
      "type": "next_in_series",
      "series_title": "Harry Potter",
      "message": "You've read 3 books in Harry Potter. Book 4 is available!",
      "book_number": 4,
      "book_title": "Harry Potter and the Goblet of Fire",
      "books_read": 3,
      "total_books": 7
    }
  ],
  "count": 1
}
```

```http
GET /api/v1/series/available-next-books
```
Get next books available for patron in series they're reading.

```http
GET /api/v1/series/analytics
```
Get series reading analytics for current patron.

### Popularity & Trends

```http
GET /api/v1/series/popularity/{series_title}
```
Get popularity metrics for a series.

```http
GET /api/v1/series/trending?limit=10
```
Get trending series.

```http
GET /api/v1/series/popular?limit=10
```
Get most popular series by followers.

## Backend Services

### SeriesManagementService

Located in `backend/app/services/series_management_service.py`

Key methods:

```python
# Reading order
get_series_reading_order(series_title, limit)
get_next_book_in_series(series_title, current_sequence)
get_series_starting_points(series_title)
add_book_to_series(series_title, bibframe_work_id, sequence_number, ...)

# Reading history
log_book_read(user_id, bibframe_work_id, is_completed, rating, review)
get_patron_reading_history(user_id)
get_patron_books_in_series(user_id, series_title)
mark_book_as_favorite(user_id, bibframe_work_id)

# Series completion
track_series_progress(user_id, series_title)
get_patron_series_progress(user_id)
get_series_completion_percentage(user_id, series_title)

# Waitlist
add_to_series_waitlist(user_id, series_title, ...)
get_active_waitlist_entries(user_id)
fulfill_waitlist_entry(waitlist_id, bibframe_work_id)
get_series_waitlist_patrons(series_title)

# Recommendations
create_recommendation(user_id, series_title, reason, confidence_score)
get_patron_recommendations(user_id, limit)
generate_recommendations_for_patron(user_id)
track_recommendation_engagement(recommendation_id, viewed, clicked, ...)

# Notifications
create_notification_rule(user_id, series_title, trigger_type, ...)
get_active_notification_rules(user_id)
get_notification_rules_for_trigger(trigger_type)
disable_notification_rule(rule_id)

# Popularity
update_series_popularity(series_title)
get_trending_series(limit)
get_popular_series(limit)

# Suggestions
get_series_suggestions(user_id, limit)
get_available_next_books(user_id)
```

## Usage Examples

### Logging a Book Read

```python
service = SeriesManagementService(db)
history = service.log_book_read(
    user_id=user.id,
    bibframe_work_id=123,
    is_completed=True,
    rating=4.5,
    review="Excellent book!"
)
```

### Getting Series Progress

```python
completion = service.track_series_progress(user_id=123, series_title="Harry Potter")
print(f"Read {completion.books_read} of {completion.total_books_in_series}")
print(f"Next book: {completion.next_book_title}")
print(f"Completion: {service.get_series_completion_percentage(123, 'Harry Potter')}%")
```

### Creating Recommendations

```python
service.generate_recommendations_for_patron(user_id=123)
recommendations = service.get_patron_recommendations(user_id=123, limit=10)
for rec in recommendations:
    print(f"{rec.series_title} - {rec.reason} ({rec.confidence_score})")
```

### Setting Up Notifications

```python
rule = service.create_notification_rule(
    user_id=123,
    series_title="Percy Jackson",
    trigger_type=NotificationTrigger.new_release,
    notification_method="email",
    frequency="immediate"
)
```

### Getting Next Book Suggestions

```python
suggestions = service.get_series_suggestions(user_id=123, limit=5)
for suggestion in suggestions:
    print(suggestion["message"])
    # "You've read 3 books in Harry Potter. Book 4 is available!"
```

## Frontend Integration Points

The following React components should be created/updated to integrate series management:

### New Components

1. **SeriesReadingOrder**
   - Display reading order for series
   - Show recommended starting points
   - Highlight read vs. unread books

2. **SeriesCompletion**
   - Show patron's progress bar
   - Display "X of Y books read"
   - Show next book information

3. **SeriesWaitlist**
   - Display waitlist entries
   - Allow adding/removing from waitlist
   - Show notification preferences

4. **SeriesRecommendations**
   - Show recommended series
   - Display reason for recommendation
   - Track engagement

5. **SeriesNotifications**
   - Manage notification rules
   - Configure triggers and frequency
   - Show notification history

6. **SeriesSuggestions**
   - Display "You've read X, Book Y is available!"
   - Quick action buttons
   - Smart notifications dashboard

7. **SeriesPopularity**
   - Show trending series
   - Display popular series
   - Show popularity metrics

### Updated Components

1. **ItemDetailPage** - Add "Other books in this series" section
2. **SearchResults** - Group results by series
3. **Dashboard** - Add series tracking widget
4. **MyAccount** - Add series preferences section

## Configuration

Series management features can be configured through environment variables:

```
SERIES_ENABLE_RECOMMENDATIONS=true
SERIES_ENABLE_NOTIFICATIONS=true
SERIES_MAX_RECOMMENDATIONS=10
SERIES_TRENDING_THRESHOLD=10
SERIES_POPULARITY_CACHE_HOURS=24
```

## Testing

Run tests with:

```bash
pytest backend/tests/integration/test_series_management.py -v
pytest backend/tests/unit/services/test_series_management_service.py -v
```

## Migration

Run database migration:

```bash
alembic upgrade add_series_management_features
```

Seed initial data:

```bash
python scripts/seed_series_reading_order.py
```

## Performance Considerations

### Indexes
All frequently queried columns are indexed:
- `series_reading_order.series_title`
- `series_reading_order.sequence_number`
- `patron_reading_history.user_id, is_completed`
- `series_completion.user_id, is_following`
- `series_popularity.is_trending, patron_followers`

### Denormalization
`series_popularity` is denormalized for fast trend/popularity queries. Run periodic updates:

```bash
python scripts/update_series_popularity.py
```

### Caching
Consider caching:
- Series reading order (rarely changes)
- Trending series list (hourly update)
- Popular series list (hourly update)

## Future Enhancements

1. **Series Collections** - Allow patrons to create custom series collections
2. **Series Book Clubs** - Community discussion features for series
3. **Series Predictions** - ML-based next book recommendations
4. **Series Badges** - Gamification: badges for completing series
5. **Series Analytics** - Staff reports on series engagement
6. **Advanced Notifications** - SMS/push notifications
7. **Related Series** - "If you liked X series, try Y series"
8. **Reading Plans** - Multi-week plans for series reading

## Support

For questions or issues, refer to:
- Technical documentation: `/backend/app/services/series_management_service.py`
- API documentation: `GET /api/v1/docs`
- Database schema: `/backend/alembic/versions/add_series_management_features.py`
