# Staff Training Features - Implementation Plan

## Executive Summary

This document provides a comprehensive implementation plan for staff training features in the LSC Library System. Building on existing learning infrastructure and skills models, we will implement:

1. **Simulation-Based Training** - Interactive scenario-based learning
2. **Skill Gap Analysis Dashboard** - Competency tracking and development planning
3. **Peer Learning Features** - Mentorship and knowledge sharing

---

## 1. Simulation-Based Training

### 1.1 Patron Interaction Simulator

**Purpose:** Train staff to handle difficult patron situations through branching dialogue scenarios.

#### User Stories

```
US-SIM-001: As a new staff member, I want to practice handling an upset patron
            so that I can learn appropriate de-escalation techniques.

US-SIM-002: As a staff member, I want to practice accessibility accommodation requests
            so that I can confidently assist patrons with diverse needs.

US-SIM-003: As a manager, I want to assign simulation scenarios to my team
            so that I can ensure consistent training.

US-SIM-004: As staff, I want to see my simulation performance history
            so that I can track my improvement over time.
```

#### Sample Scenario: "The Late Fee Dispute"

```
Context: A regular patron approaches the desk looking frustrated. They have
a $15 late fee they believe is incorrect.

[Node 1 - Patron speaks]
"Excuse me, there's a mistake on my account. I returned these books on time
but it says I owe $15!"
Emotional state: Frustrated
Body language: Arms crossed, furrowed brow

[Choice Point]
A) "Let me look into that for you right away." [Optimal - +10 points]
B) "Our system is very accurate, but I can check." [Neutral - +0 points]
C) "Did you use the drop box? That might be why." [Assumption - -5 points]

[Continue based on choice...]
```

#### Database Schema

```sql
-- Simulation Scenarios
CREATE TABLE simulation_scenarios (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    category VARCHAR(50) NOT NULL,  -- 'patron_interaction', 'circulation', 'emergency'
    difficulty VARCHAR(20) DEFAULT 'intermediate',
    estimated_minutes INTEGER,
    passing_score INTEGER DEFAULT 70,
    scenario_type VARCHAR(30) NOT NULL,  -- 'dialogue', 'decision_tree', 'timed_response'
    initial_context JSONB NOT NULL,
    is_published BOOLEAN DEFAULT FALSE,
    access_level VARCHAR(20) DEFAULT 'staff',
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Simulation Nodes (decision points)
CREATE TABLE simulation_nodes (
    id SERIAL PRIMARY KEY,
    scenario_id INTEGER REFERENCES simulation_scenarios(id) ON DELETE CASCADE,
    node_type VARCHAR(30) NOT NULL,  -- 'dialogue', 'choice', 'outcome', 'info'
    speaker VARCHAR(50),  -- 'patron', 'staff', 'narrator'
    content TEXT NOT NULL,
    emotional_state VARCHAR(30),
    visual_cue TEXT,
    is_start_node BOOLEAN DEFAULT FALSE,
    is_end_node BOOLEAN DEFAULT FALSE,
    outcome_type VARCHAR(30),  -- 'success', 'partial', 'failure'
    points_awarded INTEGER DEFAULT 0,
    feedback TEXT
);

-- Simulation Choices
CREATE TABLE simulation_choices (
    id SERIAL PRIMARY KEY,
    node_id INTEGER REFERENCES simulation_nodes(id) ON DELETE CASCADE,
    choice_text TEXT NOT NULL,
    choice_type VARCHAR(30),  -- 'empathetic', 'policy', 'escalation', 'incorrect'
    next_node_id INTEGER REFERENCES simulation_nodes(id),
    points_modifier INTEGER DEFAULT 0,
    is_optimal BOOLEAN DEFAULT FALSE,
    feedback TEXT
);

-- User Simulation Attempts
CREATE TABLE simulation_attempts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    scenario_id INTEGER REFERENCES simulation_scenarios(id) ON DELETE CASCADE,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    total_score INTEGER DEFAULT 0,
    passed BOOLEAN DEFAULT FALSE,
    path_taken JSONB DEFAULT '[]'
);
```

### 1.2 Circulation Scenario Drills

**Purpose:** Practice handling complex circulation situations.

