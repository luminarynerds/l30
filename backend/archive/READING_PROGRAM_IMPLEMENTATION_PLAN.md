# LSC Reading Program - Complete Implementation Plan

**Prepared:** February 20, 2026
**Status:** Verification Report & Implementation Roadmap

---

## Executive Summary

LSC has comprehensive reading program infrastructure with excellent model design. This document provides a complete verification of what exists, what's missing, and a step-by-step implementation plan to complete the feature set.

### Current State
- ✅ **Models:** 17+ reading program models implemented
- ✅ **Database schema:** Complete and normalized
- ⚠️ **Seed data:** Minimal (3 programs, no registrations/logs)
- ❌ **Prizes:** Not implemented
- ❌ **Certificates:** Incomplete (teachers only)
- ❌ **Leaderboards:** Not implemented

### Deliverables in This Package
1. **READING_PROGRAM_VERIFICATION_REPORT.md** - Complete current state analysis
2. **READING_PROGRAM_MISSING_MODELS.md** - Missing models with implementation code
3. **seed_reading_programs_complete.py** - Enhanced seed data script
4. **READING_PROGRAM_IMPLEMENTATION_PLAN.md** - This file (roadmap)

---

## Part 1: Current Implementation Analysis

### 1.1 Fully Implemented Reading Program Core

✅ **The following models are complete and production-ready:**

#### Reading Program Management
- `ReadingProgram` - Program definition, scheduling, goals
- `ReadingRegistration` - User registration tracking
- `ReadingLogEntry` - Reading activity logging
- `ReadingStats` - User progress and gamification

#### Achievement & Recognition
- `ReadingAchievement` - Badge unlocks and achievement tracking
- `SchoolBadge` / `SchoolBadgeEarned` - School-specific badges
- `ReadingAmbassadorCertification` - Teacher certifications (incomplete for learners)

#### Family & School Engagement
- `FamilyReadingChallenge` - Family reading challenges
- `FamilyChallenggeRegistration` - Family unit participation
- `TakeHomeReadingBundle` / `BundleDistribution` - Physical reading bundles
- `TeacherTrainingModule` / `TrainingCompletion` - Professional development
- `SharedReadingList` / `SharedReadingListItem` - Curriculum-aligned reading lists
- `LibrarianConsultationSlot` / `ConsultationAttendee` - Librarian consultations

**Total: 17 models fully designed and database-ready**

### 1.2 Seed Data Assessment

**Current Seeding Location:** `backend/app/seeds/seed_new_features.py` (Lines 72-93)

**What's Seeded:**
- 3 reading programs created
- 5 outreach partners (schools, daycares, centers)
- 2 EOD templates

**What's Missing:**
- NO user registrations
- NO reading log entries
- NO badge definitions or unlocks
- NO sample progress data
- Limited program variety

### 1.3 Missing Feature Implementation

**Not Implemented - Requires New Models:**

| Feature | Complexity | Priority | Effort |
|---------|-----------|----------|--------|
| Prize/Reward System | Medium | HIGH | 2-3 days |
| Completion Certificates | Low-Medium | HIGH | 1-2 days |
| Leaderboards | Medium | MEDIUM | 2-3 days |

---

## Part 2: Quick Start - Using Current Features

### 2.1 How to Use Existing Reading Programs

If you want to work with existing infrastructure TODAY:

#### Create a Reading Program

```python
from app.models.reading import ReadingProgram, ReadingProgramType
from datetime import date

program = ReadingProgram(
    name="My Reading Challenge",
    description="Description here",
    program_type="summer",
    age_group="Elementary",
    target_age_min=6,
    target_age_max=12,
    start_date=date(2026, 6, 1),
    end_date=date(2026, 8, 31),
    reading_goal_type="books",
    reading_goal_value=10,
    is_active=True,
)
session.add(program)
await session.commit()
```

#### Register a User

```python
from app.models.reading import ReadingRegistration

registration = ReadingRegistration(
    user_id=123,
    program_id=program.id,
    goal_target=10,  # Optional override
)
session.add(registration)
await session.commit()
```

#### Log Reading Activity

```python
from app.models.reading import ReadingLogEntry

log = ReadingLogEntry(
    registration_id=registration.id,
    books_read=1,
    minutes_read=45,
    pages_read=120,
    title="Book Title",
    author="Author Name",
    notes="Great book!",
    rating=5,
)
session.add(log)
await session.commit()
```

#### Award a Badge

```python
from app.models.reading import ReadingAchievement

badge = ReadingAchievement(
    user_id=123,
    program_id=program.id,
    badge_id="first-book",
    badge_name="First Book Read",
    badge_description="Completed your first book!",
)
session.add(badge)
await session.commit()
```

