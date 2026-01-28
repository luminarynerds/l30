# Technical Enhancements - Implementation Plan

## Executive Summary

This document provides a comprehensive implementation plan for technical enhancements to the LSC Library System's training area. These enhancements will improve learning outcomes through personalization and accessibility.

1. **Adaptive Learning** - Pre-assessments, spaced repetition, learning style detection
2. **Social Features** - Study groups, leaderboards, completion celebrations
3. **Accessibility Expansions** - Audio descriptions, sign language, offline mode

---

## 1. Adaptive Learning

### 1.1 Pre-Assessments for Learner Placement

**Purpose:** Allow learners to skip content they already know by taking diagnostic assessments before starting courses.

#### Feature Specification

- Pre-assessment attached to courses (optional)
- Question bank covering key concepts
- Score determines which modules can be skipped
- Retake allowed after set period
- Results stored for analytics

#### Algorithm

```python
def calculate_placement(assessment_result):
    """
    Determine which modules the learner can skip based on pre-assessment.

    Each question is tagged with the module(s) it tests.
    A module can be skipped if the learner scores >= 80% on questions for that module.
    """
    module_scores = {}

    for answer in assessment_result.answers:
        for module_id in answer.question.target_module_ids:
            if module_id not in module_scores:
                module_scores[module_id] = {'correct': 0, 'total': 0}
            module_scores[module_id]['total'] += 1
            if answer.is_correct:
                module_scores[module_id]['correct'] += 1

    skippable_modules = []
    for module_id, scores in module_scores.items():
        if scores['total'] > 0:
            percentage = (scores['correct'] / scores['total']) * 100
            if percentage >= 80:
                skippable_modules.append(module_id)

    return skippable_modules
```

#### Database Schema

```sql
-- Pre-assessment templates
CREATE TABLE pre_assessments (
    id SERIAL PRIMARY KEY,
    course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    passing_score INTEGER DEFAULT 70,
    time_limit_minutes INTEGER,
    is_required BOOLEAN DEFAULT FALSE,
    cooldown_days INTEGER DEFAULT 7,  -- Days before retake
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Pre-assessment questions
CREATE TABLE pre_assessment_questions (
    id SERIAL PRIMARY KEY,
    pre_assessment_id INTEGER REFERENCES pre_assessments(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    question_type VARCHAR(20) DEFAULT 'multiple_choice',
    options JSONB,
    explanation TEXT,
    difficulty_level INTEGER DEFAULT 1,
    target_module_ids JSONB DEFAULT '[]',
    sort_order INTEGER DEFAULT 0
);

-- User attempts
CREATE TABLE pre_assessment_attempts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    pre_assessment_id INTEGER REFERENCES pre_assessments(id) ON DELETE CASCADE,
    score INTEGER DEFAULT 0,
    answers JSONB DEFAULT '[]',
    skippable_module_ids JSONB DEFAULT '[]',
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    UNIQUE(user_id, pre_assessment_id)
);
```

### 1.2 Spaced Repetition System

**Purpose:** Smart review scheduling based on memory retention science to improve long-term learning.

#### Algorithm: SM-2 (SuperMemo 2)

```python
def calculate_next_review(quality, repetitions, easiness, interval):
    """
    SM-2 Algorithm for spaced repetition.

    quality: 0-5 (0=complete blackout, 5=perfect recall)
    repetitions: number of consecutive correct recalls
    easiness: E-Factor (starts at 2.5)
    interval: days since last review

    Returns: (new_interval, new_easiness, new_repetitions)
    """
    if quality < 3:
        # Failed recall - reset
        return (1, easiness, 0)

    # Successful recall
    new_easiness = max(1.3, easiness + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)))

    if repetitions == 0:
        new_interval = 1
    elif repetitions == 1:
        new_interval = 6
    else:
        new_interval = round(interval * new_easiness)

    return (new_interval, new_easiness, repetitions + 1)
```

#### Database Schema

