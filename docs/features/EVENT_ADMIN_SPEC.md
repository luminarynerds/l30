# Event Management Admin Interface Specification

## Overview
Build an admin interface for librarians to create, edit, and delete events through the UI.

## File Locations (EXACT PATHS)
- EventForm component: /opt/lsc-library/frontend/src/components/EventForm.tsx
- EventManagementPage: /opt/lsc-library/frontend/src/pages/EventManagementPage.tsx
- API functions: /opt/lsc-library/frontend/src/services/api.ts
- Backend API: /opt/lsc-library/backend/app/api/v1/events.py (already exists)

## Backend API Endpoints
- GET /api/v1/events - List events (EXISTS)
- POST /api/v1/events - Create event (EXISTS)
- PUT /api/v1/events/{id} - Update event (needs verification)
- DELETE /api/v1/events/{id} - Delete event (needs verification)

## Frontend API Functions to Add

In /opt/lsc-library/frontend/src/services/api.ts add three functions:
1. createEvent - POST to /events
2. updateEvent - PUT to /events/{id}
3. deleteEvent - DELETE to /events/{id}

## EventForm Component Requirements

Required fields from Event model:
- title (string, required, min 3 chars)
- description (text, optional)
- category (string, optional)
- audience (string, optional)
- location (string, optional)
- start_time (datetime, required, must be future)
- end_time (datetime, optional, must be after start_time)
- registration_required (boolean, default false)
- max_attendees (number, optional, null means unlimited)

Accessibility requirements:
- All fields must have labels
- Use proper ARIA attributes
- Form must be keyboard navigable
- Error messages must be clear
- Follow neurodivergent-first design

## EventManagementPage Requirements

Must include:
- Header: "Manage Events"
- "Create New Event" button (opens EventForm modal)
- Table with columns: Title, Date & Time, Location, Category, Status, Actions
- Filter: upcoming/past/all events
- Search by title
- Sort by date
- Pagination
- Edit button (opens EventForm with data)
- Delete button (shows confirmation)

Authentication:
- Check user is authenticated with staff/admin role
- Redirect to /login if not authenticated
- Show error if not authorized

## Routing
Add route: /admin/events -> EventManagementPage

## Navigation
Add link in admin section: "Manage Events" -> /admin/events

## Testing Checklist
1. Create event with all fields
2. Create event with only required fields
3. Edit existing event
4. Delete event with confirmation
5. Verify deleted event gone from public page
6. Verify new event shows on public page and calendar
7. Test form validation
8. Test authentication when logged out
9. Test authorization as regular user

## Build & Deploy
1. cd /opt/lsc-library/frontend
2. npm run build
3. cd /opt/lsc-library
4. docker compose restart frontend
5. Wait 30 seconds
6. Verify: docker compose ps frontend shows healthy

## Design Philosophy
- Neurodivergent/accessible first
- Transparent feedback
- Simple, not over-engineered
- Use existing design tokens (earth, sage, amber colors)
- Reuse existing modal, button, input patterns

## CRITICAL: Backend Endpoints Must Be Added FIRST

Step 1: Add PUT endpoint in events.py after create_event function
Step 2: Add DELETE endpoint in events.py after update_event function  
Step 3: Restart backend container
Step 4: Verify endpoints work before starting frontend

Backend file location: /opt/lsc-library/backend/app/api/v1/events.py

PUT endpoint signature: update_event(event_id, event_in, db)
DELETE endpoint signature: delete_event(event_id, db)

Both need: from sqlalchemy import select
Both need: from fastapi import HTTPException

ONLY proceed with frontend after backend is confirmed working.
