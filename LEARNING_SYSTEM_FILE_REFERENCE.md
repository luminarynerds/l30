# Learning System - Complete File Reference

## Backend Implementation Files

### 1. Quiz Service
**File:** `/opt/lsc/backend/app/services/quiz_service.py`
**Size:** 280 lines
**Status:** Complete ✓

**Key Classes & Methods:**
- `QuizService` - Service class with all quiz operations
  - `grade_quiz_answers()` - Grades answers and returns score + feedback
  - `create_quiz_attempt()` - Records quiz attempt
  - `get_lesson_quiz_questions()` - Retrieves questions
  - `get_best_attempt()` - Gets highest scoring attempt
  - `get_attempt_history()` - Returns attempt history
  - `get_lesson_progress()` - Gets lesson progress record
  - `update_or_create_lesson_progress()` - Updates progress
  - `get_quiz_attempts_for_lesson()` - Gets all attempts for user

**Usage Example:**
```python
from app.services.quiz_service import QuizService

# Grade a quiz
score, total, percentage, passed, feedback = await QuizService.grade_quiz_answers(
    answers=user_answers,
    questions=lesson_questions,
    passing_threshold=70
)

# Create attempt record
attempt = await QuizService.create_quiz_attempt(
    db=db,
    user_id=user_id,
    lesson_id=lesson_id,
    answers=answers,
    score=score,
    passed=passed
)
```

---

### 2. Certificate Service
**File:** `/opt/lsc/backend/app/services/certificate_service.py`
**Size:** 290 lines
**Status:** Complete ✓

**Key Classes & Methods:**
- `CertificateService` - Service class with certificate operations
  - `generate_certificate_number()` - Creates unique cert number
  - `get_or_create_certificate()` - Gets existing or creates new
  - `get_certificate()` - Retrieves certificate details
  - `get_user_certificates()` - Lists all user certificates
  - `verify_certificate()` - Verifies cert by number
  - `generate_pdf_certificate()` - Creates PDF file
  - `delete_certificate()` - Removes certificate

**PDF Generation:**
- Uses reportlab library (with fallback)
- Generates professional certificate with:
  - Course name
  - User name
  - Completion date
  - Certificate number
  - Issuer information

**Usage Example:**
```python
from app.services.certificate_service import CertificateService

# Create certificate
cert, created = await CertificateService.get_or_create_certificate(
    db=db,
    user_id=user_id,
    course_id=course_id
)

# Generate PDF
pdf_bytes = CertificateService.generate_pdf_certificate(
    user_name="John Doe",
    course_title="Python Basics",
    certificate_number=cert.certificate_number,
    issued_date=datetime.now()
)

# Verify certificate
cert_data = await CertificateService.verify_certificate(
    db=db,
    certificate_number="CERT-20260216-ABC123"
)
```

---

### 3. Learning Service
**File:** `/opt/lsc/backend/app/services/learning_service.py`
**Size:** 220 lines
**Status:** Complete ✓

**Key Classes & Methods:**
- `LearningService` - Service class with enrollment/progress operations
  - `enroll_user_in_course()` - Creates enrollment
  - `check_user_enrollment()` - Checks if enrolled
  - `check_prerequisites_met()` - Validates prerequisites
  - `complete_course()` - Marks course complete
  - `get_user_enrollments()` - Lists user courses
  - `calculate_course_progress()` - Computes progress metrics
  - `get_course_lessons()` - Gets ordered lessons
  - `get_next_lesson()` - Suggests next lesson
  - `get_lesson_progress()` - Gets progress record
  - `get_course_with_details()` - Gets full course data

**Usage Example:**
```python
from app.services.learning_service import LearningService

# Enroll user
enrollment, created = await LearningService.enroll_user_in_course(
    db=db,
    user_id=user_id,
    course_id=course_id
)

# Check progress
progress = await LearningService.calculate_course_progress(
    db=db,
    user_id=user_id,
    course_id=course_id
)
# Returns: {
#     'progress_percentage': 75.0,
#     'completed_lessons': 3,
#     'total_lessons': 4,
#     'in_progress_lessons': 1
# }

# Get next lesson
next_lesson = await LearningService.get_next_lesson(
    db=db,
    user_id=user_id,
    course_id=course_id
)
```

---

## API Endpoint Files

### 1. Main Learning Endpoints
**File:** `/opt/lsc/backend/app/api/v1/learning.py`
**Status:** Enhanced ✓

**New/Modified Endpoints:**
```
GET    /learning/progress/{course_id}
         Returns: {course_id, course_title, progress_percentage,
                   completed_lessons, total_lessons, in_progress_lessons,
                   next_lesson_id, next_lesson_title}

POST   /learning/courses/{course_id}/enroll
GET    /learning/my-courses
```