#### Scenarios Included

| Scenario | Difficulty | Duration |
|----------|------------|----------|
| Lost Item Report | Beginner | 5 min |
| Damaged Materials Assessment | Intermediate | 8 min |
| Disputed Fines Resolution | Intermediate | 10 min |
| Hold Pickup Confusion | Beginner | 5 min |
| Interlibrary Loan Request | Advanced | 12 min |
| Account Merge Request | Advanced | 10 min |

### 1.3 Emergency Response Training

**Purpose:** Decision tree training for emergency situations.

#### Emergency Types

1. **Medical Emergency** - Unconscious patron, injury, allergic reaction
2. **Fire/Evacuation** - Alarm response, patron guidance, assembly points
3. **Security Incident** - Suspicious behavior, confrontation, theft
4. **Weather Emergency** - Tornado warning, severe storm shelter-in-place
5. **Utility Failure** - Power outage, water leak, HVAC failure

---

## 2. Skill Gap Analysis Dashboard

### 2.1 Personal Development Plans

**Features:**
- Competency self-assessment
- Manager competency ratings
- Gap visualization
- Recommended learning paths
- Goal setting and tracking

#### Competency Categories

| Category | Skills |
|----------|--------|
| Customer Service | Communication, conflict resolution, accessibility |
| Technical | ILS operation, database searching, equipment |
| Collections | Cataloging, weeding, acquisitions |
| Programming | Event planning, outreach, marketing |
| Administrative | Reporting, scheduling, policy knowledge |

### 2.2 Manager Team View

**Features:**
- Team skills matrix heatmap
- Training assignment tools
- Progress tracking
- Certification deadline alerts
- Performance analytics

### 2.3 Certification Tracking

**Features:**
- Required certifications list
- Expiration reminders
- Renewal tracking
- External certification upload
- Compliance reporting

#### Database Schema

```sql
-- Competency Definitions
CREATE TABLE competencies (
    id SERIAL PRIMARY KEY,
    category VARCHAR(50) NOT NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    proficiency_levels JSONB NOT NULL,  -- [{level: 1-5, description}]
    is_required_for_roles JSONB DEFAULT '[]',
    sort_order INTEGER DEFAULT 0
);

-- User Competency Assessments
CREATE TABLE competency_assessments (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    competency_id INTEGER REFERENCES competencies(id) ON DELETE CASCADE,
    self_rating INTEGER,  -- 1-5
    manager_rating INTEGER,  -- 1-5
    target_level INTEGER,
    notes TEXT,
    assessed_at TIMESTAMPTZ DEFAULT NOW(),
    assessed_by INTEGER REFERENCES users(id)
);

-- Development Goals
CREATE TABLE development_goals (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    competency_id INTEGER REFERENCES competencies(id),
    goal_description TEXT NOT NULL,
    target_date DATE,
    status VARCHAR(20) DEFAULT 'not_started',
    progress_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- Certifications
CREATE TABLE certifications (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    issuing_body VARCHAR(200),
    description TEXT,
    validity_months INTEGER,
    is_required BOOLEAN DEFAULT FALSE,
    required_for_roles JSONB DEFAULT '[]'
);

-- User Certifications
CREATE TABLE user_certifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    certification_id INTEGER REFERENCES certifications(id) ON DELETE CASCADE,
    issued_date DATE NOT NULL,
    expiry_date DATE,
    certificate_url VARCHAR(500),
    status VARCHAR(20) DEFAULT 'active',
    UNIQUE(user_id, certification_id)
);
```

---

## 3. Peer Learning Features

### 3.1 Mentorship Matching

**Features:**
- Mentor profile creation
- Skill-based matching
- Meeting scheduling
- Progress tracking
- Feedback collection

#### Matching Criteria

- Department/branch
- Experience level
- Skill interests
- Availability
- Communication style preference

### 3.2 Knowledge Base Wiki

**Features:**
- Staff-contributed articles
- Categorized by topic
- Version history
- Approval workflow
- Search and tagging

#### Article Categories

- Procedures & Policies
- Technical How-Tos
- Customer Service Tips
- Troubleshooting Guides
- Best Practices