---

## Part 3: Implementation Roadmap

### Phase 1: Enhance Seed Data (IMMEDIATE - Week 1)

**Goal:** Create realistic sample data demonstrating all program types and progress levels

**Tasks:**
1. **Create enhanced seed script** ✅ DONE
   - File: `seed_reading_programs_complete.py`
   - Creates 10 programs (summer, winter, teens, adults, upcoming, completed)
   - Adds user registrations and reading logs
   - Includes badge unlocks and sample achievements

2. **Update seed_new_features.py**
   - Import and run the new comprehensive seeder
   - Or replace with new script

3. **Verify seed data**
   - Run verification queries
   - Confirm all program types exist
   - Validate registration and log data

**Files to Update:**
- `backend/app/seeds/seed_new_features.py` - Import new seeder
- `backend/app/seeds/seed_reading_programs_complete.py` - New file ✅

**Estimated Effort:** 2 hours

---

### Phase 2: Implement Missing Models (Week 2-3)

**Goal:** Add Prize, Certificate, and Leaderboard infrastructure

#### 2.1 Prize/Reward System

**Files to Create/Update:**
- `backend/app/models/reading.py`
  - Add `ReadingPrize` model
  - Add `PrizeRedemption` model
  - Add enums: `PrizeType`, `RedemptionStatus`

- `backend/app/models/__init__.py`
  - Export new models

**Models to Implement:**
1. `ReadingPrize` - Prize definitions with inventory
2. `PrizeRedemption` - Track prize claims and deliveries

**Services to Create:**
- `PrizeService` - Prize eligibility and availability
- `RedemptionService` - Claim, approve, deliver prizes

**API Routes:**
- `GET /reading/programs/{id}/prizes` - List available prizes
- `POST /reading/prizes/{id}/redeem` - Claim prize
- `GET /reading/redemptions/my` - View my redemptions
- `GET /admin/redemptions` - Approve/manage redemptions

**Estimated Effort:** 2-3 days

#### 2.2 Completion Certificates

**Files to Create/Update:**
- `backend/app/models/reading.py`
  - Add `CertificateTemplate` model
  - Add `CompletionCertificate` model

- `backend/app/models/__init__.py`
  - Export new models

**Models to Implement:**
1. `CertificateTemplate` - Customizable certificate designs
2. `CompletionCertificate` - Issued certificates with verification

**Services to Create:**
- `CertificateService` - Generate and issue certificates
- `CertificatePDFService` - PDF generation using ReportLab

**API Routes:**
- `POST /reading/registrations/{id}/certificate/generate` - Create certificate
- `GET /reading/certificates/{code}` - Verify certificate
- `GET /reading/certificates/{code}/download` - Download PDF
- `GET /admin/certificates` - Manage certificates

**Estimated Effort:** 1-2 days

#### 2.3 Leaderboards

**Files to Create/Update:**
- `backend/app/models/reading.py`
  - Add `Leaderboard` model
  - Add `LeaderboardEntry` model
  - Add `LeaderboardHistory` model (optional)
  - Add enums: `LeaderboardType`, `LeaderboardPeriod`

- `backend/app/models/__init__.py`
  - Export new models

**Models to Implement:**
1. `Leaderboard` - Leaderboard configuration
2. `LeaderboardEntry` - Current rankings
3. `LeaderboardHistory` - Historical snapshots (optional)

**Services to Create:**
- `LeaderboardService` - Calculate and update rankings
- `LeaderboardCalculationTask` - Scheduled job for updates

**API Routes:**
- `GET /reading/programs/{id}/leaderboards` - List leaderboards
- `GET /reading/leaderboards/{id}` - View leaderboard entries
- `GET /reading/leaderboards/{id}/my-rank` - View user's rank

**Estimated Effort:** 2-3 days

**Timeline:**
- Days 1-2: Create migration and models
- Days 3-4: Create services and business logic
- Days 5-6: Create API routes and tests
- Days 7-8: Create seed data and documentation

---

### Phase 3: Comprehensive Seed Data (Week 3)

**Goal:** Create production-like sample data for all features

**Create Seed Script:**
- `seed_reading_programs_full.py`

**Seed:**
- ✅ 10 reading programs (types, statuses, ages)
- ✅ 20+ user registrations
- ✅ 50+ reading log entries (varied progress)
- ✅ 30+ badge unlocks
- 20+ prize definitions
- 15+ prize redemptions (various statuses)
- 10+ completion certificates
- 5+ leaderboards (different types)
- 100+ leaderboard entries

**Estimated Effort:** 1 day

---

### Phase 4: API Integration & Testing (Week 4)

**Goal:** Build comprehensive API and test suite

