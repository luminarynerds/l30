# AI Content Flagging System for Reviews - Implementation Guide

## Overview

This document describes the comprehensive AI-powered content flagging system for reviews (event reviews, indie author reviews, etc.). The system automatically analyzes review text for problematic content and flags items for staff review without blocking review submission (non-blocking integration).

## System Architecture

### Detection Categories

The system detects and flags content in six categories:

1. **SPAM**: Advertising, URLs, promotional language, email addresses, phone numbers
2. **HATE_SPEECH**: Offensive language, aggressive patterns, discriminatory content
3. **EXCESSIVE_CAPS**: Excessive capitalization (>70% of letters) and punctuation
4. **SUSPICIOUS_PATTERN**: Keyboard smash, repeated characters, random sequences
5. **OFF_TOPIC**: Self-promotion, commercial content, solicitation
6. **DUPLICATE**: Similar/duplicate reviews from same user within time window

### Confidence Scoring

- Each category receives a score from 0-100
- Overall score is the maximum confidence across all categories
- Flags are created when overall score > 70
- Staff can adjust thresholds or manually override

### Non-Blocking Integration

- Reviews are posted immediately, regardless of flags
- Flagged content (score > 70) is queued for staff review
- Staff can take action: approve, remove, or provide feedback
- System learns from staff feedback for model improvement

## Database Schema

### Tables

#### `content_flags`
```sql
- id: Primary key
- review_id: Reference to the review (event_reviews.id, indie_ebooks.id, etc.)
- review_type: Type of review (event_review, indie_review, cannabis_review, other)
- flag_type: Category of flag (SPAM, HATE_SPEECH, EXCESSIVE_CAPS, etc.)
- confidence_score: 0-100 score
- analysis_details: JSON with detailed analysis results
- status: PENDING, RESOLVED, FALSE_POSITIVE, FALSE_NEGATIVE
- resolved_by: Email of staff member who resolved it
- resolved_at: Timestamp of resolution
- resolution_notes: Staff notes on resolution
- is_correct_flag: Whether staff confirmed the flag was correct
- staff_feedback: Staff feedback for model improvement
- created_at: When flag was created
- updated_at: When flag was last updated
```

#### `flag_analysis_results`
```sql
- id: Primary key
- content_flag_id: Foreign key to content_flags
- flag_category: Specific category (SPAM, HATE_SPEECH, etc.)
- category_score: Score for this specific category
- evidence: JSON with detailed evidence (patterns found, keywords, etc.)
- created_at: When analysis was performed
```

### Indexes
- `content_flags.review_id` - Find all flags for a review
- `content_flags.review_type` - Filter by review type
- `content_flags.flag_type` - Filter by flag category
- `content_flags.confidence_score` - Sort by severity
- `content_flags.status` - Find pending/resolved flags
- `content_flags.resolved_by` - Track staff actions
- `content_flags.created_at` - Time-based queries

## API Endpoints

### GET /api/v1/admin/content-flags/
List flagged content for staff review.

**Query Parameters:**
- `page`: Page number (default: 1)
- `per_page`: Items per page (default: 20, max: 100)
- `review_type`: Filter by review type (event_review, indie_review, etc.)
- `status`: Filter by status (PENDING, RESOLVED, FALSE_POSITIVE, FALSE_NEGATIVE)
- `min_score`: Minimum confidence score (default: 70)

**Response:**
```json
{
  "items": [
    {
      "id": 123,
      "review_id": 456,
      "review_type": "event_review",
      "flag_type": "SPAM",
      "confidence_score": 85,
      "status": "PENDING",
      "created_at": "2026-02-01T10:00:00Z",
      "updated_at": "2026-02-01T10:00:00Z"
    }
  ],
  "total": 42,
  "page": 1,
  "per_page": 20,
  "total_pages": 3
}
```

### GET /api/v1/admin/content-flags/{flag_id}
Get detailed information about a specific flag.

**Response:**
```json
{
  "id": 123,
  "review_id": 456,
  "review_type": "event_review",
  "flag_type": "SPAM",
  "confidence_score": 85,
  "analysis_details": {
    "flag_categories": {
      "SPAM": {
        "score": 85,
        "details": {
          "patterns_detected": ["url", "promotion"],
          "matches": ["https://example.com", "LIMITED TIME"]
        }
      }
    }
  },
  "status": "PENDING",
  "resolved_by": null,
  "resolved_at": null,
  "resolution_notes": null,
  "is_correct_flag": null,
  "staff_feedback": null,
  "created_at": "2026-02-01T10:00:00Z",
  "updated_at": "2026-02-01T10:00:00Z"
}
```

