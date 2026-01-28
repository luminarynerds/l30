# Patron Training Features - Implementation Plan

## Executive Summary

This document provides a comprehensive implementation plan for patron-facing training features in the LSC Library System. Building on the existing learning infrastructure (Courses, Modules, Lessons, Enrollments, Certificates, Gamification), we will add:

1. **Interactive Skill Paths** - Structured learning tracks for specific skill development
2. **Hands-On Practice Labs** - Interactive exercises for real-world library tasks
3. **Reading Programs Integration** - Enhanced reading challenges and book club support

---

## 1. Interactive Skill Paths

### Feature Overview

Skill Paths extend the existing `LearningPath` model to provide targeted skill development for specific patron audiences.

### Proposed Skill Tracks

#### 1.1 Digital Literacy Track (~4 hours)
**Target Audience:** General public, seniors, technology beginners

| Module | Lessons | Duration |
|--------|---------|----------|
| Computer Basics | Mouse/keyboard, desktop navigation, file management | 45 min |
| Internet Fundamentals | Browsers, search engines, safe browsing | 45 min |
| Cloud Storage | Google Drive, OneDrive, file sharing | 30 min |
| Online Banking Basics | Account access, security, bill pay | 30 min |
| Email Communication | Composing, attachments, organization | 30 min |
| Video Calling | Zoom, FaceTime, Google Meet basics | 30 min |

#### 1.2 Research Skills Track (~3 hours)
**Target Audience:** Students, lifelong learners, academics

| Module | Lessons | Duration |
|--------|---------|----------|
| Library Databases | Accessing databases, search strategies | 45 min |
| Evaluating Sources | CRAAP test, fact-checking, bias detection | 45 min |
| Citation Basics | MLA, APA, Chicago styles, citation tools | 45 min |
| Advanced Research | Boolean operators, interlibrary loan | 45 min |

#### 1.3 Job Seeker Track (~4 hours)
**Target Audience:** Unemployed, career changers, new graduates

| Module | Lessons | Duration |
|--------|---------|----------|
| Resume Building | Templates, action verbs, formatting | 60 min |
| Job Search Sites | Indeed, LinkedIn, local resources | 45 min |
| Interview Preparation | Common questions, STAR method, dress code | 45 min |
| LinkedIn Optimization | Profile building, networking, job alerts | 45 min |
| Application Tracking | Spreadsheets, follow-up strategies | 30 min |

#### 1.4 Senior Tech Series (~3 hours)
**Target Audience:** Seniors 65+, technology newcomers

| Module | Lessons | Duration |
|--------|---------|----------|
| Smartphone Basics | Touch screens, apps, settings | 45 min |
| Video Calling Family | FaceTime, Zoom, staying connected | 30 min |
| Avoiding Scams | Phishing, phone scams, red flags | 45 min |
| Telehealth Apps | MyChart, appointment booking | 30 min |
| Online Shopping Safety | Secure sites, payment protection | 30 min |

### Database Schema Additions

```sql
-- Skill Tracks (extends learning_paths for structured skill development)
CREATE TABLE skill_tracks (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(50) UNIQUE NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    thumbnail_url VARCHAR(500),
    target_audience VARCHAR(50),  -- 'general', 'seniors', 'job_seekers', 'students'
    difficulty VARCHAR(20) DEFAULT 'beginner',
    estimated_hours INTEGER,
    status VARCHAR(20) DEFAULT 'draft',
    is_public BOOLEAN DEFAULT false,
    prerequisites JSONB DEFAULT '[]',
    tags JSONB DEFAULT '[]',
    xp_reward INTEGER DEFAULT 100,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ,
    created_by_id INTEGER REFERENCES users(id)
);

-- Skill Track Courses (ordered courses within a track)
CREATE TABLE skill_track_courses (
    id SERIAL PRIMARY KEY,
    skill_track_id INTEGER REFERENCES skill_tracks(id) ON DELETE CASCADE,
    course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
    sort_order INTEGER DEFAULT 0,
    is_required BOOLEAN DEFAULT true,
    unlock_after_course_ids JSONB DEFAULT '[]',
    UNIQUE(skill_track_id, course_id)
);

-- Skill Track Enrollments
CREATE TABLE skill_track_enrollments (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    skill_track_id INTEGER REFERENCES skill_tracks(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'not_started',
    progress_percentage INTEGER DEFAULT 0,
    enrolled_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    UNIQUE(user_id, skill_track_id)
);

-- Skill Track Certificates
CREATE TABLE skill_track_certificates (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    skill_track_id INTEGER REFERENCES skill_tracks(id) ON DELETE CASCADE,
    certificate_number VARCHAR(50) UNIQUE NOT NULL,
    issued_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, skill_track_id)
);
```

### API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/skill-tracks` | GET | List published skill tracks |
| `/api/v1/skill-tracks/{slug}` | GET | Get track details with courses |
| `/api/v1/skill-tracks/{slug}/enroll` | POST | Enroll user in track |
| `/api/v1/skill-tracks/my-tracks` | GET | Get user's enrolled tracks |
| `/api/v1/skill-tracks/{slug}/progress` | GET | Get detailed progress |
| `/api/v1/skill-tracks/{slug}/certificate` | GET | Get/generate certificate |

### Frontend Components

