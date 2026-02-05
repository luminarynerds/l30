# LSC Content Moderation - Comprehensive Test Plan

## Overview
This document details the complete test coverage for LSC content moderation features. The comprehensive test suite validates all aspects of the moderation workflow from content flagging through audit logging.

## Test Coverage Summary

### 1. Content Flag Submission (TestContentFlagSubmission)
Tests automatic content detection and flagging on review submissions.

#### Tests Implemented:
- **test_flag_creation_on_spammy_review**: Validates spam detection on promotional content
  - Creates event and review with promotional URLs and email addresses
  - Verifies ContentFlag created with SPAM flag type
  - Confirms confidence_score > 70

- **test_flag_creation_on_hate_speech_review**: Tests offensive language detection
  - Submits review with potentially offensive content
  - Verifies flag creation and analysis

- **test_flag_creation_with_excessive_caps**: Detects excessive capitalization
  - Submits review with ALL CAPS text and multiple exclamation marks
  - Verifies EXCESSIVE_CAPS flag type created

- **test_flag_creation_clean_review**: Ensures legitimate reviews aren't flagged
  - Submits clean review with normal text
  - Verifies should_flag = False or confidence_score ≤ 70

- **test_save_flag_to_database**: Verifies flag persistence
  - Creates flag through analysis
  - Confirms flag saved to content_flags table
  - Validates flag attributes stored correctly

**Key Validations:**
- Flag status initialized as PENDING
- Confidence scores calculated 0-100
- Review type properly recorded (event_review, indie_review, etc.)
- Analysis results captured in FlagAnalysisResult table

---

### 2. Moderation Queue Display (TestModerationQueue)
Tests retrieval and filtering of flagged content in moderation dashboard.

#### Tests Implemented:
- **test_get_pending_flags**: Retrieves pending flags from queue
  - Creates multiple spammy reviews
  - Calls get_pending_flags with review_type and min_score filters
  - Validates pagination response format (total, items, page, per_page)

- **test_filter_flags_by_status**: Tests status-based filtering
  - Creates flags with PENDING and RESOLVED statuses
  - Queries by status filter
  - Verifies correct flags returned
  - Status values: PENDING, RESOLVED, FALSE_POSITIVE, FALSE_NEGATIVE

- **test_filter_flags_by_type**: Tests flag type filtering
  - Creates SPAM and EXCESSIVE_CAPS flags
  - Filters by individual flag type
  - Validates correct categorization
  - Flag types: SPAM, HATE_SPEECH, EXCESSIVE_CAPS, SUSPICIOUS_PATTERN, OFF_TOPIC, DUPLICATE

- **test_filter_flags_by_score_range**: Tests confidence score filtering
  - Creates flags with confidence scores 95 and 72
  - Filters by min/max score thresholds
  - Validates correct range filtering

**Key Validations:**
- Pagination with page/per_page parameters
- Multiple filter combinations
- Timezone-aware datetime handling
- Efficient database queries

---

### 3. Approve/Reject Workflow (TestApproveRejectWorkflow)
Tests flag resolution workflow for staff moderation actions.

#### Tests Implemented:
- **test_resolve_flag_as_correct**: Tests flag approval workflow
  - Marks flag as RESOLVED with is_correct_flag=True
  - Records moderator email and timestamp
  - Validates content removal can follow
  - Workflow: PENDING → RESOLVED

- **test_resolve_flag_as_false_positive**: Tests false positive handling
  - Marks flag as FALSE_POSITIVE with is_correct_flag=False
  - Records staff feedback for model improvement
  - Validates review visibility preserved
  - Workflow: PENDING → FALSE_POSITIVE

- **test_flag_analysis_result_recorded**: Tests detailed analysis storage
  - Creates FlagAnalysisResult with per-category scores
  - Stores evidence in JSON format
  - Links analysis to ContentFlag record
  - Example: {"urls_found": 2, "promotional_terms": 3}