### POST /api/v1/admin/content-flags/{flag_id}/feedback
Submit staff feedback and resolve a flag.

**Request Body:**
```json
{
  "status": "resolved",
  "is_correct_flag": true,
  "resolution_notes": "Confirmed as spam, review removed",
  "staff_feedback": "Strong spam pattern detected. Good catch!"
}
```

**Status Options:**
- `resolved`: Flag resolved, content is appropriate
- `false_positive`: Flag was incorrect
- `false_negative`: Should have been flagged but wasn't

### PATCH /api/v1/admin/content-flags/{flag_id}/resolve
Alternative endpoint for resolving flags (same as POST /feedback).

### GET /api/v1/admin/content-flags/statistics/summary
Get content flagging statistics.

**Query Parameters:**
- `days`: Days to analyze (default: 30, max: 365)

**Response:**
```json
{
  "total_flags": 150,
  "avg_confidence": 75.3,
  "high_confidence_flags": 98,
  "false_positives": 12,
  "false_negatives": 3,
  "false_positive_rate": 8.0
}
```

### GET /api/v1/admin/content-flags/statistics/by-type
Statistics broken down by flag type.

**Response:**
```json
{
  "stats_by_type": {
    "SPAM": { "count": 50, "avg_score": 82.5 },
    "HATE_SPEECH": { "count": 5, "avg_score": 78.0 },
    "EXCESSIVE_CAPS": { "count": 35, "avg_score": 73.2 }
  },
  "period_days": 30
}
```

### GET /api/v1/admin/content-flags/statistics/by-review-type
Statistics broken down by review type.

## Review Submission Integration

When a review is submitted via POST /events/{event_id}/reviews:

1. Review is created immediately (non-blocking)
2. If review has a comment, ContentFlaggingService.analyze_review() is called
3. Analysis runs in background without blocking response
4. If overall_score > 70, flag is saved to database
5. Staff can see pending flags in admin dashboard

**Example Flow:**
```
1. User submits review: POST /events/123/reviews
   - Review created instantly
   - 200 OK response

2. Background task analyzes text
   - Spam detection: 40 points
   - Excessive caps: 35 points
   - Overall score: 40

3. If score > 70:
   - ContentFlag record created
   - Status: PENDING
   - Staff notified (optional webhook)

4. Staff reviews at /admin/content-flags
   - Sees flag details and analysis
   - Can view original review
   - Decides: approve, remove, or mark false positive
```

## Detection Methods

### Spam Detection
Detects advertising and promotional content:
- URLs: http://, https://, www.
- Email addresses
- Phone numbers
- Promotional keywords: buy, purchase, order, click, link, visit, limited, sale, discount, etc.
- Hashtags and mentions (optional)

**Scoring:**
- Each pattern: +20 points
- Excessive promotional keywords (>2): +15 points
- Max: 100

### Hate Speech Detection
Detects offensive language:
- Specific offensive terms/slurs (configurable)
- Aggressive punctuation patterns: !!!, ???
- Aggressive keywords: hate, damn
- Context-aware analysis

**Scoring:**
- Offensive terms: +30 points
- Aggressive patterns: +5 points each
- Max: 100

### Excessive Caps Detection
Detects excessive capitalization:
- Percentage of capital letters in text
- Frequency of punctuation marks (! and ?)

**Scoring:**
- >70% caps: +40 points
- >50% caps: +25 points
- >30% caps: +10 points
- High punctuation ratio (>30%): +30 points
- Medium ratio (>10%): +15 points

### Suspicious Pattern Detection
Detects keyboard smash and random characters:
- Repeated characters (5+): +25 points
- Random character sequences: +35 points
- Keyboard smash (qwerty, asdfgh, zxcvbn): +35 points
- Long unicode sequences: +40 points
- Long number sequences: +15 points

### Off-Topic Detection
Detects self-promotion and commercial content:
- Self-promotion phrases: check out my profile, follow me, subscribe, DM me, etc.: +20 points each
- Commercial phrases: buy, sell, price, discount, offer: +15 points
- Short off-topic text: +15 points

### Duplicate Detection
Detects similar reviews from same user (placeholder for now):
- Compares against reviews from same user in last 30 days
- Uses similarity threshold (0.85 default)
- Ready for Levenshtein distance or semantic similarity

## Frontend Components

### StaffContentFlagPage
Comprehensive dashboard for managing flagged content.

**Features:**
- View all flagged content with pagination
- Filter by status, review type, confidence score
- View detailed analysis for each flag
- Submit staff feedback and resolution
- Real-time statistics (total flags, average confidence, false positive rate)
- Responsive design for mobile staff

**Key Statistics Displayed:**
- Total flags in period
- Average confidence score
- Count of high-confidence flags (>70)
- False positive rate
- Breakdown by flag type
- Breakdown by review type