```sql
-- Spaced repetition items (review cards)
CREATE TABLE srs_items (
    id SERIAL PRIMARY KEY,
    lesson_id INTEGER REFERENCES lessons(id) ON DELETE CASCADE,
    item_type VARCHAR(30) NOT NULL,  -- 'concept', 'quiz_question', 'flashcard'
    front_content TEXT NOT NULL,  -- Question/prompt
    back_content TEXT NOT NULL,   -- Answer
    tags JSONB DEFAULT '[]',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User SRS progress
CREATE TABLE srs_progress (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    item_id INTEGER REFERENCES srs_items(id) ON DELETE CASCADE,
    easiness_factor DECIMAL(3,2) DEFAULT 2.5,
    interval_days INTEGER DEFAULT 0,
    repetitions INTEGER DEFAULT 0,
    next_review_date DATE,
    last_quality INTEGER,  -- 0-5
    last_reviewed_at TIMESTAMPTZ,
    UNIQUE(user_id, item_id)
);
```

#### UI Components

- Daily review queue
- Review session player
- Quality self-rating (1-5 stars)
- Progress statistics
- Review streak tracking

### 1.3 Learning Style Detection

**Purpose:** Automatically suggest content variants based on detected learning preferences.

#### Learning Style Categories

| Style | Indicators | Preferred Content |
|-------|------------|-------------------|
| Visual | Watches videos, uses diagrams | Video, infographics, charts |
| Auditory | Listens to audio, reads aloud | Podcasts, audio narration |
| Reading/Writing | Reads text, takes notes | Articles, written guides |
| Kinesthetic | Completes exercises, labs | Interactive exercises, simulations |

#### Detection Algorithm

```python
def detect_learning_style(user_activity_log):
    """
    Analyze user behavior to detect preferred learning style.

    Tracks:
    - Time spent on different content types
    - Completion rates by content type
    - Quiz performance after different content types
    - User's explicit preferences
    """
    scores = {
        'visual': 0,
        'auditory': 0,
        'reading': 0,
        'kinesthetic': 0
    }

    content_type_mapping = {
        'video': 'visual',
        'infographic': 'visual',
        'audio': 'auditory',
        'podcast': 'auditory',
        'article': 'reading',
        'text': 'reading',
        'exercise': 'kinesthetic',
        'lab': 'kinesthetic',
        'simulation': 'kinesthetic'
    }

    for activity in user_activity_log:
        style = content_type_mapping.get(activity.content_type)
        if style:
            # Weight by engagement metrics
            time_weight = min(activity.time_spent / 300, 2)  # Cap at 2x
            completion_weight = 1.5 if activity.completed else 0.5
            scores[style] += time_weight * completion_weight

    # Normalize to percentages
    total = sum(scores.values())
    if total > 0:
        return {k: round(v/total * 100) for k, v in scores.items()}
    return scores
```

#### Database Schema

```sql
-- User learning preferences (detected + explicit)
CREATE TABLE user_learning_preferences (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE UNIQUE,
    detected_visual_pct INTEGER DEFAULT 25,
    detected_auditory_pct INTEGER DEFAULT 25,
    detected_reading_pct INTEGER DEFAULT 25,
    detected_kinesthetic_pct INTEGER DEFAULT 25,
    explicit_preference VARCHAR(30),  -- User's stated preference
    last_analyzed_at TIMESTAMPTZ,
    analysis_data_points INTEGER DEFAULT 0
);

-- Content variant preferences
CREATE TABLE content_variant_stats (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    variant_type VARCHAR(30) NOT NULL,
    times_selected INTEGER DEFAULT 0,
    avg_time_spent INTEGER,  -- seconds
    completion_rate DECIMAL(5,2),
    quiz_performance DECIMAL(5,2),  -- avg score after this content type
    UNIQUE(user_id, variant_type)
);
```

---

## 2. Social Features

### 2.1 Study Groups

**Purpose:** Allow learners to form groups around courses/topics for collaborative learning.

#### Features

- Create/join groups by course or topic
- Group chat/discussion
- Shared progress visibility
- Group challenges
- Meeting scheduling
- Optional: Video call integration

#### Database Schema

```sql
-- Study Groups
CREATE TABLE study_groups (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
    topic_tags JSONB DEFAULT '[]',
    visibility VARCHAR(20) DEFAULT 'public',  -- public, private, invite_only
    max_members INTEGER DEFAULT 20,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Group Membership
CREATE TABLE study_group_members (
    id SERIAL PRIMARY KEY,
    group_id INTEGER REFERENCES study_groups(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) DEFAULT 'member',  -- admin, moderator, member
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(group_id, user_id)
);

-- Group Messages
CREATE TABLE study_group_messages (
    id SERIAL PRIMARY KEY,
    group_id INTEGER REFERENCES study_groups(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    content TEXT NOT NULL,
    message_type VARCHAR(20) DEFAULT 'text',  -- text, system, celebration
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Group Challenges
CREATE TABLE group_challenges (
    id SERIAL PRIMARY KEY,
    group_id INTEGER REFERENCES study_groups(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    challenge_type VARCHAR(30),  -- 'complete_lessons', 'quiz_score', 'streak'
    target_value INTEGER,
    start_date DATE,
    end_date DATE,
    created_by INTEGER REFERENCES users(id)
);
```

