# Theme System & Learning Paths Infrastructure

## Overview

This document describes the theme system and learning infrastructure ported from commit aa90caa9c to /opt/lsc.

## Theme System

### Architecture

The theme system is **build-time configured** via the `VITE_THEME` environment variable. This approach:
- Eliminates unused CSS at build time (tree-shaking)
- Ensures consistent branding across the app
- Prevents theme switching at runtime (intentional for LSC)

### Files

- **`frontend/src/theme/theme-config.ts`** - Theme metadata and feature flags
- **`frontend/src/styles/theme-lsc.css`** - LSC brand colors and CSS variables
- **`frontend/src/main.tsx`** - Theme initialization and CSS loading
- **`frontend/tailwind.config.js`** - Tailwind extensions with theme-aware configurations
- **`frontend/src/components/ThemeSwitcher.tsx`** - Dark/light mode toggle component
- **`frontend/src/hooks/useThemeConfig.ts`** - React hooks for accessing theme config
- **`frontend/src/vite-env.d.ts`** - TypeScript definitions for Vite env vars

### Theme Configuration

#### Build-time Settings

```bash
# Default: LSC theme
npm run build

# Explicit LSC theme
VITE_THEME=lsc npm run build
# or
npm run build:lsc
```

#### Theme Metadata (theme-config.ts)

```typescript
{
  id: 'lsc',
  name: 'Little Schitt Creek Regional Library',
  shortName: 'Little Schitt Creek',
  domain: 'littleschitt.com',
  defaultColorScheme: 'light',
  fonts: { sans, serif, mono },
  features: {
    communityPulse: false,
    heroShimmer: true,
    serifHeadings: false,
    sharpCorners: true,        // LSC uses 2-8px corners
    colorRemapping: true,       // Remap blue/purple to terra cotta
  }
}
```

### CSS Variables & Color Palette

#### LSC Light Mode (default)

```css
:root[data-theme="lsc"] {
  --bg-cream: #FAFAF8;           /* Page background */
  --text-dark: #111111;          /* Primary text */
  --accent-orange: #C44D2B;      /* Terra cotta - main accent */
  --accent-orange-light: #D4623F;/* Lighter terra cotta */
  --card-white: #FFFFFF;         /* Card backgrounds */
  --border-light: #E2E2DE;       /* Borders */
  --ai-blue: #2B7A5F;            /* Green accent */
  --text-muted: #6B6B66;         /* Disabled/muted text */
}
```

#### LSC Dark Mode

```css
:root[data-theme="lsc"].dark {
  --bg-cream: #111111;           /* Dark background */
  --text-dark: #F5F5F0;          /* Light text */
  --accent-orange: #D4623F;      /* Lighter terra cotta for contrast */
  --card-white: #1E1E1C;         /* Dark cards */
}
```

### Color Remapping

The `colorRemapping` feature automatically converts Tailwind's blue/purple palette to terra cotta:

```css
/* Light mode */
:root[data-theme="lsc"] .bg-blue-500 → #C44D2B
:root[data-theme="lsc"] .text-violet-600 → #A53D22
:root[data-theme="lsc"] .border-indigo-500 → #C44D2B

/* Dark mode */
:root[data-theme="lsc"].dark .bg-blue-500 → #D4623F
:root[data-theme="lsc"].dark .text-violet-400 → #E07254
```

This eliminates the need to update 300+ component files individually.

### Dark/Light Mode Toggle

The ThemeSwitcher component provides client-side mode switching with localStorage persistence:

```typescript
import ThemeSwitcher from '@/components/ThemeSwitcher'

export const Header = () => {
  return (
    <header>
      <h1>My App</h1>
      <ThemeSwitcher />
    </header>
  )
}
```

**Features:**
- Detects system preference on first load
- Persists to localStorage
- Updates `document.documentElement.classList` (for CSS dark mode selectors)
- Prevents hydration mismatches

### Sharp Corners (LSC)

LSC uses sharp, minimal corner radius (2-8px) controlled via CSS overrides:

```css
/* Override Tailwind's rounded-full */
:root[data-theme="lsc"] .rounded-full:not(span) {
  border-radius: 3px !important;
}

/* Except for avatar/icon containers */
:root[data-theme="lsc"] span.rounded-full {
  border-radius: 9999px !important;
}
```

### Using Theme Config in Components

```typescript
import { useThemeConfig, useThemeFeature } from '@/hooks/useThemeConfig'

export const MyComponent = () => {
  const config = useThemeConfig()
  const hasHeroShimmer = useThemeFeature('heroShimmer')

  return (
    <div>
      <h1>{config.name}</h1>
      {hasHeroShimmer && <div className="animate-hero-shimmer">Shimmer!</div>}
    </div>
  )
}
```

## Learning Paths Infrastructure

### Models

Located in `/opt/lsc/backend/app/models/learning.py`

#### Core Models

- **Course** - Main learning unit with modules
  - `title`, `description`, `difficulty` (beginner/intermediate/advanced)
  - `access_level` (patron/staff/admin)
  - `is_published`, `xp_reward`, `estimated_minutes`
  - Relationships: modules, enrollments, certificates

- **Module** - Chapter within a course
  - `course_id`, `title`, `sort_order`
  - Relationships: lessons

- **Lesson** - Individual lesson in a module
  - `lesson_type` (article/video/quiz/sandbox/lab)
  - `content` (JSONB for flexible content storage)
  - `estimated_minutes`, `xp_reward`, `sort_order`
  - **Accessibility fields:** `summary`, `visual_aid_url`, `audio_narration_url`, `preferred_break_interval`
  - Relationships: variants, quiz_questions, progress_records, resources

#### Supporting Models

- **LessonVariant** - Alternate content formats
  - `variant_type` (audio/visual/text_only/summary/interactive)
  - `content` (JSONB with variant-specific data)

- **LessonResource** - Supplementary materials
  - `resource_type` (pdf/checklist/script/video/audio/link)
  - `url`, `title`, `description`

- **QuizQuestion** - Assessment questions
  - `question_type` (multiple_choice, short_answer, etc.)
  - `options` (JSONB array with {text, is_correct})
  - `explanation`, `sort_order`

#### User Interaction Models

- **Enrollment** - User's course registration
  - `user_id`, `course_id`
  - `enrolled_at`, `completed_at`
  - `total_lessons`, `lessons_completed`, `progress_percentage`

- **LessonProgress** - Lesson completion tracking
  - `user_id`, `lesson_id`
  - `status` (not_started/in_progress/completed)
  - `progress_percentage`, `completed_at`

- **QuizAttempt** - Quiz submission tracking
  - `user_id`, `lesson_id`
  - `answers` (JSONB), `score`, `passed`
  - `completed_at`

- **UserPreferences** - Learning preferences
  - `user_id`, `preferred_lesson_type`, `preferred_focus_mode`
  - `accessibility_settings` (JSONB)

- **Certificate** - Course completion proof
  - `user_id`, `course_id`
  - `issued_at`, `certificate_hash` (for verification)

#### Skills & Gap Analysis

- **Skill** - Specific competency
  - `name`, `category`, `is_active`

- **UserSkill** - User's skill proficiency
  - `user_id`, `skill_id`
  - `current_level`, `assessed_at`

- **RoleRequiredSkill** - Skills for a role
  - `role`, `skill_id`, `required_level`, `is_mandatory`

### API Endpoints

Located in `/opt/lsc/backend/app/api/v1/learning.py`

#### Courses
- `GET /api/v1/learning/courses` - List published courses
- `GET /api/v1/learning/courses/{course_id}` - Get course with modules
- `POST /api/v1/learning/courses` - Create course (admin)
- `PUT /api/v1/learning/courses/{course_id}` - Update course (admin)

#### Enrollment
- `POST /api/v1/learning/enroll/{course_id}` - Enroll in course
- `GET /api/v1/learning/my-enrollments` - User's enrollments
- `GET /api/v1/learning/courses/{course_id}/progress` - User's progress

#### Lessons
- `GET /api/v1/learning/lessons/{lesson_id}` - Get lesson with content
- `PUT /api/v1/learning/lessons/{lesson_id}/progress` - Update progress

