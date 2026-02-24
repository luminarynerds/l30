# Learning System

## Overview

The LSC Learning System provides a comprehensive learning management platform for library staff training, patron education, and skill development. The system supports courses, lessons, quizzes, certificates, and skill assessments with neurodivergent-first accessibility features.

## Key Features

- Course and module management
- Multiple lesson types (article, video, quiz, sandbox, lab)
- Lesson variants for different learning styles
- Progress tracking and completion
- Quiz assessments with explanations
- Certificate generation
- Skill-based learning paths
- Role-based access control
- Neurodivergent-friendly accessibility options
- Gamification with XP rewards (optional, can be hidden)

## User Roles Involved

- **Patron**: Enroll in public courses, complete lessons, earn certificates
- **Staff**: Access staff-only training courses, complete skill assessments
- **Admin**: Create/manage courses, publish content, assign required skills to roles

## Database Models

### Course
**Table**: `courses`

Key fields:
- `id`: Primary key
- `title`: Course title (200 chars)
- `description`: Full course description
- `thumbnail_url`: Course image
- `access_level`: patron, staff, admin
- `is_published`: Visibility flag
- `estimated_minutes`: Estimated completion time
- `difficulty`: beginner, intermediate, advanced
- `sensory_warning`: Accessibility warning (flashing lights, etc.)
- `xp_reward`: XP earned on completion
- `created_at`, `updated_at`: Timestamps

Relationships:
- `modules`: One-to-many modules
- `enrollments`: One-to-many enrollments
- `certificates`: One-to-many certificates

Access levels:
- `patron`: All users can access
- `staff`: Staff and admin only
- `admin`: Admin only

### Module
**Table**: `modules`

Key fields:
- `id`: Primary key
- `course_id`: Foreign key to courses (CASCADE on delete)
- `title`: Module title
- `description`: Module description
- `sort_order`: Display order within course

Relationships:
- `course`: Parent course
- `lessons`: One-to-many lessons (ordered by sort_order)

### Lesson
**Table**: `lessons`

Key fields:
- `id`: Primary key
- `module_id`: Foreign key to modules (CASCADE on delete)
- `title`: Lesson title
- `lesson_type`: article, video, quiz, sandbox, lab
- `content`: JSONB content (format varies by type)
- `estimated_minutes`: Estimated completion time
- `sensory_notes`: Accessibility notes
- `xp_reward`: XP earned on completion
- `sort_order`: Display order within module
- `summary`: Text summary for quick scan
- `visual_aid_url`: Visual learning aid
- `audio_narration_url`: Audio narration
- `preferred_break_interval`: Minutes between suggested breaks

Relationships:
- `module`: Parent module
- `variants`: Multiple lesson variants (different learning styles)
- `quiz_questions`: Quiz questions (for quiz lessons)
- `progress_records`: User progress tracking
- `resources`: Downloadable resources

Lesson types:
- `article`: Text-based content
- `video`: Video content with transcript
- `quiz`: Assessment with questions
- `sandbox`: Interactive practice environment
- `lab`: Hands-on exercise

### LessonVariant
**Table**: `lesson_variants`

Key fields:
- `id`: Primary key
- `lesson_id`: Foreign key to lessons (CASCADE on delete)
- `variant_type`: audio, visual, text_only, summary, interactive
- `content`: JSONB variant content

Purpose: Provides alternative content formats for different learning preferences and accessibility needs.

### LessonResource
**Table**: `lesson_resources`

Key fields:
- `id`: Primary key
- `lesson_id`: Foreign key to lessons (CASCADE on delete)
- `title`: Resource title
- `description`: Resource description
- `resource_type`: pdf, checklist, script, video, audio, link
- `url`: Resource URL
- `sort_order`: Display order

Purpose: Downloadable materials and external links to support lesson learning.

### QuizQuestion
**Table**: `quiz_questions`

Key fields:
- `id`: Primary key
- `lesson_id`: Foreign key to lessons (CASCADE on delete)
- `question_text`: Question text
- `question_type`: multiple_choice (extensible)
- `options`: JSONB array of options with correct answers
- `explanation`: Answer explanation
- `sort_order`: Display order

Example options format:
```json
[
  {"text": "Answer A", "is_correct": false},
  {"text": "Answer B", "is_correct": true},
  {"text": "Answer C", "is_correct": false}
]
```

### Enrollment
**Table**: `enrollments`