```
frontend/src/pages/
├── SkillTracksPage.tsx          # Browse all skill tracks
├── SkillTrackDetailPage.tsx     # View track with courses
└── SkillTrackProgressPage.tsx   # User's progress dashboard

frontend/src/components/skill-tracks/
├── SkillTrackCard.tsx           # Track preview card
├── SkillTrackProgress.tsx       # Progress visualization
├── CourseUnlockIndicator.tsx    # Locked/unlocked state
└── TrackCertificate.tsx         # Certificate display
```

---

## 2. Hands-On Practice Labs

### Feature Overview

Interactive exercises that let patrons practice real-world library tasks in a safe environment.

### 2.1 Catalog Search Sandbox

**Purpose:** Practice searching the library catalog with guided exercises

**Features:**
- Sample searches with hints
- Advanced search tutorials
- Faceted filtering practice
- Saved search exercises
- Mock results to practice with

**Exercise Examples:**
1. "Find a mystery novel published after 2020"
2. "Locate audiobooks by a specific narrator"
3. "Search for DVDs in the children's section"

### 2.2 Database Tutorial Mode

**Purpose:** Walk through using research databases with sample queries

**Features:**
- Guided database navigation
- Boolean operator practice
- Citation export exercises
- Full-text vs. abstract searches
- Subject heading exploration

**Exercise Examples:**
1. "Find peer-reviewed articles on climate change"
2. "Narrow results by publication date range"
3. "Export citations to Zotero/EndNote"

### 2.3 Citation Builder Practice

**Purpose:** Interactive citation formatting exercises

**Features:**
- Citation style comparison (MLA/APA/Chicago)
- Component identification (author, title, date)
- Error detection exercises
- Automatic formatting feedback
- Bibliography organization

### Database Schema

```sql
-- Practice Labs
CREATE TABLE practice_labs (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(50) UNIQUE NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    lab_type VARCHAR(30) NOT NULL,  -- 'catalog_search', 'database', 'citation'
    difficulty VARCHAR(20) DEFAULT 'beginner',
    estimated_minutes INTEGER,
    xp_reward INTEGER DEFAULT 25,
    is_published BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Lab Exercises
CREATE TABLE lab_exercises (
    id SERIAL PRIMARY KEY,
    lab_id INTEGER REFERENCES practice_labs(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    instructions TEXT NOT NULL,
    exercise_type VARCHAR(30) NOT NULL,
    exercise_data JSONB NOT NULL,  -- type-specific configuration
    hints JSONB DEFAULT '[]',
    success_criteria JSONB NOT NULL,
    sort_order INTEGER DEFAULT 0
);

-- User Lab Progress
CREATE TABLE lab_exercise_attempts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    exercise_id INTEGER REFERENCES lab_exercises(id) ON DELETE CASCADE,
    attempt_data JSONB NOT NULL,
    is_successful BOOLEAN DEFAULT false,
    hints_used INTEGER DEFAULT 0,
    attempted_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 3. Reading Programs Integration

### Feature Overview

Enhanced reading challenges and book club support building on existing ReadingProgram models.

### 3.1 Summer Reading Challenges

**Features:**
- Age-based challenges (kids, teens, adults)
- Reading goals (books, pages, minutes)
- Badge/achievement system
- Prize raffle entries
- Family accounts

### 3.2 Book Club Support

**Features:**
- Discussion guide generation
- Reading schedules
- Group progress tracking
- Meeting reminders
- Virtual meeting links

### 3.3 Reading Level Assessment

**Features:**
- Quick reading assessments
- Lexile/AR level matching
- Personalized recommendations
- Progress tracking over time

### API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/reading-programs/active` | GET | List active reading programs |
| `/api/v1/reading-programs/{id}/join` | POST | Join a program |
| `/api/v1/reading-programs/{id}/log` | POST | Log reading activity |
| `/api/v1/reading-programs/{id}/progress` | GET | Get progress/badges |
| `/api/v1/book-clubs` | GET | List book clubs |
| `/api/v1/book-clubs/{id}/join` | POST | Join a club |

---

## Implementation Phases

### Phase 1: Foundation (Weeks 1-2)
- Create skill_tracks database tables
- Implement backend models and schemas
- Create basic API endpoints
- Build SkillTrackCard component

### Phase 2: Skill Paths (Weeks 3-4)
- Build SkillTracksPage and detail pages
- Implement enrollment and progress tracking
- Create Digital Literacy track content
- Add certificate generation

### Phase 3: Practice Labs (Weeks 5-6)
- Build lab framework and exercise engine
- Create Catalog Search Sandbox
- Implement Database Tutorial Mode
- Add Citation Builder Practice

### Phase 4: Reading Programs (Weeks 7-8)
- Enhance reading program UI
- Add book club features
- Implement reading level assessment
- Create summer reading challenge template

### Phase 5: Polish & Launch (Week 9)
- Integration testing
- Accessibility audit
- Content review
- Soft launch to patron testers

---

## Success Metrics

| Metric | Target |
|--------|--------|
| Skill track enrollments | 100+ in first month |
| Track completion rate | >60% |
| Practice lab attempts | 500+ in first month |
| User satisfaction score | >4.0/5.0 |
| Accessibility compliance | WCAG 2.1 AA |

---

*Document created: 2026-01-28*
*LSC Library System - Patron Training Features Plan*
