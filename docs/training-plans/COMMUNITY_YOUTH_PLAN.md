# Community & Youth Programs - Implementation Plan

## Executive Summary

This document provides a comprehensive implementation plan for community engagement and youth-focused training programs in the LSC Library System. These features will expand the library's educational offerings to serve diverse community needs.

1. **Library Maker Space Training** - 3D printing, audio/video, crafting
2. **Local History & Culture** - Genealogy research, community archives
3. **Youth Programs** - Homework help, coding, teen tech mentors

---

## 1. Library Maker Space Training

### 1.1 3D Printing Basics

**Target Audience:** Teens and adults interested in maker technologies

#### Course Modules

| Module | Content | Duration |
|--------|---------|----------|
| Introduction to 3D Printing | How it works, materials, applications | 20 min |
| Design Software Basics | Tinkercad, basic shapes and manipulation | 45 min |
| Preparing Your Print | Slicing, supports, infill settings | 30 min |
| Operating the Printer | Safety, loading filament, starting prints | 20 min |
| Troubleshooting | Common issues and fixes | 20 min |
| Your First Project | Guided project from design to print | 60 min |

#### Prerequisites
- Basic computer skills
- Library card in good standing
- Equipment reservation (after certification)

### 1.2 Audio/Video Editing

**Target Audience:** Content creators, podcasters, students

#### Course Modules

| Module | Content | Duration |
|--------|---------|----------|
| Podcast Basics | Equipment, recording environments, formats | 30 min |
| Audio Recording | Audacity/GarageBand, microphone technique | 45 min |
| Audio Editing | Cutting, mixing, noise reduction | 45 min |
| Video Fundamentals | Composition, lighting, camera basics | 30 min |
| Video Editing | iMovie/DaVinci Resolve basics | 60 min |
| Publishing & Distribution | Hosting, RSS feeds, platforms | 30 min |

### 1.3 Crafting Workshops

**Format:** Virtual guides supporting in-person sessions

#### Workshop Types

- Paper crafts (origami, card making)
- Textile basics (simple sewing, embroidery)
- Upcycling projects
- Seasonal crafts
- Kids craft sessions

---

## 2. Local History & Culture

### 2.1 Genealogy Research Path

**Target Audience:** Family history enthusiasts of all skill levels

#### Course Modules

| Module | Content | Duration |
|--------|---------|----------|
| Getting Started | Where to begin, organizing what you know | 30 min |
| Vital Records | Birth, death, marriage certificates | 45 min |
| Census Records | Using census data effectively | 45 min |
| Immigration & Naturalization | Ship manifests, citizenship records | 45 min |
| DNA Testing | Understanding results, connecting matches | 30 min |
| Local Resources | County records, historical societies | 30 min |
| Ancestry.com & FamilySearch | Library database access tutorial | 45 min |

### 2.2 Community Archive Training

**Purpose:** Teach community members how to contribute to digital archives

#### Course Modules

| Module | Content | Duration |
|--------|---------|----------|
| What to Contribute | Types of materials, historical significance | 20 min |
| Digitization Basics | Scanning, photography, file formats | 30 min |
| Metadata & Description | Proper labeling, contextual information | 30 min |
| Submission Process | Upload procedures, consent forms | 20 min |
| Preservation Tips | Caring for original materials | 20 min |

---

## 3. Youth Programs

### 3.1 Homework Help Hub

**Target Audience:** K-12 students

#### Subject Areas

| Subject | Grade Levels | Content |
|---------|--------------|---------|
| Math | K-12 | Video tutorials, practice problems, calculators |
| Science | K-12 | Experiment guides, concept explanations |
| English/Writing | K-12 | Grammar, essay structure, citation help |
| History/Social Studies | K-12 | Timeline tools, primary source analysis |
| Foreign Languages | 6-12 | Vocabulary, pronunciation, grammar |

#### Features
- Grade-level filtering
- Aligned with state curriculum standards
- Printable worksheets
- Video explanations
- Interactive practice
- Parent dashboard

### 3.2 Coding for Kids

**Target Audience:** Ages 8-18

#### Learning Tracks

**Track 1: Scratch (Ages 8-12)**
| Module | Content | Duration |
|--------|---------|----------|
| What is Coding? | Introduction to programming concepts | 20 min |
| Your First Scratch Project | Basic sprites and movement | 30 min |
| Adding Interactivity | Events, sounds, costumes | 30 min |
| Game Design Basics | Score, lives, win conditions | 45 min |
| Sharing Your Creation | Publishing and remixing | 15 min |

**Track 2: Web Development (Ages 12-18)**
| Module | Content | Duration |
|--------|---------|----------|
| HTML Basics | Structure, tags, content | 45 min |
| CSS Styling | Colors, fonts, layout | 45 min |
| JavaScript Introduction | Variables, functions, events | 60 min |
| Build a Website | Personal project with guidance | 90 min |

**Track 3: Python Basics (Ages 14-18)**
| Module | Content | Duration |
|--------|---------|----------|
| Python Setup | Installation, IDE basics | 20 min |
| Variables & Data Types | Strings, numbers, lists | 45 min |
| Control Flow | If statements, loops | 45 min |
| Functions | Writing reusable code | 45 min |
| Simple Projects | Games, calculators, quizzes | 90 min |

### 3.3 Teen Tech Mentors

**Purpose:** Train teens to help other patrons with technology

#### Program Structure

**Phase 1: Training (4 weeks)**
- Basic troubleshooting skills
- Customer service fundamentals
- Library systems overview
- Privacy and security awareness

