# Event Marketing Automation - API Documentation

Complete API reference for Event Marketing Automation endpoints with examples.

## 📍 API Base URL

```
http://localhost:8000/api/v1/event-marketing
```

## 🔐 Authentication

All endpoints require a valid JWT token:

```bash
Authorization: Bearer YOUR_JWT_TOKEN
```

**Get a token:**
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "staff@library.local", "password": "password"}'
```

## 📚 Interactive Documentation

### Swagger UI (Recommended)
```
http://localhost:8000/docs
```
Features:
- Try out endpoints directly
- View request/response examples
- See all parameters and required fields

### ReDoc
```
http://localhost:8000/redoc
```
Features:
- Organized endpoint documentation
- Detailed schema information
- Better for reading/reference

---

## 🎯 Endpoint Reference

### Campaign Management

#### Create Campaign
```
POST /campaigns
```

**Request:**
```json
{
  "event_id": 1,
  "campaign_name": "Summer Reading Kickoff",
  "channels": ["website", "facebook", "email"],
  "short_description": "Join us for summer reading!",
  "hashtags": ["SummerReading", "LibraryEvents"],
  "target_audience_tags": ["readers", "families"],
  "registration_base_url": "https://library.local/events/1"
}
```

**Response:**
```json
{
  "id": 1,
  "event_id": 1,
  "campaign_name": "Summer Reading Kickoff",
  "channels": ["website", "facebook", "email"],
  "archive_status": "active",
  "created_at": "2026-02-25T10:00:00Z",
  "updated_at": "2026-02-25T10:00:00Z"
}
```

**cURL:**
```bash
curl -X POST http://localhost:8000/api/v1/event-marketing/campaigns \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "event_id": 1,
    "campaign_name": "Summer Reading Kickoff",
    "channels": ["website", "facebook", "email"]
  }'
```

---

#### List Campaigns
```
GET /campaigns
```

**Query Parameters:**
- `archive_status` (optional) - Filter: "active", "archived", "feedback_pending"
- `page` (default: 1) - Page number
- `per_page` (default: 20, max: 100) - Items per page

**Response:**
```json
{
  "data": [
    {
      "id": 1,
      "campaign_name": "Summer Reading Kickoff",
      "event_id": 1,
      "channels": ["website", "facebook"],
      "archive_status": "active"
    }
  ],
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 5,
    "total_pages": 1,
    "has_next": false,
    "has_previous": false
  }
}
```

**cURL:**
```bash
curl "http://localhost:8000/api/v1/event-marketing/campaigns?page=1&per_page=10" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

#### Get Campaign
```
GET /campaigns/{campaign_id}
```

**cURL:**
```bash
curl http://localhost:8000/api/v1/event-marketing/campaigns/1 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

#### Update Campaign
```
PUT /campaigns/{campaign_id}
```

**Request (any/all fields):**
```json
{
  "campaign_name": "Updated Name",
  "channels": ["website", "facebook"],
  "auto_distribute": true,
  "distribute_at": "2026-05-30T14:00:00Z"
}
```

**cURL:**
```bash
curl -X PUT http://localhost:8000/api/v1/event-marketing/campaigns/1 \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"campaign_name": "Updated Name"}'
```

---

### Distribution & Posting

#### Distribute to Channels
```
POST /campaigns/{campaign_id}/distribute
```

**Request:**
```json
{
  "channels": ["website", "facebook"],
  "schedule_at": "2026-05-30T14:00:00Z"
}
```

**Response:**
```json
{
  "message": "Distribution initiated",
  "channels_count": 2,
  "status": "success"
}
```

**cURL:**
```bash
# Post immediately
curl -X POST http://localhost:8000/api/v1/event-marketing/campaigns/1/distribute \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"channels": ["website", "facebook"]}'

# Schedule for later
curl -X POST http://localhost:8000/api/v1/event-marketing/campaigns/1/distribute \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "schedule_at": "2026-05-30T14:00:00Z"
  }'