Key fields:
- `id`: Primary key
- `user_id`: Foreign key to users (CASCADE on delete)
- `course_id`: Foreign key to courses (CASCADE on delete)
- `enrolled_at`: Enrollment timestamp
- `completed_at`: Completion timestamp (nullable)

Unique constraint: `(user_id, course_id)` - one enrollment per course per user

### LessonProgress
**Table**: `lesson_progress`

Key fields:
- `id`: Primary key
- `user_id`: Foreign key to users (CASCADE on delete)
- `lesson_id`: Foreign key to lessons (CASCADE on delete)
- `status`: not_started, in_progress, completed
- `quiz_score`: Score on quiz (if quiz lesson)
- `variants_viewed`: JSONB array of viewed variant types
- `started_at`: When lesson started
- `completed_at`: When lesson completed

Unique constraint: `(user_id, lesson_id)` - one progress record per lesson per user

Progress statuses:
- `not_started`: Lesson not yet viewed
- `in_progress`: Lesson started but not completed
- `completed`: Lesson finished

### QuizAttempt
**Table**: `quiz_attempts`

Key fields:
- `id`: Primary key
- `user_id`: Foreign key to users (CASCADE on delete)
- `lesson_id`: Foreign key to lessons (CASCADE on delete)
- `score`: Number of correct answers
- `passed`: Boolean pass/fail
- `answers`: JSONB array of answer records
- `started_at`: When quiz started
- `completed_at`: When quiz finished

Example answers format:
```json
[
  {
    "question_id": 1,
    "selected_option_index": 1,
    "is_correct": true
  }
]
```

### Certificate
**Table**: `certificates`

Key fields:
- `id`: Primary key
- `user_id`: Foreign key to users (CASCADE on delete)
- `course_id`: Foreign key to courses (CASCADE on delete)
- `certificate_number`: Unique certificate number
- `issued_at`: Issue timestamp

Unique constraint: `(user_id, course_id)` - one certificate per course per user

### UserPreferences
**Table**: `user_preferences`

Key fields:
- `id`: Primary key
- `user_id`: Foreign key to users (CASCADE on delete, unique)
- `theme`: light, dark, system
- `font_size`: small, medium, large
- `dyslexia_font`: Boolean - use OpenDyslexic font
- `reduced_motion`: Boolean - disable animations
- `high_contrast`: Boolean - high contrast mode
- `focus_mode`: balanced, quick_scan, deep_dive
- `hide_streaks`: Boolean - hide streak tracking
- `hide_gamification`: Boolean - hide XP, badges, leaderboards
- `preferred_content_variant`: default or specific variant type

Purpose: Neurodivergent-first accessibility and learning preferences.

Focus modes:
- `balanced`: Standard content pacing
- `quick_scan`: Condensed summaries, faster navigation
- `deep_dive`: Extended explanations, more detail

## Skill Assessment System

### Skill
**Table**: `skills`

Key fields:
- `id`: Primary key
- `name`: Skill name (unique)
- `description`: Skill description
- `category`: library_services, technology, customer_service, collections, programming, administration
- `is_active`: Active flag

Relationships:
- `user_skills`: Many-to-many user skill levels
- `role_requirements`: Required skills for roles
- `questions`: Assessment questions

### UserSkill
**Table**: `user_skills`

Key fields:
- `id`: Primary key
- `user_id`: Foreign key to users (CASCADE on delete)
- `skill_id`: Foreign key to skills (CASCADE on delete)
- `current_level`: Proficiency level (1-5)
- `assessed_at`: Assessment timestamp
- `updated_at`: Last update

Unique constraint: `(user_id, skill_id)`

Proficiency levels:
- 1: Beginner
- 2: Basic
- 3: Intermediate
- 4: Advanced
- 5: Expert

### RoleRequiredSkill
**Table**: `role_required_skills`

Key fields:
- `id`: Primary key
- `role`: User role (STAFF, ADMIN)
- `skill_id`: Foreign key to skills (CASCADE on delete)
- `required_level`: Minimum proficiency (1-5)
- `is_mandatory`: Whether skill is required or optional

Unique constraint: `(role, skill_id)`

Purpose: Define skill requirements for staff roles (onboarding checklist).

### SkillAssessmentQuestion
**Table**: `skill_assessment_questions`