### Components Used
- Material-UI Table for flag list
- Material-UI Dialog for details/feedback
- Material-UI Pagination
- Progress bars for confidence scores
- Color-coded chips for status and flag type

### Service Integration
- `contentFlagService`: Handles all API calls
- Auto-refresh after feedback submission
- Error handling and user feedback
- Request/response validation

## Service Layer

### ContentFlaggingService
Static methods for analyzing and managing content flags:

```python
# Analysis
detect_spam(text: str) -> FlagAnalysis
detect_hate_speech(text: str) -> FlagAnalysis
detect_excessive_caps(text: str) -> FlagAnalysis
detect_suspicious_patterns(text: str) -> FlagAnalysis
detect_off_topic(text: str, context: Optional[str]) -> FlagAnalysis
detect_duplicates(db, review_id, user_email, text) -> FlagAnalysis

# Comprehensive analysis
analyze_review(db, text, user_email, review_id, review_type) -> ContentAnalysisResult

# Persistence
save_flags(db, review_id, review_type, analysis_result) -> Optional[ContentFlag]
resolve_flag(db, flag_id, status, resolved_by, ...) -> Optional[ContentFlag]

# Queries
get_pending_flags(db, page, per_page, review_type) -> Tuple[List[ContentFlag], int]
get_false_positive_rate(db, days) -> float
```

## Configuration

### Environment Variables
```bash
# Flagging thresholds (optional - defaults shown)
CONTENT_FLAG_THRESHOLD=70          # Overall score threshold for flagging
CONTENT_FLAG_MIN_TEXT_LENGTH=2     # Minimum text length to analyze
CONTENT_FLAG_DUPLICATE_WINDOW=30   # Days to look back for duplicates
CONTENT_FLAG_SIMILARITY_THRESHOLD=0.85  # Similarity threshold for duplicates

# Notification (optional)
CONTENT_FLAG_WEBHOOK_URL=          # Webhook to notify on flags
CONTENT_FLAG_NOTIFICATION_ENABLED=false
```

### Customization

#### Adjusting Thresholds
Modify scoring in service methods:
```python
# In detect_spam()
spam_score += 20  # Adjust weight per pattern

# In detect_excessive_caps()
if caps_percentage > 70:
    score += 40  # Adjust threshold
```

#### Adding New Detection Methods
```python
@staticmethod
def detect_custom_pattern(text: str) -> FlagAnalysis:
    details = {}
    score = 0

    # Your detection logic here

    return FlagAnalysis(
        flag_type=FlagType.CUSTOM,  # Add to enum first
        confidence_score=min(100, score),
        details=details,
        is_flagged=score > 70
    )
```

#### Adding Offensive Language List
Replace placeholder in `detect_hate_speech()` with production list:
```python
# Use from external source:
# - Perspective API for context-aware analysis
# - ProfanityFilter library
# - Maintain your own curated list
```

## Testing

### Running Tests
```bash
pytest backend/tests/test_content_flagging_service.py -v
```

### Test Coverage
- Spam detection (URLs, emails, phone, promotional)
- Hate speech detection (offensive terms, aggressive patterns)
- Excessive caps detection (capitalization percentage, punctuation)
- Suspicious pattern detection (keyboard smash, repeated chars)
- Off-topic detection (self-promotion, commercial content)
- Comprehensive analysis (clean, spam, suspicious reviews)
- Flag persistence (save, retrieve, resolve)
- False positive rate calculation

### Test Examples
```python
# Test spam detection
result = await ContentFlaggingService.analyze_review(
    db=db,
    text="SPAM SPAM SPAM BUY NOW at https://example.com!!!",
    review_id=1,
    review_type="event_review"
)
assert result.overall_score >= 70
assert result.should_flag
```

## Performance Considerations

### Optimization Strategies

1. **Async Processing**
   - Analysis runs in background after review creation
   - Doesn't block user response

2. **Caching**
   - Cache offensive word lists
   - Cache regex patterns
   - Consider pattern pre-compilation

3. **Database Indexes**
   - All suggested indexes implemented
   - Queries optimized for common filters

4. **Pagination**
   - Default 20 items per page
   - Max 100 items per page
   - Staff can adjust as needed

### Query Performance
```python
# Efficient paginated query
query = (
    select(ContentFlag)
    .where(ContentFlag.status == FlagStatus.PENDING)
    .order_by(ContentFlag.confidence_score.desc())
    .offset((page-1) * per_page)
    .limit(per_page)
)
```

## Security Considerations

1. **Staff Authorization**
   - All endpoints require staff/admin role
   - `require_staff()` dependency on all admin endpoints