```

---

#### Get Distribution Status
```
GET /campaigns/{campaign_id}/distributions
```

**Response:**
```json
{
  "distributions": [
    {
      "id": 1,
      "channel": "website",
      "status": "posted",
      "posted_at": "2026-02-25T10:30:00Z",
      "impressions": 150,
      "clicks": 25
    },
    {
      "id": 2,
      "channel": "facebook",
      "status": "posted",
      "posted_at": "2026-02-25T10:31:00Z",
      "impressions": 300,
      "clicks": 45
    }
  ]
}
```

---

#### Submit to Community Calendar
```
POST /campaigns/{campaign_id}/calendars
```

**Request:**
```json
{
  "provider": "google_calendar",
  "additional_details": "Registration opens 30 minutes before start"
}
```

**Supported Providers:**
- `google_calendar`
- `library_website`
- `city_calendar`
- `county_calendar`
- `newspaper_calendar`
- `community_board`
- `patch`
- `eventbrite`

**Response:**
```json
{
  "message": "Event submitted to google_calendar",
  "submission_reference": "CAL-A1B2C3D4",
  "status": "success"
}
```

---

### Marketing Assets

#### Generate Print Flyer
```
POST /campaigns/{campaign_id}/flyers
```

**Request:**
```json
{
  "size": "letter",
  "title": "Summer Reading Kickoff",
  "include_logo": true,
  "include_map": false,
  "template_name": "library_summer"
}
```

**Sizes:**
- `letter` - 8.5 x 11" (standard)
- `half_letter` - 5.5 x 8.5" (postcard)
- `quarter_letter` - 4.25 x 5.5" (bookmark)
- `poster` - 11 x 17" (large)
- `bookmark` - 2 x 6" (insert)

**Response:**
```json
{
  "id": 1,
  "campaign_id": 1,
  "size": "letter",
  "title": "Summer Reading Kickoff",
  "qr_code_url": "https://library.local/events/1/register?ref=abc123",
  "pdf_url": "https://cdn.library.local/flyers/12345.pdf",
  "image_url": "https://cdn.library.local/flyers/12345.png"
}
```

---

#### List Flyers
```
GET /campaigns/{campaign_id}/flyers
```

**Response:**
```json
{
  "flyers": [
    {
      "id": 1,
      "size": "letter",
      "title": "Summer Reading Kickoff",
      "pdf_url": "https://cdn.library.local/flyers/12345.pdf"
    }
  ]
}
```

---

#### Generate Graphic
```
POST /campaigns/{campaign_id}/graphics
```

**Request:**
```json
{
  "format": "facebook_post",
  "title": "Summer Reading Kickoff",
  "template_name": "summer_theme",
  "color_scheme": {
    "primary": "#667eea",
    "secondary": "#764ba2"
  }
}
```

**Formats:**
- `facebook_post` - 1200×630px
- `instagram_square` - 1080×1080px
- `instagram_story` - 1080×1920px
- `nextdoor_post` - 1200×900px
- `email_header` - 600×200px
- `website_banner` - 1920×600px

**Response:**
```json
{
  "id": 1,
  "campaign_id": 1,
  "format": "facebook_post",
  "width": 1200,
  "height": 630,
  "image_url": "https://cdn.library.local/graphics/1.png"
}
```

---

#### Generate All Graphics
```
POST /campaigns/{campaign_id}/graphics/generate-all
```

**Response:**
```json
{
  "message": "All graphics generated",
  "count": 6,
  "graphics": [
    { "id": 1, "format": "facebook_post", ... },
    { "id": 2, "format": "instagram_square", ... },
    ...
  ]
}
```

---

#### List Graphics
```
GET /campaigns/{campaign_id}/graphics
```

---

### Email & Tracking

#### Send Event Email
```
POST /campaigns/{campaign_id}/send-email
```

**Request:**
```json
{
  "subject": "Upcoming Event: Summer Reading Kickoff",
  "preview_text": "Join us for summer reading!",
  "target_interests": [1, 3, 5],
  "target_all_subscribers": false,
  "send_at": "2026-05-30T14:00:00Z"
}
```

**Response:**
```json
{
  "campaign_id": 1,
  "recipients_count": 250,
  "scheduled_at": "2026-05-30T14:00:00Z",
  "status": "sent"
}
```

---

#### Create Tracking Link
```
POST /campaigns/{campaign_id}/tracking-links
```

**Request:**
```json
{
  "source": "email",
  "medium": "newsletter",
  "campaign_tag": "summer-2026",
  "content": "welcome-series"
}
```

**Response:**
```json
{
  "id": 1,
  "campaign_id": 1,
  "source": "email",
  "tracking_token": "abc123def456",
  "registration_url": "/events/1/register?ref=abc123def456",
  "click_count": 0
}
```

---

### Analytics & Reporting

#### Get Campaign Analytics
```
GET /campaigns/{campaign_id}/analytics
```

**Response:**
```json
{
  "campaign_id": 1,
  "event_id": 1,
  "campaign_name": "Summer Reading Kickoff",
  "total_distributions": 3,
  "successful_distributions": 3,
  "failed_distributions": 0,
  "total_impressions": 450,
  "total_clicks": 75,
  "total_registrations": 45,
  "sources": [
    {
      "source": "email",
      "medium": "newsletter",
      "total_clicks": 30,
      "total_conversions": 20,
      "conversion_rate": 66.7
    },
    {
      "source": "facebook",
      "medium": "social",
      "total_clicks": 25,
      "total_conversions": 15,
      "conversion_rate": 60.0
    },
    {
      "source": "flyer",
      "medium": "qr_code",
      "total_clicks": 20,
      "total_conversions": 10,
      "conversion_rate": 50.0
    }
  ]
}
```

---

### Post-Event

#### Archive Event
```
POST /campaigns/{campaign_id}/archive
```

**Request:**
```json
{
  "request_feedback": true,
  "feedback_deadline_days": 14
}
```

**Response:**
```json
{
  "id": 1,
  "archive_status": "feedback_pending",
  "archived_at": "2026-02-25T18:00:00Z",
  "feedback_requested_at": "2026-02-25T18:00:00Z",
  "feedback_deadline": "2026-03-11T18:00:00Z"
}
```

---

#### Submit Feedback
```
POST /campaigns/{campaign_id}/feedback
```

**Request:**
```json
{
  "overall_rating": 5,
  "would_attend_again": true,
  "would_recommend": true,
  "what_liked": "Great event, learned a lot!",
  "what_improve": "Would have liked more Q&A time",
  "suggestions": "Maybe do a follow-up event next month?",
  "heard_from_source": "email",
  "patron_email": "patron@library.local",
  "patron_name": "Jane Doe",
  "is_anonymous": false
}
```

**Response:**
```json
{
  "id": 1,
  "campaign_id": 1,
  "event_id": 1,
  "overall_rating": 5,
  "would_attend_again": true,
  "would_recommend": true,
  "is_anonymous": false,
  "created_at": "2026-02-26T10:00:00Z"
}
```

---

#### Get Feedback Summary
```
GET /campaigns/{campaign_id}/feedback/summary
```

**Response:**
```json
{
  "campaign_id": 1,
  "event_id": 1,
  "total_responses": 45,
  "average_rating": 4.6,
  "would_attend_again_pct": 95.6,
  "would_recommend_pct": 97.8,
  "top_sources": [
    {
      "source": "email",
      "count": 28
    },
    {
      "source": "facebook",
      "count": 12
    }
  ],
  "recent_comments": [
    {
      "rating": 5,
      "what_liked": "Great event, learned a lot!",
      "what_improve": "Could use more time"
    }
  ]
}
```

---

### Configuration

#### Get Social Media Config
```
GET /social-media-config/{platform}
```

**Platforms:**
- `facebook`
- `instagram`
- `nextdoor`

**Response:**
```json
{
  "id": 1,
  "platform": "facebook",
  "display_name": "Library Main Page",
  "page_id": "123456789",
  "is_active": true,
  "auto_post_enabled": true,
  "has_api_key": true,
  "has_access_token": true,
  "last_post_at": "2026-02-25T10:30:00Z"
}
```

---

#### Update Social Media Config
```
PUT /social-media-config/{platform}
```

**Request:**
```json
{
  "display_name": "Library Main Page",
  "access_token": "new_access_token",
  "page_id": "123456789",
  "is_active": true,
  "auto_post_enabled": true
}
```

---

## 🔄 Common Workflows

### Workflow 1: Create & Distribute Event (5 minutes)

```bash
# 1. Create event
EVENT=$(curl -X POST http://localhost:8000/api/v1/events \
  -H "Authorization: Bearer TOKEN" \
  -d '{"title": "Summer Reading", "start_time": "2026-05-30T14:00:00Z"}')
