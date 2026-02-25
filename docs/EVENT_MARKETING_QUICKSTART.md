# Event Marketing Automation - Quick Start Guide

Get up and running with Event Marketing Automation in **5 minutes**.

## 📋 Prerequisites

- Python 3.9+ with FastAPI backend running
- React frontend with Material-UI
- PostgreSQL database
- Staff or Admin role required

## ⚡ 5-Minute Setup

### Step 1: Run Database Migration (30 seconds)

```bash
cd backend
alembic upgrade head
```

This creates all required tables for event marketing.

### Step 2: Configure Environment Variables (1 minute)

```bash
# Copy the example file
cp .env.event-marketing.example .env

# Edit .env with your settings
nano .env
```

**At minimum, configure:**
```env
FROM_EMAIL=events@yourlibrary.org
FROM_NAME=Your Library Name
EVENT_REGISTRATION_BASE_URL=https://yourlibrary.org/events
```

### Step 3: Access Dashboard (1 minute)

1. Start backend & frontend
2. Log in as Staff or Admin
3. Go to: **Admin → Event Marketing**

You'll see:
- Campaign list (empty initially)
- Create Campaign button
- Distribution status tracker
- Analytics dashboard

### Step 4: Create Your First Campaign (2 minutes)

1. Click **Create Campaign**
2. Or go to **Admin → Events** and create event first

#### Option A: From Admin Events Page
```
1. Admin → Events → Create Event
2. Fill in: Title, Date/Time, Location, Description
3. Publish event
4. Go to Admin → Event Marketing
5. Select event and create campaign
```

#### Option B: Direct Campaign Creation
```bash
curl -X POST http://localhost:8000/api/v1/event-marketing/campaigns \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "event_id": 1,
    "campaign_name": "Summer Reading Kickoff",
    "channels": ["website", "email"],
    "short_description": "Join us for an exciting start to summer!"
  }'
```

## 🎯 Common Tasks

### Post Event to Website

```bash
# Method 1: Dashboard
# Admin → Event Marketing → Select Campaign → Distribute Now

# Method 2: API
curl -X POST http://localhost:8000/api/v1/event-marketing/campaigns/1/distribute \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"channels": ["website"]}'
```

**Result:** Event appears on website and becomes visible to public

### Generate Print Flyer

```bash
# Dashboard
# Admin → Event Marketing → Select Campaign → Generate Flyer

# API
curl -X POST http://localhost:8000/api/v1/event-marketing/campaigns/1/flyers \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"size": "letter"}'
```

**Result:**
- Flyer with embedded QR code
- PDF download link
- Print-ready format

### Generate Social Graphics

```bash
# Dashboard
# Admin → Event Marketing → Select Campaign → Generate Graphics

# API
curl -X POST http://localhost:8000/api/v1/event-marketing/campaigns/1/graphics/generate-all \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Result:** 6 graphics created:
- Facebook Post (1200×630)
- Instagram Square (1080×1080)
- Instagram Story (1080×1920)
- Nextdoor Post (1200×900)
- Email Header (600×200)
- Website Banner (1920×600)

### Email Interested Patrons

```bash
# Dashboard
# Admin → Event Marketing → Select Campaign → Send Email

# API
curl -X POST http://localhost:8000/api/v1/event-marketing/campaigns/1/send-email \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "subject": "Upcoming Event: Summer Reading Kickoff",
    "target_interests": [1, 3, 5],
    "send_at": "2026-05-30T14:00:00Z"
  }'
```

### Collect Post-Event Feedback

```bash
# 2 hours after event ends, auto-request feedback
# Staff can also manually trigger:

# API
curl -X POST http://localhost:8000/api/v1/event-marketing/campaigns/1/archive \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"request_feedback": true, "feedback_deadline_days": 14}'
```

**Result:**
- Event archived
- Feedback link sent to registrants
- Feedback form available for 14 days
- Anonymous option available

### View Campaign Analytics

```bash
# Dashboard
# Admin → Event Marketing → Select Campaign → Analytics Tab

# Shows:
# - Total impressions across channels
# - Total clicks on promotional links
# - Registrations by source
# - Conversion rates
```

## 🔌 Social Media Integration (Optional)

### Facebook Setup (5 minutes)

1. Get Facebook Page Access Token:
   - Go to Facebook Developers
   - Create app or use existing
   - Generate Page Access Token

2. Configure:
```bash
# Update .env
FACEBOOK_PAGE_ID=123456789
FACEBOOK_PAGE_ACCESS_TOKEN=your_token_here
```

3. Enable in Dashboard:
   - Admin → Event Marketing
   - Create campaign
   - Select "facebook" in channels

### Instagram Setup (5 minutes)

1. Convert to Business Account:
   - Instagram Settings → Switch to Professional Account → Business

2. Get Token:
   - Facebook Developers → Instagram Account ID
   - Generate Access Token

3. Configure:
```bash
# Update .env
INSTAGRAM_BUSINESS_ACCOUNT_ID=123456789
INSTAGRAM_ACCESS_TOKEN=your_token_here
```

4. Enable:
   - Select "instagram" when creating campaign

### Testing Without Live APIs

If you don't have social media configured yet:

1. Set feature flags in .env:
```env
ENABLE_FACEBOOK_INTEGRATION=false
ENABLE_INSTAGRAM_INTEGRATION=false
MOCK_SOCIAL_MEDIA=true
```

2. Test with "website" and "email" channels only

3. APIs are ready when you're ready to configure them

## 📊 Viewing Results

### Analytics Dashboard
```
Admin → Event Marketing → Select Campaign → Analytics Tab