2. **Data Protection**
   - Analysis results stored securely
   - Staff feedback logged for audit trail
   - Sensitive patterns sanitized in logs

3. **Rate Limiting**
   - Review submission: 10/minute per user
   - Admin endpoints: Standard limits apply

4. **Input Validation**
   - Text length limits enforced
   - Status values validated against enum
   - Score range validated (0-100)

## Monitoring and Analytics

### Key Metrics to Track
- Total flags created (daily, weekly, monthly)
- Average confidence scores by category
- False positive rate (should trend downward)
- False negative rate (staff feedback)
- Time to resolve (staff SLA)
- Staff agreement rate on flagging

### Dashboard Queries
```sql
-- Flags by category (last 30 days)
SELECT flag_type, COUNT(*), AVG(confidence_score)
FROM content_flags
WHERE created_at > NOW() - INTERVAL '30 days'
GROUP BY flag_type
ORDER BY count DESC;

-- Staff resolution time
SELECT AVG(EXTRACT(EPOCH FROM (resolved_at - created_at))/3600) as avg_hours
FROM content_flags
WHERE status != 'PENDING'
  AND resolved_at IS NOT NULL;

-- False positive rate
SELECT
  COUNT(CASE WHEN status = 'FALSE_POSITIVE' THEN 1 END) * 100.0 /
  COUNT(CASE WHEN status != 'PENDING' THEN 1 END) as fp_rate
FROM content_flags
WHERE created_at > NOW() - INTERVAL '30 days';
```

## Future Enhancements

1. **Machine Learning Model**
   - Train custom NLP model on staff feedback
   - Use Transformers library for better accuracy
   - Fine-tune to library domain

2. **External APIs**
   - Perspective API for hate speech (better context)
   - Better offensive language detection
   - Plagiarism detection integration

3. **Advanced Features**
   - Semantic similarity for duplicates (Sentence Transformers)
   - Context-aware analysis (review type, book genre)
   - Temporal analysis (seasonal patterns)
   - Author reputation scoring

4. **UI Improvements**
   - Bulk actions (resolve multiple flags)
   - Custom flag categories per library
   - A/B testing of thresholds
   - Appeal process for removed reviews

5. **Integration**
   - Webhook notifications to Slack/Email
   - Integration with review response system
   - Automatic actions based on patterns
   - Staff workflow improvements

## Migration and Rollout

### Step 1: Database Migration
```bash
alembic upgrade head
# Creates content_flags and flag_analysis_results tables
```

### Step 2: Deploy Backend
- Deploy updated backend code
- Verify API endpoints working
- Monitor logs for errors

### Step 3: Deploy Frontend
- Deploy StaffContentFlagPage component
- Update main navigation/menu
- Test dashboard functionality

### Step 4: Enable Flagging
- Start recording flags (non-blocking)
- Monitor false positive rate
- Adjust thresholds as needed

### Step 5: Staff Training
- Train staff on dashboard
- Explain flag categories
- Document feedback process

## Troubleshooting

### Common Issues

**Issue: High false positive rate**
- Solution: Adjust thresholds in detection methods
- Solution: Review staff feedback for patterns
- Solution: Customize for your library's domain

**Issue: Legitimate reviews being flagged**
- Solution: Review detection logic
- Solution: Add whitelist for common patterns
- Solution: Mark as false positive to train model

**Issue: Staff not resolving flags quickly**
- Solution: Check dashboard accessibility
- Solution: Add notifications/alerts
- Solution: Monitor SLA metrics

**Issue: Performance degradation**
- Solution: Check database indexes
- Solution: Archive old resolved flags
- Solution: Optimize queries

## Support and Maintenance

### Maintenance Tasks
- Monitor false positive rate weekly
- Review statistics monthly
- Clean up old resolved flags (optional archival)
- Update offensive language lists
- Adjust thresholds based on feedback

### Contacts
- For API issues: Backend team
- For frontend issues: Frontend team
- For ML improvements: Data team
- For library customization: Library manager

## References

- **Backend Models**: `/opt/lsc/backend/app/models/content_flag.py`
- **Service**: `/opt/lsc/backend/app/services/content_flagging_service.py`
- **API Endpoints**: `/opt/lsc/backend/app/api/v1/content_flags.py`
- **Schemas**: `/opt/lsc/backend/app/schemas/event_review.py` (ContentFlag* schemas)
- **Frontend**: `/opt/lsc/frontend/src/pages/StaffContentFlagPage.tsx`
- **Tests**: `/opt/lsc/backend/tests/test_content_flagging_service.py`
- **Migration**: `/opt/lsc/backend/alembic/versions/add_content_flagging_tables.py`
