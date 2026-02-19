# Dead Code Endpoints - Quick Reference Table

## All 29 Endpoints by Removal Priority

| Priority | Endpoint | Method | File | Lines | Module | Tests | Removal Group |
|----------|----------|--------|------|-------|--------|-------|---------------|
| 🔴 P1 | `/holds/{hold_id}` | DELETE | book_clubs.py | 494 | book_clubs | 0 | Isolated #1 |
| 🔴 P1 | `/templates/{job_type}` | GET | import_routes.py | 316 | import_routes | 0 | Isolated #2 |
| 🔴 P1 | `/staff/boundary-templates` | GET | patron_boundaries.py | 340 | patron_boundaries | 0 | Isolated #3 |
| 🔴 P1 | `/hold/{hold_id}` | POST | undo_operations.py | 428 | undo_operations | 0 | Isolated #4 |
| 🟠 P2 | `/templates/seed` | GET | strategic/templates.py | 79 | templates | 0 | Group #5 (2 eps) |
| 🟠 P2 | `/templates/seed` | POST | strategic/templates.py | 79 | templates | 0 | Group #5 (2 eps) |
| 🟡 P3 | `/lessons/{lesson_id}/quiz/attempt` | POST | learning_quizzes.py | 307 | learning_quizzes | 0 | Group #9 (3 eps) |
| 🟡 P3 | `/lessons/{lesson_id}/quiz/attempt` | GET | learning_quizzes.py | 307 | learning_quizzes | 0 | Group #9 (3 eps) |
| 🟡 P3 | `/lessons/{lesson_id}/quiz/attempts` | GET | learning_quizzes.py | 307 | learning_quizzes | 0 | Group #9 (3 eps) |
| 🟡 P3 | `/templates/available` | GET | workflows.py | 363 | workflows | 0 | Group #6 (2 eps) |
| 🟡 P3 | `/templates/{template_key}/instantiate` | POST | workflows.py | 363 | workflows | 0 | Group #6 (2 eps) |
| 🟡 P3 | `/templates/{template_id}` | GET | board/reports.py | 423 | reports | 0 | Group #10 (3 eps) |
| 🟡 P3 | `/templates/{template_id}` | PUT | board/reports.py | 423 | reports | 0 | Group #10 (3 eps) |
| 🟡 P3 | `/templates/{template_id}` | DELETE | board/reports.py | 423 | reports | 0 | Group #10 (3 eps) |
| 🟡 P3 | `/holds/{hold_id}` | GET | circulation.py | 1235 | circulation | 0 | Group #8 (2 eps) |
| 🟡 P3 | `/holds/{hold_id}/mark-not-picked-up` | POST | circulation.py | 1235 | circulation | 0 | Group #8 (2 eps) |
| 🟡 P3 | `/holds/{hold_id}/suspend` | POST | overdrive.py | 1207 | overdrive | 0 | Group #7 (2 eps) |
| 🟡 P3 | `/holds/{hold_id}/suspend` | GET | overdrive.py | 1207 | overdrive | 0 | Group #7 (2 eps) |
| 🟠 P4 | `/messages/templates` | GET | patron_communication.py | 922 | patron_communication | 0 | Group #11 (3 eps) |
| 🟠 P4 | `/note-templates` | GET | patron_communication.py | 922 | patron_communication | 0 | Group #11 (3 eps) |
| 🟠 P4 | `/note-templates` | POST | patron_communication.py | 922 | patron_communication | 0 | Group #11 (3 eps) |
| 🟠 P4 | `/admin/templates` | GET | sms.py | 980 | sms | 0 | Group #12 (3 eps) |
| 🟠 P4 | `/admin/templates/{notification_type}` | GET | sms.py | 980 | sms | 0 | Group #12 (3 eps) |
| 🟠 P4 | `/admin/templates/{notification_type}` | PUT | sms.py | 980 | sms | 0 | Group #12 (3 eps) |
| 🔵 P5 | `/notification-templates/{template_id}` | GET | staff/outreach.py | 1222 | outreach | 0 | Group #13 (5 eps) |
| 🔵 P5 | `/notification-templates/{template_id}` | PATCH | staff/outreach.py | 1222 | outreach | 0 | Group #13 (5 eps) |
| 🔵 P5 | `/notification-templates/{template_id}` | DELETE | staff/outreach.py | 1222 | outreach | 0 | Group #13 (5 eps) |
| 🔵 P5 | `/notification-templates/{template_id}/set-default` | GET | staff/outreach.py | 1222 | outreach | 0 | Group #13 (5 eps) |
| 🔵 P5 | `/notification-templates/{template_id}/set-default` | POST | staff/outreach.py | 1222 | outreach | 0 | Group #13 (5 eps) |

