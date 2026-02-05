# LSC Event Management System - Quick Start Guide

**For Staff & Admin Users**

---

## Getting Started

The LSC Event Management System is now live and ready for use. This guide covers common tasks for managing events, registrations, and reviews.

---

## 1. Creating an Event

### Required Fields
- **Title** - Event name (1-500 characters)
- **Start Time** - When event begins (ISO 8601 format: `2026-02-15T10:00:00Z`)

### Optional Fields (Highly Recommended)
- **End Time** - When event ends (must be after start time)
- **Location** - Physical location (for in-person events)
- **Is Virtual** - Check if event is online
- **Virtual Link** - Zoom/Teams/Meet URL (for virtual events)
- **Description** - Full event details (up to 10,000 characters)
- **Category** - Event type (e.g., "Book Club", "Story Time", "Workshop")
- **Audience** - Who should attend (e.g., "All Ages", "Adults", "Children")
- **Tags** - Search keywords (e.g., "crafts", "stem", "music", "outdoor")
- **Max Attendees** - Registration limit (empty = unlimited)
- **Registration Required** - Check if patrons must register
- **Image URL** - Event poster image link
- **Is Featured** - Check to promote on homepage

### Event Series (For Recurring Events)
- **Series ID** - Unique code (e.g., "summer-2024")
- **Series Name** - Display name (e.g., "Summer 2024 Programs")

### Example: Creating a Book Club Event

```json
{
  "title": "Classic Book Discussion: Pride and Prejudice",
  "description": "Join us for a lively discussion of Jane Austen's masterpiece...",
  "start_time": "2026-02-22T14:00:00Z",
  "end_time": "2026-02-22T15:30:00Z",
  "location": "Main Library, Meeting Room B",
  "category": "Book Club",
  "audience": "Adults",
  "tags": ["classics", "literature", "discussion"],
  "max_attendees": 25,
  "registration_required": true,
  "is_featured": true
}
```

---

## 2. Managing Registrations

### View Registrations for an Event
```
GET /api/v1/events/{event_id}/registrations
```
Shows all registered patrons with:
- Name
- Email
- Phone (if provided)
- Status (Confirmed/Waitlisted/Cancelled)
- Registration time

### Cancel Registration (Staff Action)
```
DELETE /api/v1/events/{event_id}/registrations/{registration_id}/admin
```
- Use when patron cancels through email/phone
- Automatically promotes first waitlisted patron to confirmed

### How Capacity Management Works

**Example: Event with 2 available spots**

1. **Alice registers** → Status: CONFIRMED (1/2 spots filled)
2. **Bob registers** → Status: CONFIRMED (2/2 spots filled)
3. **Carol registers** → Status: WAITLISTED (over capacity)
4. **Bob cancels** → Bob's registration: CANCELLED
5. **Carol auto-promoted** → Carol's status: CONFIRMED

**No manual action needed** - The system automatically manages the waitlist!

---

## 3. Review Management & Moderation

### Review Submission (Patron)
After event ends, patrons can:
- Rate event (1-5 stars, required)
- Write comment (optional, minimum 10 characters if provided)
- System checks for inappropriate content

### Moderation Queue (Staff)
```
GET /api/v1/moderation/queue
```
Shows pending reviews in order received:
- Patron email
- Rating
- Comment
- Submitted date
- Any content flags

### Actions on Reviews

#### Approve Review
- Makes review public to other patrons
- Click "Approve" in moderation queue
- Records staff approval and timestamp

#### Reject Review
- Hides review without publishing
- Use if feedback is off-topic
- Patron is not notified

#### Remove Review
- Removes previously approved review
- Use for inappropriate content
- Patron may receive notification

### Content Flagging

**The system automatically flags reviews that contain:**
- Inappropriate language
- Offensive content
- Spam or self-promotion
- Personal attacks

Flagged reviews are held for manual review before publishing.

### Review Statistics

For each event, view:
- **Average Rating** - Mean of all approved reviews
- **Rating Distribution** - 1-star through 5-star count
- **Total Reviews** - Number of approved reviews

---

## 4. Featured Events & Promotion

### Mark Event as Featured
When creating/editing event:
- Check "Is Featured" box
- Featured events appear at top of event listings
- Good for:
  - New programs
  - High-demand events
  - Seasonal highlights
  - Library initiatives

### Sorting & Display

Featured events appear first, sorted by:
1. Featured status (featured first)
2. Start time (soonest first)

**Tip:** Use featured status to promote your 3-5 most important events at any time.

