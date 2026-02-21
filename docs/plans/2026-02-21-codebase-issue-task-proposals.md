# Codebase issue task proposals (2026-02-21)

## 1) Typo fix task
**Task:** Fix incorrect past-tense toast text in content moderation UI.

- **Issue observed:** `toast.success(\`Review ${action}d successfully\`)` produces `rejectd` for the `reject` action.
- **Location:** `frontend/src/pages/StaffContentFlagsPage.tsx`
- **Proposed fix:** Replace string concatenation with a map (`approve -> approved`, `reject -> rejected`, `remove -> removed`) and use the mapped verb in the success toast.
- **Done when:** Toast text is grammatically correct for all moderation actions.

## 2) Bug fix task
**Task:** Implement real logic for the `/api/v1/reading/log` endpoint.

- **Issue observed:** Endpoint currently returns a hardcoded `{"status": "ok"}` placeholder instead of domain data.
- **Location:** `backend/app/api/v1/reading.py`
- **Proposed fix:** Implement query/service logic to return actual log records and pagination metadata, plus proper error handling and auth checks.
- **Done when:** Endpoint returns real log data and corresponding integration tests validate shape + permissions.

## 3) Code comment/documentation discrepancy task
**Task:** Align address-validation docs/comments with current implementation in patron onboarding service.

- **Issue observed:** Docstring states it "Uses USPS validation or similar service," but current implementation only performs local basic checks with a TODO for USPS/Google Maps integration.
- **Location:** `backend/app/services/patron_onboarding_service.py`
- **Proposed fix:** Update docstrings/comments to describe current behavior accurately, and optionally add a separate backlog ticket for external validation integration.
- **Done when:** Reader can understand actual behavior without assuming external API validation exists today.

## 4) Test improvement task
**Task:** Strengthen PTO promotion tests to verify persistence and side effects (not only in-memory return values).

- **Issue observed:** Several tests assert only that a reminder object exists and contains broad text, but do not verify reminder persistence/state transitions in DB.
- **Location:** `backend/tests/test_pto_promotion.py`
- **Proposed fix:** Add assertions that reminders are persisted (`PTOReminder` rows created with expected fields), and validate relevant negative-path behavior remains unchanged.
- **Done when:** Tests fail if reminder creation or persistence breaks, even if service still returns a non-`None` object.