---

## Removal Groups & Statistics

### Phase 1: Isolated Endpoints (4 total)
Start here - one endpoint per file, safest removal

```
Group #1: book_clubs.py
  ├─ DELETE /holds/{hold_id}

Group #2: import_routes.py
  ├─ GET /templates/{job_type}

Group #3: patron_boundaries.py
  ├─ GET /staff/boundary-templates

Group #4: undo_operations.py
  └─ POST /hold/{hold_id}
```

### Phase 2: Grouped Endpoints (25 total across 9 modules)
Remove module-by-module

```
Group #5: strategic/templates.py (79 lines - SMALLEST)
  ├─ GET /templates/seed
  └─ POST /templates/seed

Group #6: workflows.py (363 lines)
  ├─ GET /templates/available
  └─ POST /templates/{template_key}/instantiate

Group #7: overdrive.py (1207 lines)
  ├─ POST /holds/{hold_id}/suspend
  └─ GET /holds/{hold_id}/suspend

Group #8: circulation.py (1235 lines)
  ├─ GET /holds/{hold_id}
  └─ POST /holds/{hold_id}/mark-not-picked-up

Group #9: learning_quizzes.py (307 lines)
  ├─ POST /lessons/{lesson_id}/quiz/attempt
  ├─ GET /lessons/{lesson_id}/quiz/attempt
  └─ GET /lessons/{lesson_id}/quiz/attempts

Group #10: board/reports.py (423 lines)
  ├─ GET /templates/{template_id}
  ├─ PUT /templates/{template_id}
  └─ DELETE /templates/{template_id}

Group #11: patron_communication.py (922 lines)
  ├─ GET /messages/templates
  ├─ GET /note-templates
  └─ POST /note-templates

Group #12: sms.py (980 lines)
  ├─ GET /admin/templates
  ├─ GET /admin/templates/{notification_type}
  └─ PUT /admin/templates/{notification_type}

Group #13: staff/outreach.py (1222 lines - LARGEST)
  ├─ GET /notification-templates/{template_id}
  ├─ PATCH /notification-templates/{template_id}
  ├─ DELETE /notification-templates/{template_id}
  ├─ GET /notification-templates/{template_id}/set-default
  └─ POST /notification-templates/{template_id}/set-default
```

---

## File Impact Summary

| File | Lines | Size | Dead Endpoints | Endpoints/Lines % |
|------|-------|------|----------------|--------------------|
| strategic/templates.py | 79 | 2.6K | 2 | 2.5% |
| learning_quizzes.py | 307 | 10.0K | 3 | 1.0% |
| workflows.py | 363 | 11.4K | 2 | 0.5% |
| patron_boundaries.py | 340 | 11.1K | 1 | 0.3% |
| import_routes.py | 316 | 11.8K | 1 | 0.3% |
| board/reports.py | 423 | 14.7K | 3 | 0.7% |
| book_clubs.py | 494 | 14.8K | 1 | 0.2% |
| undo_operations.py | 428 | 12.3K | 1 | 0.2% |
| patron_communication.py | 922 | 29.5K | 3 | 0.3% |
| sms.py | 980 | 32.0K | 3 | 0.3% |
| overdrive.py | 1,207 | 41.4K | 2 | 0.2% |
| circulation.py | 1,235 | 41.1K | 2 | 0.2% |
| staff/outreach.py | 1,222 | 44.2K | 5 | 0.4% |
| **TOTAL** | **~7,532** | **~276K** | **29** | **0.4%** |

---

## Recommended Execution Order

1. **Phase 1 (Day 1)** - Remove 4 isolated endpoints
   - Takes ~30 minutes
   - Zero risk
   - Run tests after each

2. **Phase 2A (Day 2)** - Remove small modules
   - Groups #5 (2 eps, 79 lines)
   - Group #9 (3 eps, 307 lines)
   - Group #6 (2 eps, 363 lines)

3. **Phase 2B (Day 3)** - Remove medium modules
   - Group #10 (3 eps, 423 lines)
   - Group #8 (2 eps, 1235 lines)
   - Group #7 (2 eps, 1207 lines)

4. **Phase 2C (Day 4)** - Remove large modules
   - Group #11 (3 eps, 922 lines)
   - Group #12 (3 eps, 980 lines)
   - Group #13 (5 eps, 1222 lines) - **LAST**

---

## Legend

- 🔴 P1 = Phase 1 (Isolated) - **START HERE**
- 🟠 P2-P4 = Phase 2 (Small to Medium modules)
- 🔵 P5 = Phase 2 (Largest module) - **DO LAST**
- Tests = Number of test files referencing endpoint (all = 0)

