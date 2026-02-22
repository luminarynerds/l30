# Learning Domain - Endpoints to Remove (Phase 3.1)

**Analysis Date**: February 22, 2026  
**Status**: Ready for Removal  
**Risk Level**: VERY LOW (endpoints don't exist in code)  
**Verification**: ✅ No scheduler usage, no tests, no internal calls

---

## Endpoints to Remove (22 total)

### 1. Learning Paths Root (2)
```
GET    /api/v1/learning-paths
POST   /api/v1/learning-paths
```
**Reason**: Incomplete feature - not defined in source code

---

### 2. Learning Paths Courses (1)
```
POST   /api/v1/learning-paths/{path_id}/courses
```
**Reason**: Incomplete feature - not defined in source code

---

### 3. Certificates (3)
```
GET    /api/v1/learning/certificates
GET    /api/v1/learning/certificates/{cert_number}/verify
GET    /api/v1/learning/certificates/{course_id}/download
```
**Reason**: Incomplete certificate management feature

---

### 4. Course Certificates (2)
```
POST   /api/v1/learning/courses/{course_id}/certificate
GET    /api/v1/learning/courses/{course_id}/certificate
```
**Reason**: Incomplete course certificate endpoints

---

### 5. Gamification (5)
```
GET    /api/v1/learning/gamification/achievements
GET    /api/v1/learning/gamification/analytics
GET    /api/v1/learning/gamification/my-achievements
GET    /api/v1/learning/gamification/stats
GET    /api/v1/learning/gamification/weekly-activity
```
**Reason**: Incomplete gamification feature - not defined in source code

---

### 6. Lessons - Quiz Endpoints (9)
```
GET    /api/v1/learning/lessons/{lesson_id}
POST   /api/v1/learning/lessons/{lesson_id}/complete
GET    /api/v1/learning/lessons/{lesson_id}/complete
POST   /api/v1/learning/lessons/{lesson_id}/quiz/start
GET    /api/v1/learning/lessons/{lesson_id}/quiz/start
POST   /api/v1/learning/lessons/{lesson_id}/quiz/submit
GET    /api/v1/learning/lessons/{lesson_id}/quiz/submit
GET    /api/v1/learning-platform/checkpoints/{checkpoint_id}/submit
POST   /api/v1/learning-platform/checkpoints/{checkpoint_id}/submit
```
**Reason**: Incomplete quiz and lesson tracking endpoints

---

## Verification Summary

| Check | Result |
|-------|--------|
| **Frontend UI Usage** | ✓ None (backend-only by definition) |
| **Scheduler Job Usage** | ✓ None found in APScheduler code |
| **Test References** | ✓ None to these specific endpoints |
| **Migration Usage** | ✓ None found in alembic migrations |
| **Internal Service Calls** | ✓ None found in backend code |
| **Source Code Definition** | ❌ None - not implemented yet |

**Confidence Level**: HIGH ✓  
These endpoints are safe to remove - they don't exist in code and have zero usage.

---

## Endpoints Kept (72)

These endpoints ARE defined in source code and have implementations:
- All `/api/v1/learning/courses` endpoints (CRUD operations)
- All `/api/v1/learning/modules` endpoints (CRUD operations)
- All `/api/v1/learning/lessons` endpoints (core lesson endpoints)
- All `/api/v1/learning/external-resources` endpoints (external content)
- All `/api/v1/learning-paths/{path_id}` endpoints (learning path management)
- All `/api/v1/learning-platform/*` endpoints (platform features)

**Note**: These should be reviewed by learning domain owner for scheduler/integration usage.

---

## Implementation Notes

**Changes Required**:
1. These endpoints don't exist in backend code - no file deletions needed
2. Update OpenAPI schema to remove them
3. Update any API documentation/specs
4. Create this PR documenting the removal

**No Breaking Changes**: 
- No code will be deleted (endpoints don't exist)
- No migrations needed
- No data loss risk
- No impact on existing functionality

---

## Testing Notes

**What to Test**:
- Verify remaining learning endpoints still work correctly
- No regression in UI when these endpoints are absent
- Schema validation passes

**What NOT to Test**:
- These endpoints (they don't exist)
- Code deletions (there are none)

---

## Related Documents

- `LEARNING_DOMAIN_FINAL_ANALYSIS.md` - Full technical analysis
- `LEARNING_DOMAIN_REVIEW.md` - Decision framework
- `/frontend/reports/ui-backend-contract-diff.json` - Contract verification data
- `/frontend/reports/ui-api-coverage.json` - Coverage analysis data

---

## Timeline

- **Analysis**: February 22, 2026 ✓
- **Documentation**: February 22, 2026 ✓
- **PR Creation**: This PR
- **Review**: Awaiting approval
- **Merge**: Ready immediately (zero risk)
- **Next Domain**: Recommend board (144 endpoints) or staff (265 endpoints)

---

## Success Criteria

- [x] All 22 endpoints documented
- [x] No usage found in code
- [x] No scheduler/migration references
- [x] Verification complete
- [x] Risk assessment complete
- [ ] PR created and merged
- [ ] Next domain analysis started

