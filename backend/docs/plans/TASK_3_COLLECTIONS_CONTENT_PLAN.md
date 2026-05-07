<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Task 3: Collections & Content Completion Plan

**Status**: READY TO START
**Date**: February 22, 2026
**Endpoints**: 21 total (6 collections + 8 wizard + 7 reviews)

---

## Overview

Task 3 focuses on enhancing the Collections, Wizard, and Reviews modules with advanced features for a better user experience and staff management capabilities.

---

## Module Breakdown

### Collections Module (6 endpoints - MEDIUM Priority)

**Current Status**: Mostly implemented
- GET /collections - List with filtering ✅
- GET /collections/{id} - Get by ID ✅
- GET /collections/slug/{slug} - Get by slug ✅
- POST /collections - Create ✅
- PATCH /collections/{id} - Update ✅
- POST /collections/{id}/helpful - Record feedback ✅

**Enhancements Needed**:
1. **Advanced Filtering** - Add more filter options
   - By complexity level
   - By cost range
   - By topic/legal situation
   - By languages available
   - By fee_waiver_available status

2. **Search** - Full-text search
   - Search title, description, success outcomes
   - Return ranked results
   - Track search queries for analytics

3. **Related Resources** - Get related content
   - GET /collections/{id}/related - Show similar collections
   - Related by situation, complexity, or topic

4. **Analytics** - Track engagement
   - View counts (already tracked)
   - Click-through rates
   - Completion rates
   - Helpfulness distribution

**New Tests**:
- 15+ new tests for search, filtering, analytics

---

### Wizard Module (8 endpoints - MEDIUM Priority)

**Current Status**: Core functionality implemented
- GET/POST /wizard/start ✅
- GET/POST /wizard/{session}/answer ✅
- GET/POST /wizard/{session}/complete ✅
- GET/POST /wizard/{session}/help ✅

**Enhancements Needed**:
1. **Progress Tracking** - Better session management
   - GET /wizard/{session}/progress - Session status
   - Answer history and state validation
   - Session timeout handling
   - Session recovery from temporary loss

2. **Recommendation Engine** - Improve recommendations
   - Better ranking algorithm
   - Confidence scores for each recommendation
   - Batch recommendations (top 3 of each type)
   - Alternative recommendations if first not suitable

3. **User Guidance** - Better UX
   - More contextual help in wizard
   - Explanations for why questions are asked
   - Progress percentage accuracy
   - Estimated time remaining

4. **Session Management** - Production readiness
   - Session persistence and recovery
   - Session cleanup (expired sessions)
   - User session history
   - Anonymous vs authenticated session tracking

**New Tests**:
- 20+ new tests for state machine, recommendations, sessions

---

### Reviews Module (7 endpoints - LOW Priority)

**Current Status**: Well-structured audit system
- GET /cycles - List review cycles ✅
- GET /cycles/{id} - Get cycle details ✅
- POST /cycles - Create cycle ✅
- POST /cycles/{id}/start - Start review ✅
- POST /cycles/{id}/reviews - Add review ✅
- POST /cycles/{id}/complete - Complete cycle ✅
- GET /audit-log - Audit log ✅

**Enhancements Needed**:
1. **Reporting** - Better insights
   - GET /reviews/dashboard - Review metrics dashboard
   - Cycle completion rates
   - Review timing statistics
   - Reviewer performance metrics

2. **Audit Trail** - Better tracking
   - More detailed change logs
   - User action attribution
   - Timestamp accuracy
   - Compliance audit reports

3. **Filtering & Search**
   - Filter by date range
   - Filter by reviewer
   - Filter by event type
   - Search in audit logs

4. **Export** - Data extraction
   - Export audit logs to CSV
   - Export review metrics
   - Compliance reports for audits

**New Tests**:
- 10+ new tests for reporting, filtering, export

---

## Implementation Strategy

### Phase 1: Collections Enhancement (Task 3a - ~4 hours)
1. Add advanced filtering
2. Implement search functionality
3. Add related collections endpoint
4. Create comprehensive tests

### Phase 2: Wizard Enhancement (Task 3b - ~6 hours)
1. Improve state machine
2. Enhance recommendations
3. Better progress tracking
4. Session management improvements
5. Create comprehensive tests

### Phase 3: Reviews Enhancement (Task 3c - ~3 hours)
1. Add dashboard endpoint
2. Improve filtering
3. Export functionality
4. Better audit reporting
5. Create comprehensive tests

---

## Success Criteria

### Code Quality
- [ ] No new TODO comments
- [ ] All endpoints have proper error handling
- [ ] Consistent patterns across all modules
- [ ] Well-documented edge cases

### Testing
- [ ] 45+ new tests created
- [ ] All tests passing
- [ ] Coverage > 70% for new code
- [ ] Edge cases covered

### Features
- [ ] Advanced filtering working correctly
- [ ] Search returns accurate results
- [ ] Recommendations rank properly
- [ ] Analytics tracking functional
- [ ] Reports generated accurately

### Documentation
- [ ] Endpoint documentation complete
- [ ] Usage examples provided
- [ ] State machine documented
- [ ] Recommendation algorithm explained

---

## Implementation Tasks

### Collections Tasks
- [ ] Add complexity_level, cost_range, topic filters
- [ ] Implement full-text search in collections
- [ ] Add GET /collections/{id}/related endpoint
- [ ] Add analytics aggregation
- [ ] Create tests (15+)

### Wizard Tasks
- [ ] Add GET /wizard/{session}/progress endpoint
- [ ] Improve recommendation ranking
- [ ] Add confidence scores
- [ ] Implement session management
- [ ] Add session recovery logic
- [ ] Create tests (20+)

### Reviews Tasks
- [ ] Add GET /reviews/dashboard endpoint
- [ ] Add better filtering on cycles
- [ ] Implement audit log export
- [ ] Add metrics calculations
- [ ] Create tests (10+)

---

## Database Considerations

### New Columns/Indexes Needed
- collections: ensure indexes on (situation, complexity_level, is_featured)
- wizard_sessions: ensure indexes on (created_at, status)
- review_cycles: ensure indexes on (due_date, status)

### No new models needed - use existing structures

---

## API Response Format

All new endpoints follow pattern:
```json
{
  "data": [...],
  "total": 42,
  "limit": 50,
  "offset": 0,
  "pagination": {...}
}
```

---

## Performance Considerations

- [ ] Batch load related resources (joinedload, selectinload)
- [ ] Implement proper pagination
- [ ] Cache frequently accessed data
- [ ] Optimize search queries with indexes
- [ ] Limit result sets for performance

---

## Next Phase (Task 4)

After Task 3 completes, Task 4 will focus on:
- Reporting module (9 endpoints)
- Documents module (8 endpoints)
- Other improvements

---

## Timeline

- Collections: 3-4 hours
- Wizard: 5-6 hours
- Reviews: 2-3 hours
- Tests: Concurrent with development
- **Total Task 3**: ~12-14 hours

---

**Ready to start implementation**