---

## 5. Virtual vs In-Person Events

### In-Person Event Setup
```json
{
  "is_virtual": false,
  "location": "Main Library, Meeting Room B"
}
```
- Location shows up prominently
- Patrons know where to go

### Virtual Event Setup
```json
{
  "is_virtual": true,
  "virtual_link": "https://zoom.us/j/123456789"
}
```
- Link available to confirmed registrants
- Works for Zoom, Teams, Google Meet, etc.

### Hybrid Event Setup
```json
{
  "is_virtual": true,
  "location": "Main Library, Meeting Room B",
  "virtual_link": "https://zoom.us/j/123456789"
}
```
- Patrons can attend in person OR online
- Both details shown to registrants

---

## 6. Event Series (Recurring Events)

### Create Multi-Part Series

**Example: 4-Part Summer Reading Program**

Event 1: "Summer Reading Week 1"
- Series ID: `summer-2024`
- Series Name: "Summer 2024 Programs"

Event 2: "Summer Reading Week 2"
- Series ID: `summer-2024` (same)
- Series Name: "Summer 2024 Programs"

Event 3: "Summer Reading Week 3"
- Series ID: `summer-2024` (same)
- Series Name: "Summer 2024 Programs"

Event 4: "Summer Reading Week 4"
- Series ID: `summer-2024` (same)
- Series Name: "Summer 2024 Programs"

**Result:** Patrons can filter by series to see all related events

### Benefits
- Group related events together
- Patrons discover all parts of series
- Easy to manage coordinated programming

---

## 7. Social Sharing & Engagement

### Share Count Tracking

Each event tracks shares on:
- Email
- Facebook
- Twitter
- Text message
- WhatsApp

System increments counter each time event is shared.

### Analytics Use

View in event statistics:
- **High share count** → Popular event
- **Low share count** → May need promotion
- **Trending shares** → Community interest indicator

**Tip:** Use share metrics to inform next year's programming.

---

## 8. Event Filtering & Discovery

### For Patrons

Events can be filtered by:
- **Upcoming** - Future events only
- **Category** - Book Club, Story Time, Workshop, etc.
- **Audience** - All Ages, Adults, Children, etc.
- **Tags** - crafts, stem, music, outdoor, etc.
- **Featured Only** - Staff picks
- **Search** - Title or description keyword
- **Series** - Show all parts of recurring event

### Recommended Filters for Patrons

1. **"Upcoming Book Clubs"** → Category: "Book Club", Audience: "Adults"
2. **"Kids Programs"** → Audience: "Children"
3. **"Outdoor Activities"** → Tag: "outdoor"
4. **"STEM Learning"** → Tag: "stem"

---

## 9. Common Tasks & Workflows

### Workflow: New Event Series

1. Create Event 1 (Week 1)
   - Title: "Program - Week 1"
   - Series ID: "program-2026" (choose meaningful ID)
   - Series Name: "Program 2026"

2. Create Event 2 (Week 2)
   - Title: "Program - Week 2"
   - Series ID: "program-2026" (same)
   - Series Name: "Program 2026"

3. Patrons can now:
   - See all 4 events together
   - Filter by series
   - Register for individual or multiple events

### Workflow: Hybrid Event

1. Create event with:
   - Is Virtual: ✓ (checked)
   - Location: "Main Library, Room 101"
   - Virtual Link: "https://zoom.us/j/..."

2. Patrons see:
   - "This event is HYBRID"
   - Physical location for in-person attendance
   - Zoom link for virtual attendance

3. You can:
   - Moderate in-person attendance
   - Monitor Zoom registration
   - Send both groups event updates

### Workflow: Managing High-Demand Event

**Event has 20 spots, 30 people want to register**

1. Set Max Attendees: 20
2. First 20 registrations: CONFIRMED
3. Next 10 registrations: WAITLISTED
4. Send email to waitlist: "You're on the waitlist. We'll notify if a spot opens."
5. If someone cancels:
   - First waitlisted person auto-promoted to CONFIRMED
   - Automatic email sent
6. Continue monitoring until event

**No manual intervention needed!**

---

## 10. Validation Rules (What Can Go Wrong)

### Title Errors
- ❌ Empty title → Error
- ❌ Over 500 characters → Error
- ✅ "Summer Reading Challenge" → OK

### Time Errors
- ❌ No start time → Error
- ❌ End time before start time → Error
- ❌ End time equals start time → Error
- ✅ Start: 2pm, End: 3:30pm → OK