Key fields:
- `id`: Primary key
- `skill_id`: Foreign key to skills (CASCADE on delete)
- `question_text`: Question text
- `question_type`: multiple_choice
- `options`: JSONB options with correct answers
- `difficulty_level`: 1-5 (maps to skill levels)
- `explanation`: Answer explanation
- `sort_order`: Display order

Purpose: Questions for skill assessment tests.

## API Endpoints

### Public/Patron Endpoints (Prefix: `/learning`)

#### List Courses
```
GET /learning/courses
```
- Returns published courses based on user access level
- Anonymous users see patron-level courses only
- Includes module and lesson counts
- Ordered by created_at desc

#### Get Course Details
```
GET /learning/courses/{course_id}
```
- Returns course with modules, lessons, and variants
- Checks access level and published status
- Returns 403 if user lacks access

#### Enroll in Course
```
POST /learning/courses/{course_id}/enroll
```
- Creates enrollment record
- Returns 400 if already enrolled
- Automatically creates if not exists

#### Get My Enrollments
```
GET /learning/enrollments
```
- Returns user's enrolled courses
- Includes progress information
- Shows completion status

#### Get Lesson Details
```
GET /learning/lessons/{lesson_id}
```
- Returns lesson with quiz questions and resources
- Checks course access level
- Includes variants for accessibility

#### Update Lesson Progress
```
POST /learning/lessons/{lesson_id}/progress
Body: { "status": "completed" }
```
- Updates or creates progress record
- Awards XP on completion
- Updates course progress

#### Submit Quiz
```
POST /learning/lessons/{lesson_id}/quiz/submit
Body: { "answers": [...] }
```
- Grades quiz answers
- Creates quiz attempt record
- Updates lesson progress
- Returns score and feedback

#### Get Course Progress
```
GET /learning/courses/{course_id}/progress
```
- Returns detailed progress for all lessons
- Shows completion percentages
- Includes quiz scores

#### Get Certificate
```
GET /learning/courses/{course_id}/certificate
```
- Returns certificate if course completed
- Generates certificate if doesn't exist
- Returns 400 if course not complete

#### Get User Preferences
```
GET /learning/preferences
PATCH /learning/preferences
Body: { "dyslexia_font": true, "hide_gamification": true }
```
- Get/update user learning preferences
- Supports all neurodivergent-friendly options

### Admin Endpoints (Prefix: `/learning`)

#### Create Course
```
POST /learning/courses
Body: { "title": "...", "access_level": "staff", ... }
```
- Admin only
- Creates new course

#### Update Course
```
PUT /learning/courses/{course_id}
Body: { "is_published": true }
```
- Admin only
- Updates course metadata

#### Delete Course
```
DELETE /learning/courses/{course_id}
```
- Admin only
- Cascade deletes modules, lessons, enrollments

#### Manage Modules
```
POST /learning/courses/{course_id}/modules
PUT /learning/modules/{module_id}
DELETE /learning/modules/{module_id}
```
- Admin only
- Create, update, delete modules

#### Manage Lessons
```
POST /learning/modules/{module_id}/lessons
PUT /learning/lessons/{lesson_id}
DELETE /learning/lessons/{lesson_id}
```
- Admin only
- Create, update, delete lessons

## Business Rules

### Enrollment Rules
1. One enrollment per course per user (unique constraint)
2. Cannot enroll in unpublished courses (unless admin)
3. Access level checked: patron < staff < admin
4. Enrollment is persistent (no expiration)

### Progress Tracking Rules
1. Lesson marked `in_progress` on first view
2. Marked `completed` when user submits completion
3. Quiz lessons require passing quiz to complete (configurable threshold)
4. Course completed when all lessons completed
5. XP awarded on lesson/course completion (if gamification enabled)

### Certificate Rules
1. Certificate issued when course 100% complete
2. Unique certificate number generated (format: CERT-{timestamp}-{user_id}-{course_id})
3. One certificate per course per user
4. Certificate persists even if course content changes

### Quiz Rules
1. Multiple attempts allowed
2. Best score recorded in progress
3. Explanations shown after submission
4. Passing threshold: 70% (configurable)

### Accessibility Rules
1. All lessons must have text alternative (for screen readers)
2. Videos must have transcripts
3. Sensory warnings required for flashing/loud content
4. Variants optional but recommended
5. Break intervals respected in UI

## Workflows