EVENT_ID=$(echo $EVENT | jq '.id')

# 2. Create campaign
CAMPAIGN=$(curl -X POST http://localhost:8000/api/v1/event-marketing/campaigns \
  -H "Authorization: Bearer TOKEN" \
  -d "{\"event_id\": $EVENT_ID, \"campaign_name\": \"Summer Reading\", \"channels\": [\"website\", \"email\"]}")
CAMPAIGN_ID=$(echo $CAMPAIGN | jq '.id')

# 3. Distribute
curl -X POST http://localhost:8000/api/v1/event-marketing/campaigns/$CAMPAIGN_ID/distribute \
  -H "Authorization: Bearer TOKEN" \
  -d '{"channels": ["website", "email"]}'
```

---

### Workflow 2: Generate Marketing Assets

```bash
# Generate flyer
curl -X POST http://localhost:8000/api/v1/event-marketing/campaigns/1/flyers \
  -H "Authorization: Bearer TOKEN" \
  -d '{"size": "letter"}'

# Generate all graphics
curl -X POST http://localhost:8000/api/v1/event-marketing/campaigns/1/graphics/generate-all \
  -H "Authorization: Bearer TOKEN"
```

---

### Workflow 3: Track Registration Source

```bash
# Create tracking link
TRACKING=$(curl -X POST http://localhost:8000/api/v1/event-marketing/campaigns/1/tracking-links \
  -H "Authorization: Bearer TOKEN" \
  -d '{"source": "email", "medium": "newsletter"}')