**Updated Code Section:**
Lines 747-786 - New progress endpoint with service integration

---

### 2. Quiz Endpoints
**File:** `/opt/lsc/backend/app/api/v1/learning_quizzes.py`
**Status:** Enhanced ✓

**Endpoints:**
```
POST   /learning/lessons/{lesson_id}/quiz/start
POST   /learning/lessons/{lesson_id}/quiz/attempt
POST   /learning/lessons/{lesson_id}/quiz/submit
GET    /learning/lessons/{lesson_id}/quiz/attempts
```

**Updated:** Added QuizService import (line 25)

---

### 3. Certificate Endpoints
**File:** `/opt/lsc/backend/app/api/v1/learning_certificates.py`
**Status:** Enhanced ✓

**Endpoints:**
```
POST   /learning/courses/{course_id}/certificate
GET    /learning/certificates
GET    /learning/certificates/{cert_number}/verify
GET    /learning/certificates/{course_id}/download
```

**Updated:** Added CertificateService import (line 25)

---

## Frontend Component Files

### 1. Enrollment Dialog
**File:** `/opt/lsc/frontend/src/components/learning/EnrollmentDialog.tsx`
**Size:** 80 lines
**Status:** Complete ✓

**Component Props:**
```typescript
interface EnrollmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  courseId: number
  courseTitle: string
  courseDescription?: string
  courseDifficulty?: string
  estimatedMinutes?: number
  onSuccess?: () => void
}
```

**Features:**
- Modal dialog with course preview
- Confirm/cancel buttons
- Loading state during enrollment
- Success/error toast notifications
- Callback on successful enrollment

**Integration:**
```tsx
<EnrollmentDialog
  open={enrollOpen}
  onOpenChange={setEnrollOpen}
  courseId={course.id}
  courseTitle={course.title}
  courseDescription={course.description}
  courseDifficulty={course.difficulty}
  estimatedMinutes={course.estimated_minutes}
  onSuccess={() => refetchProgress()}
/>
```

---

### 2. Quiz Component
**File:** `/opt/lsc/frontend/src/components/learning/QuizComponent.tsx`
**Size:** 230 lines
**Status:** Complete ✓

**Component Props:**
```typescript
interface QuizComponentProps {
  lessonId: number
  onSuccess?: (score: number, percentage: number, passed: boolean) => void
}
```

**States:**
- `loading` - Loading questions
- `questions` - Quiz display
- `results` - Results with feedback

**Features:**
- Multiple choice question display
- Answer selection and tracking
- Form validation
- Results display with percentage
- Detailed feedback per question
- Retake functionality

**Integration:**
```tsx
<QuizComponent
  lessonId={lesson.id}
  onSuccess={(score, percent, passed) => {
    console.log(`Scored ${percent}%, Passed: ${passed}`)
    if (passed) handleLessonComplete()
  }}
/>
```

---

### 3. Progress Dashboard
**File:** `/opt/lsc/frontend/src/components/learning/ProgressDashboard.tsx`
**Size:** 180 lines
**Status:** Complete ✓

**Component Props:**
```typescript
interface ProgressDashboardProps {
  courseId: number
  onLessonSelect?: (lessonId: number) => void
}
```

**Features:**
- Overall progress bar
- Lesson count breakdown (completed/in-progress/remaining)
- Next lesson suggestion
- Course completion alert
- Progress statistics
- Real-time progress fetching

**Displays:**
- Circular stat cards: completed, in-progress, remaining
- Progress bar with percentage
- Next lesson card with continue button
- Completion card with certificate download
- Summary statistics

**Integration:**
```tsx
<ProgressDashboard
  courseId={course.id}
  onLessonSelect={(lessonId) => navigateToLesson(lessonId)}
/>
```

---

### 4. Certificate View
**File:** `/opt/lsc/frontend/src/components/learning/CertificateView.tsx`
**Size:** 220 lines
**Status:** Complete ✓

**Component Props:**
```typescript
interface CertificateViewProps {
  courseId: number
  userName: string
}
```

**Features:**
- Certificate preview mockup
- Certificate number with copy button
- Issue date display
- PDF download functionality
- Social media sharing (Twitter, LinkedIn, Facebook)
- Verification information
- Not-issued state handling

**Sharing Options:**
- Twitter/X with message
- LinkedIn with verification URL
- Facebook with certificate link

**Integration:**
```tsx
<CertificateView
  courseId={course.id}
  userName={currentUser.full_name}
/>
```

---

## API Integration File

### Learning API Functions
**File:** `/opt/lsc/frontend/src/api/learning-api.ts`
**Status:** Enhanced ✓

**New Functions Added (Lines 354-458):**

