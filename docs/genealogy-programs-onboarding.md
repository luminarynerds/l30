# Getting Genealogy Programs on the Site

This runbook explains how to make genealogy training programs visible on the patron site.

## 1) Confirm feature access is enabled

The genealogy training page route is guarded by the `training_modules_enabled` organization feature flag.

- Frontend route: `/genealogy/training`
- Guard: `withFeature('training_modules_enabled', ...)`

If this flag is disabled for an organization, patrons will not see/use the training page.

## 2) Make sure genealogy courses exist in the database

The public genealogy page and training page pull from these API endpoints:

- `GET /api/v1/genealogy/courses`
- `GET /api/v1/genealogy/dashboard`

If no active courses exist, seed demo courses:

```bash
cd backend
python scripts/seed_genealogy_courses.py
```

This script inserts demo records only when no genealogy courses exist yet.

## 3) Add/edit programs as staff (optional)

Staff can manage offerings via API:

- Create course: `POST /api/v1/genealogy/courses`
- Update course: `PUT /api/v1/genealogy/courses/{course_id}`

Important fields for visibility:

- `is_active` must be `true`
- `title`, `description`, `difficulty_level`, `duration_minutes`

## 4) Verify on the site

Check these pages after seeding or creating courses:

- `/genealogy` (dashboard widgets + service cards)
- `/genealogy/training` (course list and enrollment)

Expected result: active courses appear in both the dashboard widgets and the training page list.

## 5) Troubleshooting checklist

- Feature flag off: `training_modules_enabled` disabled
- Empty list: no active `GenealogyTrainingCourse` rows
- Enrollment fails: user is not authenticated (`POST /api/v1/genealogy/enrollment` requires login)
- Route hidden: organization features not loaded or stale client state