Metrics:
├─ Total Impressions (all channels combined)
├─ Total Clicks
├─ Total Registrations
├─ Distribution Success Rate
└─ Registration Sources
   ├─ Email (450 clicks, 120 conversions, 26.7% rate)
   ├─ Website (300 clicks, 95 conversions, 31.7% rate)
   ├─ Flyer (200 clicks, 85 conversions, 42.5% rate)
   └─ Facebook (150 clicks, 40 conversions, 26.7% rate)
```

### Feedback Summary
```
Admin → Event Marketing → Select Campaign → Feedback Tab

Results:
├─ Total Responses: 145 out of 340 registrants
├─ Average Rating: 4.3 ⭐
├─ Would Attend Again: 94%
├─ Would Recommend: 97%
└─ Top Sources
   ├─ Email (52 responses)
   ├─ Flyer (35 responses)
   └─ Website (28 responses)
```

## 🔍 Tracking How People Found Out

Each registration shows **how they heard about the event**:

```
Flyer QR Code → Registration tracked as "flyer/qr_code"
Email Link → Registration tracked as "email/newsletter"
Facebook Post → Registration tracked as "facebook/social"
Website Browse → Registration tracked as "website/direct"
```

Dashboard calculates:
- Flyer brought 25% of registrations
- Email brought 35% of registrations
- Facebook brought 15% of registrations
- Website browse brought 25% of registrations

**Insight:** Use data to optimize next campaign based on what worked best!

## ✅ Verification Checklist

After setup, verify everything works:

```
□ Database migration ran successfully (check alembic_version table)
□ Environment variables configured (.env file)
□ Frontend dashboard accessible (Admin → Event Marketing)
□ Can create new campaign
□ Can distribute to website (event appears on event listing)
□ Can generate flyer (PDF downloadable)
□ Can generate graphics (6 images created)
□ Can send email (test email received)
□ Can submit feedback (form appears after event)
□ Analytics dashboard shows data
```

## 🐛 Troubleshooting

### "Campaign not found"
- Make sure you created an event first
- Event must be published

### "Distribution failed"
- Check network connectivity
- Verify API credentials in .env
- Check application logs: `tail -f /var/log/lsc/app.log`

### "Email not sending"
- Verify EMAIL_SERVICE in .env
- Check EMAIL_FROM_EMAIL format
- Review email service credentials

### "QR code not working"
- Ensure EVENT_REGISTRATION_BASE_URL is correct
- Try scanning with different QR code reader
- Check server logs for registration errors

### "Graphics not generating"
- Install dependencies: `pip install pillow reportlab`
- Verify template files exist
- Check disk space for image storage

### Dashboard shows "No campaigns"
- Create your first campaign (see Step 4 above)
- Refresh page (Ctrl+R)
- Check browser console for errors

## 📚 Next Steps

1. **Read Full Documentation:**
   - `docs/EVENT_MARKETING_SETUP.md` - Complete setup guide
   - `backend/docs/EVENT_MARKETING_SETUP.md` - API configuration

2. **Run Tests:**
   ```bash
   pytest backend/tests/test_event_marketing.py -v
   ```

3. **Explore API:**
   - Swagger UI: `http://localhost:8000/docs`
   - ReDoc: `http://localhost:8000/redoc`

4. **Set Up Integrations:**
   - Facebook/Instagram (see Social Media Setup)
   - Email service (see Environment Variables)
   - Community calendars (see Setup Guide)

5. **Advanced:**
   - Custom email templates
   - Graphic design templates
   - Scheduled distributions
   - Advanced analytics

## 🆘 Getting Help

### Logs
```bash
# Application logs
tail -f /var/log/lsc/app.log

# Database logs
tail -f /var/log/postgres.log

# API requests (verbose)
curl -v http://localhost:8000/api/v1/event-marketing/campaigns
```

### API Documentation
- Swagger: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### Command Line Testing
```bash
# List all campaigns
curl http://localhost:8000/api/v1/event-marketing/campaigns \
  -H "Authorization: Bearer YOUR_TOKEN"

# Get campaign analytics
curl http://localhost:8000/api/v1/event-marketing/campaigns/1/analytics \
  -H "Authorization: Bearer YOUR_TOKEN"

# Get feedback summary
curl http://localhost:8000/api/v1/event-marketing/campaigns/1/feedback/summary \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

**You're all set!** 🚀 Start creating events and watch them automatically distribute everywhere!