**API Endpoints to Create:**

```
Reading Programs
  GET    /reading/programs
  GET    /reading/programs/{id}
  POST   /reading/programs (admin)
  PUT    /reading/programs/{id} (admin)

Registrations
  POST   /reading/programs/{id}/register
  GET    /reading/registrations/my
  GET    /reading/registrations/{id}

Reading Logs
  POST   /reading/logs
  GET    /reading/logs/my
  PUT    /reading/logs/{id}

Achievements
  GET    /reading/achievements/my
  GET    /reading/programs/{id}/achievements

Prizes (NEW)
  GET    /reading/programs/{id}/prizes
  POST   /reading/prizes/{id}/redeem
  GET    /reading/redemptions/my
  GET    /admin/redemptions
  PUT    /admin/redemptions/{id}/approve

Certificates (NEW)
  POST   /reading/registrations/{id}/certificate
  GET    /reading/certificates/{code}
  GET    /reading/certificates/{code}/download
  GET    /admin/certificates

Leaderboards (NEW)
  GET    /reading/leaderboards
  GET    /reading/leaderboards/{id}
  GET    /reading/leaderboards/{id}/my-rank
  POST   /admin/leaderboards (admin)
```

**Tests to Create:**
- Unit tests for all models
- Integration tests for services
- API endpoint tests
- Seed data verification

**Estimated Effort:** 3-4 days

---

## Part 4: Implementation Details

### 4.1 Adding Models to reading.py

**Location:** `backend/app/models/reading.py` (currently 707 lines)

**Add at end of file (after line 707):**

```python
# ========== NEW MODELS BELOW ==========

# Prize/Reward System (Lines 708-850)
class PrizeType(str, Enum):
    ...

class ReadingPrize(Base, TimestampMixin):
    ...

class RedemptionStatus(str, Enum):
    ...

class PrizeRedemption(Base, TimestampMixin):
    ...

# Completion Certificates (Lines 851-1000)
class CertificateTemplate(Base, TimestampMixin):
    ...

class CompletionCertificate(Base, TimestampMixin):
    ...

# Leaderboards (Lines 1001-1200)
class LeaderboardType(str, Enum):
    ...

class LeaderboardPeriod(str, Enum):
    ...

class Leaderboard(Base, TimestampMixin):
    ...

class LeaderboardEntry(Base):
    ...

class LeaderboardHistory(Base):
    ...
```

**See:** `READING_PROGRAM_MISSING_MODELS.md` for complete code

### 4.2 Updating __init__.py

**Location:** `backend/app/models/__init__.py` (around line 212)

**Add imports:**

```python
from .reading import (
    ReadingProgram,
    ReadingStats,
    ReadingExport,
    ReadingRegistration,
    ReadingLogEntry,
    ReadingAchievement,
    SharedReadingList,
    SharedReadingListItem,
    SchoolBadge,
    SchoolBadgeEarned,
    FamilyReadingChallenge,
    FamilyChallenggeRegistration,
    TakeHomeReadingBundle,
    BundleDistribution,
    TeacherTrainingModule,
    TrainingCompletion,
    ReadingAmbassadorCertification,
    LibrarianConsultationSlot,
    ConsultationAttendee,
    ReadingProgramType,
    # NEW BELOW:
    ReadingPrize,
    PrizeRedemption,
    PrizeType,
    RedemptionStatus,
    CertificateTemplate,
    CompletionCertificate,
    Leaderboard,
    LeaderboardEntry,
    LeaderboardHistory,
    LeaderboardType,
    LeaderboardPeriod,
)
```

### 4.3 Database Migration

**Create file:** `backend/migrations/versions/xxxx_add_reading_program_extensions.py`

**Content:**
```python
"""Add prizes, certificates, and leaderboards to reading programs"""

def upgrade():
    # See READING_PROGRAM_MISSING_MODELS.md for migration code
    pass

def downgrade():
    pass
```

---

## Part 5: Testing Strategy

### 5.1 Unit Tests

**Create:** `backend/tests/test_reading_programs.py`

```python
import pytest
from datetime import date

class TestReadingPrograms:
    """Test reading program models and services"""

    async def test_create_program(self, session):
        """Test creating a reading program"""
        ...

    async def test_register_user(self, session):
        """Test user registration"""
        ...

    async def test_log_reading_activity(self, session):
        """Test logging reading"""
        ...

    async def test_award_badge(self, session):
        """Test badge unlock"""
        ...

class TestPrizeSystem:
    """Test prize/reward functionality"""

    async def test_create_prize(self, session):
        """Test prize definition"""
        ...

    async def test_redeem_prize(self, session):
        """Test prize redemption"""
        ...

class TestCertificates:
    """Test completion certificates"""

    async def test_generate_certificate(self, session):
        """Test certificate generation"""
        ...

class TestLeaderboards:
    """Test leaderboard functionality"""

    async def test_calculate_rankings(self, session):
        """Test leaderboard calculation"""
        ...
```

