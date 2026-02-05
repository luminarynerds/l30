# School Reading Partnerships Implementation Guide

## Overview

The School Reading Partnerships feature enables Little Schitt Library to provide comprehensive reading program support to schools through tiered partnership levels. This guide explains the features, API endpoints, and implementation strategy.

---

## Features Implemented

### 1. **Enhanced Reading Program Models** (Backend)
- Reading programs can now be linked directly to schools (partner_id)
- Curriculum alignment and grade level targeting
- School-specific reading levels support
- Categories: `is_school_program`, `curriculum_alignment`, `grade_levels`, `reading_levels`

### 2. **Teacher Dashboard** (Frontend)
- **Route**: `/teacher/reading-dashboard`
- Displays key metrics:
  - Active reading programs
  - Student registration counts
  - Reading activity (minutes, books)
  - School-specific badges
  - Curriculum-aligned programs
- Filter programs by status (active/completed)
- Export reading progress reports
- Quick stats on class engagement

### 3. **Shared Reading Lists**
- Librarians and teachers can collaborate on reading lists
- Curriculum-aligned collections
- Grade level and reading level filtering
- Book annotations with librarian/teacher notes
- Multiple topic tagging

**API Endpoints**:
- `POST /api/v1/school-partnerships/schools/{school_id}/reading-lists` - Create list
- `GET /api/v1/school-partnerships/schools/{school_id}/reading-lists` - View lists
- `POST /api/v1/school-partnerships/reading-lists/{list_id}/items` - Add books
- `GET /api/v1/school-partnerships/reading-lists/{list_id}` - Get full list

### 4. **School-Specific Badges**
- Custom achievement badges per school
- Threshold-based (minutes, books, pages, achievements)
- Track student earnings
- Public recognition

**API Endpoints**:
- `POST /api/v1/school-partnerships/schools/{school_id}/badges` - Create badge
- `GET /api/v1/school-partnerships/schools/{school_id}/badges` - List badges
- Track earned badges through `SchoolBadgeEarned` model

### 5. **Enhanced Reporting**
- School-program impact analysis
- Engagement metrics per program
- Cross-school comparison reports
- Actionable recommendations

**API Endpoints**:
- `GET /api/v1/school-partnerships/reports/school-program-impact/{school_id}` - School impact report
- `GET /api/v1/school-partnerships/reports/school-comparison` - Cross-school analysis

### 6. **Teacher Bulk Checkout Integration**
- Teachers can request book collections aligned with programs
- Collections linked to specific reading programs
- Smart book recommendations from shared lists

**API Endpoints**:
- `POST /api/v1/school-partnerships/schools/{school_id}/bulk-checkout-request` - Request books
- `GET /api/v1/school-partnerships/schools/{school_id}/bulk-checkouts` - View requests
- `GET /api/v1/school-partnerships/bulk-checkout/{checkout_id}/program-recommendations` - Get suggestions

### 7. **Tiered Partnership Program**
Four partnership levels with increasing benefits:

#### Bronze Partnership
- Monthly visits
- 2 reading programs max
- 50-item bulk checkouts
- Email support
- Basic reporting

#### Silver Partnership
- Bi-weekly visits
- 5 reading programs
- 100-item bulk checkouts
- Shared reading lists
- Priority support
- Monthly reports

#### Gold Partnership
- Weekly visits
- 10 reading programs
- 200-item bulk checkouts
- Custom librarian-designed programs
- School-specific badges
- Teacher professional development
- Weekly progress reports

#### Platinum Partnership
- Twice-weekly visits (customizable)
- Unlimited programs and checkouts
- Monthly librarian consultations
- Reading ambassador training
- Daily tracking
- Dedicated staff liaison
- 24/7 priority support

**API Endpoints**:
- `GET /api/v1/school-partnerships/partnership-tiers` - View all tiers
- `GET /api/v1/school-partnerships/schools/{school_id}/partnership-tier` - School's tier
- `POST /api/v1/school-partnerships/schools/{school_id}/upgrade-tier/{new_tier}` - Upgrade
- `GET /api/v1/school-partnerships/schools/{school_id}/tier-benefits` - View benefits & usage

---

## Database Schema Changes

### New Models
- `SharedReadingList` - Curated reading lists per school
- `SharedReadingListItem` - Books in shared lists
- `SchoolBadge` - School-specific achievement badges
- `SchoolBadgeEarned` - Tracks when students earn badges

