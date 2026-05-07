<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Event Marketing Automation - Setup Guide

Complete guide to setting up the Event Marketing Automation system for one-event-everywhere distribution.

## Table of Contents
1. [Overview](#overview)
2. [Facebook Integration](#facebook-integration)
3. [Instagram Integration](#instagram-integration)
4. [Nextdoor Integration](#nextdoor-integration)
5. [Community Calendar Submissions](#community-calendar-submissions)
6. [Email Configuration](#email-configuration)
7. [Print Flyer Setup](#print-flyer-setup)
8. [QR Code Configuration](#qr-code-configuration)

---

## Overview

The Event Marketing Automation system allows library staff to:
- Create ONE event entry
- Automatically distribute to multiple channels (website, social media, email, print)
- Track where each registration comes from
- Collect post-event feedback
- Generate marketing assets automatically

### Key Components

```
Event Creation
    ↓
Marketing Campaign
    ├→ Website Publishing
    ├→ Social Media (Facebook, Instagram, Nextdoor)
    ├→ Email to Patrons
    ├→ Community Calendars
    ├→ Print Flyers with QR Codes
    └→ Shareable Graphics

Registration Tracking
    ├→ UTM Parameters
    ├→ QR Code Tracking
    └→ Source Attribution

Post-Event
    ├→ Auto-Archive
    ├→ Feedback Collection
    └→ Analytics Dashboard
```

---

## Facebook Integration

### Prerequisites
- Facebook Business Account
- Library Page (or create one)
- Facebook App

### Step 1: Create Facebook App

1. Go to [Facebook Developers](https://developers.facebook.com/)
2. Click "My Apps" → "Create App"
3. Choose "Business" type
4. Fill in app details:
   - App Name: "L30 Event Marketing"
   - Purpose: "Marketing and Sales"

### Step 2: Set Up Facebook Login

1. In App Dashboard, add **Facebook Login** product
2. Configure OAuth Redirect URIs:
   ```
   https://yourdomain.com/api/v1/social-media-config/facebook/callback
   ```

### Step 3: Get Page Access Token

1. Go to Tools → Graph API Explorer
2. Select your Page from dropdown
3. Generate **Page Access Token**
4. Click to get a long-lived token (valid for 60 days)

### Step 4: Configure in L30

Send `PUT /api/v1/social-media-config/facebook`:

```json
{
  "display_name": "Library Main Page",
  "access_token": "YOUR_FACEBOOK_PAGE_ACCESS_TOKEN",
  "page_id": "YOUR_PAGE_ID",
  "is_active": true,
  "auto_post_enabled": true,
  "default_hashtags": ["LibrarySummer", "ReadMore"]
}
```

### Testing

```bash
curl -X GET "https://yourdomain.com/api/v1/social-media-config/facebook"
```

Response should show `is_active: true` and `page_id` configured.

---

## Instagram Integration

### Prerequisites
- Instagram Business Account (NOT Personal)
- Facebook Business Account (linked to Instagram)
- Facebook App (from Facebook setup above)

### Step 1: Convert to Instagram Business Account

1. Go to Instagram Settings
2. Switch to Professional Account → Business
3. Connect to your Facebook Business Page

### Step 2: Get Instagram Access Token

1. In Facebook Graph API Explorer
2. Select **Instagram Business Account** from dropdown
3. Generate **Access Token**
4. Get **Instagram Business Account ID**

### Step 3: Configure in L30

Send `PUT /api/v1/social-media-config/instagram`:

```json
{
  "display_name": "Library Official Account",
  "access_token": "YOUR_INSTAGRAM_ACCESS_TOKEN",
  "account_id": "YOUR_INSTAGRAM_BUSINESS_ACCOUNT_ID",
  "is_active": true,
  "auto_post_enabled": true,
  "default_hashtags": ["LibrarySummer", "ReadMore", "CommunityEvents"]
}
```

### Limitations
- Instagram Graph API can schedule posts but not auto-publish
- Images must be uploaded first, then scheduled
- Captions only (no alt text via API)

### Testing

```bash
curl -X GET "https://yourdomain.com/api/v1/social-media-config/instagram"
```

---

## Nextdoor Integration

### Prerequisites
- Nextdoor Business Account
- Nextdoor API Access (requires approval from Nextdoor)

### Step 1: Request API Access

1. Go to [Nextdoor for Business](https://business.nextdoor.com/)
2. Click "Integrations" → "API Access"
3. Fill out application:
   - Organization: Your Library System
   - Use Case: Community Event Promotion
   - Expected Volume: [number] posts/month

### Step 2: Get API Credentials

Once approved, Nextdoor provides:
- API Key
- API Secret
- Agency ID (if applicable)

### Step 3: Configure in L30

Send `PUT /api/v1/social-media-config/nextdoor`:

```json
{
  "display_name": "Library Agency Account",
  "api_key": "YOUR_NEXTDOOR_API_KEY",
  "api_secret": "YOUR_NEXTDOOR_API_SECRET",
  "account_id": "YOUR_AGENCY_ID",
  "is_active": true,
  "auto_post_enabled": true,
  "default_hashtags": ["CommunityEvents", "LocalLibrary"]
}
```

### Testing

```bash
curl -X GET "https://yourdomain.com/api/v1/social-media-config/nextdoor"
```

---

## Community Calendar Submissions

### Supported Calendars

1. **Google Calendar**
2. **Library Website Event Calendar**
3. **City/County Event Calendar**
4. **Newspaper Calendar** (if available)
5. **Community Board (Nextdoor events)**
6. **Patch (local community news)**
7. **Eventbrite**

### Submission Process

Events are automatically submitted to configured calendars via:

```bash
POST /api/v1/event-marketing/campaigns/{campaign_id}/calendars

{
  "provider": "city_calendar",
  "additional_details": "Registration opens 30 minutes before start"
}
```

### Manual Submissions

For calendars without API:

1. Go to Event Marketing Dashboard
2. Click campaign → Distributions
3. Note submission reference (e.g., "CAL-A1B2C3D4")
4. Visit calendar website and submit manually
5. Update submission reference in system

---

## Email Configuration

### Prerequisites
- Email service configured (SendGrid, AWS SES, etc.)
- Email templates ready

### Step 1: Configure Email Service

In `.env`:
```env
EMAIL_SERVICE=sendgrid
SENDGRID_API_KEY=your_sendgrid_key
FROM_EMAIL=events@library.local
```

### Step 2: Create Email Campaign

```bash
POST /api/v1/event-marketing/campaigns/{campaign_id}/send-email

{
  "subject": "Upcoming Event: Summer Reading Kickoff",
  "preview_text": "Join us for an exciting start to summer!",
  "target_all_subscribers": false,
  "target_interests": [1, 3, 5],
  "send_at": "2026-05-30T14:00:00Z"
}
```

### Template Variables

HTML and text templates support:
- `{{ event_title }}`
- `{{ event_date_formatted }}`
- `{{ event_time }}`
- `{{ location }}`
- `{{ description }}`
- `{{ registration_url }}`
- `{{ category }}`
- `{{ audience }}`
- `{{ hashtags }}`
- `{{ library_name }}`
- `{{ library_website }}`
- `{{ unsubscribe_url }}`
- `{{ preferences_url }}`

### Example Email Dispatch

```python
from app.services.event_marketing_service import EventMarketingService

result = await EventMarketingService.send_event_email(
    db=db,
    campaign_id=5,
    subject="Join Us: Summer Reading Kickoff",
    target_interest_ids=[1, 3],  # Summer readers, families
    target_all=False
)

# Result:
# {
#   "recipients_count": 1250,
#   "status": "sent",
#   "tracking_token": "abc123def456"
# }
```

---

## Print Flyer Setup

### Prerequisites
- ReportLab or Pillow installed
- QR code library installed
- Print template design

### Generate Print Flyer

```bash
POST /api/v1/event-marketing/campaigns/{campaign_id}/flyers

{
  "size": "letter",
  "title": "Summer Reading Kickoff",
  "include_logo": true,
  "include_map": true,
  "template_name": "library_blue"
}
```

### Available Sizes
- `letter` - 8.5 x 11 inches (standard flyer)
- `half_letter` - 5.5 x 8.5 inches (postcard)
- `quarter_letter` - 4.25 x 5.5 inches (bookmark)
- `poster` - 11 x 17 inches (large poster)
- `bookmark` - 2 x 6 inches (bookmark insert)

### QR Code Features
- Links to registration page with UTM parameters
- Trackable via registration source analytics
- Customizable colors and size
- Includes campaign ID and source tracking

### Download & Print

```python
# Get flyer details
flyer = await db.execute(
    select(EventFlyer).where(EventFlyer.id == flyer_id)
).scalar()

# PDF available at:
flyer.pdf_url  # https://yourdomain.com/flyers/12345.pdf

# Image available at:
flyer.image_url  # https://yourdomain.com/flyers/12345.png
```

---

## QR Code Configuration

### How QR Codes Work

1. Each flyer gets unique QR code
2. QR links to registration page with tracking token:
   ```
   /events/42/register?ref=abc123def456&utm_source=flyer&utm_medium=qr_code
   ```
3. When patron registers, system records the source
4. Dashboard shows "% registrations from flyer"

### Customization

```bash
POST /api/v1/event-marketing/campaigns/{campaign_id}/flyers

{
  "size": "letter",
  "template_name": "summer_theme",
  "color_scheme": {
    "primary": "#667eea",
    "secondary": "#764ba2",
    "accent": "#f59e0b"
  },
  "include_logo": true,
  "include_map": true
}
```

### Testing QR Code

1. Generate flyer (see Print Flyer Setup above)
2. Get `qr_code_url` from response
3. Scan with mobile device
4. Should redirect to event registration page
5. Check dashboard for tracking token

---

## Shareable Graphics

### Automatically Generated Formats

```bash
POST /api/v1/event-marketing/campaigns/{campaign_id}/graphics/generate-all
```

Generates:
- **Facebook Post** - 1200 x 630px
- **Instagram Square** - 1080 x 1080px
- **Instagram Story** - 1080 x 1920px
- **Nextdoor Post** - 1200 x 900px
- **Email Header** - 600 x 200px
- **Website Banner** - 1920 x 600px

### Customize Individual Graphic

```bash
POST /api/v1/event-marketing/campaigns/{campaign_id}/graphics

{
  "format": "facebook_post",
  "title": "Summer Reading Kickoff",
  "template_name": "library_summer_2026",
  "color_scheme": {
    "primary": "#667eea",
    "secondary": "#764ba2"
  },
  "background_image_url": "https://yourdomain.com/summer-bg.jpg"
}
```

### Download Graphics

```python
graphic = await db.execute(
    select(EventGraphic).where(EventGraphic.id == graphic_id)
).scalar()

# Access URLs:
print(graphic.image_url)       # Full quality
print(graphic.thumbnail_url)   # Preview thumbnail
```

---

## Analytics & Tracking

### View Campaign Analytics

```bash
GET /api/v1/event-marketing/campaigns/{campaign_id}/analytics
```

Returns:
- Total impressions across all channels
- Total clicks on promotional links
- Registrations by source (email, Facebook, flyer, etc.)
- Conversion rate by source
- Distribution status for each channel

### Registration Source Attribution

Each registration can be traced back to:
- **Source**: email, facebook, instagram, flyer, nextdoor, etc.
- **Medium**: newsletter, social, qr_code, direct, etc.
- **Campaign Tag**: specific variant or A/B test
- **Content**: ad variant or specific graphic

### Example: Analyze Flyer Effectiveness

```python
analytics = await EventMarketingService.get_campaign_analytics(db, 5)

# Find flyer registrations
flyer_sources = [s for s in analytics['sources'] if s['source'] == 'flyer']
flyer_conversions = sum(s['total_conversions'] for s in flyer_sources)
flyer_ctr = sum(s['conversion_rate'] for s in flyer_sources) / len(flyer_sources)

print(f"Flyer registrations: {flyer_conversions}")
print(f"Average conversion rate: {flyer_ctr}%")
```

---

## Post-Event Workflow

### Auto-Archive

2 hours after event ends:
- Campaign marked as `feedback_pending`
- Feedback link sent to registered patrons
- Feedback deadline set (default: 14 days)

### Collect Feedback

```bash
POST /api/v1/event-marketing/campaigns/{campaign_id}/feedback

{
  "overall_rating": 5,
  "would_attend_again": true,
  "would_recommend": true,
  "what_liked": "Great event, learned a lot!",
  "what_improve": "Would have liked more time for Q&A",
  "heard_from_source": "email",
  "patron_email": "patron@library.local",
  "patron_name": "Jane Doe",
  "is_anonymous": false
}
```

### View Feedback Summary

```bash
GET /api/v1/event-marketing/campaigns/{campaign_id}/feedback/summary
```

Returns:
- Total feedback responses
- Average rating (1-5 stars)
- % would attend again
- % would recommend
- Top sources (how they heard)
- Recent comments

---

## Troubleshooting

### Social Media Posts Not Appearing

1. Check API configuration:
   ```bash
   GET /api/v1/social-media-config/{platform}
   ```

2. Verify token is active:
   - Facebook: Check token expiration in Graph API Explorer
   - Instagram: Regenerate if older than 60 days
   - Nextdoor: Verify API key in business dashboard

3. Check distribution status:
   ```bash
   GET /api/v1/event-marketing/campaigns/{id}/distributions
   ```

4. Look for error messages:
   - `failure_reason` field shows what went wrong
   - Check application logs for detailed errors

### Emails Not Sending

1. Verify email service configuration
2. Check sender email is authenticated
3. View email dispatch logs:
   ```python
   from app.models.outreach import OutreachNotificationLog
   logs = await db.execute(
       select(OutreachNotificationLog)
       .where(OutreachNotificationLog.campaign_id == campaign_id)
       .order_by(OutreachNotificationLog.created_at.desc())
   )
   ```

### QR Code Not Working

1. Check QR code data in database:
   ```python
   flyer = await db.execute(select(EventFlyer).where(...)).scalar()
   print(flyer.qr_code_data)  # Should have SVG/PNG data
   ```

2. Verify registration URL format:
   ```
   /events/{event_id}/register?ref={tracking_token}
   ```

3. Test by manually scanning with mobile device

---

## API Reference

### Configuration Endpoints

```
GET    /api/v1/social-media-config/{platform}
PUT    /api/v1/social-media-config/{platform}
```

### Campaign Management

```
POST   /api/v1/event-marketing/campaigns
GET    /api/v1/event-marketing/campaigns
GET    /api/v1/event-marketing/campaigns/{id}
PUT    /api/v1/event-marketing/campaigns/{id}
```

### Distribution

```
POST   /api/v1/event-marketing/campaigns/{id}/distribute
GET    /api/v1/event-marketing/campaigns/{id}/distributions
POST   /api/v1/event-marketing/campaigns/{id}/calendars
```

### Assets

```
POST   /api/v1/event-marketing/campaigns/{id}/flyers
GET    /api/v1/event-marketing/campaigns/{id}/flyers
POST   /api/v1/event-marketing/campaigns/{id}/graphics
POST   /api/v1/event-marketing/campaigns/{id}/graphics/generate-all
GET    /api/v1/event-marketing/campaigns/{id}/graphics
```

### Email & Tracking

```
POST   /api/v1/event-marketing/campaigns/{id}/send-email
POST   /api/v1/event-marketing/campaigns/{id}/tracking-links
GET    /api/v1/event-marketing/campaigns/{id}/analytics
```

### Post-Event

```
POST   /api/v1/event-marketing/campaigns/{id}/archive
POST   /api/v1/event-marketing/campaigns/{id}/feedback
GET    /api/v1/event-marketing/campaigns/{id}/feedback/summary
```

---

## Support & Help

For issues or questions:
1. Check this guide
2. Review API endpoint responses for error messages
3. Check application logs in `/var/log/l30/`
4. Contact system administrator

