# 🎬 Little Schitt Creek Library - Demo Instructions

## Quick Start (60 seconds)

### 1. Visit the Site
→ **https://littleschitt.com**

### 2. Login with Test Account
Choose any test account:

**Option A: Admin Demo**
- Email: `admin@library.test`
- Password: `Admin123!`
- See: Full system admin features

**Option B: Staff Demo**
- Email: `staff@library.test`
- Password: `Staff123!`
- See: Library staff operations

**Option C: Patron Demo**
- Email: `patron.reader@library.test`
- Password: `Patron123!`
- See: Public patron features

### 3. Explore Features

#### As Admin:
- 👥 User Management - View all 8 users
- 📊 Analytics Dashboard
- ⚙️ System Settings
- 📚 Catalog Management

#### As Staff:
- 📋 Circulation Operations
- 👤 Patron Accounts
- 📚 Catalog Search
- 📅 Event Management

#### As Patron:
- 🔍 Browse 25+ Catalog Items
- 📅 View 18 Upcoming Events
- 📖 Access 7 Reading Lists
- 🏆 See 12 Reading Programs

---

## Featured Content to Demo

### 1. Catalog & Discovery
- **25 Items Available:** Books, audiobooks, DVDs, games
- **Quick Action:** Search for any title
- **Show:** Full item details, availability, reviews

### 2. Events
- **18 Events Listed:** Community events, programs, workshops
- **Registration:** Patrons can register for events
- **Calendar View:** See all upcoming activities

### 3. Reading Programs
- **12 Programs:** Summer reading, book clubs, challenges
- **Engagement:** Gamified reading with badges/achievements
- **Multiple Ages:** Kids, teens, and adults

### 4. Reading Lists
- **Community Lists:** Created by patrons
- **Shareable:** Social sharing features
- **Personalized:** Users can create own lists

---

## Testing Key Features

### Feature 1: Search & Discovery
**Steps:**
1. Click "Search" or "Browse Catalog"
2. Search for any keyword (e.g., "fiction", "mystery")
3. View detailed item pages
4. See availability and rating

### Feature 2: User Management (Admin Only)
**Steps:**
1. Login as admin@library.test
2. Go to "Users" section
3. See all 8 test users
4. View user profiles and activity

### Feature 3: Events (All Roles)
**Steps:**
1. Navigate to "Events"
2. View all 18 upcoming events
3. (As Patron) Register for an event
4. See registration confirmation

### Feature 4: Learning Programs
**Steps:**
1. Click "Learning" or "Programs"
2. Browse 12 reading programs
3. See program details and criteria
4. (As Patron) Join a program

---

## What's Seeded in the Demo

✅ **8 Users**
- 1 Admin
- 1 Staff
- 6 Patrons

✅ **25 Catalog Items**
- Books
- Audiobooks
- DVDs
- Digital media

✅ **18 Events**
- Book clubs
- Workshops
- Community meetings
- Programs

✅ **7 Reading Lists**
- Curated collections
- Thematic lists
- Community favorites

✅ **12 Reading Programs**
- Summer reading
- Winter challenges
- Author spotlights
- Family programs

✅ **1 Hold**
- Sample checkout history
- Shows circulation system

---

## API Testing (For Developers)

### Get API Token
```bash
curl -X POST https://littleschitt.com/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@library.test",
    "password": "Admin123!"
  }'
```

### API Documentation
→ **https://littleschitt.com/docs**

(OpenAPI/Swagger docs with all endpoints)

---

## Tips for Demo

🎯 **Best Flow:**
1. Start with patron view (basic features)
2. Show search and catalog
3. Login as staff (more features)
4. Show events and programs
5. Login as admin (admin dashboard)
6. Show user management

⏱️ **Time:**
- Quick overview: 5-10 minutes
- Feature deep-dive: 15-20 minutes
- Full system demo: 30+ minutes

💡 **Talking Points:**
- Full-featured library system
- Modern tech stack (FastAPI, React, PostgreSQL)
- Production-ready deployment
- Scalable architecture
- Comprehensive feature set

---

## Troubleshooting Demo Issues

**Site won't load:**
- Try HTTPS (not HTTP)
- Clear browser cache
- Try incognito/private mode

**Login fails:**
- Copy/paste credentials from above (avoid typos)
- Check caps lock
- Wait 10 seconds and retry

**Features seem slow:**
- System is running on shared server
- First request may be slower (cold start)
- Subsequent requests are faster

---

## Sharing with Others

To give someone the demo:

1. **Share URL:** `https://littleschitt.com`
2. **Provide Credentials:** Use patron account
   - Email: `patron.reader@library.test`
   - Password: `Patron123!`
3. **Set Expectations:** "Working demo of library system with sample data"
4. **No Setup Needed:** They just visit and login!

---

**Demo System Version:** 0.1.0
**Last Updated:** February 4, 2026
**Status:** ✅ Ready for Testing