**Phase 2: Shadowing (2 weeks)**
- Observe experienced staff
- Assisted patron interactions
- Feedback sessions

**Phase 3: Active Service (Ongoing)**
- Scheduled help desk hours
- Program assistant roles
- Peer tutoring
- Community service credit

#### Database Schema

```sql
-- Teen Tech Mentor Program
CREATE TABLE teen_mentor_applications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    application_date DATE DEFAULT CURRENT_DATE,
    school VARCHAR(200),
    grade_level INTEGER,
    tech_experience TEXT,
    availability JSONB,
    parent_consent BOOLEAN DEFAULT FALSE,
    status VARCHAR(20) DEFAULT 'pending',
    reviewer_notes TEXT
);

CREATE TABLE teen_mentor_hours (
    id SERIAL PRIMARY KEY,
    mentor_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    hours_worked DECIMAL(4,2) NOT NULL,
    activity_type VARCHAR(50),
    supervisor_id INTEGER REFERENCES users(id),
    approved BOOLEAN DEFAULT FALSE
);
```

---

## Age-Appropriate Content Guidelines

### Content Standards by Age Group

| Age Group | Guidelines |
|-----------|------------|
| Children (5-8) | Simple language, visual instructions, no external links, parent mode available |
| Tweens (9-12) | Moderate complexity, supervised social features, educational focus |
| Teens (13-17) | More independence, peer features enabled, service hour tracking |
| Adults (18+) | Full feature access, professional development options |

### COPPA Compliance Requirements

1. **Parental Consent** - Required for children under 13
2. **Data Collection** - Minimal personal information
3. **Communications** - No direct messaging for children
4. **Content Moderation** - All user-generated content reviewed
5. **Privacy Settings** - Profiles hidden by default for minors

---

## Database Schema Additions

```sql
-- Youth Program Enrollments
CREATE TABLE youth_program_enrollments (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    program_type VARCHAR(50) NOT NULL,  -- 'homework_help', 'coding', 'teen_mentor'
    grade_level INTEGER,
    parental_consent BOOLEAN DEFAULT FALSE,
    consent_date DATE,
    parent_email VARCHAR(255),
    enrolled_at TIMESTAMPTZ DEFAULT NOW(),
    status VARCHAR(20) DEFAULT 'active'
);

-- Maker Space Certifications
CREATE TABLE maker_certifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    equipment_type VARCHAR(50) NOT NULL,  -- '3d_printer', 'laser_cutter', 'sewing'
    certified_date DATE NOT NULL,
    certified_by INTEGER REFERENCES users(id),
    expiry_date DATE,
    status VARCHAR(20) DEFAULT 'active',
    UNIQUE(user_id, equipment_type)
);

-- Community Archive Submissions
CREATE TABLE archive_submissions (
    id SERIAL PRIMARY KEY,
    submitter_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    date_range VARCHAR(100),
    material_type VARCHAR(50),  -- 'photo', 'document', 'audio', 'video', 'artifact'
    file_urls JSONB DEFAULT '[]',
    consent_form_signed BOOLEAN DEFAULT FALSE,
    status VARCHAR(20) DEFAULT 'pending',
    reviewer_id INTEGER REFERENCES users(id),
    submitted_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## Partnership Opportunities

### Schools

- Curriculum alignment for homework help
- Coding club partnerships
- Teacher resource sharing
- Field trip coordination

### Makerspaces

- Equipment sharing agreements
- Joint programming
- Expert instructor exchanges
- Community maker fairs

### Historical Societies

- Archive digitization projects
- Genealogy workshop co-hosting
- Local history programming
- Oral history projects

### Youth Organizations

- Teen mentor recruitment
- Service hour verification
- Program promotion
- Leadership development

---

## API Endpoints

### Maker Space

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/maker/equipment` | GET | Available equipment |
| `/api/v1/maker/certifications` | GET | User's certifications |
| `/api/v1/maker/certifications/{type}/complete` | POST | Mark certification complete |
| `/api/v1/maker/reservations` | GET/POST | Equipment reservations |

### Youth Programs

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/youth/homework-help/subjects` | GET | Available subjects |
| `/api/v1/youth/homework-help/resources` | GET | Filtered resources |
| `/api/v1/youth/coding/tracks` | GET | Coding learning tracks |
| `/api/v1/youth/teen-mentors/apply` | POST | Mentor application |
| `/api/v1/youth/teen-mentors/hours` | GET/POST | Log hours |

### Community Archives

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/archives/submit` | POST | Submit materials |
| `/api/v1/archives/my-submissions` | GET | User's submissions |
| `/api/v1/genealogy/resources` | GET | Genealogy database links |

---

## Implementation Phases

### Phase 1: Maker Space (Weeks 1-3)
- Equipment certification courses
- 3D printing module content
- Reservation system integration
- Certification tracking

### Phase 2: Youth Programs (Weeks 4-6)
- Homework Help Hub structure
- Coding track content (Scratch first)
- Teen Mentor application system
- Parental consent workflow

### Phase 3: Local History (Weeks 7-8)
- Genealogy course content
- Archive submission portal
- Partnership outreach
- Content moderation setup

### Phase 4: Launch & Iteration (Week 9+)
- Soft launch with select groups
- Feedback collection
- Content expansion
- Partnership development

---

## Success Metrics

| Metric | Target |
|--------|--------|
| Maker certification completions | 50+ per quarter |
| Homework Help page views | 1,000+ monthly |
| Coding track completions | 100+ per year |
| Teen Mentor participants | 15+ active |
| Archive submissions | 25+ per quarter |

---

*Document created: 2026-01-28*
*LSC Library System - Community & Youth Programs Plan*