### 2.2 Leaderboards

**Purpose:** Friendly competition with full opt-out support for anxiety-free learning.

#### Features

- Multiple board types (XP, completions, streaks)
- Time periods (weekly, monthly, all-time)
- Anonymous mode option
- Group-specific boards
- Achievement highlights
- **Full opt-out in user preferences**

#### Privacy Controls

```sql
-- Addition to user_preferences table
ALTER TABLE user_preferences ADD COLUMN show_on_leaderboards BOOLEAN DEFAULT TRUE;
ALTER TABLE user_preferences ADD COLUMN leaderboard_display_name VARCHAR(50);  -- Anonymous name
ALTER TABLE user_preferences ADD COLUMN hide_from_group_boards BOOLEAN DEFAULT FALSE;
```

#### Leaderboard Calculation

```python
def get_leaderboard(board_type, time_period, limit=10):
    """
    Generate leaderboard respecting user privacy settings.
    """
    # Only include users who opted in
    query = """
        SELECT
            CASE
                WHEN up.leaderboard_display_name IS NOT NULL
                THEN up.leaderboard_display_name
                ELSE u.display_name
            END as name,
            us.total_xp as score,
            us.current_streak
        FROM user_stats us
        JOIN users u ON u.id = us.user_id
        JOIN user_preferences up ON up.user_id = us.user_id
        WHERE up.show_on_leaderboards = TRUE
        AND us.last_activity >= :start_date
        ORDER BY us.total_xp DESC
        LIMIT :limit
    """
    # Execute with time_period filter...
```

### 2.3 Completion Celebrations

**Purpose:** Recognize achievements with shareable certificates and social features.

#### Features

- Animated celebration on completion
- Shareable certificate images
- Social media sharing buttons
- Achievement badges
- Email congratulations (optional)

#### Implementation

```typescript
// CelebrationModal.tsx
interface CelebrationProps {
  achievement: {
    type: 'course' | 'skill_track' | 'certificate' | 'milestone';
    title: string;
    xpEarned: number;
    certificateUrl?: string;
    shareText: string;
  };
  onClose: () => void;
  onShare: (platform: string) => void;
}

// Social sharing
const shareUrls = {
  twitter: (text: string) =>
    `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`,
  linkedin: (text: string, url: string) =>
    `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
  facebook: (url: string) =>
    `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`
};
```

---

## 3. Accessibility Expansions

### 3.1 Audio Descriptions

**Purpose:** Make video content accessible to visually impaired users.

#### Implementation Approach

1. **Separate audio track** - Alternative audio with descriptions
2. **Extended audio** - Pause video for detailed descriptions
3. **Text transcript** - Synchronized with video timestamps

#### Database Schema

```sql
-- Audio description tracks
CREATE TABLE video_audio_descriptions (
    id SERIAL PRIMARY KEY,
    lesson_id INTEGER REFERENCES lessons(id) ON DELETE CASCADE,
    video_url VARCHAR(500) NOT NULL,
    description_audio_url VARCHAR(500),
    description_type VARCHAR(20) DEFAULT 'standard',  -- standard, extended
    language VARCHAR(10) DEFAULT 'en',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transcript entries
CREATE TABLE video_transcripts (
    id SERIAL PRIMARY KEY,
    lesson_id INTEGER REFERENCES lessons(id) ON DELETE CASCADE,
    start_time_ms INTEGER NOT NULL,
    end_time_ms INTEGER NOT NULL,
    speaker VARCHAR(100),
    transcript_text TEXT NOT NULL,
    visual_description TEXT,  -- [Person gestures to screen]
    language VARCHAR(10) DEFAULT 'en'
);
```

### 3.2 Sign Language Overlays

**Purpose:** Provide ASL interpretation for key learning content.

#### Features

- Picture-in-picture ASL interpreter
- Toggle on/off
- Adjustable overlay position and size
- Available for key lessons (prioritized content)

#### Implementation

```typescript
// SignLanguageOverlay.tsx
interface SignLanguageOverlayProps {
  primaryVideoUrl: string;
  aslVideoUrl: string;
  position: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  size: 'small' | 'medium' | 'large';
}

// Picture-in-picture implementation using two synchronized video elements
```

### 3.3 Offline Mode

**Purpose:** Enable learning in areas with limited connectivity.

#### Features

- Download courses for offline use
- Background sync when connected
- Progress synced when back online
- Storage management
- Download queue

#### Implementation

```typescript
// Service Worker registration
// sw.js
const CACHE_NAME = 'lsc-learning-v1';
const OFFLINE_COURSES = 'lsc-offline-courses';

// Cache learning content
self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('/api/v1/learning/')) {
    event.respondWith(
      caches.match(event.request).then((response) => {
        return response || fetch(event.request).then((fetchResponse) => {
          const responseClone = fetchResponse.clone();
          caches.open(OFFLINE_COURSES).then((cache) => {
            cache.put(event.request, responseClone);
          });
          return fetchResponse;
        });
      })
    );
  }
});
```

#### Database (IndexedDB for offline)

```typescript
// offlineDb.ts
interface OfflineCourse {
  id: number;
  courseData: Course;
  lessons: Lesson[];
  downloadedAt: Date;
  lastSyncedAt: Date;
  pendingProgress: LessonProgress[];
}