#### Quizzes
- `POST /api/v1/learning/lessons/{lesson_id}/quiz-submit` - Submit quiz
  - Body: `{ answers: {question_id: selected_option} }`

#### Certificates
- `GET /api/v1/learning/certificates` - User's certificates
- `GET /api/v1/learning/certificates/{id}/verify` - Verify certificate authenticity

### Frontend Hooks & API Client

#### Learning API Client (`frontend/src/api/learning-api.ts`)

```typescript
await learningAPI.listCourses()
await learningAPI.getCourse(courseId)
await learningAPI.enrollCourse(courseId)
await learningAPI.getLesson(lessonId)
await learningAPI.updateLessonProgress(lessonId, {status: 'completed', progress_percentage: 100})
await learningAPI.submitQuiz(lessonId, answers)
```

#### useLearningPath Hook (`frontend/src/hooks/useLearningPath.ts`)

```typescript
const {
  courses,
  enrollments,
  courseDetails,
  enrollCourse,
  completeLesson,
  updateProgress
} = useLearningPath()
```

## Enums

### LessonType
- `ARTICLE` - Text-based content
- `VIDEO` - Video content
- `QUIZ` - Assessment
- `SANDBOX` - Hands-on practice environment
- `LAB` - Interactive laboratory

### ProgressStatus
- `NOT_STARTED`
- `IN_PROGRESS`
- `COMPLETED`

### Difficulty
- `BEGINNER`
- `INTERMEDIATE`
- `ADVANCED`

### AccessLevel
- `PATRON` - General public
- `STAFF` - Staff/volunteers
- `ADMIN` - Admin only

### FocusMode
- `BALANCED` - Normal pacing
- `QUICK_SCAN` - Summary only
- `DEEP_DIVE` - Comprehensive with extra resources

### ResourceType
- `PDF`, `CHECKLIST`, `SCRIPT`, `VIDEO`, `AUDIO`, `LINK`

## Integration Checklist

- [x] Theme CSS variables (light/dark mode)
- [x] Color remapping (blue → terra cotta)
- [x] Tailwind configuration with theme awareness
- [x] ThemeSwitcher component for dark mode toggle
- [x] Theme configuration module (feature flags, fonts, branding)
- [x] React hooks for accessing theme config
- [x] Learning models (courses, lessons, quizzes, progress)
- [x] API endpoints for learning paths
- [x] Frontend API client for learning endpoints
- [x] React hooks for learning state management
- [ ] Learn page UI components (course list, lesson viewer, quiz player)
- [ ] Seeding script for sample courses
- [ ] E2E tests for theme switching
- [ ] E2E tests for enrollment/progress flow

## Next Steps

1. **Create Learn Page Components:**
   - `LearningPathsPage.tsx` - Course listing
   - `CourseDetailPage.tsx` - Module/lesson navigation
   - `LessonViewerPage.tsx` - Lesson content viewer
   - `QuizPlayerPage.tsx` - Quiz interface

2. **Seed Sample Courses:**
   - Create `/opt/lsc/backend/scripts/seed_learning_paths.py`
   - Include sample courses, modules, lessons, and quizzes

3. **Testing:**
   - Test theme switching persists across page loads
   - Verify color remapping works in all components
   - Test enrollment and progress tracking flows

4. **Accessibility:**
   - Ensure all variants load (audio, visual, text-only)
   - Test keyboard navigation in quiz player
   - Verify ARIA labels for learning status

## Files Added/Modified

### Added
- `frontend/src/styles/theme-lsc.css`
- `frontend/src/theme/theme-config.ts`
- `frontend/src/components/ThemeSwitcher.tsx`
- `frontend/src/hooks/useThemeConfig.ts`
- `frontend/src/hooks/useLearningPath.ts`
- `frontend/src/api/learning-api.ts`

### Modified
- `frontend/src/main.tsx`
- `frontend/src/vite-env.d.ts`
- `frontend/tailwind.config.js`
- `frontend/package.json` (added build:lsc script)

## References

- **Commit:** aa90caa9c (Theme system, MetisLib integration, learning paths)
- **Theme:** Little Schitt Creek Regional Library (LSC)
- **Build-time Configuration:** VITE_THEME environment variable