### 5.2 Integration Tests

**Test:** API endpoints, service interactions, database transactions

### 5.3 Verification Tests

**Test:** Seed data completeness and accuracy

---

## Part 6: Documentation

### 6.1 User Documentation

**Create:** `backend/docs/reading_programs_guide.md`

- How to create a reading program
- How to register participants
- How to log reading activity
- How to award achievements
- How to manage prizes
- How to view certificates
- How to check leaderboards

### 6.2 API Documentation

**Create:** `backend/docs/reading_programs_api.md`

- All endpoint descriptions
- Request/response examples
- Error handling
- Authentication requirements

### 6.3 Architecture Documentation

**Create:** `backend/docs/reading_programs_architecture.md`

- Data model relationships
- Service layer design
- Calculation algorithms (rankings, eligibility, etc.)
- Performance considerations

---

## Part 7: Success Criteria

### Must Have (MVP)
- [ ] All reading program models implemented
- [ ] Comprehensive seed data created
- [ ] Basic API endpoints working
- [ ] Unit tests passing (85%+ coverage)
- [ ] Prize system functional
- [ ] Completion certificates generated
- [ ] Leaderboards calculated and displayed

### Should Have
- [ ] Full API documentation
- [ ] Integration tests
- [ ] Performance optimized
- [ ] Analytics dashboard
- [ ] Admin management interface

### Nice to Have
- [ ] Prize notification system
- [ ] Leaderboard notifications
- [ ] Achievement badges UI
- [ ] Certificate templates UI
- [ ] Advanced analytics

---

## Part 8: Timeline

| Phase | Duration | Start | End |
|-------|----------|-------|-----|
| **Phase 1: Seed Data** | 1 week | Feb 20 | Feb 27 |
| **Phase 2: Missing Models** | 2 weeks | Feb 27 | Mar 12 |
| **Phase 3: Full Seed Data** | 1 week | Mar 12 | Mar 19 |
| **Phase 4: API & Testing** | 2 weeks | Mar 19 | Apr 2 |
| **Phase 5: Documentation** | 1 week | Apr 2 | Apr 9 |
| **TOTAL** | **7-8 weeks** | Feb 20 | Apr 9 |

---

## Part 9: Files Included in This Package

1. **READING_PROGRAM_VERIFICATION_REPORT.md**
   - Comprehensive current state analysis
   - Model inventory and status
   - Seed data assessment
   - Gap analysis and recommendations

2. **READING_PROGRAM_MISSING_MODELS.md**
   - Complete code for missing models
   - Prize system implementation
   - Certificate system implementation
   - Leaderboard implementation
   - Migration strategy

3. **seed_reading_programs_complete.py**
   - Enhanced seed data script
   - Creates 10 programs
   - Adds registrations and logs
   - Includes badge unlocks
   - Ready to run after model implementation

4. **READING_PROGRAM_IMPLEMENTATION_PLAN.md** (this file)
   - Complete roadmap
   - Phase breakdown
   - Timeline and effort estimates
   - Success criteria

---

## Part 10: Next Steps

### Immediate Actions (This Week)

1. **Review** the verification report
2. **Understand** current architecture
3. **Plan** team resources
4. **Schedule** implementation phases

### Short Term (Next 2 Weeks)

1. **Implement** missing models in reading.py
2. **Create** database migration
3. **Build** services for prizes and certificates
4. **Create** API endpoints

### Medium Term (Weeks 3-4)

1. **Implement** leaderboard system
2. **Create** comprehensive seed data
3. **Write** API documentation
4. **Build** test suite

### Long Term (Weeks 5-8)

1. **Optimize** performance
2. **Build** admin interface
3. **Create** user-facing features
4. **Deploy** to production

---

## Conclusion

LSC has **excellent foundational architecture** for reading programs. This implementation plan provides:

✅ **Clear visibility** into what exists and what's missing
✅ **Detailed implementation guides** with code examples
✅ **Realistic timeline** and effort estimates
✅ **Phased approach** allowing incremental delivery
✅ **Complete documentation** for developers

The enhanced seed data script (`seed_reading_programs_complete.py`) can be run immediately to provide realistic sample data. The missing models are well-documented and ready for implementation.

---

**Prepared by:** LSC Development Team
**Date:** February 20, 2026
**Status:** Ready for Implementation

*For questions or clarifications, refer to the individual documentation files.*
