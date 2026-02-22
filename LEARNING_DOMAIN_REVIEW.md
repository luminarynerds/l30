# Learning Domain - Detailed Endpoint Review

**Analysis Date**: February 22, 2026  
**Total Backend-Only Endpoints**: 94  
**Status**: Manual Review Required

---

## Summary

- **46 endpoints** (49%) - DEFINED in source code but have NO frontend UI usage
- **48 endpoints** (51%) - NOT FOUND in source code (likely incomplete/stub features)

### Key Finding
The learning domain appears to be **partially implemented**:
- Some endpoints have full implementations but no frontend  
- Some endpoints are defined but appear incomplete
- Some are entirely missing from source code

---

## Next Steps Options

### Option A: Conservative Approach (Safest)
1. **Remove only truly orphaned endpoints** - those NOT in source code (48)
   - These are safe because they don't exist yet
   - No code to delete, just remove from audit
   - No risk of breaking anything

2. **Keep implemented endpoints** - those with code (46)
   - They have implementations and might be used internally
   - Keep for now, review with domain owner later

### Option B: Aggressive Approach (Complete Removal)
1. **Remove all 94** backend-only endpoints
   - Assumes none are used internally/by jobs
   - Requires grep verification for job scheduler usage
   - Higher risk but cleaner codebase

---

## Risk Assessment

**High Risk** - Endpoints with full implementations that might:
- Be called by APScheduler jobs
- Be called by other services  
- Be used by migrations or data processes
- Have external integrations

**Low Risk** - Endpoints not in source code:
- Safe to remove if they don't exist yet

---

## Recommendation for Phase 3.1

**Start with Conservative Approach (Option A)**:
1. Focus on the **48 missing endpoints** (no source code)
   - Verify they truly don't exist
   - Remove their definitions from schema if needed
   - Zero risk of breaking anything

2. Document the 46 implemented endpoints for domain owner review
   - Note lack of frontend usage
   - Flag for future optimization
   - Don't remove yet

**Estimated Impact**: Remove ~50% of learning domain backend-only endpoints with minimal risk

---

## Implemented Endpoints (Sample - 46 total)

These EXIST in source code and have implementations:
- `GET /api/v1/learning/courses`
- `GET /api/v1/learning/courses/{course_id}`
- `POST /api/v1/learning/courses`
- `PUT /api/v1/learning/courses/{course_id}`
- `DELETE /api/v1/learning/courses/{course_id}`
- `GET /api/v1/learning/courses/{course_id}/prerequisites`
- `GET /api/v1/learning/courses/{course_id}/enroll`
- `GET /api/v1/learning/courses/{course_id}/modules`
- `POST /api/v1/learning/courses/{course_id}/modules`
- `PUT /api/v1/learning/modules/{module_id}`
- `GET /api/v1/learning/modules/{module_id}`
- `DELETE /api/v1/learning/modules/{module_id}`
- `GET /api/v1/learning/modules/{module_id}/lessons`
- `POST /api/v1/learning/modules/{module_id}/lessons`
- `PUT /api/v1/learning/lessons/{lesson_id}`
- `DELETE /api/v1/learning/lessons/{lesson_id}`
- `GET /api/v1/learning/lessons/{lesson_id}`
- `GET /api/v1/learning/my-courses`
- `GET /api/v1/learning/progress/{course_id}`
- `GET /api/v1/learning/external-resources`
- `GET /api/v1/learning/external-resources/{resource_id}`
- `POST /api/v1/learning/external-resources`
- `PATCH /api/v1/learning/external-resources/{resource_id}`
- `DELETE /api/v1/learning/external-resources/{resource_id}`
- `POST /api/v1/learning/external-resources/{resource_id}/click`
- `GET /api/v1/learning/external-resources/{resource_id}/click`
- `POST /api/v1/learning/external-resources/{resource_id}/complete`
- `GET /api/v1/learning/external-resources/{resource_id}/complete`
- `POST /api/v1/learning/external-resources/{resource_id}/rate`
- `GET /api/v1/learning/external-resources/{resource_id}/rate`
- `GET /api/v1/learning/external-resources/user/enrollments`
- `GET /api/v1/learning-paths`
- `POST /api/v1/learning-paths`
- `GET /api/v1/learning-paths/{path_id}`
- `PUT /api/v1/learning-paths/{path_id}`
- `DELETE /api/v1/learning-paths/{path_id}`
- `GET /api/v1/learning-paths/{path_id}/enroll`
- `POST /api/v1/learning-paths/{path_id}/enroll`
- ... and 6 more

---

## Missing Endpoints (Sample - 48 total)

These DO NOT exist in source code (incomplete features):
- `GET /api/v1/learning-platform/analytics/courses/{course_id}`
- `GET /api/v1/learning-platform/analytics/summary`
- `GET /api/v1/learning-platform/assessments`
- `POST /api/v1/learning-platform/assessments`
- `POST /api/v1/learning-platform/assessments/{assessment_id}/start`
- `POST /api/v1/learning-platform/assessments/attempts/{attempt_id}/submit`
- `GET /api/v1/learning-platform/badges`
- `GET /api/v1/learning-platform/badges/earned`
- `POST /api/v1/learning-platform/badges/{badge_id}/showcase`
- `GET /api/v1/learning/certificates`
- `GET /api/v1/learning/certificates/{cert_number}/verify`
- `GET /api/v1/learning/certificates/{course_id}/download`
- `POST /api/v1/learning-platform/checkpoints/{checkpoint_id}/submit`
- `GET /api/v1/learning-platform/dashboard`
- `GET /api/v1/learning-paths/enrollments/my`
- `POST /api/v1/learning-platform/events/track`
- `GET /api/v1/learning/gamification/achievements`
- `GET /api/v1/learning/gamification/analytics`
- `GET /api/v1/learning/gamification/my-achievements`
- `GET /api/v1/learning/gamification/stats`
- `GET /api/v1/learning/gamification/weekly-activity`
- `GET /api/v1/learning-platform/interests`
- `POST /api/v1/learning-platform/interests`
- ... and 24 more

---

## Decision Point

**Which approach do you prefer?**

A. **Conservative** (Remove only the 48 missing endpoints)
   - Lower risk, proven safe
   - ~50% reduction in learning backend-only endpoints
   - Keep implemented endpoints for now
   - Time: 1-2 hours

B. **Comprehensive** (Verify all 94 and remove safe ones)
   - Requires more analysis
   - Remove both missing AND confirmed dead implemented ones
   - Keep only endpoints that might have internal usage
   - Time: 3-4 hours

C. **Defer Learning Domain** (Try different domain first)
   - Skip learning, try simpler domain first
   - Proof of concept on low-risk domain
   - Come back to learning when more confident