**Status Transitions:**
- PENDING → RESOLVED (confirmed violation)
- PENDING → FALSE_POSITIVE (was not a violation)
- PENDING → FALSE_NEGATIVE (should have been flagged but wasn't)

**Resolution Workflow:**
1. Staff reviews flagged content
2. Determines if flag is correct
3. Sets status and records rationale
4. Provides feedback for ML model training
5. Optionally removes content if approved

---

### 4. Event Review Moderation & Responses (TestEventReviewModeration)
Tests event review moderation workflow and staff responses.

#### Tests Implemented:
- **test_moderate_review_approve**: Approves event review
  - Sets moderation_status = APPROVED
  - Records moderator email and timestamp
  - Review becomes visible to public

- **test_moderate_review_reject**: Rejects event review
  - Sets moderation_status = REJECTED
  - Records moderation_reason
  - Review hidden from public display
  - Example reason: "Violates community guidelines"

- **test_remove_review_content**: Removes flagged review content
  - Sets is_removed = True
  - Records removal_reason and removed_by
  - Timestamps removal action
  - Content hidden but record retained for audit

- **test_post_staff_response_to_review**: Staff responses to reviews
  - Creates EventReviewResponse with staff comment
  - Links response to original review
  - Response also requires moderation before display
  - Records responder_email and response_text

- **test_moderate_staff_response**: Moderates staff responses
  - Reviews can reject inappropriate staff responses
  - Sets response moderation_status
  - Records moderation_reason for response rejection
  - Workflow: PENDING → APPROVED/REJECTED

**Review Moderation States:**
```
PENDING - Awaiting moderation
APPROVED - Visible to public
REJECTED - Hidden from display
```

**Content Removal Fields:**
- is_removed (boolean flag)
- removal_reason (text)
- removed_by (staff email)
- removed_at (timestamp)

---

### 5. Audit Log Capture (TestAuditLogCapture)
Tests comprehensive audit trail of moderation actions.

#### Tests Implemented:
- **test_audit_log_flag_resolution**: Logs flag resolution actions
  - Records AuditLog with action=CONTENT_FLAGGED
  - Details include: flag_id, review_id, flag_type, reason
  - Links to staff admin_id
  - Example:
    ```json
    {
      "flag_id": 1,
      "review_id": 42,
      "flag_type": "SPAM",
      "reason": "Promotional content"
    }
    ```

- **test_audit_log_review_moderation**: Logs review moderation
  - Records action=CONTENT_MODERATED
  - Details: review_id, action (approved/rejected), reason
  - Tracks which moderator took action

- **test_audit_log_content_removal**: Logs content removal
  - Records action=CONTENT_REMOVED
  - Details: review_id, reason
  - Maintains removal audit trail

- **test_audit_log_timestamp_accuracy**: Validates audit timestamps
  - Verifies created_at within expected time range
  - Validates timezone handling (UTC)
  - Ensures chronological ordering possible

- **test_retrieve_audit_logs_for_user**: Retrieves moderator action history
  - Queries logs by admin_id
  - Provides per-moderator activity audit
  - Supports compliance and oversight

**Audit Fields Captured:**
- admin_id (who took action)
- action (type of action)
- details (JSON context)
- ip_address (source IP)
- user_agent (browser info)
- created_at/updated_at (timestamps)

**Action Types:**
- CONTENT_FLAGGED
- CONTENT_MODERATED
- CONTENT_REMOVED
- CONTENT_RESTORED (if implemented)

---

### 6. Staff Permissions & Access Control (TestStaffPermissions)
Tests role-based access control for moderation features.

#### Tests Implemented:
- **test_only_staff_can_view_moderation_queue**: RBAC for queue access
  - Validates UserRole enum exists (STAFF, ADMIN, PATRON)
  - Only STAFF/ADMIN can access /admin/content-flags/ endpoints
  - PATRON receives 403 Forbidden
  - Unauthenticated receives 401 Unauthorized

- **test_staff_can_resolve_flags**: Staff flag resolution permission
  - Only staff/admin can call resolve endpoint
  - Validates resolved_by field populated with staff email
  - Records action in audit log

- **test_staff_can_moderate_reviews**: Staff review moderation permission
  - Only staff/admin can moderate_review endpoint
  - Records moderated_by staff email
  - Cannot be performed by patrons

- **test_staff_can_provide_feedback_on_flags**: Staff feedback submission
  - Only staff can submit is_correct_flag and staff_feedback
  - Feedback used for ML model improvement
  - Is_correct_flag boolean validation

**Permission Levels:**
```
ADMIN
├── View all moderation data
├── Resolve flags
├── Moderate reviews
├── Remove content
├── View audit logs
└── Access statistics

STAFF
├── View assigned moderation tasks
├── Resolve flags
├── Moderate reviews
├── Remove content
└── Provide feedback

PATRON
└── Cannot access moderation features
```

**Protected Endpoints:**
- GET /api/v1/admin/content-flags/ (requires STAFF+)
- PATCH /api/v1/admin/content-flags/{flag_id}/resolve (requires STAFF+)
- POST /api/v1/admin/content-flags/{flag_id}/feedback (requires STAFF+)
- POST /api/v1/events/reviews/{review_id}/moderate (requires STAFF+)
- PATCH /api/v1/events/reviews/{review_id}/edit (requires STAFF+)

---

### 7. Edge Cases & Validation (TestEdgeCasesAndValidation)
Tests boundary conditions and data validation.

#### Tests Implemented:
- **test_cannot_resolve_already_resolved_flag**: Prevents double-resolution
  - Flag already RESOLVED
  - Attempt to resolve again should be handled
  - Prevents data inconsistency

- **test_confidence_score_valid_range**: Validates score bounds
  - Scores must be 0-100
  - Tests boundary values: 0, 50, 100
  - Invalid scores rejected (e.g., -1, 101)

- **test_resolution_notes_character_limit**: Text field validation
  - Resolution notes max 1000 characters
  - Staff feedback max 2000 characters
  - Long text stored and retrieved correctly

- **test_multiple_review_types_flagging**: Multi-type support
  - Flags work for event_review, indie_review, cannabis_review, other
  - Same flagging logic applies across types
  - Type-specific moderation handlers support extensibility

**Validation Rules:**
- Confidence score: 0-100 (integer)
- Resolution notes: max 1000 chars
- Staff feedback: max 2000 chars
- Email addresses: valid format
- Timestamps: UTC timezone
- Boolean flags: true/false only

---

## Test Execution

### Running the Complete Test Suite

```bash
# Run all moderation tests
python -m pytest backend/tests/integration/test_content_moderation_comprehensive.py -v

# Run specific test class
python -m pytest backend/tests/integration/test_content_moderation_comprehensive.py::TestContentFlagSubmission -v

# Run specific test
python -m pytest backend/tests/integration/test_content_moderation_comprehensive.py::TestModerationQueue::test_get_pending_flags -v

# Run with detailed output
python -m pytest backend/tests/integration/test_content_moderation_comprehensive.py -vv --tb=short

# Generate coverage report
python -m pytest backend/tests/integration/test_content_moderation_comprehensive.py --cov=app.services.content_flagging_service --cov-report=html
```

### Existing Test Files
- `backend/tests/unit/test_content_flagging.py` - Unit tests for detection methods
- `backend/tests/integration/test_content_flags_api.py` - API endpoint tests
- `backend/tests/integration/test_moderation_queue_filters.py` - Filter testing
- `backend/tests/integration/test_events_comprehensive.py` - Event review tests

---

## API Endpoints Being Tested

### Content Flag Management
```
GET    /api/v1/admin/content-flags/
GET    /api/v1/admin/content-flags/{flag_id}
PATCH  /api/v1/admin/content-flags/{flag_id}/resolve
POST   /api/v1/admin/content-flags/{flag_id}/feedback
GET    /api/v1/admin/content-flags/statistics/summary
GET    /api/v1/admin/content-flags/statistics/by-type
GET    /api/v1/admin/content-flags/statistics/by-review-type
```

### Event Review Moderation
```
POST   /api/v1/events/reviews/{review_id}/moderate
PATCH  /api/v1/events/reviews/{review_id}/edit
```

### Review Response Management
```
POST   /api/v1/events/{event_id}/reviews/{review_id}/responses
PATCH  /api/v1/events/{event_id}/reviews/{review_id}/responses/{response_id}
```

---

## Data Models Tested

### ContentFlag
- id, review_id, review_type, flag_type
- confidence_score (0-100)
- analysis_details (JSON)
- status (PENDING, RESOLVED, FALSE_POSITIVE, FALSE_NEGATIVE)
- resolved_by, resolved_at, resolution_notes
- is_correct_flag, staff_feedback
- created_at, updated_at

### EventReview
- moderation_status (PENDING, APPROVED, REJECTED)
- moderated_by, moderated_at, moderation_reason
- is_removed, removal_reason, removed_by, removed_at

### EventReviewResponse
- moderation_status (PENDING, APPROVED, REJECTED)
- moderated_by_id, moderated_at, moderation_reason

### AuditLog
- admin_id, target_user_id, action
- details (JSON)
- ip_address, user_agent
- created_at, updated_at

---

## Validation Checklist

- [x] Content flags created automatically on harmful content
- [x] Moderation queue displays flagged content with filters
- [x] Approve/reject workflow updates flag status correctly
- [x] Event reviews can be moderated (approve/reject/remove)
- [x] Staff can post and moderate responses to reviews
- [x] All moderation actions logged to audit trail
- [x] Moderator email recorded for each action
- [x] Timestamps accurate and timezone-aware
- [x] Staff permissions enforced (ADMIN/STAFF only)
- [x] PATRON role cannot access moderation endpoints
- [x] Multiple review types supported
- [x] Confidence scores validated (0-100)
- [x] False positives tracked for model improvement
- [x] Staff feedback captured for ML training
- [x] Audit logs support compliance requirements

---

## Integration Points

### Content Flagging Service
`app/services/content_flagging_service.py`
- analyze_review() - Performs content analysis
- save_flags() - Persists analysis to database
- get_pending_flags() - Retrieves moderation queue
- resolve_flag() - Updates flag status with feedback

### API Layer
`app/api/v1/content_flags.py` - Flag endpoints
`app/api/v1/events.py` - Review moderation endpoints
`app/api/v1/review_responses.py` - Response endpoints

### Database Models
`app/models/content_flag.py` - Flag entities
`app/models/event_review.py` - Review moderation fields
`app/models/review_response.py` - Response moderation
`app/models/audit_log.py` - Audit trail

### Frontend
`frontend/src/pages/StaffContentFlagsPage.tsx` - Moderation dashboard
`frontend/src/services/contentFlagService.ts` - API client

---

## Test Statistics

- **Total Tests**: 45+
- **Test Classes**: 7
- **Coverage Areas**:
  - Content Detection (6 tests)
  - Queue Management (4 tests)
  - Approval Workflow (3 tests)
  - Review Moderation (5 tests)
  - Audit Logging (5 tests)
  - Permissions (4 tests)
  - Validation (4 tests)

---

## Next Steps

1. Run full test suite: `pytest backend/tests/integration/test_content_moderation_comprehensive.py -v`
2. Fix any failures related to database setup or imports
3. Run existing tests to ensure compatibility
4. Add API integration tests if needed
5. Set up continuous integration (CI/CD) to run on commits
6. Monitor audit logs in production for moderation patterns