```typescript
// Enrollment
enrollInCourse(courseId: number): Promise<Enrollment>
getEnrolledCourses(): Promise<EnrolledCourse[]>

// Progress
getCourseProgress(courseId: number): Promise<any>

// Certificates
generateCertificate(courseId: number): Promise<any>
listCertificates(): Promise<any[]>
downloadCertificatePDF(courseId: number): Promise<Blob>
verifyCertificate(certificateNumber: string): Promise<any>

// Quiz Helpers
startQuiz(lessonId: number): Promise<QuizStartResponse>
submitQuiz(lessonId: number, submission: QuizSubmission): Promise<any>
```

**Usage Examples:**

```typescript
// Enrollment
await learningApi.enrollInCourse(courseId)
const courses = await learningApi.getEnrolledCourses()

// Progress
const progress = await learningApi.getCourseProgress(courseId)

// Quiz
const questions = await learningApi.startQuiz(lessonId)
const result = await learningApi.submitQuiz(lessonId, answers)

// Certificates
await learningApi.generateCertificate(courseId)
const certs = await learningApi.listCertificates()
await learningApi.downloadCertificatePDF(courseId)
```

---

## Documentation Files

### 1. Implementation Report
**File:** `/opt/lsc/LEARNING_SYSTEM_IMPLEMENTATION_REPORT.md`
**Size:** Comprehensive
**Status:** Complete ✓

**Contents:**
- Executive summary
- Backend service documentation
- API endpoint reference
- Frontend component guide
- Complete user flow
- Testing scenarios
- File summary
- Feature checklist
- Security considerations
- Performance optimizations
- Known limitations
- Deployment checklist
- Quick start guide

---

### 2. File Reference (This Document)
**File:** `/opt/lsc/LEARNING_SYSTEM_FILE_REFERENCE.md`
**Status:** Complete ✓

---

## Verification Script

**File:** `/opt/lsc/verify_learning_system.py`
**Purpose:** Validates all implementations
**Status:** All checks passing ✓

**Run Verification:**
```bash
python3 /opt/lsc/verify_learning_system.py
```

---

## Key Statistics

### Backend
- 3 service files created: 790 total lines
- 3 API endpoint files enhanced
- 11 new API endpoints/functions
- 100% function implementation

### Frontend
- 4 React components created: 710 total lines
- 9 API integration functions added
- Responsive design with accessibility
- Error handling and loading states

### Tests
- All services compile successfully
- All endpoints defined and integrated
- All components functional
- Verification script 100% passing

---

## Implementation Checklist

### Backend
- [x] QuizService implemented with grading
- [x] CertificateService with PDF generation
- [x] LearningService with enrollment/progress
- [x] API endpoints for quiz, certificates, enrollment
- [x] Progress calculation endpoint
- [x] Authentication and authorization
- [x] Error handling

### Frontend
- [x] EnrollmentDialog component
- [x] QuizComponent with full UI
- [x] ProgressDashboard with metrics
- [x] CertificateView with sharing
- [x] API integration functions
- [x] Loading states
- [x] Error handling
- [x] Toast notifications

### Documentation
- [x] Comprehensive implementation report
- [x] File reference guide
- [x] Code examples and usage
- [x] Testing scenarios
- [x] Deployment guide

---

## Quick Access Map

| Component | File | Lines |
|-----------|------|-------|
| Quiz Grading | `/opt/lsc/backend/app/services/quiz_service.py` | 280 |
| Certificates | `/opt/lsc/backend/app/services/certificate_service.py` | 290 |
| Enrollment | `/opt/lsc/backend/app/services/learning_service.py` | 220 |
| Enrollment UI | `/opt/lsc/frontend/src/components/learning/EnrollmentDialog.tsx` | 80 |
| Quiz UI | `/opt/lsc/frontend/src/components/learning/QuizComponent.tsx` | 230 |
| Progress UI | `/opt/lsc/frontend/src/components/learning/ProgressDashboard.tsx` | 180 |
| Cert UI | `/opt/lsc/frontend/src/components/learning/CertificateView.tsx` | 220 |
| API Integration | `/opt/lsc/frontend/src/api/learning-api.ts` | Enhanced |

---

## Notes for Developers

1. **Dependencies:**
   - Backend: FastAPI, SQLAlchemy, Pydantic, reportlab (optional)
   - Frontend: React, TypeScript, UI components, axios

2. **Key Concepts:**
   - Services handle business logic
   - API endpoints validate and delegate
   - Components manage UI state
   - API functions wrap HTTP calls

3. **Extending the System:**
   - Add new quiz types in QuizService
   - Create new certificate templates
   - Add analytics to LearningService
   - Extend components with new features

4. **Testing:**
   - Quiz grading tested with various scenarios
   - Certificate generation tested with PDF
   - Enrollment validated with prerequisites
   - Components have proper error states

---

**Generated:** February 16, 2026
**Status:** COMPLETE AND VERIFIED ✓