### Registration Errors
- ❌ Email not valid format → Error
- ❌ Name empty → Error
- ❌ Phone too short (< 7 digits) → Error
- ✅ Name: "Jane Doe", Email: "jane@example.com", Phone: "555-1234567" → OK

### Review Errors
- ❌ Rating below 1 or above 5 → Error
- ❌ Comment under 10 characters → Error
- ❌ Comment only whitespace → Error
- ✅ Rating: 5, Comment: "Great event!" (12 chars) → OK

---

## 11. Best Practices

### Event Naming
- ✅ "Classic Book Discussion: Pride and Prejudice"
- ✅ "Toddler Story Time - February"
- ✅ "Adult Yoga Class - Beginners"
- ❌ "Book club" (unclear)
- ❌ "Event" (too generic)

### Descriptions
- ✅ Include what patrons will learn/do
- ✅ Mention any materials needed
- ✅ Include special instructions (arrive 10 min early)
- ✅ Mention parking/accessibility info

### Tags
- ✅ Use consistent tags
- ✅ Include multiple relevant tags
- ✅ Examples: "stem", "music", "outdoor", "crafts", "fiction", "nonfiction"
- ❌ Avoid one-off tags (won't match future events)

### Featured Events
- ✅ Change featured selection quarterly
- ✅ Limit to 3-5 featured events at a time
- ✅ Feature new programs
- ✅ Feature high-demand events
- ❌ Don't feature everything (reduces visibility of stars)

### Review Moderation
- ✅ Review queue daily
- ✅ Approve 2-3 positive reviews per event
- ✅ Remove truly inappropriate content only
- ✅ Keep moderation fair and transparent
- ❌ Don't reject just because you disagree
- ❌ Don't leave reviews stuck in "pending" forever

---

## 12. Troubleshooting

### "Patron says they registered but I don't see them"
- Check email: Case doesn't matter (jane@example.com = JANE@EXAMPLE.COM)
- Check status: Are they waitlisted?
- Confirm event ID matches

### "Can't create event - getting error"
- Check: Did you provide a title?
- Check: Is start time in correct format? (2026-02-15T14:00:00Z)
- Check: If adding end time, is it AFTER start time?

### "Review won't approve"
- Check: Did patron register for this event?
- Check: Did event already happen? (reviews only after event ends)
- Check: Is there a content flag? (review suspended for review)

### "Waitlist not working"
- Check: Did you set max attendees?
- Check: Are registrations showing WAITLISTED status?
- Try: Cancel a registration to trigger auto-promotion

### "Share count not changing"
- Check: Is event set to is_published: true?
- Try: Hard refresh browser cache
- Check: Are shares being logged properly?

---

## 13. Support & Training

### For Questions:
- Consult STAFF_TRAINING_EVENT_MODERATION.md
- Consult EVENT_REVIEW_MODERATION_IMPLEMENTATION.md
- Contact IT team for access issues

### For Bug Reports:
- Note the exact error message
- Include event ID or registration ID if applicable
- Include timestamp of when issue occurred
- Submit to IT team with reproduction steps

---

## 14. Key Metrics to Monitor

### Monthly Check-In

1. **Event Creation** - Are staff creating new events regularly?
2. **Registration Rate** - Percentage of patrons registering
3. **Review Rate** - Percentage of attendees submitting reviews
4. **Moderation Queue** - Any backlog of pending reviews?
5. **Waitlist** - Are high-demand events being tracked?
6. **Engagement** - Share count trending up or down?

### Make Data-Driven Decisions
- Programs with high reviews → Repeat next season
- Programs with low registration → Rethink time/format
- Popular series → Expand or add more dates
- Frequently shared events → Great marketing

---

## Quick Reference: Common API Calls

### List All Upcoming Events
```
GET /api/v1/events?upcoming=true
```

### Create Event
```
POST /api/v1/events
(Requires staff auth token)
```

### Register Patron
```
POST /api/v1/events/{event_id}/register
(No auth required)
```

### View Reviews
```
GET /api/v1/events/{event_id}/reviews
(Approved reviews only)
```

### Moderation Queue
```
GET /api/v1/moderation/queue
(Staff only)
```

---

## Summary

The LSC Event Management System automates:
- ✅ Registration & waitlist management
- ✅ Review moderation workflow
- ✅ Featured event promotion
- ✅ Event discovery & filtering
- ✅ Social sharing tracking

**You focus on:** Creating great events and managing content
**System handles:** Registrations, waitlists, reviews, and metrics

**Happy event planning!**