const db = await openDB('lsc-offline', 1, {
  upgrade(db) {
    db.createObjectStore('courses', { keyPath: 'id' });
    db.createObjectStore('progress', { keyPath: 'lessonId' });
    db.createObjectStore('syncQueue', { keyPath: 'id', autoIncrement: true });
  }
});
```

---

## API Endpoints

### Adaptive Learning

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/pre-assessments/{course_id}` | GET | Get pre-assessment for course |
| `/api/v1/pre-assessments/{id}/attempt` | POST | Submit attempt |
| `/api/v1/srs/due-reviews` | GET | Get items due for review |
| `/api/v1/srs/review/{item_id}` | POST | Submit review quality |
| `/api/v1/learning-style/analyze` | POST | Trigger style analysis |
| `/api/v1/learning-style/preferences` | GET/PUT | Get/set preferences |

### Social Features

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/study-groups` | GET/POST | List/create groups |
| `/api/v1/study-groups/{id}/join` | POST | Join group |
| `/api/v1/study-groups/{id}/messages` | GET/POST | Group chat |
| `/api/v1/leaderboards/{type}` | GET | Get leaderboard |
| `/api/v1/celebrations/{achievement_id}` | GET | Get celebration data |

### Accessibility

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/accessibility/audio-descriptions/{lesson_id}` | GET | Get descriptions |
| `/api/v1/accessibility/transcripts/{lesson_id}` | GET | Get transcript |
| `/api/v1/offline/download-course/{id}` | POST | Queue download |
| `/api/v1/offline/sync` | POST | Sync offline progress |

---

## Implementation Phases

### Phase 1: Adaptive Learning (Weeks 1-4)
- Pre-assessment system
- Spaced repetition engine
- Learning style detection
- User preference integration

### Phase 2: Social Features (Weeks 5-7)
- Study groups infrastructure
- Group chat system
- Leaderboards with privacy controls
- Celebration system

### Phase 3: Accessibility (Weeks 8-10)
- Audio description framework
- Transcript system
- Sign language overlay component
- Offline mode (Service Worker)

### Phase 4: Testing & Polish (Week 11-12)
- Accessibility audit (WCAG 2.1 AA)
- Performance optimization
- User testing
- Documentation

---

## Performance Considerations

### Spaced Repetition

- Pre-calculate next review dates nightly
- Index on `next_review_date` for fast queries
- Batch review item loading

### Leaderboards

- Cache leaderboard results (5-minute TTL)
- Pre-aggregate weekly/monthly scores
- Use materialized views for complex queries

### Offline Mode

- Limit downloadable content size
- Compress assets before caching
- Implement storage quotas per user

---

## Success Metrics

| Metric | Target |
|--------|--------|
| Pre-assessment usage | 40% of course enrollments |
| SRS daily review rate | 60% of active users |
| Study group participation | 100+ active groups |
| Leaderboard opt-in rate | >50% |
| Offline downloads | 200+ courses/month |
| WCAG compliance | 100% AA |

---

*Document created: 2026-01-28*
*LSC Library System - Technical Enhancements Plan*
