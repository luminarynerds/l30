# Volunteer Management System

The Volunteer Management System supports the full volunteer lifecycle so volunteers are valued, supported, and recognized throughout their service.

## Capabilities

- Volunteer application and onboarding
- Background check tracking
- Training assignment and completion records
- Shift scheduling and sign-up
- Hour logging and verification
- Recognition milestones (including 100-hour celebration)
- Skill matching to opportunities
- Availability preferences
- Communication tools
- Reference letter generation
- Volunteer appreciation tracking

## Core Workflow

1. **Application**: A patron applies through `/api/v1/volunteers/apply`.
2. **Review & onboarding**: Staff review applications and approve qualified volunteers.
3. **Compliance**: Staff initiate and track background checks and required trainings.
4. **Scheduling**: Volunteers set availability and sign up for shifts.
5. **Operations**: Volunteers log hours; staff verify and approve submitted logs.
6. **Growth & retention**: Staff monitor milestones, issue appreciation, and generate reference letters.

## Key Data Models

- `Volunteer`: canonical volunteer profile and lifecycle status.
- `VolunteerApplication` and `VolunteerReference`: onboarding pipeline.
- `BackgroundCheck`: compliance status and expiry tracking.
- `TrainingType` and `TrainingRecord`: role-based training requirements.
- `AvailabilityPreference`: volunteer day/time and travel preferences.
- `VolunteerShift` and `ShiftSignup`: scheduling and attendance.
- `GeneralVolunteerHourLog`: volunteer hour capture and verification.
- `VolunteerSkill`, `SkillOpportunity`, and `SkillMatch`: skill matching engine.
- `VolunteerMilestone` and `RecognitionAward`: milestones and awards.
- `VolunteerCommunication`: communications history and response tracking.
- `ReferenceLetter`: generated recommendation/reference letters.
- `AppreciationRecord`: formal appreciation tracking.

## API Surface (Representative)

- **Applications**
  - `POST /api/v1/volunteers/apply`
  - `POST /api/v1/volunteers/apply/submit/{application_id}`
  - `GET /api/v1/volunteers/applications` (staff)
  - `POST /api/v1/volunteers/applications/{app_id}/review` (staff)
- **Volunteer profile**
  - `GET /api/v1/volunteers/me`
- **Background checks**
  - `POST /api/v1/volunteers/background-checks/{volunteer_id}` (staff)
  - `GET /api/v1/volunteers/{volunteer_id}/background-check`
- **Training and scheduling**
  - Training assignment/completion endpoints under `/api/v1/volunteers/{volunteer_id}/training/*`
  - Shift creation/sign-up/completion endpoints under `/api/v1/volunteers/shifts/*`
- **Hours, milestones, skills, and recognition**
  - Hour logging/verification endpoints under `/api/v1/volunteers/{volunteer_id}/hours/*`
  - Skills and opportunity matching endpoints under `/api/v1/volunteers/{volunteer_id}/skills/*`
  - Milestone, communication, reference letter, and appreciation endpoints under `/api/v1/volunteers/*`

## Business Rules

- Volunteers progress through explicit lifecycle states: pending background, pending training, active, and non-active states.
- A volunteer can have one active background check record tracked for status and renewal.
- Training completion can drive volunteer status transitions to active participation.
- Hours are auditable: submitted entries remain distinct from staff-verified records.
- Milestone and appreciation records provide durable recognition history.
- Communication and reference records preserve context for volunteer support and career advancement.

## Operational Notes

- Staff should regularly review upcoming background check expirations and overdue training.
- Shift capacity and signup state should be monitored to avoid overbooking.
- Recognition workflows should be proactive, especially for key milestones like 100 hours.
- Reference letter generation should draw from verified hours and recorded achievements.

## Why This Matters

Volunteer management is not an afterthought. This module ensures volunteers receive structure, communication, and recognition—so contributors are valued, not forgotten.
