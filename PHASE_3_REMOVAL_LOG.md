# Phase 3: Endpoint Removal Log

## Week 1: Dead Code Removal (29 endpoints)

Started: 2026-02-17
Target: Complete removal of all 29 dead code endpoints

### Progress Tracker

Total dead code endpoints: 29
Completed: 3
In progress: 0
Remaining: 26

### Dead Code Endpoints to Remove


#### /opt/lsc/backend/app/api/v1/board/reports.py

- [ ] GET    /templates/{template_id}
- [ ] PUT    /templates/{template_id}
- [ ] DELETE /templates/{template_id}

#### /opt/lsc/backend/app/api/v1/book_clubs.py

- [ ] DELETE /holds/{hold_id}

#### /opt/lsc/backend/app/api/v1/circulation.py

- [ ] GET    /holds/{hold_id}
- [ ] POST   /holds/{hold_id}/mark-not-picked-up

#### /opt/lsc/backend/app/api/v1/import_routes.py

- [ ] GET    /templates/{job_type}

#### /opt/lsc/backend/app/api/v1/learning_quizzes.py

- [ ] POST   /lessons/{lesson_id}/quiz/attempt
- [ ] GET    /lessons/{lesson_id}/quiz/attempt
- [ ] GET    /lessons/{lesson_id}/quiz/attempts

#### /opt/lsc/backend/app/api/v1/overdrive.py

- [ ] POST   /holds/{hold_id}/suspend
- [ ] GET    /holds/{hold_id}/suspend

#### /opt/lsc/backend/app/api/v1/patron_boundaries.py

- [ ] GET    /staff/boundary-templates

#### /opt/lsc/backend/app/api/v1/patron_communication.py

- [ ] GET    /messages/templates
- [ ] GET    /note-templates
- [ ] POST   /note-templates

#### /opt/lsc/backend/app/api/v1/sms.py

- [x] GET    /admin/templates
- [x] GET    /admin/templates/{notification_type}
- [x] PUT    /admin/templates/{notification_type}

#### /opt/lsc/backend/app/api/v1/staff/outreach.py

- [ ] GET    /notification-templates/{template_id}
- [ ] PATCH  /notification-templates/{template_id}
- [ ] DELETE /notification-templates/{template_id}
- [ ] GET    /notification-templates/{template_id}/set-default
- [ ] POST   /notification-templates/{template_id}/set-default

#### /opt/lsc/backend/app/api/v1/strategic/templates.py

- [ ] GET    /templates/seed
- [ ] POST   /templates/seed

#### /opt/lsc/backend/app/api/v1/undo_operations.py

- [ ] POST   /hold/{hold_id}

#### /opt/lsc/backend/app/api/v1/workflows.py

- [ ] GET    /templates/available
- [ ] POST   /templates/{template_key}/instantiate


### Removals by File

(Will be updated as removals complete)

### Notes

- All endpoints verified as having zero frontend/internal usage
- All are marked with obvious dead code indicators (test_, debug_, deprecated)
- Risk level: VERY LOW
- Expected time: 6 hours total