### Course Creation Workflow (Admin)
1. Admin creates course with metadata
2. Sets access level (patron/staff/admin)
3. Creates modules with sort order
4. Creates lessons within modules
5. Adds quiz questions (if quiz lesson)
6. Adds resources and variants
7. Sets course to `is_published: true`
8. Course appears in catalog

### Enrollment and Learning Workflow (Patron)
1. Patron browses course catalog
2. Views course details (modules/lessons)
3. Clicks "Enroll"
4. System creates enrollment record
5. Patron views lesson 1:
   - System creates progress record (status: in_progress)
6. Patron completes lesson:
   - Updates progress to completed
   - Awards XP
7. Patron takes quiz:
   - Submits answers
   - System grades and shows score
   - Updates progress
8. Patron completes all lessons:
   - System marks enrollment complete
   - Generates certificate
9. Patron downloads certificate

### Skill Assessment Workflow (Staff)
1. New staff member onboarding
2. Admin assigns required skills for role
3. Staff views skill requirements
4. Staff takes assessment for skill:
   - Answers questions at various difficulty levels
   - System calculates proficiency level
5. Staff completes required training courses
6. Progress tracked until all mandatory skills achieved

### Accessibility Preference Workflow
1. User visits learning preferences
2. Enables dyslexia-friendly font
3. Hides gamification (anxiety-free mode)
4. Sets focus mode to "deep_dive"
5. Preferences applied across all courses:
   - Font changes to OpenDyslexic
   - XP/badges hidden
   - Extended explanations shown
   - Deeper content displayed

## Configuration Options

### Course Settings
- `access_level`: Controls who can view/enroll
- `is_published`: Controls visibility
- `difficulty`: Helps users choose appropriate content
- `estimated_minutes`: Sets expectations
- `xp_reward`: Gamification reward

### Lesson Settings
- `lesson_type`: Determines content format
- `estimated_minutes`: Helps users plan time
- `sensory_notes`: Warns users of triggering content
- `preferred_break_interval`: Suggests break points
- `xp_reward`: Per-lesson reward

### User Preferences
- `theme`: Visual theme
- `font_size`: Text size
- `dyslexia_font`: OpenDyslexic font
- `reduced_motion`: Disable animations
- `high_contrast`: High contrast colors
- `focus_mode`: Content depth
- `hide_streaks`: Hide streak tracking
- `hide_gamification`: Hide all game elements
- `preferred_content_variant`: Default variant type

### Quiz Settings
- Passing threshold (typically 70%)
- Multiple attempts allowed
- Immediate feedback or delayed

## Common Use Cases

### Use Case 1: Staff Onboarding Training
**Actor**: New Staff Member
**Precondition**: Staff account created
**Steps**:
1. Login to staff portal
2. See required training courses
3. Enroll in "Circulation Basics"
4. Complete 5 modules (20 lessons)
5. Pass quiz in each module
6. Receive certificate
7. Certificate recorded in employee file

### Use Case 2: Patron Digital Literacy Course
**Actor**: Patron
**Precondition**: Library account
**Steps**:
1. Browse course catalog
2. Enroll in "Email Basics for Seniors"
3. Watch video lessons with captions
4. Download checklists (lesson resources)
5. Practice in sandbox lesson
6. Complete all lessons
7. Earn certificate
8. Certificate displayed on profile

### Use Case 3: Skill Assessment for Role Requirement
**Actor**: Staff
**Precondition**: Assigned to reference desk
**Steps**:
1. View skill requirements for "Reference Librarian"
2. See "Database Searching" at level 3 required
3. Take skill assessment
4. Answer 10 questions
5. Score level 2 (needs improvement)
6. Enroll in "Advanced Database Searching" course
7. Complete course
8. Retake assessment
9. Achieve level 3
10. Skill requirement satisfied

### Use Case 4: Neurodivergent-Friendly Learning
**Actor**: Patron with ADHD
**Precondition**: Enrolled in course
**Steps**:
1. Enable accessibility preferences:
   - Hide gamification (reduce anxiety)
   - Set focus mode to "quick_scan"
   - Enable break reminders every 15 min
2. View lesson with condensed summary
3. Get break reminder after 15 minutes
4. Resume lesson
5. Complete without pressure from XP/badges

### Use Case 5: Learning Path for Career Development
**Actor**: Staff
**Precondition**: Library manager role
**Steps**:
1. Enroll in "Library Management" learning path
2. Path includes 5 courses:
   - Budget Management
   - Staff Supervision
   - Strategic Planning
   - Collection Development
   - Community Engagement