TOKEN=$(echo $TRACKING | jq '.tracking_token')

# Registration URL with tracking:
# /events/1/register?ref=$TOKEN

# After patron registers, check analytics
curl http://localhost:8000/api/v1/event-marketing/campaigns/1/analytics \
  -H "Authorization: Bearer TOKEN"
```

---

## ⚠️ Error Responses

### 400 Bad Request
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request parameters",
    "details": {
      "channels": ["Channel 'invalid' not supported"]
    }
  }
}
```

### 401 Unauthorized
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Invalid or missing authentication token"
  }
}
```

### 403 Forbidden
```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Staff or admin role required"
  }
}
```

### 404 Not Found
```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Campaign not found"
  }
}
```

### 429 Too Many Requests
```json
{
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests. Try again later."
  }
}
```

---

## 📊 Rate Limiting

All endpoints have rate limits:

- **Campaign operations**: 20 requests/minute
- **Feedback submission**: 30 requests/minute
- **Email dispatch**: 10 requests/minute
- **General read**: 60 requests/minute

Check response headers for limit info:
```
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 45
X-RateLimit-Reset: 1645714200
```

---

## 🔗 Related Resources

- **Interactive Docs**: http://localhost:8000/docs
- **Setup Guide**: `docs/EVENT_MARKETING_SETUP.md`
- **Quick Start**: `docs/EVENT_MARKETING_QUICKSTART.md`
- **Source Code**: `backend/app/api/v1/event_marketing.py`