### Modified Models
- `ReadingProgram`: Added `is_school_program`, `partner_id`, `curriculum_alignment`, `grade_levels`, `reading_levels`
- `OutreachPartner`: Added `partnership_tier` field

---

## API Routes Summary

### Reading Programs
```
GET/POST /api/v1/reading-programs/                          # Standard program CRUD
GET/POST /api/v1/school-partnerships/schools/{id}/programs # School-specific programs
```

### Shared Reading Lists
```
POST   /api/v1/school-partnerships/schools/{id}/reading-lists
GET    /api/v1/school-partnerships/schools/{id}/reading-lists
GET    /api/v1/school-partnerships/reading-lists/{id}
POST   /api/v1/school-partnerships/reading-lists/{id}/items
DELETE /api/v1/school-partnerships/reading-lists/{id}/items/{item_id}
```

### School Badges
```
POST /api/v1/school-partnerships/schools/{id}/badges
GET  /api/v1/school-partnerships/schools/{id}/badges
```

### Teacher Dashboard
```
GET /api/v1/school-partnerships/teacher-dashboard/{school_id}
```

### Reporting
```
GET /api/v1/school-partnerships/reports/school-program-impact/{school_id}
GET /api/v1/school-partnerships/reports/school-comparison
```

### Bulk Checkout Integration
```
POST /api/v1/school-partnerships/schools/{id}/bulk-checkout-request
GET  /api/v1/school-partnerships/schools/{id}/bulk-checkouts
GET  /api/v1/school-partnerships/bulk-checkout/{id}/program-recommendations
```

### Partnership Tiers
```
GET  /api/v1/school-partnerships/partnership-tiers
GET  /api/v1/school-partnerships/schools/{id}/partnership-tier
POST /api/v1/school-partnerships/schools/{id}/upgrade-tier/{tier}
GET  /api/v1/school-partnerships/schools/{id}/tier-benefits
```

---

## Implementation Workflow

### For School Administrators
1. View available partnership tiers
2. Choose tier based on school size and needs
3. System tracks benefits and usage limits
4. Request tier upgrade through staff interface

### For Librarians
1. Create school-specific reading programs
2. Set curriculum alignment and grade levels
3. Create shared reading lists for each school
4. Design school-specific badges
5. Review engagement reports monthly
6. Adjust strategies based on data

### For Teachers
1. Access `/teacher/reading-dashboard`
2. View active reading programs for their school
3. Request bulk collections tied to programs
4. View recommended books from shared lists
5. Track student progress and badges
6. Export progress reports

---

## Next Steps (Not Yet Implemented)

1. **Family Engagement Extensions**
   - Family reading challenges
   - Take-home reading bundles
   - Parent notification system
   - Sibling program enrollment

2. **Professional Development**
   - Teacher training modules
   - Reading ambassador certification
   - Librarian consultation scheduling
   - Resource guides and templates

3. **Enhanced Features**
   - Mobile app support
   - Real-time leaderboards
   - Custom reward system integration
   - Literacy assessment tools

---

## Configuration & Customization

### Tier Benefits
Edit tier benefits in `backend/app/api/v1/school_reading_partnerships.py`:
```python
TIER_BENEFITS = {
    "bronze": {...},
    "silver": {...},
    # Modify limits here
}
```

### Reading Program Templates
Create templates for common school programs:
- Grade-level reading challenges
- Curriculum-aligned collections
- Seasonal reading campaigns
- Author focus programs

---

## Testing Checklist

- [ ] Create reading program linked to school
- [ ] Teacher can access dashboard with school data
- [ ] Create shared reading list with multiple books
- [ ] Teacher requests bulk checkout for program
- [ ] Book recommendations appear from shared lists
- [ ] School badges created and tracked
- [ ] Engagement reports show accurate data
- [ ] Partner tier shows correct benefits/limits
- [ ] Tier upgrade updates usage limits
- [ ] Cross-school comparison report runs

---

## Support & Documentation

For questions or issues:
1. Check API endpoint documentation
2. Review model structure in `/backend/app/models/`
3. Check schema definitions in `/backend/app/schemas/reading.py`
4. Test endpoints with API documentation tools

---

## Version Info
- Created: 2024-02-04
- Status: MVP Complete (Tiering & Engagement Features)
- Next Update: Family Engagement & Professional Development