### 3.3 "Ask an Expert" Directory

**Features:**
- Expertise tags per staff member
- Quick contact lookup
- Availability status
- Question routing
- Response tracking

#### Database Schema

```sql
-- Mentorship Relationships
CREATE TABLE mentorships (
    id SERIAL PRIMARY KEY,
    mentor_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    mentee_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    focus_areas JSONB DEFAULT '[]',
    status VARCHAR(20) DEFAULT 'active',
    started_at TIMESTAMPTZ DEFAULT NOW(),
    ended_at TIMESTAMPTZ,
    UNIQUE(mentor_id, mentee_id)
);

-- Knowledge Base Entries (extends existing KnowledgeEntry)
-- Already exists at /backend/app/models/knowledge.py

-- Staff Expertise Tags
CREATE TABLE staff_expertise (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    expertise_area VARCHAR(100) NOT NULL,
    proficiency_level INTEGER DEFAULT 3,  -- 1-5
    willing_to_help BOOLEAN DEFAULT TRUE,
    contact_preference VARCHAR(50),  -- 'email', 'teams', 'in_person'
    UNIQUE(user_id, expertise_area)
);
```

---

## API Endpoints

### Simulations

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/simulations/scenarios` | GET | List published scenarios |
| `/api/v1/simulations/scenarios/{id}` | GET | Get scenario details |
| `/api/v1/simulations/scenarios/{id}/start` | POST | Start attempt |
| `/api/v1/simulations/attempts/{id}/choice` | POST | Submit choice |
| `/api/v1/simulations/my-attempts` | GET | User's history |

### Skill Gap Analysis

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/competencies` | GET | List competencies |
| `/api/v1/competencies/my-assessments` | GET | User's assessments |
| `/api/v1/competencies/my-assessments` | POST | Submit self-assessment |
| `/api/v1/development-goals` | GET/POST | Manage goals |
| `/api/v1/certifications/my-certifications` | GET | User's certs |

### Peer Learning

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/mentorship/available-mentors` | GET | Find mentors |
| `/api/v1/mentorship/request` | POST | Request mentor |
| `/api/v1/mentorship/my-mentorships` | GET | Active mentorships |
| `/api/v1/experts` | GET | Search experts |
| `/api/v1/experts/{id}/contact` | POST | Reach out |

---

## Frontend Components

```
frontend/src/pages/staff-training/
├── SimulationsPage.tsx           # Browse simulations
├── SimulationPlayerPage.tsx      # Play through simulation
├── SimulationResultsPage.tsx     # View results
├── SkillGapDashboardPage.tsx     # Personal dashboard
├── TeamSkillsPage.tsx            # Manager view
├── MentorshipPage.tsx            # Find/manage mentors
├── KnowledgeBasePage.tsx         # Browse wiki
└── ExpertDirectoryPage.tsx       # Find experts

frontend/src/components/staff-training/
├── SimulationCard.tsx
├── DialogueNode.tsx
├── ChoiceButton.tsx
├── CompetencyRadar.tsx
├── SkillGapChart.tsx
├── MentorCard.tsx
├── ExpertiseTag.tsx
└── CertificationBadge.tsx
```

---

## Implementation Phases

### Phase 1: Simulations Foundation (Weeks 1-3)
- Database schema and models
- Basic simulation engine
- First 3 patron interaction scenarios
- Simulation player UI

### Phase 2: Skill Gap Dashboard (Weeks 4-5)
- Competency models and seeding
- Self-assessment interface
- Manager dashboard
- Goal tracking

### Phase 3: Peer Learning (Weeks 6-7)
- Mentorship matching algorithm
- Expert directory
- Knowledge base enhancements
- Contact/messaging integration

### Phase 4: Content & Polish (Weeks 8-9)
- Additional simulation scenarios
- Competency framework completion
- User testing
- Documentation

---

## Success Metrics

| Metric | Target |
|--------|--------|
| Simulation completion rate | >80% |
| Average simulation score | >75% |
| Staff with development plans | 100% |
| Mentorship matches made | 20+ pairs |
| Knowledge base articles | 50+ |

---

*Document created: 2026-01-28*
*LSC Library System - Staff Training Features Plan*