3. Complete courses in order
4. Earn 5 certificates
5. Path completion tracked
6. Eligible for promotion

## Edge Cases and Limitations

### Edge Case 1: Course Content Changes After Enrollment
**Scenario**: User 50% through course, admin adds new lessons
**Handling**: Enrollment progress percentage recalculates. Certificate not awarded until new lessons completed.

### Edge Case 2: Quiz Retakes
**Scenario**: User fails quiz, wants to retake
**Handling**: Multiple attempts allowed. Best score recorded. All attempts stored in quiz_attempts table.

### Edge Case 3: Certificate for Modified Course
**Scenario**: User earned certificate, course content later updated
**Handling**: Certificate remains valid. Certificate timestamp shows when earned. No requirement to retake.

### Edge Case 4: Access Level Changed
**Scenario**: Course changed from patron to staff, patron already enrolled
**Handling**: Existing enrollments preserved. Patron can complete. New enrollments blocked.

### Edge Case 5: User Deletes Account
**Scenario**: User with certificates deletes account
**Handling**: CASCADE delete removes enrollments, progress, certificates. Data anonymized if required for compliance.

### Limitation 1: No Prerequisite Courses
Cannot enforce "Course A must be completed before Course B." Users can enroll in any order.

### Limitation 2: No Expiration/Recertification
Certificates don't expire. No built-in recertification workflow.

### Limitation 3: No Collaborative Learning
No group enrollments, peer review, or discussion forums. Individual learning only.

### Limitation 4: No Offline Support
Courses must be accessed online. No offline download for content.

### Limitation 5: No SCORM/LTI Integration
Cannot import SCORM packages or integrate with external LMS via LTI.

### Limitation 6: No Adaptive Learning
Content doesn't adapt based on user performance. All users see same content.

## Performance Considerations

1. **Eager Loading**: Course queries use `selectinload` for modules/lessons to avoid N+1
2. **Aggregation Queries**: Module/lesson counts calculated in database
3. **JSONB Indexing**: Content and options stored as JSONB for flexibility
4. **Cascade Deletes**: Database handles deletion of related records
5. **Unique Constraints**: Prevent duplicate enrollments at database level

## Integration with Other Systems

### Circulation Integration
- Fine-exempt children courses (reading minutes can be earned through learning)
- Staff training on circulation procedures

### Gamification Integration
- XP rewards for lesson completion
- Badges for course completion
- Leaderboards for top learners (can be hidden)

### User Account Integration
- Role-based course access
- Staff skill tracking
- Reading history and learning history separate

## Reading Programs (Children)

The learning system supports children's reading programs through:

1. **Age-Appropriate Content**:
   - Courses tagged for age ranges
   - Simplified language and visuals
   - Shorter lessons (5-10 minutes)

2. **Reading Rewards**:
   - XP for completing reading challenges
   - Virtual badges for milestones
   - Reading minutes earned through learning

3. **Parent/Guardian Dashboard**:
   - Parents can view child's progress
   - Approve course enrollments
   - Monitor learning activity

4. **Summer Reading Program**:
   - Special courses for summer
   - Themed learning paths
   - Achievement tracking

## Future Enhancements

Potential additions (not currently implemented):
- SCORM package import
- Live virtual classrooms
- Peer discussion forums
- Adaptive learning algorithms
- Mobile offline support
- Learning analytics dashboard
- Custom learning paths
- Course prerequisites
- Recertification workflows
- Integration with external LMS

## Related Features

- **Gamification**: XP, badges, leaderboards (optional)
- **User Accounts**: Role-based access, preferences
- **Reading Programs**: Children's learning activities
- **Staff Training**: Onboarding and skill development

## API Service Layer

Key service functions (in `/home/user/lsc/backend/app/services/`):

- `learning_path_service.py`: Learning path creation and management

## Testing Recommendations

1. **Access Control Tests**: Verify role-based course access
2. **Progress Tracking Tests**: Ensure progress calculated correctly
3. **Quiz Grading Tests**: Verify correct scoring
4. **Certificate Tests**: Ensure unique generation
5. **Accessibility Tests**: Verify preferences applied
6. **Enrollment Tests**: Prevent duplicate enrollments
7. **XP Tests**: Verify rewards awarded correctly
8. **Cascade Delete Tests**: Ensure cleanup on course/user deletion
