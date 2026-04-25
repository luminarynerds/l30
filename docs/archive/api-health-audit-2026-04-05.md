# L30 API Health Audit

**Date:** 2026-04-05
**Backend:** l30-backend container at 127.0.0.1:8804
**Method:** GET requests only (read-only, safe)
**Note:** Requests sent with `Host: localhost` header (required by host validation middleware)
**Note:** Path parameters replaced with dummy values (`{id}` -> `1`, `{isbn}` -> `9780131103627`, etc.)

## Summary

**Total GET routes:** 2136

| Status | Count | Meaning |
|--------|-------|---------|
| 000 | 1 | Connection Failed |
| 200 | 344 | OK (Working) |
| 400 | 5 | Bad Request |
| 401 | 1566 | Unauthorized (Needs Auth) |
| 404 | 111 | Not Found |
| 422 | 55 | Validation Error |
| 500 | 54 | Internal Server Error (BUG) |

## 500 Errors (Bugs -- Needs Investigation)

54 endpoints returned 500 Internal Server Error. These are bugs that need fixing.

| Route |
|-------|
| `/api/v1/bibframe-catalog/{work_id}/linked-data` |
| `/api/v1/book-clubs/{club_id}/kits` |
| `/api/v1/branches/transit/requests` |
| `/api/v1/branches/transit/requests/{request_id}` |
| `/api/v1/branches/transit/statistics` |
| `/api/v1/branches/{branch_id}` |
| `/api/v1/branches/{branch_id}/closures/{closure_id}/affected-patrons` |
| `/api/v1/branches/{branch_id}/closures/{closure_id}/staff-notifications` |
| `/api/v1/branches/{branch_id}/closures/{closure_id}/status` |
| `/api/v1/catalog/books` |
| `/api/v1/catalog/materials` |
| `/api/v1/comic-cataloging/issues` |
| `/api/v1/comic-cataloging/issues/{issue_id}` |
| `/api/v1/comic-cataloging/series` |
| `/api/v1/comic-cataloging/series/{series_id}` |
| `/api/v1/comic-cataloging/series/{series_id}/story-arcs` |
| `/api/v1/computers/sessions/{session_id}` |
| `/api/v1/faq-chatbot/trending` |
| `/api/v1/gutenberg/books/gutenberg/{gutenberg_id}` |
| `/api/v1/gutenberg/search` |
| `/api/v1/immigrant-services/esl-classes` |
| `/api/v1/immigrant-services/esl-classes/{class_id}` |
| `/api/v1/legal/clinics/{clinic_id}/register` |
| `/api/v1/legal/collections` |
| `/api/v1/legal/collections/{collection_id}` |
| `/api/v1/legal/collections/{collection_id}/related` |
| `/api/v1/legal/feedback` |
| `/api/v1/legal/forms/{form_id}/download` |
| `/api/v1/legal/guides/{guide_id}/helpful` |
| `/api/v1/legal/guides/{guide_id}/publish` |
| `/api/v1/legal/packets/{packet_id}` |
| `/api/v1/legal/providers` |
| `/api/v1/linked-data/schema-org/work/{work_id}` |
| `/api/v1/linked-data/works` |
| `/api/v1/linked-data/works/{work_id}` |
| `/api/v1/literacy/matches/{match_id}` |
| `/api/v1/literacy/tutors/{tutor_id}` |
| `/api/v1/parent-onboarding/connection-groups` |
| `/api/v1/parent-onboarding/connection-groups/{group_id}` |
| `/api/v1/publishers/collection-development/{publisher_id}` |
| `/api/v1/publishers/new-releases/{publisher_id}` |
| `/api/v1/signage/displays/{display_id}/current-content` |
| `/api/v1/strategic/goals/{goal_id}/attachments` |
| `/api/v1/strategic/plans/active` |
| `/api/v1/strategic/plans/active` |
| `/api/v1/strategic/plans/{plan_id}` |
| `/api/v1/strategic/plans/{plan_id}` |
| `/api/v1/strategic/plans/{plan_id}/goals` |
| `/api/v1/strategic/plans/{plan_id}/goals` |
| `/api/v1/strategic/plans/{plan_id}/milestones` |
| `/api/v1/strategic/plans/{plan_id}/milestones` |
| `/api/v1/work-relationships/work/{work_id}/all-formats` |
| `/api/v1/work-relationships/work/{work_id}/related` |
| `/api/v1/work-relationships/{relationship_id}` |

## Connection Failures

These endpoints caused curl to fail entirely (timeout or connection reset):

- `/api/v1/indie/trending`

## 404 Not Found Analysis

111 endpoints returned 404. Since these routes are registered in FastAPI but return 404,
this is expected when testing with dummy IDs (the resource with id=1 simply does not exist).
Routes that seem suspicious (no path parameter but still 404) are flagged below.

### Suspicious 404s (no path params -- should not 404)

| Route |
|-------|
| `/api/v1/beta-feedback/` |
| `/api/v1/beta-feedback/stats` |
| `/api/v1/beta-invites/` |
| `/api/v1/reading-goals` |

### Expected 404s (path params with dummy values): 107 routes

These 404s are expected -- the dummy ID/slug used for testing does not exist in the database.

<details><summary>Click to expand full list</summary>

| Route |
|-------|
| `/api/v1/ai-tools/{tool_id}` |
| `/api/v1/announcements/{announcement_id}` |
| `/api/v1/beta-invites/validate/{code}` |
| `/api/v1/board/committees/{committee_id}` |
| `/api/v1/board/committees/{committee_id}` |
| `/api/v1/board/committees/{committee_id}` |
| `/api/v1/board/committees/{committee_id}/documents` |
| `/api/v1/board/committees/{committee_id}/documents` |
| `/api/v1/board/committees/{committee_id}/documents` |
| `/api/v1/board/committees/{committee_id}/meetings` |
| `/api/v1/board/committees/{committee_id}/meetings` |
| `/api/v1/board/committees/{committee_id}/meetings` |
| `/api/v1/board/committees/{committee_id}/members` |
| `/api/v1/board/committees/{committee_id}/members` |
| `/api/v1/board/committees/{committee_id}/members` |
| `/api/v1/board/documents/{document_id}` |
| `/api/v1/board/documents/{document_id}` |
| `/api/v1/board/documents/{document_id}/versions` |
| `/api/v1/board/documents/{document_id}/versions` |
| `/api/v1/board/meetings/{meeting_id}` |
| `/api/v1/board/meetings/{meeting_id}` |
| `/api/v1/board/meetings/{meeting_id}/agenda/pdf` |
| `/api/v1/board/meetings/{meeting_id}/agenda/pdf` |
| `/api/v1/board/meetings/{meeting_id}/minutes` |
| `/api/v1/board/meetings/{meeting_id}/minutes` |
| `/api/v1/board/meetings/{meeting_id}/minutes/pdf` |
| `/api/v1/board/meetings/{meeting_id}/minutes/pdf` |
| `/api/v1/board/meetings/{meeting_id}/notice/pdf` |
| `/api/v1/board/meetings/{meeting_id}/notice/pdf` |
| `/api/v1/board/members/{member_id}` |
| `/api/v1/board/members/{member_id}` |
| `/api/v1/board/resolutions/{resolution_id}` |
| `/api/v1/board/resolutions/{resolution_id}` |
| `/api/v1/board/resolutions/{resolution_id}` |
| `/api/v1/catalog/barcode/{barcode}` |
| `/api/v1/community/staff/{staff_id}` |
| `/api/v1/computers/guest-passes/{pass_code}` |
| `/api/v1/computers/{computer_id}` |
| `/api/v1/consortiums/billing/{billing_id}` |
| `/api/v1/consortiums/billing/{billing_id}/export/csv` |
| `/api/v1/consortiums/billing/{billing_id}/export/pdf` |
| `/api/v1/consortiums/members/{member_id}` |
| `/api/v1/consortiums/members/{member_id}/reciprocal-settings` |
| `/api/v1/consortiums/patron-links/{link_id}` |
| `/api/v1/consortiums/{consortium_id}` |
| `/api/v1/consortiums/{consortium_id}/settings` |
| `/api/v1/feedbooks/books/{book_id}` |
| `/api/v1/gutenberg/books/{book_id}` |
| `/api/v1/immigrant-services/citizenship-resources/{resource_id}` |
| `/api/v1/immigrant-services/partner-organizations/{org_id}` |
| `/api/v1/immigrant-services/translation-services/{service_id}` |
| `/api/v1/indie/editorial/{feature_id}` |
| `/api/v1/indie/lists/{share_token}` |
| `/api/v1/indie/public/author/{slug}` |
| `/api/v1/indie/public/author/{slug}` |
| `/api/v1/indie/public/author/{slug}/books` |
| `/api/v1/indie/public/author/{slug}/books` |
| `/api/v1/indie/public/book/{slug}` |
| `/api/v1/indie/public/book/{slug}` |
| `/api/v1/indie/public/book/{slug}/recommendations` |
| `/api/v1/indie/public/book/{slug}/recommendations` |
| `/api/v1/indie/public/book/{slug}/reviews` |
| `/api/v1/indie/public/collection/{slug}` |
| `/api/v1/indie/public/collection/{slug}` |
| `/api/v1/learning-paths/{path_id}` |
| `/api/v1/learning/certificates/{cert_number}/verify` |
| `/api/v1/learning/courses/{course_id}` |
| `/api/v1/learning/courses/{course_id}/prerequisites` |
| `/api/v1/learning/courses/{course_id}/reviews` |
| `/api/v1/learning/external-resources/{resource_id}` |
| `/api/v1/legal/clinics/registrations/{registration_id}` |
| `/api/v1/legal/clinics/{clinic_id}` |
| `/api/v1/legal/collections/slug/{slug}` |
| `/api/v1/legal/courts/{court_id}` |
| `/api/v1/legal/forms/{form_id}` |
| `/api/v1/legal/glossary/{slug}` |
| `/api/v1/legal/guides/slug/{slug}` |
| `/api/v1/legal/guides/{guide_id}` |
| `/api/v1/legal/know-your-rights/{slug}` |
| `/api/v1/legal/packets/slug/{slug}` |
| `/api/v1/legal/providers/{provider_id}` |
| `/api/v1/legal/topics/slug/{slug}` |
| `/api/v1/legal/topics/{topic_id}` |
| `/api/v1/legal/wizard/{session_token}/progress` |
| `/api/v1/library-agents/name/{agent_name}` |
| `/api/v1/librivox/audiobooks/{book_id}` |
| `/api/v1/linked-data/contributors/{contributor_id}` |
| `/api/v1/linked-data/instances/{instance_id}` |
| `/api/v1/linked-data/items/{item_id}` |
| `/api/v1/linked-data/schema-org/instance/{instance_id}` |
| `/api/v1/linked-data/subjects/{subject_id}` |
| `/api/v1/manybooks/books/{book_id}` |
| `/api/v1/open-library/books/{book_id}` |
| `/api/v1/patron-requests/stats/{library_directory_id}` |
| `/api/v1/reading-goals/{year}/progress` |
| `/api/v1/reading/certificates/{certificate_code}` |
| `/api/v1/reading/verify/{code}` |
| `/api/v1/rooms/{room_id}` |
| `/api/v1/rubrics/{rubric_id}` |
| `/api/v1/school-partnerships/bulk-checkout/{checkout_id}/program-recommendations` |
| `/api/v1/series/reading-order/{series_title}` |
| `/api/v1/staff/picks/public/{list_id}` |
| `/api/v1/standard-ebooks/books/{book_id}` |
| `/api/v1/strategic/templates/{template_id}` |
| `/api/v1/strategic/templates/{template_id}` |
| `/api/v1/walk-in/queue-display/{room_id}` |
| `/api/v1/work-relationships/discovery/{series_name}` |

</details>

## 400 Bad Request

These endpoints returned 400 due to invalid/missing required parameters:

- `/api/v1/auth/oauth/{provider}/login`
- `/api/v1/cipa/policy/check`
- `/api/v1/linked-data/authority-links/lookup/{source}/{authority_id}`
- `/api/v1/perfectionism-antidotes/antidotes/{antidote_type}`
- `/api/v1/reading-lists/share/{token}`

## 422 Validation Errors

55 endpoints returned 422 (missing required query parameters).
This is expected behavior -- these endpoints require specific query params we did not provide.

| Route |
|-------|
| `/api/v1/advocacy/reps` |
| `/api/v1/auth/oauth/{provider}/callback` |
| `/api/v1/board/documents/{document_id}/versions/{version_number}` |
| `/api/v1/board/documents/{document_id}/versions/{version_number}` |
| `/api/v1/book-clubs/popular-picks` |
| `/api/v1/branches/systems/{system_id}/comparison` |
| `/api/v1/branches/systems/{system_id}/statistics` |
| `/api/v1/branches/{branch_id}/statistics` |
| `/api/v1/catalog/suggest` |
| `/api/v1/computers/availability` |
| `/api/v1/computers/available` |
| `/api/v1/computers/{computer_id}/availability` |
| `/api/v1/consortiums/billing/create-invoice` |
| `/api/v1/consortiums/members/{member_id}/can-borrow` |
| `/api/v1/consortiums/patron-links` |
| `/api/v1/consortiums/white-label/by-domain` |
| `/api/v1/free-ebooks/search` |
| `/api/v1/legal/bankruptcy/search` |
| `/api/v1/library-agents/knowledge/search` |
| `/api/v1/literacy/learners` |
| `/api/v1/literacy/reports/impact` |
| `/api/v1/literacy/tutors/search` |
| `/api/v1/makerspace/resources/{resource_id}/availability` |
| `/api/v1/makerspace/resources/{resource_id}/dynamic-availability` |
| `/api/v1/marketing/preferences` |
| `/api/v1/marketing/unsubscribe` |
| `/api/v1/meta-tags` |
| `/api/v1/meta-tags/preview` |
| `/api/v1/patron-requests/libraries/search` |
| `/api/v1/patrons/me/onboarding-status` |
| `/api/v1/publishers/magazines` |
| `/api/v1/publishers/series` |
| `/api/v1/reading-lists/public/search/creators` |
| `/api/v1/rooms/availability/multi` |
| `/api/v1/rooms/bookings` |
| `/api/v1/rooms/{room_id}/availability` |
| `/api/v1/rooms/{room_id}/availability` |
| `/api/v1/rooms/{room_id}/availability/range` |
| `/api/v1/rooms/{room_id}/availability/week` |
| `/api/v1/search` |
| `/api/v1/search/autocomplete` |
| `/api/v1/search/cross-collection` |
| `/api/v1/search/hybrid` |
| `/api/v1/search/pg` |
| `/api/v1/search/pg/suggestions` |
| `/api/v1/search/semantic` |
| `/api/v1/search/semantic/suggestions` |
| `/api/v1/search/similar-authors` |
| `/api/v1/search/unified` |
| `/api/v1/search/unified/quick` |
| `/api/v1/sharing/stats/{resource_type}/{resource_id}` |
| `/api/v1/sparql/query` |
| `/api/v1/tech-booking/availability` |
| `/api/v1/tech-booking/history` |
| `/api/v1/tech-booking/impact-summary` |

## Duplicate Route Registrations

89 routes are registered multiple times (likely conflicting router includes):

| Route | Times Registered |
|-------|-----------------|
| `/api/v1/board/action-items` | 2 |
| `/api/v1/board/action-items/{action_item_id}` | 2 |
| `/api/v1/board/action-items/{action_item_id}/status` | 2 |
| `/api/v1/board/committees` | 3 |
| `/api/v1/board/committees/{committee_id}` | 3 |
| `/api/v1/board/committees/{committee_id}/documents` | 3 |
| `/api/v1/board/committees/{committee_id}/meetings` | 3 |
| `/api/v1/board/committees/{committee_id}/members` | 3 |
| `/api/v1/board/documents` | 2 |
| `/api/v1/board/documents/{document_id}` | 2 |
| `/api/v1/board/documents/{document_id}/versions` | 2 |
| `/api/v1/board/documents/{document_id}/versions/{version_number}` | 2 |
| `/api/v1/board/meetings` | 2 |
| `/api/v1/board/meetings/search` | 2 |
| `/api/v1/board/meetings/{meeting_id}` | 2 |
| `/api/v1/board/meetings/{meeting_id}/action-items` | 2 |
| `/api/v1/board/meetings/{meeting_id}/agenda` | 2 |
| `/api/v1/board/meetings/{meeting_id}/agenda/pdf` | 2 |
| `/api/v1/board/meetings/{meeting_id}/attendance` | 2 |
| `/api/v1/board/meetings/{meeting_id}/brief` | 2 |
| `/api/v1/board/meetings/{meeting_id}/checklist` | 2 |
| `/api/v1/board/meetings/{meeting_id}/minutes` | 2 |
| `/api/v1/board/meetings/{meeting_id}/minutes/pdf` | 2 |
| `/api/v1/board/meetings/{meeting_id}/motions` | 3 |
| `/api/v1/board/meetings/{meeting_id}/notice/compliance` | 2 |
| `/api/v1/board/meetings/{meeting_id}/notice/pdf` | 2 |
| `/api/v1/board/meetings/{meeting_id}/packet/pdf` | 2 |
| `/api/v1/board/meetings/{meeting_id}/quorum` | 2 |
| `/api/v1/board/members` | 2 |
| `/api/v1/board/members/{member_id}` | 2 |
| `/api/v1/board/notices/compliance-report` | 2 |
| `/api/v1/board/reports` | 2 |
| `/api/v1/board/reports/quick/monthly-report` | 2 |
| `/api/v1/board/reports/schedules` | 2 |
| `/api/v1/board/reports/schedules/{schedule_id}` | 2 |
| `/api/v1/board/reports/templates` | 2 |
| `/api/v1/board/reports/{report_id}` | 2 |
| `/api/v1/board/reports/{report_id}/pdf` | 2 |
| `/api/v1/board/reports/{report_id}/powerpoint` | 2 |
| `/api/v1/board/reports/{report_id}/stats` | 2 |
| `/api/v1/board/resolutions` | 3 |
| `/api/v1/board/resolutions/{resolution_id}` | 3 |
| `/api/v1/board/votes` | 2 |
| `/api/v1/board/votes/{vote_id}/pdf` | 2 |
| `/api/v1/book-clubs/{club_id}` | 2 |
| `/api/v1/health` | 2 |
| `/api/v1/indie/authors/me` | 2 |
| `/api/v1/indie/authors/me/dashboard` | 2 |
| `/api/v1/indie/authors/{author_id}` | 2 |
| `/api/v1/indie/ebooks/mine` | 2 |
| `/api/v1/indie/public/author/{slug}` | 2 |
| `/api/v1/indie/public/author/{slug}/books` | 2 |
| `/api/v1/indie/public/book/{slug}` | 2 |
| `/api/v1/indie/public/book/{slug}/recommendations` | 2 |
| `/api/v1/indie/public/collection/{slug}` | 2 |
| `/api/v1/indie/public/collections` | 2 |
| `/api/v1/indie/public/discover` | 2 |
| `/api/v1/indie/public/embed/author/{author_id}` | 2 |
| `/api/v1/indie/public/embed/book/{book_id}` | 2 |
| `/api/v1/indie/public/feed` | 2 |
| `/api/v1/indie/public/feed.atom` | 2 |
| `/api/v1/indie/public/feed.rss` | 2 |
| `/api/v1/indie/public/genre/{genre}` | 2 |
| `/api/v1/indie/public/genres` | 2 |
| `/api/v1/indie/public/sitemap.xml` | 2 |
| `/api/v1/indie/reading-lists/{list_id}` | 2 |
| `/api/v1/indie/trending` | 2 |
| `/api/v1/notifications/preferences` | 2 |
| `/api/v1/rooms` | 2 |
| `/api/v1/rooms/{room_id}/availability` | 2 |
| `/api/v1/staff/patrons` | 2 |
| `/api/v1/staff/patrons/statistics` | 2 |
| `/api/v1/staff/patrons/{patron_id}` | 2 |
| `/api/v1/strategic/analytics` | 2 |
| `/api/v1/strategic/dashboard` | 2 |
| `/api/v1/strategic/goals/{goal_id}` | 2 |
| `/api/v1/strategic/goals/{goal_id}/progress` | 2 |
| `/api/v1/strategic/import` | 2 |
| `/api/v1/strategic/our-story` | 2 |
| `/api/v1/strategic/plans` | 2 |
| `/api/v1/strategic/plans/active` | 2 |
| `/api/v1/strategic/plans/{plan_id}` | 2 |
| `/api/v1/strategic/plans/{plan_id}/board-report` | 2 |
| `/api/v1/strategic/plans/{plan_id}/export` | 2 |
| `/api/v1/strategic/plans/{plan_id}/goals` | 2 |
| `/api/v1/strategic/plans/{plan_id}/milestones` | 2 |
| `/api/v1/strategic/staff/my-goals` | 2 |
| `/api/v1/strategic/templates` | 2 |
| `/api/v1/strategic/templates/{template_id}` | 2 |

## Coverage by API Area

| Area | Total | 200 | 401 | 404 | 422 | 500 | Other |
|------|-------|-----|-----|-----|-----|-----|-------|
|  | 9 | 5 | 2 | 2 | 0 | 0 | 0 |
| access | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| accessibility | 2 | 1 | 1 | 0 | 0 | 0 | 0 |
| account | 6 | 0 | 6 | 0 | 0 | 0 | 0 |
| achievements | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| action-items | 6 | 0 | 6 | 0 | 0 | 0 | 0 |
| ada | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| address-suggestions | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| admin | 35 | 0 | 35 | 0 | 0 | 0 | 0 |
| advanced-search | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| aed-locations | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| agreements | 6 | 0 | 6 | 0 | 0 | 0 | 0 |
| ai | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| ai-status | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| alerts | 13 | 0 | 13 | 0 | 0 | 0 | 0 |
| all | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| amenities | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| analytics | 29 | 0 | 29 | 0 | 0 | 0 | 0 |
| annual-plans | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| antidotes | 2 | 1 | 0 | 0 | 0 | 0 | 1 |
| application | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| applications | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| archives | 3 | 2 | 1 | 0 | 0 | 0 | 0 |
| articles | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| assess | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| assessments | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| attachments | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| attendance | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| audiences | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| audiobooks | 2 | 0 | 1 | 1 | 0 | 0 | 0 |
| audit | 9 | 0 | 9 | 0 | 0 | 0 | 0 |
| audit-logs | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| audit-trail | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| audits | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| author | 8 | 0 | 8 | 0 | 0 | 0 | 0 |
| author-analytics | 6 | 0 | 6 | 0 | 0 | 0 | 0 |
| author-lists | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| authority-links | 2 | 1 | 0 | 0 | 0 | 0 | 1 |
| authors | 11 | 2 | 9 | 0 | 0 | 0 | 0 |
| auto-convert | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| auto-save | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| autocomplete | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| availability | 5 | 0 | 2 | 0 | 3 | 0 | 0 |
| available | 2 | 1 | 0 | 0 | 1 | 0 | 0 |
| available-next-books | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| badges | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| balance | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| bankruptcy | 3 | 2 | 0 | 0 | 1 | 0 | 0 |
| barcode | 2 | 0 | 1 | 1 | 0 | 0 | 0 |
| batch-checkin | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| batch-checkout | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| batch-sessions | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| batch-suggestions | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| billing | 6 | 0 | 2 | 3 | 1 | 0 | 0 |
| board | 6 | 0 | 6 | 0 | 0 | 0 | 0 |
| bookings | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| bookmarks | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| books | 11 | 1 | 3 | 5 | 0 | 2 | 0 |
| branch-content | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| branches | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| bright-spots | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| broken | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| browse | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| budgets | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| bulk-activate | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| bulk-checkout | 1 | 0 | 0 | 1 | 0 | 0 | 0 |
| bulk-checkouts | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| bulk-deactivate | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| bulk-delete | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| bulk-lock | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| bulk-unlock | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| bulk-update | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| by-genre | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| bypass | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| cache | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| calendar | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| callout | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| campaigns | 7 | 0 | 7 | 0 | 0 | 0 | 0 |
| candidates | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| care-assignments | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| caregiver-communications | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| caregiver-contacts | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| cascades | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| catalog | 8 | 3 | 5 | 0 | 0 | 0 | 0 |
| catalog-item | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| categories | 2 | 2 | 0 | 0 | 0 | 0 | 0 |
| certificates | 7 | 0 | 5 | 2 | 0 | 0 | 0 |
| certifications | 4 | 2 | 2 | 0 | 0 | 0 | 0 |
| change-password | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| charges-by-type | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| chat-sessions | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| check | 6 | 1 | 5 | 0 | 0 | 0 | 0 |
| check-access | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| check-catalog | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| check-duplicate | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| check-in-results | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| checkin | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| checkouts | 8 | 0 | 8 | 0 | 0 | 0 | 0 |
| child | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| childcare | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| children | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| cipa | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| circulation | 10 | 0 | 10 | 0 | 0 | 0 | 0 |
| citizenship-resources | 2 | 1 | 0 | 1 | 0 | 0 | 0 |
| claims-returned | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| classes | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| cleanup | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| clinics | 5 | 2 | 0 | 2 | 0 | 1 | 0 |
| closures | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| coaching-sessions | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| cohorts | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| collectible-cards | 3 | 1 | 2 | 0 | 0 | 0 | 0 |
| collection | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| collection-alerts | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| collection-development | 1 | 0 | 0 | 0 | 0 | 1 | 0 |
| collection-intelligence | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| collections | 6 | 1 | 1 | 1 | 0 | 3 | 0 |
| command-search | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| comments | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| committees | 18 | 3 | 3 | 12 | 0 | 0 | 0 |
| community | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| community-hubs | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| community-liaison-contacts | 2 | 2 | 0 | 0 | 0 | 0 | 0 |
| community-pulse | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| completion | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| compliance | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| computer | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| computers | 2 | 1 | 1 | 0 | 0 | 0 | 0 |
| config | 9 | 1 | 8 | 0 | 0 | 0 | 0 |
| conflicts | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| connection-groups | 2 | 0 | 0 | 0 | 0 | 2 | 0 |
| consent-records | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| consortium | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| consultation-slots | 2 | 1 | 1 | 0 | 0 | 0 | 0 |
| contacts | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| content | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| content-flags | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| contributors | 1 | 0 | 0 | 1 | 0 | 0 | 0 |
| conversation-circles | 2 | 2 | 0 | 0 | 0 | 0 | 0 |
| cookie | 2 | 2 | 0 | 0 | 0 | 0 | 0 |
| copies | 6 | 0 | 6 | 0 | 0 | 0 | 0 |
| coppa | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| corrections | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| courses | 11 | 3 | 5 | 3 | 0 | 0 | 0 |
| courts | 2 | 1 | 0 | 1 | 0 | 0 | 0 |
| covers | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| craft-supplies | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| crafts | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| cross-collection | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| cultural-programs | 2 | 2 | 0 | 0 | 0 | 0 | 0 |
| daily-wins | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| dashboard | 45 | 3 | 42 | 0 | 0 | 0 | 0 |
| data-sharing | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| deadlines | 3 | 2 | 1 | 0 | 0 | 0 | 0 |
| decision-trees | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| decline-templates | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| deeplink | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| degradation-info | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| degraded | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| deletion-verification | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| deliveries | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| deposits | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| detailed | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| development | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| digest-config | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| digital-access | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| directory | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| disclaimer | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| disclosure-log | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| discovery | 3 | 2 | 0 | 1 | 0 | 0 | 0 |
| discovery-feed | 2 | 2 | 0 | 0 | 0 | 0 | 0 |
| displays | 3 | 0 | 2 | 0 | 0 | 1 | 0 |
| dmca | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| dnd | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| documents | 12 | 2 | 4 | 4 | 2 | 0 | 0 |
| downloads | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| drift | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| duplicates | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| ebook | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| ebook-access-cards | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| ebook-curation | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| ebooks | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| editorial | 3 | 1 | 1 | 1 | 0 | 0 | 0 |
| effective | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| embeddings | 3 | 1 | 2 | 0 | 0 | 0 | 0 |
| emergency | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| emergency-messages | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| end-of-year-joy-review | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| endpoint-stats | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| endpoints | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| enrollment | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| enrollments | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| entrance-display | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| entries | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| equipment | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| ernie | 2 | 2 | 0 | 0 | 0 | 0 | 0 |
| error-recovery | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| esl-classes | 2 | 0 | 0 | 0 | 0 | 2 | 0 |
| evaluations | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| event | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| event-promotions | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| events | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| examples | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| exceptions | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| expertise | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| explanations | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| export | 8 | 0 | 8 | 0 | 0 | 0 | 0 |
| expungement | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| external-resources | 6 | 1 | 4 | 1 | 0 | 0 | 0 |
| external-search | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| family-challenges | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| faqs | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| fatigue | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| favorite-moment-anniversaries | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| favorites | 4 | 1 | 3 | 0 | 0 | 0 | 0 |
| featured | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| fee-waiver | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| feedback | 3 | 0 | 2 | 0 | 0 | 1 | 0 |
| file | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| financial-summary | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| fines | 9 | 0 | 9 | 0 | 0 | 0 | 0 |
| first-aid-kit-locations | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| flags | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| focus-time | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| followed-authors | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| follows | 3 | 1 | 2 | 0 | 0 | 0 | 0 |
| forgot-password | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| forms | 4 | 2 | 0 | 1 | 0 | 1 | 0 |
| found | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| funds | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| gamification | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| generate | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| generations | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| glossary | 2 | 1 | 0 | 1 | 0 | 0 | 0 |
| goals | 6 | 1 | 4 | 0 | 0 | 1 | 0 |
| gradual-return | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| grants | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| guest-passes | 1 | 0 | 0 | 1 | 0 | 0 | 0 |
| guides | 6 | 2 | 0 | 2 | 0 | 2 | 0 |
| health-metrics | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| health-summary | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| help-options | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| hidden-gems | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| history | 7 | 0 | 6 | 0 | 1 | 0 | 0 |
| holds | 9 | 0 | 9 | 0 | 0 | 0 | 0 |
| home-visits | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| hybrid | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| imls-survey | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| impact-reports | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| impact-stories | 2 | 2 | 0 | 0 | 0 | 0 | 0 |
| impact-summary | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| import | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| incident-patterns | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| incident-reports | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| incidents | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| indie-ebook | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| ingestion-status | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| inquiries | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| insights | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| inspections | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| instances | 2 | 1 | 0 | 1 | 0 | 0 | 0 |
| institutional-cards | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| insurance | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| interests | 3 | 1 | 2 | 0 | 0 | 0 | 0 |
| inventory | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| inventory-summary | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| invoices | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| is-open | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| isbn | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| isbn-lookup | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| isbn-validate | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| issues | 6 | 3 | 1 | 0 | 0 | 2 | 0 |
| item | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| item-copy | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| item-requests | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| items | 4 | 3 | 0 | 1 | 0 | 0 | 0 |
| jobs | 6 | 0 | 6 | 0 | 0 | 0 | 0 |
| join | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| journeys | 6 | 0 | 6 | 0 | 0 | 0 | 0 |
| kits | 3 | 3 | 0 | 0 | 0 | 0 | 0 |
| know-your-rights | 2 | 1 | 0 | 1 | 0 | 0 | 0 |
| knowledge | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| leaderboard | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| leaderboards | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| learners | 4 | 3 | 0 | 0 | 1 | 0 | 0 |
| lending | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| lessons | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| letter-templates | 2 | 2 | 0 | 0 | 0 | 0 | 0 |
| librarian | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| libraries | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| library-numbers | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| limits | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| listings | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| lists | 1 | 0 | 0 | 1 | 0 | 0 | 0 |
| live | 3 | 1 | 2 | 0 | 0 | 0 | 0 |
| local | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| locations | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| log-entries | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| log-entries-with-achievements | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| log-reading | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| login | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| logout | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| logs | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| lookup | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| loss-classifications | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| lost-by-category | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| lost-by-location | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| lost-damaged | 33 | 0 | 33 | 0 | 0 | 0 | 0 |
| magazines | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| maintenance | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| makerspace | 16 | 0 | 16 | 0 | 0 | 0 | 0 |
| manager | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| mark | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| mark-lost | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| marketing-reminders | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| matches | 2 | 0 | 1 | 0 | 0 | 1 | 0 |
| materials | 1 | 0 | 0 | 0 | 0 | 1 | 0 |
| me | 9 | 0 | 8 | 0 | 1 | 0 | 0 |
| medical-emergency | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| medical-training | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| meetings | 35 | 6 | 19 | 10 | 0 | 0 | 0 |
| members | 8 | 3 | 0 | 4 | 1 | 0 | 0 |
| mending | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| mending-assign | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| mending-priority | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| message-board | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| metadata | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| milestones | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| mine | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| minutes | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| moderation | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| monitoring | 11 | 0 | 11 | 0 | 0 | 0 | 0 |
| monthly-plans | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| monthly-trend | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| multilingual-resources | 2 | 2 | 0 | 0 | 0 | 0 | 0 |
| my | 9 | 0 | 9 | 0 | 0 | 0 | 0 |
| my-batch-sessions | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| my-bookmarks | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| my-boundaries | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| my-card | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| my-courses | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| my-enrollments | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| my-jobs | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| my-programs | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| my-recent-courses | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| my-registrations | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| my-releases | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| my-stats | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| name | 1 | 0 | 0 | 1 | 0 | 0 | 0 |
| new-releases | 1 | 0 | 0 | 0 | 0 | 1 | 0 |
| newsletter | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| notices | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| notifications | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| oauth | 2 | 0 | 0 | 0 | 1 | 0 | 1 |
| objectives | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| offline-mode | 2 | 1 | 1 | 0 | 0 | 0 | 0 |
| ollama | 7 | 0 | 7 | 0 | 0 | 0 | 0 |
| onboarding | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| onboarding-checklists | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| operations-audit | 6 | 0 | 6 | 0 | 0 | 0 | 0 |
| order-responses | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| order-templates | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| our-story | 2 | 2 | 0 | 0 | 0 | 0 | 0 |
| outcomes | 2 | 2 | 0 | 0 | 0 | 0 | 0 |
| outreach | 15 | 0 | 15 | 0 | 0 | 0 | 0 |
| overdue | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| overrides | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| overview | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| packets | 3 | 1 | 0 | 1 | 0 | 1 | 0 |
| panic-alerts | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| paper-backups | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| paper-submissions | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| partner-organizations | 2 | 1 | 0 | 1 | 0 | 0 | 0 |
| partners | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| partnership-tiers | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| patron | 5 | 1 | 4 | 0 | 0 | 0 | 0 |
| patron-boundaries | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| patron-context | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| patron-groups | 8 | 0 | 8 | 0 | 0 | 0 | 0 |
| patron-links | 2 | 0 | 0 | 1 | 1 | 0 | 0 |
| patron-on-way | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| patron-opt-out | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| patron-risk | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| patron-type | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| patrons | 36 | 0 | 36 | 0 | 0 | 0 | 0 |
| patterns | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| payments | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| payroll | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| pci | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| peers | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| pending | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| pending-requests | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| pg | 3 | 1 | 0 | 0 | 2 | 0 | 0 |
| picks | 4 | 1 | 2 | 1 | 0 | 0 | 0 |
| plans | 16 | 2 | 6 | 0 | 0 | 8 | 0 |
| pod | 7 | 1 | 6 | 0 | 0 | 0 | 0 |
| policies | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| policy | 2 | 1 | 0 | 0 | 0 | 0 | 1 |
| popular | 3 | 3 | 0 | 0 | 0 | 0 | 0 |
| popular-items | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| popular-picks | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| popularity | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| positivity | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| pre-vacation-triage | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| preferences | 10 | 0 | 9 | 0 | 1 | 0 | 0 |
| prefixes | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| preorders | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| preview | 2 | 0 | 1 | 0 | 1 | 0 | 0 |
| print-notices | 18 | 0 | 18 | 0 | 0 | 0 | 0 |
| printers | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| priorities | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| prizes | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| procurement | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| profile | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| profiles | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| program | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| programs | 5 | 2 | 3 | 0 | 0 | 0 | 0 |
| progress | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| projects | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| providers | 2 | 0 | 0 | 1 | 0 | 1 | 0 |
| proxy-configs | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| public | 43 | 31 | 0 | 11 | 1 | 0 | 0 |
| purchase-orders | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| qa | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| query | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| queue | 6 | 1 | 5 | 0 | 0 | 0 | 0 |
| queue-display | 1 | 0 | 0 | 1 | 0 | 0 | 0 |
| quick-links | 3 | 2 | 1 | 0 | 0 | 0 | 0 |
| quiet-hours | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| quota | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| read-alikes | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| readers | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| reading-history | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| reading-lists | 5 | 1 | 4 | 0 | 0 | 0 | 0 |
| reading-order | 1 | 0 | 0 | 1 | 0 | 0 | 0 |
| reading-order-events | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| ready | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| recent-recoveries | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| recognition | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| recognitions | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| recommendations | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| recovery-projects | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| reference | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| regions | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| registrations | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| regulations | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| release-station | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| reliability | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| reminders | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| repair-complete | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| repeat-attendees | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| report | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| reporting | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| reports | 71 | 1 | 69 | 0 | 1 | 0 | 0 |
| reps | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| requests | 10 | 0 | 10 | 0 | 0 | 0 | 0 |
| requirements | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| research | 19 | 1 | 18 | 0 | 0 | 0 | 0 |
| reservations | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| resolutions | 6 | 3 | 0 | 3 | 0 | 0 | 0 |
| resolve | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| resource-guide | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| resource-requests | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| resource-types | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| resources | 6 | 4 | 0 | 0 | 2 | 0 | 0 |
| result | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| retention-rules | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| reviews | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| rhymes | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| roi | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| room-types | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| rooms | 12 | 0 | 12 | 0 | 0 | 0 | 0 |
| root | 61 | 23 | 35 | 1 | 2 | 0 | 0 |
| rules | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| safety-system | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| schedule | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| scheduler | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| schedules | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| schema-org | 4 | 2 | 0 | 1 | 0 | 1 | 0 |
| schools | 7 | 7 | 0 | 0 | 0 | 0 | 0 |
| search | 13 | 7 | 4 | 0 | 1 | 1 | 0 |
| search-partners | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| seasonal | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| section-pressure | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| sections | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| security | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| selection-list | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| semantic | 2 | 0 | 0 | 0 | 2 | 0 | 0 |
| series | 7 | 0 | 3 | 0 | 1 | 3 | 0 |
| service-enrollments | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| service-priorities | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| sessions | 35 | 4 | 30 | 0 | 0 | 1 | 0 |
| settings | 5 | 1 | 4 | 0 | 0 | 0 | 0 |
| share | 1 | 0 | 0 | 0 | 0 | 0 | 1 |
| shelf-read | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| shift-sessions | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| shifts | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| shipment-notices | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| signage-suggestions | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| similar | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| similar-authors | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| similar-to | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| simulator | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| sip2-devices | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| skill-levels | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| skills | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| social-media-config | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| songs | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| sources | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| special | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| staff | 48 | 2 | 45 | 1 | 0 | 0 | 0 |
| staff-access | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| staff-notifications | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| start-review | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| start-search | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| startup | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| states | 8 | 0 | 8 | 0 | 0 | 0 | 0 |
| stations | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| statistics | 8 | 0 | 8 | 0 | 0 | 0 | 0 |
| stats | 30 | 3 | 24 | 2 | 1 | 0 | 0 |
| status | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| status-page | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| stops | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| storage-locations | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| streak | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| sub-leader-assignments | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| sub-leaders | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| subjects | 4 | 0 | 3 | 1 | 0 | 0 | 0 |
| subscriptions | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| success-metrics | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| suggest | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| suggestions | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| summary | 3 | 2 | 1 | 0 | 0 | 0 | 0 |
| superseded | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| supply-items | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| support-resources | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| sync | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| sync-queue | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| sync-statistics | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| systems | 8 | 5 | 1 | 0 | 2 | 0 | 0 |
| tags | 6 | 1 | 5 | 0 | 0 | 0 | 0 |
| tasks | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| tax | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| teacher-dashboard | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| team-coverage | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| tech-booking | 7 | 0 | 7 | 0 | 0 | 0 | 0 |
| templates | 15 | 2 | 11 | 2 | 0 | 0 | 0 |
| terminals | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| thank-you | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| themes | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| tickets | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| tiers | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| titles | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| top-rated | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| topics | 5 | 3 | 0 | 2 | 0 | 0 | 0 |
| training | 7 | 0 | 7 | 0 | 0 | 0 | 0 |
| training-modules | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| transactions | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| transit | 5 | 2 | 0 | 0 | 0 | 3 | 0 |
| translation-requests | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| translation-services | 2 | 1 | 0 | 1 | 0 | 0 | 0 |
| trending | 4 | 2 | 0 | 0 | 0 | 1 | 1 |
| trends | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| tutors | 4 | 2 | 0 | 0 | 1 | 1 | 0 |
| types | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| unified | 4 | 2 | 0 | 0 | 2 | 0 | 0 |
| unsubscribe | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| upcoming | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| updates | 6 | 2 | 4 | 0 | 0 | 0 | 0 |
| user | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| v1 | 16 | 0 | 16 | 0 | 0 | 0 | 0 |
| validate | 1 | 0 | 0 | 1 | 0 | 0 | 0 |
| vault | 7 | 0 | 7 | 0 | 0 | 0 | 0 |
| vendors | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| verification | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| verify | 1 | 0 | 0 | 1 | 0 | 0 | 0 |
| video-tutorials | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| violations | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| visits | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| volumes | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| volunteer-tutors | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| volunteers | 6 | 0 | 6 | 0 | 0 | 0 | 0 |
| votes | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| vpat | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| waitlist | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| wayfinding | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| weather-alerts | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| welcome-packets | 2 | 2 | 0 | 0 | 0 | 0 | 0 |
| white-label | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| withdraw | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| wizard | 1 | 0 | 0 | 1 | 0 | 0 | 0 |
| work | 3 | 1 | 0 | 0 | 0 | 2 | 0 |
| workflows | 6 | 0 | 6 | 0 | 0 | 0 | 0 |
| works | 3 | 1 | 0 | 0 | 0 | 2 | 0 |
| workshops | 2 | 2 | 0 | 0 | 0 | 0 | 0 |
| write-off | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| ws | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| z3950 | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| z3950-sources | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| {agent_id} | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| {alert_id} | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| {announcement_id} | 1 | 0 | 0 | 1 | 0 | 0 | 0 |
| {audiobook_id} | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| {booking_id} | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| {branch_id} | 15 | 10 | 0 | 0 | 1 | 4 | 0 |
| {catalog_item_id} | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| {challenge_id} | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| {club_id} | 6 | 2 | 3 | 0 | 0 | 1 | 0 |
| {cohort_id} | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| {computer_id} | 2 | 0 | 0 | 1 | 1 | 0 | 0 |
| {consortium_id} | 7 | 5 | 0 | 2 | 0 | 0 | 0 |
| {document_id} | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| {donation_id} | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| {drawer_id} | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| {ebook_id} | 2 | 1 | 1 | 0 | 0 | 0 | 0 |
| {entry_id} | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| {equipment_id} | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| {event_id} | 5 | 4 | 1 | 0 | 0 | 0 | 0 |
| {found_item_id} | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| {item_id} | 3 | 2 | 1 | 0 | 0 | 0 | 0 |
| {job_id} | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| {list_id} | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| {onboarding_id} | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| {path_id} | 1 | 0 | 0 | 1 | 0 | 0 | 0 |
| {permission_id} | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| {project_id} | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| {publisher_id} | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| {record_id} | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| {relationship_id} | 1 | 0 | 0 | 0 | 0 | 1 | 0 |
| {repair_id} | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| {report_id} | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| {request_id} | 4 | 0 | 4 | 0 | 0 | 0 | 0 |
| {resource_id} | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| {role_id} | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| {room_id} | 5 | 0 | 0 | 1 | 4 | 0 | 0 |
| {rubric_id} | 4 | 0 | 3 | 1 | 0 | 0 | 0 |
| {series_title} | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| {staff_id:int} | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| {tool_id} | 1 | 0 | 0 | 1 | 0 | 0 | 0 |
| {user_id} | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| {volunteer_id} | 7 | 2 | 5 | 0 | 0 | 0 | 0 |
| {work_id} | 2 | 1 | 0 | 0 | 0 | 1 | 0 |
| {year} | 1 | 0 | 0 | 1 | 0 | 0 | 0 |

## Full Route Table

All 2136 GET endpoints and their response status codes.

| Route | Status |
|-------|--------|
| `/api/v1/account/security/activity` | 401 |
| `/api/v1/account/security/alert-preferences` | 401 |
| `/api/v1/account/security/overview` | 401 |
| `/api/v1/account/security/recovery-codes/count` | 401 |
| `/api/v1/acquisition/check-catalog/{isbn}` | 401 |
| `/api/v1/acquisition/collection-intelligence/report` | 401 |
| `/api/v1/acquisition/dashboard` | 401 |
| `/api/v1/acquisition/external-search` | 401 |
| `/api/v1/acquisition/funds` | 401 |
| `/api/v1/acquisition/funds/intelligence` | 401 |
| `/api/v1/acquisition/funds/{fund_id}` | 401 |
| `/api/v1/acquisition/funds/{fund_id}/budget-check` | 401 |
| `/api/v1/acquisition/isbn-lookup/bulk` | 401 |
| `/api/v1/acquisition/isbn-lookup/{isbn}` | 401 |
| `/api/v1/acquisition/isbn-validate/{isbn}` | 401 |
| `/api/v1/acquisition/order-templates` | 401 |
| `/api/v1/acquisition/order-templates/{template_id}` | 401 |
| `/api/v1/acquisition/purchase-orders` | 401 |
| `/api/v1/acquisition/purchase-orders/{po_id}` | 401 |
| `/api/v1/acquisition/purchase-orders/{po_id}/budget-validation` | 401 |
| `/api/v1/acquisition/purchase-orders/{po_id}/pdf` | 401 |
| `/api/v1/acquisition/selection-list` | 401 |
| `/api/v1/acquisition/templates/suggestions` | 401 |
| `/api/v1/acquisition/vendors` | 401 |
| `/api/v1/acquisition/vendors/compare` | 401 |
| `/api/v1/acquisition/vendors/{vendor_id}` | 401 |
| `/api/v1/acquisition/vendors/{vendor_id}/performance` | 401 |
| `/api/v1/admin/ai/configs` | 401 |
| `/api/v1/admin/ai/configs/{config_key}` | 401 |
| `/api/v1/admin/ai/ollama/status` | 401 |
| `/api/v1/admin/ai/stats` | 401 |
| `/api/v1/admin/analytics/sharing-dashboard` | 401 |
| `/api/v1/admin/audit-logs` | 401 |
| `/api/v1/admin/audit/privacy-changes` | 401 |
| `/api/v1/admin/audit/privacy-changes/by-type/{resource_type}` | 401 |
| `/api/v1/admin/audit/privacy-changes/user/{user_id}` | 401 |
| `/api/v1/admin/audit/reversible-actions` | 401 |
| `/api/v1/admin/audit/staff-activity` | 401 |
| `/api/v1/admin/audit/{audit_log_id}/can-revert` | 401 |
| `/api/v1/admin/audit/{audit_log_id}/reversal-preview` | 401 |
| `/api/v1/admin/audit/{audit_log_id}/reversible` | 401 |
| `/api/v1/admin/cache/keys` | 401 |
| `/api/v1/admin/cache/stats` | 401 |
| `/api/v1/admin/content-flags/` | 401 |
| `/api/v1/admin/content-flags/statistics/by-review-type` | 401 |
| `/api/v1/admin/content-flags/statistics/by-type` | 401 |
| `/api/v1/admin/content-flags/statistics/summary` | 401 |
| `/api/v1/admin/content-flags/{flag_id}` | 401 |
| `/api/v1/admin/dashboard` | 401 |
| `/api/v1/admin/ebook-access-cards/cards` | 401 |
| `/api/v1/admin/ebook-access-cards/stats` | 401 |
| `/api/v1/admin/endpoint-stats` | 401 |
| `/api/v1/admin/endpoint-stats/endpoint/{method}/{path:path}` | 401 |
| `/api/v1/admin/endpoint-stats/summary` | 401 |
| `/api/v1/admin/monitoring/app-metrics` | 401 |
| `/api/v1/admin/monitoring/http-405-debug/{method}/{path:path}` | 401 |
| `/api/v1/admin/monitoring/http-405-health` | 401 |
| `/api/v1/admin/monitoring/http-405-metrics` | 401 |
| `/api/v1/admin/monitoring/http-405-trend` | 401 |
| `/api/v1/admin/monitoring/memory-usage` | 401 |
| `/api/v1/admin/monitoring/moderation-queue-status` | 401 |
| `/api/v1/admin/monitoring/notification-dlq-status` | 401 |
| `/api/v1/admin/monitoring/privacy-alerts` | 401 |
| `/api/v1/admin/monitoring/system-health` | 401 |
| `/api/v1/admin/monitoring/thresholds` | 401 |
| `/api/v1/admin/ollama/guardrails` | 401 |
| `/api/v1/admin/ollama/guardrails/{guardrail_id}` | 401 |
| `/api/v1/admin/ollama/models/allowlist` | 401 |
| `/api/v1/admin/ollama/tools` | 401 |
| `/api/v1/admin/ollama/usage-limits` | 401 |
| `/api/v1/admin/ollama/usage-logs` | 401 |
| `/api/v1/admin/ollama/usage-logs/summary` | 401 |
| `/api/v1/admin/onboarding/analytics` | 200 |
| `/api/v1/admin/operations-audit/circulation-trends` | 401 |
| `/api/v1/admin/operations-audit/events` | 401 |
| `/api/v1/admin/operations-audit/fine-waivers/by-staff` | 401 |
| `/api/v1/admin/operations-audit/items/{item_id}/history` | 401 |
| `/api/v1/admin/operations-audit/patron/{patron_id}/history` | 401 |
| `/api/v1/admin/operations-audit/policy-changes` | 401 |
| `/api/v1/admin/scheduler/jobs` | 401 |
| `/api/v1/admin/scheduler/jobs/{job_id}` | 401 |
| `/api/v1/admin/settings` | 401 |
| `/api/v1/admin/z3950-sources` | 401 |
| `/api/v1/advocacy/letter-templates` | 200 |
| `/api/v1/advocacy/letter-templates/{template_id}` | 200 |
| `/api/v1/advocacy/reps` | 422 |
| `/api/v1/ai-tools` | 200 |
| `/api/v1/ai-tools/admin/tools/stats/summary` | 401 |
| `/api/v1/ai-tools/admin/tools/{tool_id}` | 401 |
| `/api/v1/ai-tools/{tool_id}` | 404 |
| `/api/v1/amas/sessions` | 200 |
| `/api/v1/amas/sessions/{session_id}` | 200 |
| `/api/v1/amas/sessions/{session_id}/moderate` | 401 |
| `/api/v1/amas/sessions/{session_id}/my-questions` | 401 |
| `/api/v1/analytics` | 401 |
| `/api/v1/analytics/circulation/trends` | 401 |
| `/api/v1/analytics/collection/usage` | 401 |
| `/api/v1/analytics/fines/aging` | 401 |
| `/api/v1/analytics/fines/payment-methods` | 401 |
| `/api/v1/analytics/fines/summary` | 401 |
| `/api/v1/analytics/fines/waived` | 401 |
| `/api/v1/analytics/journeys` | 401 |
| `/api/v1/analytics/journeys/alerts/active` | 401 |
| `/api/v1/analytics/journeys/health` | 401 |
| `/api/v1/analytics/journeys/{journey_id}/dropoffs` | 401 |
| `/api/v1/analytics/journeys/{journey_id}/funnel` | 401 |
| `/api/v1/analytics/journeys/{journey_id}/segments` | 401 |
| `/api/v1/analytics/patrons/stats` | 401 |
| `/api/v1/analytics/popular-items` | 401 |
| `/api/v1/announcements` | 200 |
| `/api/v1/announcements/admin/announcements/stats/summary` | 401 |
| `/api/v1/announcements/{announcement_id}` | 404 |
| `/api/v1/annual-reports` | 401 |
| `/api/v1/annual-reports/{report_id}` | 401 |
| `/api/v1/annual-reports/{report_id}/comparison` | 401 |
| `/api/v1/annual-reports/{report_id}/export/excel` | 401 |
| `/api/v1/annual-reports/{report_id}/export/pdf` | 401 |
| `/api/v1/annual-reports/{report_id}/export/xml` | 401 |
| `/api/v1/api-status/dashboard` | 401 |
| `/api/v1/api-status/endpoints` | 401 |
| `/api/v1/api-status/summary` | 200 |
| `/api/v1/api/v1/emergency/building-status` | 401 |
| `/api/v1/api/v1/emergency/dashboard` | 401 |
| `/api/v1/api/v1/emergency/emergency-contacts` | 401 |
| `/api/v1/api/v1/emergency/followups` | 401 |
| `/api/v1/api/v1/emergency/incidents` | 401 |
| `/api/v1/api/v1/emergency/incidents/{incident_id}` | 401 |
| `/api/v1/api/v1/emergency/oncall-manager` | 401 |
| `/api/v1/api/v1/emergency/security-check/latest` | 401 |
| `/api/v1/api/v1/undo/audit-trail/{user_id}` | 401 |
| `/api/v1/api/v1/undo/can-undo/{action_type}/{action_id}` | 401 |
| `/api/v1/api/v1/undo/confirm-before` | 401 |
| `/api/v1/api/v1/undo/deleted-entities` | 401 |
| `/api/v1/api/v1/undo/history/{entity_type}/{entity_id}` | 401 |
| `/api/v1/api/v1/undo/recent-activity` | 401 |
| `/api/v1/api/v1/undo/regret-timeline` | 401 |
| `/api/v1/api/v1/undo/regret-timeline/{action_key}` | 401 |
| `/api/v1/attendance/dashboard` | 401 |
| `/api/v1/attendance/roi` | 401 |
| `/api/v1/attendance/sessions` | 401 |
| `/api/v1/attendance/sessions/{session_id}` | 401 |
| `/api/v1/attendance/sessions/{session_id}/check-ins` | 401 |
| `/api/v1/attendance/trends` | 401 |
| `/api/v1/audiobooks/` | 401 |
| `/api/v1/audiobooks/stats` | 401 |
| `/api/v1/audiobooks/{audiobook_id}` | 401 |
| `/api/v1/audit-logs` | 401 |
| `/api/v1/audit/admin` | 401 |
| `/api/v1/auth/address-suggestions` | 200 |
| `/api/v1/auth/change-password` | 401 |
| `/api/v1/auth/forgot-password` | 200 |
| `/api/v1/auth/login` | 200 |
| `/api/v1/auth/logout` | 200 |
| `/api/v1/auth/me` | 401 |
| `/api/v1/auth/oauth/{provider}/callback` | 422 |
| `/api/v1/auth/oauth/{provider}/login` | 400 |
| `/api/v1/auth/sessions` | 401 |
| `/api/v1/ban-tracker/alerts` | 401 |
| `/api/v1/ban-tracker/alerts/count` | 401 |
| `/api/v1/ban-tracker/public/catalog-matches` | 200 |
| `/api/v1/ban-tracker/public/most-banned` | 200 |
| `/api/v1/ban-tracker/public/reports` | 200 |
| `/api/v1/ban-tracker/public/stats` | 200 |
| `/api/v1/ban-tracker/reports` | 401 |
| `/api/v1/ban-tracker/reports/matches` | 401 |
| `/api/v1/ban-tracker/reports/stats` | 401 |
| `/api/v1/ban-tracker/reports/{report_id}` | 401 |
| `/api/v1/ban-tracker/sync/status` | 401 |
| `/api/v1/beta-feedback/` | 404 |
| `/api/v1/beta-feedback/stats` | 404 |
| `/api/v1/beta-invites/` | 404 |
| `/api/v1/beta-invites/validate/{code}` | 404 |
| `/api/v1/bibframe-catalog/` | 200 |
| `/api/v1/bibframe-catalog/search` | 200 |
| `/api/v1/bibframe-catalog/{work_id}` | 200 |
| `/api/v1/bibframe-catalog/{work_id}/linked-data` | 500 **BUG** |
| `/api/v1/board/action-items` | 401 |
| `/api/v1/board/action-items` | 401 |
| `/api/v1/board/action-items/{action_item_id}` | 401 |
| `/api/v1/board/action-items/{action_item_id}` | 401 |
| `/api/v1/board/action-items/{action_item_id}/status` | 401 |
| `/api/v1/board/action-items/{action_item_id}/status` | 401 |
| `/api/v1/board/committees` | 200 |
| `/api/v1/board/committees` | 200 |
| `/api/v1/board/committees` | 200 |
| `/api/v1/board/committees/{committee_id}` | 404 |
| `/api/v1/board/committees/{committee_id}` | 404 |
| `/api/v1/board/committees/{committee_id}` | 404 |
| `/api/v1/board/committees/{committee_id}/documents` | 404 |
| `/api/v1/board/committees/{committee_id}/documents` | 404 |
| `/api/v1/board/committees/{committee_id}/documents` | 404 |
| `/api/v1/board/committees/{committee_id}/meetings` | 404 |
| `/api/v1/board/committees/{committee_id}/meetings` | 404 |
| `/api/v1/board/committees/{committee_id}/meetings` | 404 |
| `/api/v1/board/committees/{committee_id}/members` | 404 |
| `/api/v1/board/committees/{committee_id}/members` | 404 |
| `/api/v1/board/committees/{committee_id}/members` | 404 |
| `/api/v1/board/documents` | 200 |
| `/api/v1/board/documents` | 200 |
| `/api/v1/board/documents/{document_id}` | 404 |
| `/api/v1/board/documents/{document_id}` | 404 |
| `/api/v1/board/documents/{document_id}/versions` | 404 |
| `/api/v1/board/documents/{document_id}/versions` | 404 |
| `/api/v1/board/documents/{document_id}/versions/{version_number}` | 422 |
| `/api/v1/board/documents/{document_id}/versions/{version_number}` | 422 |
| `/api/v1/board/meetings` | 200 |
| `/api/v1/board/meetings` | 200 |
| `/api/v1/board/meetings/search` | 200 |
| `/api/v1/board/meetings/search` | 200 |
| `/api/v1/board/meetings/{meeting_id}` | 404 |
| `/api/v1/board/meetings/{meeting_id}` | 404 |
| `/api/v1/board/meetings/{meeting_id}/action-items` | 401 |
| `/api/v1/board/meetings/{meeting_id}/action-items` | 401 |
| `/api/v1/board/meetings/{meeting_id}/agenda` | 200 |
| `/api/v1/board/meetings/{meeting_id}/agenda` | 200 |
| `/api/v1/board/meetings/{meeting_id}/agenda/pdf` | 404 |
| `/api/v1/board/meetings/{meeting_id}/agenda/pdf` | 404 |
| `/api/v1/board/meetings/{meeting_id}/attendance` | 401 |
| `/api/v1/board/meetings/{meeting_id}/attendance` | 401 |
| `/api/v1/board/meetings/{meeting_id}/brief` | 401 |
| `/api/v1/board/meetings/{meeting_id}/brief` | 401 |
| `/api/v1/board/meetings/{meeting_id}/checklist` | 401 |
| `/api/v1/board/meetings/{meeting_id}/checklist` | 401 |
| `/api/v1/board/meetings/{meeting_id}/minutes` | 404 |
| `/api/v1/board/meetings/{meeting_id}/minutes` | 404 |
| `/api/v1/board/meetings/{meeting_id}/minutes/pdf` | 404 |
| `/api/v1/board/meetings/{meeting_id}/minutes/pdf` | 404 |
| `/api/v1/board/meetings/{meeting_id}/motions` | 401 |
| `/api/v1/board/meetings/{meeting_id}/motions` | 401 |
| `/api/v1/board/meetings/{meeting_id}/motions` | 401 |
| `/api/v1/board/meetings/{meeting_id}/notice/compliance` | 401 |
| `/api/v1/board/meetings/{meeting_id}/notice/compliance` | 401 |
| `/api/v1/board/meetings/{meeting_id}/notice/pdf` | 404 |
| `/api/v1/board/meetings/{meeting_id}/notice/pdf` | 404 |
| `/api/v1/board/meetings/{meeting_id}/packet/pdf` | 401 |
| `/api/v1/board/meetings/{meeting_id}/packet/pdf` | 401 |
| `/api/v1/board/meetings/{meeting_id}/prep` | 401 |
| `/api/v1/board/meetings/{meeting_id}/quorum` | 401 |
| `/api/v1/board/meetings/{meeting_id}/quorum` | 401 |
| `/api/v1/board/members` | 200 |
| `/api/v1/board/members` | 200 |
| `/api/v1/board/members/{member_id}` | 404 |
| `/api/v1/board/members/{member_id}` | 404 |
| `/api/v1/board/minutes` | 200 |
| `/api/v1/board/notices/compliance-report` | 401 |
| `/api/v1/board/notices/compliance-report` | 401 |
| `/api/v1/board/reports` | 401 |
| `/api/v1/board/reports` | 401 |
| `/api/v1/board/reports/quick/monthly-report` | 401 |
| `/api/v1/board/reports/quick/monthly-report` | 401 |
| `/api/v1/board/reports/schedules` | 401 |
| `/api/v1/board/reports/schedules` | 401 |
| `/api/v1/board/reports/schedules/{schedule_id}` | 401 |
| `/api/v1/board/reports/schedules/{schedule_id}` | 401 |
| `/api/v1/board/reports/templates` | 401 |
| `/api/v1/board/reports/templates` | 401 |
| `/api/v1/board/reports/{report_id}` | 401 |
| `/api/v1/board/reports/{report_id}` | 401 |
| `/api/v1/board/reports/{report_id}/pdf` | 401 |
| `/api/v1/board/reports/{report_id}/pdf` | 401 |
| `/api/v1/board/reports/{report_id}/powerpoint` | 401 |
| `/api/v1/board/reports/{report_id}/powerpoint` | 401 |
| `/api/v1/board/reports/{report_id}/stats` | 401 |
| `/api/v1/board/reports/{report_id}/stats` | 401 |
| `/api/v1/board/resolutions` | 200 |
| `/api/v1/board/resolutions` | 200 |
| `/api/v1/board/resolutions` | 200 |
| `/api/v1/board/resolutions/{resolution_id}` | 404 |
| `/api/v1/board/resolutions/{resolution_id}` | 404 |
| `/api/v1/board/resolutions/{resolution_id}` | 404 |
| `/api/v1/board/votes` | 401 |
| `/api/v1/board/votes` | 401 |
| `/api/v1/board/votes/{vote_id}/pdf` | 401 |
| `/api/v1/board/votes/{vote_id}/pdf` | 401 |
| `/api/v1/book-challenges` | 401 |
| `/api/v1/book-challenges/export` | 401 |
| `/api/v1/book-challenges/public` | 200 |
| `/api/v1/book-challenges/public/stats` | 200 |
| `/api/v1/book-challenges/stats` | 401 |
| `/api/v1/book-challenges/{challenge_id}` | 401 |
| `/api/v1/book-challenges/{challenge_id}/notes` | 401 |
| `/api/v1/book-clubs` | 200 |
| `/api/v1/book-clubs/` | 200 |
| `/api/v1/book-clubs/guides/{guide_id}` | 200 |
| `/api/v1/book-clubs/kits/{kit_id}/availability` | 200 |
| `/api/v1/book-clubs/kits/{kit_id}/calendar` | 200 |
| `/api/v1/book-clubs/kits/{kit_id}/holds` | 200 |
| `/api/v1/book-clubs/popular-picks` | 422 |
| `/api/v1/book-clubs/{club_id}` | 200 |
| `/api/v1/book-clubs/{club_id}` | 200 |
| `/api/v1/book-clubs/{club_id}/discussions/{discussion_id}/replies` | 401 |
| `/api/v1/book-clubs/{club_id}/kits` | 500 **BUG** |
| `/api/v1/book-clubs/{club_id}/meetings/{meeting_id}/discussions` | 401 |
| `/api/v1/book-clubs/{club_id}/members` | 401 |
| `/api/v1/book-drop/check-in-results/{result_id}/damage-check-required` | 401 |
| `/api/v1/book-drop/exceptions` | 401 |
| `/api/v1/book-drop/locations` | 401 |
| `/api/v1/book-drop/locations/{book_drop_id}` | 401 |
| `/api/v1/book-drop/sessions` | 401 |
| `/api/v1/book-drop/sessions/active` | 401 |
| `/api/v1/book-drop/sessions/{session_id}` | 401 |
| `/api/v1/book-drop/sessions/{session_id}/destination-summary` | 401 |
| `/api/v1/book-drop/sessions/{session_id}/results` | 401 |
| `/api/v1/book-drop/sessions/{session_id}/summary` | 401 |
| `/api/v1/book-drop/sip2-devices` | 401 |
| `/api/v1/book-drop/sip2-devices/{device_id}` | 401 |
| `/api/v1/book-drop/statistics` | 401 |
| `/api/v1/book-drop/statistics/summary` | 401 |
| `/api/v1/bookmobile` | 401 |
| `/api/v1/bookmobile/schedule` | 401 |
| `/api/v1/bookmobile/stops` | 401 |
| `/api/v1/boundaries/my-boundaries` | 401 |
| `/api/v1/branches` | 200 |
| `/api/v1/branches/regions/{region_id}` | 200 |
| `/api/v1/branches/systems` | 200 |
| `/api/v1/branches/systems/{system_id}` | 200 |
| `/api/v1/branches/systems/{system_id}/circulation-trend` | 200 |
| `/api/v1/branches/systems/{system_id}/comparison` | 422 |
| `/api/v1/branches/systems/{system_id}/regions` | 200 |
| `/api/v1/branches/systems/{system_id}/settings` | 200 |
| `/api/v1/branches/systems/{system_id}/statistics` | 422 |
| `/api/v1/branches/transit/requests` | 500 **BUG** |
| `/api/v1/branches/transit/requests/{request_id}` | 500 **BUG** |
| `/api/v1/branches/transit/shipments` | 200 |
| `/api/v1/branches/transit/shipments/{shipment_id}` | 200 |
| `/api/v1/branches/transit/statistics` | 500 **BUG** |
| `/api/v1/branches/{branch_id}` | 500 **BUG** |
| `/api/v1/branches/{branch_id}/circulation-trend` | 200 |
| `/api/v1/branches/{branch_id}/closures` | 200 |
| `/api/v1/branches/{branch_id}/closures/active` | 200 |
| `/api/v1/branches/{branch_id}/closures/{closure_id}/affected-events` | 200 |
| `/api/v1/branches/{branch_id}/closures/{closure_id}/affected-patrons` | 500 **BUG** |
| `/api/v1/branches/{branch_id}/closures/{closure_id}/completion` | 200 |
| `/api/v1/branches/{branch_id}/closures/{closure_id}/staff-notifications` | 500 **BUG** |
| `/api/v1/branches/{branch_id}/closures/{closure_id}/status` | 500 **BUG** |
| `/api/v1/branches/{branch_id}/hours` | 200 |
| `/api/v1/branches/{branch_id}/inventory` | 200 |
| `/api/v1/branches/{branch_id}/is-open` | 200 |
| `/api/v1/branches/{branch_id}/items-away` | 200 |
| `/api/v1/branches/{branch_id}/settings` | 200 |
| `/api/v1/branches/{branch_id}/statistics` | 422 |
| `/api/v1/bulk/mark-lost` | 401 |
| `/api/v1/bulk/mending-assign` | 401 |
| `/api/v1/bulk/mending-priority` | 401 |
| `/api/v1/bulk/write-off` | 401 |
| `/api/v1/card-applications/check/{email}` | 401 |
| `/api/v1/card-applications/my` | 401 |
| `/api/v1/card-applications/staff` | 401 |
| `/api/v1/card-applications/staff/stats` | 401 |
| `/api/v1/card-applications/staff/{application_id}` | 401 |
| `/api/v1/cash-drawers` | 401 |
| `/api/v1/cash-drawers/sessions/{session_id}/deposit-slip` | 401 |
| `/api/v1/cash-drawers/sessions/{session_id}/reconciliation-report` | 401 |
| `/api/v1/cash-drawers/sessions/{session_id}/transactions` | 401 |
| `/api/v1/cash-drawers/{drawer_id}/current-session` | 401 |
| `/api/v1/cash-drawers/{drawer_id}/history` | 401 |
| `/api/v1/catalog/` | 200 |
| `/api/v1/catalog/advanced-search` | 200 |
| `/api/v1/catalog/barcode/{barcode}` | 404 |
| `/api/v1/catalog/books` | 500 **BUG** |
| `/api/v1/catalog/browse` | 200 |
| `/api/v1/catalog/bulk-update` | 401 |
| `/api/v1/catalog/covers/stats` | 200 |
| `/api/v1/catalog/export/marc` | 401 |
| `/api/v1/catalog/items` | 200 |
| `/api/v1/catalog/items/{item_id}` | 200 |
| `/api/v1/catalog/materials` | 500 **BUG** |
| `/api/v1/catalog/search` | 200 |
| `/api/v1/catalog/special/new-arrivals` | 200 |
| `/api/v1/catalog/suggest` | 422 |
| `/api/v1/catalog/{item_id}` | 200 |
| `/api/v1/catalog/{item_id}/images` | 200 |
| `/api/v1/catalog/{item_id}/marc` | 401 |
| `/api/v1/cataloging/subjects/autocomplete` | 401 |
| `/api/v1/cataloging/subjects/browse` | 401 |
| `/api/v1/cataloging/subjects/validate` | 401 |
| `/api/v1/cataloging/z3950/record/{control_number}` | 401 |
| `/api/v1/cataloging/z3950/sources` | 401 |
| `/api/v1/cipa/bypass` | 401 |
| `/api/v1/cipa/bypass/{bypass_id}/revoke` | 401 |
| `/api/v1/cipa/dashboard` | 401 |
| `/api/v1/cipa/policy/check` | 400 |
| `/api/v1/cipa/policy/current` | 200 |
| `/api/v1/cipa/sessions/active` | 401 |
| `/api/v1/circulation/checkouts` | 401 |
| `/api/v1/circulation/checkouts/active` | 401 |
| `/api/v1/circulation/fines` | 401 |
| `/api/v1/circulation/fines/summary` | 401 |
| `/api/v1/circulation/history` | 401 |
| `/api/v1/circulation/holds` | 401 |
| `/api/v1/circulation/holds/active` | 401 |
| `/api/v1/circulation/holds/aging-report` | 401 |
| `/api/v1/circulation/holds/expiring` | 401 |
| `/api/v1/circulation/holds/pull-list` | 401 |
| `/api/v1/circulation/holds/shelf-capacity-alert/{branch_id}` | 401 |
| `/api/v1/circulation/holds/shelf-capacity/{branch_id}` | 401 |
| `/api/v1/circulation/holds/{hold_id}/no-show-stats` | 401 |
| `/api/v1/circulation/holds/{hold_id}/slip` | 401 |
| `/api/v1/circulation/patron-on-way/status` | 401 |
| `/api/v1/claims-returned` | 401 |
| `/api/v1/claims-returned/file` | 401 |
| `/api/v1/claims-returned/overdue` | 401 |
| `/api/v1/claims-returned/patron/{patron_id}/history` | 401 |
| `/api/v1/claims-returned/resolve` | 401 |
| `/api/v1/claims-returned/start-review` | 401 |
| `/api/v1/claims-returned/start-search` | 401 |
| `/api/v1/cohorts` | 401 |
| `/api/v1/cohorts/{cohort_id}` | 401 |
| `/api/v1/comic-cataloging/issues` | 500 **BUG** |
| `/api/v1/comic-cataloging/issues/{issue_id}` | 500 **BUG** |
| `/api/v1/comic-cataloging/issues/{issue_id}/advisories` | 200 |
| `/api/v1/comic-cataloging/issues/{issue_id}/creators` | 200 |
| `/api/v1/comic-cataloging/issues/{issue_id}/variants` | 200 |
| `/api/v1/comic-cataloging/reading-order-events` | 200 |
| `/api/v1/comic-cataloging/series` | 500 **BUG** |
| `/api/v1/comic-cataloging/series/{series_id}` | 500 **BUG** |
| `/api/v1/comic-cataloging/series/{series_id}/story-arcs` | 500 **BUG** |
| `/api/v1/community/admin/staff/{staff_id}` | 401 |
| `/api/v1/community/cookie` | 200 |
| `/api/v1/community/cookie/history` | 200 |
| `/api/v1/community/ernie` | 200 |
| `/api/v1/community/ernie/history` | 200 |
| `/api/v1/community/staff` | 200 |
| `/api/v1/community/staff/me` | 401 |
| `/api/v1/community/staff/{staff_id}` | 404 |
| `/api/v1/compliance/ada` | 401 |
| `/api/v1/compliance/alerts` | 401 |
| `/api/v1/compliance/audit/{audit_type}` | 401 |
| `/api/v1/compliance/certifications` | 401 |
| `/api/v1/compliance/certifications/expiring-soon` | 401 |
| `/api/v1/compliance/cipa` | 401 |
| `/api/v1/compliance/coppa` | 401 |
| `/api/v1/compliance/dashboard` | 401 |
| `/api/v1/compliance/incidents` | 401 |
| `/api/v1/compliance/inspections` | 401 |
| `/api/v1/compliance/insurance` | 401 |
| `/api/v1/compliance/insurance/{policy_id}` | 401 |
| `/api/v1/compliance/pci` | 401 |
| `/api/v1/compliance/policies` | 401 |
| `/api/v1/computers` | 200 |
| `/api/v1/computers/availability` | 422 |
| `/api/v1/computers/available` | 422 |
| `/api/v1/computers/computers/{computer_id}/stats` | 401 |
| `/api/v1/computers/computers/{computer_id}/waitlist` | 200 |
| `/api/v1/computers/guest-passes/{pass_code}` | 404 |
| `/api/v1/computers/reservations/mine` | 401 |
| `/api/v1/computers/reservations/{reservation_id}` | 401 |
| `/api/v1/computers/sessions/current` | 401 |
| `/api/v1/computers/sessions/{session_id}` | 500 **BUG** |
| `/api/v1/computers/stations` | 200 |
| `/api/v1/computers/stats/system` | 401 |
| `/api/v1/computers/waitlist/position` | 401 |
| `/api/v1/computers/{computer_id}` | 404 |
| `/api/v1/computers/{computer_id}/availability` | 422 |
| `/api/v1/config/loss-classifications` | 401 |
| `/api/v1/consortiums` | 200 |
| `/api/v1/consortiums/billing/create-invoice` | 422 |
| `/api/v1/consortiums/billing/{billing_id}` | 404 |
| `/api/v1/consortiums/billing/{billing_id}/dispute` | 401 |
| `/api/v1/consortiums/billing/{billing_id}/export/csv` | 404 |
| `/api/v1/consortiums/billing/{billing_id}/export/pdf` | 404 |
| `/api/v1/consortiums/billing/{billing_id}/pay` | 401 |
| `/api/v1/consortiums/members/{member_id}` | 404 |
| `/api/v1/consortiums/members/{member_id}/can-borrow` | 422 |
| `/api/v1/consortiums/members/{member_id}/reciprocal-settings` | 404 |
| `/api/v1/consortiums/members/{member_id}/white-label` | 200 |
| `/api/v1/consortiums/patron-links` | 422 |
| `/api/v1/consortiums/patron-links/{link_id}` | 404 |
| `/api/v1/consortiums/white-label/by-domain` | 422 |
| `/api/v1/consortiums/{consortium_id}` | 404 |
| `/api/v1/consortiums/{consortium_id}/billing` | 200 |
| `/api/v1/consortiums/{consortium_id}/financial-summary` | 200 |
| `/api/v1/consortiums/{consortium_id}/members` | 200 |
| `/api/v1/consortiums/{consortium_id}/members/{member_id}/balance` | 200 |
| `/api/v1/consortiums/{consortium_id}/searchable-systems` | 200 |
| `/api/v1/consortiums/{consortium_id}/settings` | 404 |
| `/api/v1/damaged-items` | 401 |
| `/api/v1/damaged-items/assess` | 401 |
| `/api/v1/damaged-items/mending` | 401 |
| `/api/v1/damaged-items/repair-complete` | 401 |
| `/api/v1/damaged-items/report` | 401 |
| `/api/v1/damaged-items/withdraw` | 401 |
| `/api/v1/databases/access/{database_id}` | 200 |
| `/api/v1/databases/dashboard` | 401 |
| `/api/v1/databases/proxy-configs` | 401 |
| `/api/v1/databases/public/list` | 200 |
| `/api/v1/databases/public/{database_id}` | 200 |
| `/api/v1/databases/subscriptions` | 401 |
| `/api/v1/databases/subscriptions/{subscription_id}` | 401 |
| `/api/v1/databases/subscriptions/{subscription_id}/notifications` | 401 |
| `/api/v1/databases/subscriptions/{subscription_id}/usage` | 401 |
| `/api/v1/databases/vendors` | 401 |
| `/api/v1/delivery-requests` | 401 |
| `/api/v1/delivery-requests/me` | 401 |
| `/api/v1/delivery-requests/{request_id}` | 401 |
| `/api/v1/donations` | 401 |
| `/api/v1/donations/stats` | 401 |
| `/api/v1/donations/{donation_id}` | 401 |
| `/api/v1/ebook-access-cards/my-card` | 401 |
| `/api/v1/ebook-access-cards/tiers` | 200 |
| `/api/v1/ebooks` | 200 |
| `/api/v1/ebooks/collections` | 200 |
| `/api/v1/ebooks/featured` | 200 |
| `/api/v1/ebooks/me/checkouts` | 401 |
| `/api/v1/ebooks/popular` | 200 |
| `/api/v1/ebooks/{ebook_id}` | 200 |
| `/api/v1/ebooks/{ebook_id}/download` | 401 |
| `/api/v1/edi/invoices` | 401 |
| `/api/v1/edi/invoices/batch-reconcile` | 401 |
| `/api/v1/edi/invoices/{invoice_id}` | 401 |
| `/api/v1/edi/order-responses` | 401 |
| `/api/v1/edi/profiles` | 401 |
| `/api/v1/edi/profiles/vendor/{vendor_id}` | 401 |
| `/api/v1/edi/profiles/{profile_id}` | 401 |
| `/api/v1/edi/shipment-notices` | 401 |
| `/api/v1/edi/statistics` | 401 |
| `/api/v1/edi/transactions` | 401 |
| `/api/v1/edi/transactions/{transaction_id}` | 401 |
| `/api/v1/emergency-operations/cascades` | 401 |
| `/api/v1/emergency-operations/closures/active` | 401 |
| `/api/v1/emergency-operations/community-hubs/active` | 401 |
| `/api/v1/emergency-operations/offline-mode/status` | 401 |
| `/api/v1/emergency-operations/paper-submissions/pending` | 401 |
| `/api/v1/emergency-operations/recovery-projects/{project_id}/statistics` | 401 |
| `/api/v1/emergency-operations/service-priorities/{priority}` | 401 |
| `/api/v1/emergency-operations/sync-queue/pending` | 401 |
| `/api/v1/emergency-operations/sync-statistics` | 401 |
| `/api/v1/end-of-day/sessions` | 401 |
| `/api/v1/end-of-day/sessions/{session_id}` | 401 |
| `/api/v1/end-of-day/statistics` | 401 |
| `/api/v1/end-of-day/statistics/{date_str}/{branch_location}` | 401 |
| `/api/v1/end-of-day/tasks/{task_id}` | 401 |
| `/api/v1/equipment` | 200 |
| `/api/v1/equipment/agreements` | 401 |
| `/api/v1/equipment/agreements/my` | 401 |
| `/api/v1/equipment/agreements/patron/{patron_id}` | 401 |
| `/api/v1/equipment/agreements/{agreement_id}/revoke` | 401 |
| `/api/v1/equipment/agreements/{agreement_id}/sign` | 401 |
| `/api/v1/equipment/alerts` | 401 |
| `/api/v1/equipment/alerts/process-overdue` | 401 |
| `/api/v1/equipment/alerts/{alert_id}/acknowledge` | 401 |
| `/api/v1/equipment/alerts/{alert_id}/resolve` | 401 |
| `/api/v1/equipment/available` | 200 |
| `/api/v1/equipment/barcode/{barcode}` | 401 |
| `/api/v1/equipment/catalog` | 401 |
| `/api/v1/equipment/checkouts/mine` | 401 |
| `/api/v1/equipment/checkouts/my` | 401 |
| `/api/v1/equipment/checkouts/patron/{patron_id}` | 401 |
| `/api/v1/equipment/maintenance/due` | 401 |
| `/api/v1/equipment/maintenance/{maintenance_id}/complete` | 401 |
| `/api/v1/equipment/maintenance/{maintenance_id}/start` | 401 |
| `/api/v1/equipment/reports/by-type` | 401 |
| `/api/v1/equipment/reports/condition-trends` | 401 |
| `/api/v1/equipment/reports/dashboard` | 401 |
| `/api/v1/equipment/reports/demand-analytics` | 401 |
| `/api/v1/equipment/reports/maintenance` | 401 |
| `/api/v1/equipment/reports/overdue` | 401 |
| `/api/v1/equipment/reports/patron/{patron_id}` | 401 |
| `/api/v1/equipment/reports/popular` | 401 |
| `/api/v1/equipment/reports/summary` | 401 |
| `/api/v1/equipment/reports/utilization` | 401 |
| `/api/v1/equipment/reservations/my` | 401 |
| `/api/v1/equipment/{equipment_id}` | 401 |
| `/api/v1/equipment/{equipment_id}/availability` | 401 |
| `/api/v1/equipment/{equipment_id}/maintenance` | 401 |
| `/api/v1/equipment/{equipment_id}/reservations` | 401 |
| `/api/v1/event-marketing/campaigns` | 401 |
| `/api/v1/event-marketing/campaigns/{campaign_id}` | 401 |
| `/api/v1/event-marketing/campaigns/{campaign_id}/analytics` | 401 |
| `/api/v1/event-marketing/campaigns/{campaign_id}/distributions` | 401 |
| `/api/v1/event-marketing/campaigns/{campaign_id}/feedback/summary` | 401 |
| `/api/v1/event-marketing/campaigns/{campaign_id}/flyers` | 401 |
| `/api/v1/event-marketing/campaigns/{campaign_id}/graphics` | 401 |
| `/api/v1/event-marketing/social-media-config/{platform}` | 401 |
| `/api/v1/events` | 200 |
| `/api/v1/events/audiences` | 200 |
| `/api/v1/events/categories` | 200 |
| `/api/v1/events/moderation/queue` | 401 |
| `/api/v1/events/my-registrations` | 401 |
| `/api/v1/events/reviews/stats` | 401 |
| `/api/v1/events/tags` | 200 |
| `/api/v1/events/{event_id}` | 200 |
| `/api/v1/events/{event_id}/registrations` | 401 |
| `/api/v1/events/{event_id}/related` | 200 |
| `/api/v1/events/{event_id}/reviews` | 200 |
| `/api/v1/events/{event_id}/reviews/summary` | 200 |
| `/api/v1/fair-scheduling/callout/open` | 401 |
| `/api/v1/fair-scheduling/callout/{request_id}/candidates` | 401 |
| `/api/v1/fair-scheduling/dashboard` | 401 |
| `/api/v1/fair-scheduling/explanations/staff/{staff_id}` | 401 |
| `/api/v1/fair-scheduling/explanations/{generation_id}` | 401 |
| `/api/v1/fair-scheduling/fatigue/team/{branch_id}` | 401 |
| `/api/v1/fair-scheduling/fatigue/{staff_id}` | 401 |
| `/api/v1/fair-scheduling/fatigue/{staff_id}/history` | 401 |
| `/api/v1/fair-scheduling/generations` | 401 |
| `/api/v1/fair-scheduling/generations/{generation_id}` | 401 |
| `/api/v1/fair-scheduling/payroll/summary` | 401 |
| `/api/v1/fair-scheduling/preferences/learned/{staff_id}` | 401 |
| `/api/v1/fair-scheduling/profiles/{staff_id}` | 401 |
| `/api/v1/faq-chatbot/analytics/top-questions` | 401 |
| `/api/v1/faq-chatbot/patron-context/{patron_id}` | 401 |
| `/api/v1/faq-chatbot/patterns/{faq_id}` | 200 |
| `/api/v1/faq-chatbot/seasonal` | 200 |
| `/api/v1/faq-chatbot/signage-suggestions` | 401 |
| `/api/v1/faq-chatbot/trending` | 500 **BUG** |
| `/api/v1/favorites` | 401 |
| `/api/v1/federated-search/consortium/{consortium_id}/availability` | 401 |
| `/api/v1/federated-search/sources` | 401 |
| `/api/v1/federated-search/sources/{source_id}/health` | 401 |
| `/api/v1/feedbooks/books/{book_id}` | 404 |
| `/api/v1/feedbooks/search` | 200 |
| `/api/v1/feedbooks/stats` | 401 |
| `/api/v1/financial/board/acquisition-spending` | 401 |
| `/api/v1/financial/board/dashboard-summary` | 401 |
| `/api/v1/financial/board/financial-health` | 401 |
| `/api/v1/financial/board/funds` | 401 |
| `/api/v1/financial/board/reports/monthly` | 401 |
| `/api/v1/financial/board/reports/monthly/{report_id}/download` | 401 |
| `/api/v1/financial/reports/budget-vs-actual` | 401 |
| `/api/v1/financial/reports/export/{report_type}` | 401 |
| `/api/v1/financial/reports/fine-trends` | 401 |
| `/api/v1/financial/reports/outstanding-balances` | 401 |
| `/api/v1/financial/reports/payment-methods` | 401 |
| `/api/v1/financial/reports/revenue-summary` | 401 |
| `/api/v1/financial/reports/waived-fines` | 401 |
| `/api/v1/focus-time/status/{user_id}` | 401 |
| `/api/v1/found-items` | 401 |
| `/api/v1/found-items/checkin/retention` | 401 |
| `/api/v1/found-items/storage-locations` | 401 |
| `/api/v1/found-items/{found_item_id}` | 401 |
| `/api/v1/free-ebooks/ingestion-status` | 401 |
| `/api/v1/free-ebooks/overview` | 200 |
| `/api/v1/free-ebooks/search` | 422 |
| `/api/v1/genealogy/archives/public` | 200 |
| `/api/v1/genealogy/archives/submissions` | 401 |
| `/api/v1/genealogy/archives/{submission_id}` | 200 |
| `/api/v1/genealogy/courses` | 200 |
| `/api/v1/genealogy/courses/{course_id}` | 200 |
| `/api/v1/genealogy/dashboard` | 200 |
| `/api/v1/genealogy/inquiries` | 401 |
| `/api/v1/genealogy/inquiries/{inquiry_id}` | 401 |
| `/api/v1/genealogy/my-enrollments` | 401 |
| `/api/v1/genealogy/research/projects` | 401 |
| `/api/v1/genealogy/research/projects/public` | 200 |
| `/api/v1/genealogy/research/projects/{project_id}` | 401 |
| `/api/v1/genealogy/research/projects/{project_id}/collaborators` | 401 |
| `/api/v1/genealogy/research/projects/{project_id}/dashboard` | 401 |
| `/api/v1/genealogy/research/projects/{project_id}/dna-profiles` | 401 |
| `/api/v1/genealogy/research/projects/{project_id}/dna-profiles/{profile_id}/matches` | 401 |
| `/api/v1/genealogy/research/projects/{project_id}/documents` | 401 |
| `/api/v1/genealogy/research/projects/{project_id}/documents/{document_id}` | 401 |
| `/api/v1/genealogy/research/projects/{project_id}/family-timeline` | 401 |
| `/api/v1/genealogy/research/projects/{project_id}/guidance` | 401 |
| `/api/v1/genealogy/research/projects/{project_id}/notes` | 401 |
| `/api/v1/genealogy/research/projects/{project_id}/persons` | 401 |
| `/api/v1/genealogy/research/projects/{project_id}/persons/{person_id}` | 401 |
| `/api/v1/genealogy/research/projects/{project_id}/persons/{person_id}/external-references` | 401 |
| `/api/v1/genealogy/research/projects/{project_id}/persons/{person_id}/relationships` | 401 |
| `/api/v1/genealogy/research/projects/{project_id}/persons/{person_id}/timeline` | 401 |
| `/api/v1/genealogy/research/projects/{project_id}/record-links` | 401 |
| `/api/v1/genealogy/research/projects/{project_id}/tree` | 401 |
| `/api/v1/gutenberg/books/gutenberg/{gutenberg_id}` | 500 **BUG** |
| `/api/v1/gutenberg/books/{book_id}` | 404 |
| `/api/v1/gutenberg/dashboard` | 401 |
| `/api/v1/gutenberg/downloads` | 401 |
| `/api/v1/gutenberg/downloads/user/{user_id}` | 401 |
| `/api/v1/gutenberg/favorites` | 401 |
| `/api/v1/gutenberg/popular` | 200 |
| `/api/v1/gutenberg/search` | 500 **BUG** |
| `/api/v1/gutenberg/stats` | 401 |
| `/api/v1/gutenberg/sync/status` | 401 |
| `/api/v1/health` | 200 |
| `/api/v1/health` | 200 |
| `/api/v1/health/cache` | 401 |
| `/api/v1/health/cache/warm` | 401 |
| `/api/v1/health/dashboard` | 401 |
| `/api/v1/health/detailed` | 401 |
| `/api/v1/health/drift` | 200 |
| `/api/v1/health/live` | 200 |
| `/api/v1/health/ready` | 200 |
| `/api/v1/health/startup` | 200 |
| `/api/v1/home-delivery/applications` | 401 |
| `/api/v1/home-delivery/applications/my` | 401 |
| `/api/v1/home-delivery/deliveries/my` | 401 |
| `/api/v1/home-delivery/deliveries/my/tracking/{delivery_id}` | 401 |
| `/api/v1/home-delivery/deliveries/my/upcoming` | 401 |
| `/api/v1/home-delivery/deliveries/my/{delivery_id}` | 401 |
| `/api/v1/home-delivery/enrollment/my` | 401 |
| `/api/v1/home-delivery/enrollment/my/pause` | 401 |
| `/api/v1/home-delivery/enrollment/my/preferences` | 401 |
| `/api/v1/home-delivery/enrollment/my/resume` | 401 |
| `/api/v1/home-delivery/item-requests` | 401 |
| `/api/v1/home-delivery/item-requests/my` | 401 |
| `/api/v1/home-delivery/reports/analytics/deliveries` | 401 |
| `/api/v1/home-delivery/reports/analytics/service` | 401 |
| `/api/v1/home-delivery/reports/analytics/volunteers` | 401 |
| `/api/v1/home-delivery/reports/application-pipeline` | 401 |
| `/api/v1/home-delivery/reports/deliveries` | 401 |
| `/api/v1/home-delivery/reports/export/{export_id}` | 401 |
| `/api/v1/home-delivery/reports/export/{export_id}/download` | 401 |
| `/api/v1/home-delivery/reports/full` | 401 |
| `/api/v1/home-delivery/reports/patrons` | 401 |
| `/api/v1/home-delivery/reports/route-suggestions` | 401 |
| `/api/v1/home-delivery/reports/satisfaction-metrics` | 401 |
| `/api/v1/home-delivery/reports/summary` | 401 |
| `/api/v1/home-delivery/reports/volunteer-recognition` | 401 |
| `/api/v1/home-delivery/reports/volunteers` | 401 |
| `/api/v1/home-delivery/staff/applications` | 401 |
| `/api/v1/home-delivery/staff/applications/{application_id}` | 401 |
| `/api/v1/home-delivery/staff/deliveries` | 401 |
| `/api/v1/home-delivery/staff/deliveries/{delivery_id}` | 401 |
| `/api/v1/home-delivery/staff/deliveries/{delivery_id}/items` | 401 |
| `/api/v1/home-delivery/staff/enrollments` | 401 |
| `/api/v1/home-delivery/staff/enrollments/{enrollment_id}` | 401 |
| `/api/v1/home-delivery/staff/enrollments/{enrollment_id}/item-requests` | 401 |
| `/api/v1/home-delivery/staff/enrollments/{enrollment_id}/preferences` | 401 |
| `/api/v1/home-delivery/staff/feedback/requiring-followup` | 401 |
| `/api/v1/home-delivery/staff/routes` | 401 |
| `/api/v1/home-delivery/staff/routes/{route_id}` | 401 |
| `/api/v1/home-delivery/volunteers` | 401 |
| `/api/v1/home-delivery/volunteers/my-hours` | 401 |
| `/api/v1/home-delivery/volunteers/my-profile` | 401 |
| `/api/v1/home-delivery/volunteers/{volunteer_id}` | 401 |
| `/api/v1/home-delivery/volunteers/{volunteer_id}/hours` | 401 |
| `/api/v1/home-delivery/volunteers/{volunteer_id}/schedule` | 401 |
| `/api/v1/homepage/quick-links/` | 200 |
| `/api/v1/homepage/quick-links/all` | 401 |
| `/api/v1/households/me` | 401 |
| `/api/v1/households/pending-requests` | 401 |
| `/api/v1/ill/requests/my` | 401 |
| `/api/v1/ill/requests/{request_id}/tracking` | 401 |
| `/api/v1/ill/search-partners` | 401 |
| `/api/v1/ill/staff/due-reminders` | 401 |
| `/api/v1/ill/staff/partners` | 401 |
| `/api/v1/ill/staff/partners/{partner_id}` | 401 |
| `/api/v1/ill/staff/reports/costs` | 401 |
| `/api/v1/ill/staff/reports/fill-rate` | 401 |
| `/api/v1/ill/staff/reports/reciprocal-dashboard` | 401 |
| `/api/v1/ill/staff/requests` | 401 |
| `/api/v1/ill/staff/requests/{request_id}` | 401 |
| `/api/v1/ill/staff/requests/{request_id}/costs` | 401 |
| `/api/v1/ill/staff/requests/{request_id}/shipping-label` | 401 |
| `/api/v1/immigrant-services/citizenship-resources` | 200 |
| `/api/v1/immigrant-services/citizenship-resources/{resource_id}` | 404 |
| `/api/v1/immigrant-services/community-liaison-contacts` | 200 |
| `/api/v1/immigrant-services/community-liaison-contacts/{contact_id}` | 200 |
| `/api/v1/immigrant-services/conversation-circles` | 200 |
| `/api/v1/immigrant-services/conversation-circles/{circle_id}` | 200 |
| `/api/v1/immigrant-services/cultural-programs` | 200 |
| `/api/v1/immigrant-services/cultural-programs/{program_id}` | 200 |
| `/api/v1/immigrant-services/esl-classes` | 500 **BUG** |
| `/api/v1/immigrant-services/esl-classes/{class_id}` | 500 **BUG** |
| `/api/v1/immigrant-services/impact-stories` | 200 |
| `/api/v1/immigrant-services/impact-stories/{story_id}` | 200 |
| `/api/v1/immigrant-services/multilingual-resources` | 200 |
| `/api/v1/immigrant-services/multilingual-resources/{resource_id}` | 200 |
| `/api/v1/immigrant-services/partner-organizations` | 200 |
| `/api/v1/immigrant-services/partner-organizations/{org_id}` | 404 |
| `/api/v1/immigrant-services/translation-requests` | 200 |
| `/api/v1/immigrant-services/translation-services` | 200 |
| `/api/v1/immigrant-services/translation-services/{service_id}` | 404 |
| `/api/v1/immigrant-services/welcome-packets` | 200 |
| `/api/v1/immigrant-services/welcome-packets/{packet_id}` | 200 |
| `/api/v1/import/history` | 401 |
| `/api/v1/import/templates` | 401 |
| `/api/v1/import/{job_id}/preview` | 401 |
| `/api/v1/import/{job_id}/status` | 401 |
| `/api/v1/indie/accessibility/{ebook_id}/report` | 401 |
| `/api/v1/indie/accessibility/{ebook_id}/summary` | 200 |
| `/api/v1/indie/admin` | 401 |
| `/api/v1/indie/admin/1099-report` | 401 |
| `/api/v1/indie/admin/analytics/author/{author_id}/earnings-projection` | 401 |
| `/api/v1/indie/admin/analytics/author/{author_id}/trending-books` | 401 |
| `/api/v1/indie/admin/analytics/benchmarks` | 401 |
| `/api/v1/indie/admin/analytics/dashboard` | 401 |
| `/api/v1/indie/admin/audit` | 401 |
| `/api/v1/indie/admin/authors` | 401 |
| `/api/v1/indie/admin/authors/{author_id}/ebooks` | 401 |
| `/api/v1/indie/admin/content` | 401 |
| `/api/v1/indie/admin/content/stats` | 401 |
| `/api/v1/indie/admin/curation` | 401 |
| `/api/v1/indie/admin/financials/export/csv` | 401 |
| `/api/v1/indie/admin/financials/export/pdf` | 401 |
| `/api/v1/indie/admin/financials/export/summary-csv` | 401 |
| `/api/v1/indie/admin/financials/payout-queue` | 401 |
| `/api/v1/indie/admin/financials/stats` | 401 |
| `/api/v1/indie/admin/financials/transactions` | 401 |
| `/api/v1/indie/admin/reports/all-authors-earnings/{year}` | 401 |
| `/api/v1/indie/admin/settings` | 401 |
| `/api/v1/indie/admin/tax-reporting/1099-data/{author_id}/{year}` | 401 |
| `/api/v1/indie/admin/tax-reporting/annual-summary/{year}` | 401 |
| `/api/v1/indie/admin/tax-reporting/export-csv/{year}` | 401 |
| `/api/v1/indie/analytics/audience/demographics` | 401 |
| `/api/v1/indie/analytics/books/compare` | 401 |
| `/api/v1/indie/analytics/books/{ebook_id}/analytics` | 401 |
| `/api/v1/indie/analytics/dashboard` | 401 |
| `/api/v1/indie/analytics/export/data` | 401 |
| `/api/v1/indie/analytics/genre/analysis` | 401 |
| `/api/v1/indie/analytics/insights/retention` | 401 |
| `/api/v1/indie/analytics/insights/trending` | 401 |
| `/api/v1/indie/analytics/metrics` | 401 |
| `/api/v1/indie/analytics/performance/{ebook_id}` | 401 |
| `/api/v1/indie/analytics/recommendations` | 401 |
| `/api/v1/indie/analytics/reports` | 401 |
| `/api/v1/indie/analytics/reports/{report_id}` | 401 |
| `/api/v1/indie/analytics/reports/{report_id}/download` | 401 |
| `/api/v1/indie/application/my-status` | 401 |
| `/api/v1/indie/application/queue` | 401 |
| `/api/v1/indie/application/{author_id}/manuscript` | 401 |
| `/api/v1/indie/audiobooks/borrows/active` | 401 |
| `/api/v1/indie/author-analytics/borrows` | 401 |
| `/api/v1/indie/author-analytics/earnings` | 401 |
| `/api/v1/indie/author-analytics/engagement` | 401 |
| `/api/v1/indie/author-analytics/events` | 401 |
| `/api/v1/indie/author-analytics/followers` | 401 |
| `/api/v1/indie/author-analytics/top-books` | 401 |
| `/api/v1/indie/author-lists` | 200 |
| `/api/v1/indie/author/dashboard` | 401 |
| `/api/v1/indie/author/earnings` | 401 |
| `/api/v1/indie/author/earnings/by-ebook` | 401 |
| `/api/v1/indie/author/earnings/monthly` | 401 |
| `/api/v1/indie/author/earnings/transactions` | 401 |
| `/api/v1/indie/author/payouts` | 401 |
| `/api/v1/indie/author/payouts/{payout_id}` | 401 |
| `/api/v1/indie/author/settings` | 401 |
| `/api/v1/indie/authors/me` | 401 |
| `/api/v1/indie/authors/me` | 401 |
| `/api/v1/indie/authors/me/dashboard` | 401 |
| `/api/v1/indie/authors/me/dashboard` | 401 |
| `/api/v1/indie/authors/register` | 401 |
| `/api/v1/indie/authors/{author_id}` | 200 |
| `/api/v1/indie/authors/{author_id}` | 200 |
| `/api/v1/indie/authors/{author_id}/follow` | 401 |
| `/api/v1/indie/books/{ebook_id}/rate` | 401 |
| `/api/v1/indie/books/{ebook_id}/reviews` | 200 |
| `/api/v1/indie/by-genre/{genre}` | 200 |
| `/api/v1/indie/cache/metrics` | 401 |
| `/api/v1/indie/catalog` | 200 |
| `/api/v1/indie/catalog/{ebook_id}` | 200 |
| `/api/v1/indie/catalog/{ebook_id}/recommendations` | 200 |
| `/api/v1/indie/collectible-cards/admin/all` | 401 |
| `/api/v1/indie/collectible-cards/gallery` | 200 |
| `/api/v1/indie/collectible-cards/my-cards` | 401 |
| `/api/v1/indie/digital-access/my-cards` | 401 |
| `/api/v1/indie/discovery` | 200 |
| `/api/v1/indie/discovery-feed/for-you` | 200 |
| `/api/v1/indie/discovery-feed/happening-now` | 200 |
| `/api/v1/indie/discovery/feed` | 200 |
| `/api/v1/indie/dmca/authors/{author_id}/strikes` | 401 |
| `/api/v1/indie/dmca/notices/{notice_id}/audit` | 401 |
| `/api/v1/indie/dmca/staff/notices` | 401 |
| `/api/v1/indie/dmca/staff/notices/{notice_id}` | 401 |
| `/api/v1/indie/downloads/anomalies` | 401 |
| `/api/v1/indie/downloads/stats` | 401 |
| `/api/v1/indie/downloads/stats/{ebook_id}` | 401 |
| `/api/v1/indie/ebook/{ebook_id}/buy-now-status` | 200 |
| `/api/v1/indie/ebooks/mine` | 401 |
| `/api/v1/indie/ebooks/mine` | 401 |
| `/api/v1/indie/ebooks/mine/{ebook_id}` | 401 |
| `/api/v1/indie/ebooks/mine/{ebook_id}/versions` | 401 |
| `/api/v1/indie/ebooks/mine/{ebook_id}/versions/{version_id}` | 401 |
| `/api/v1/indie/editorial/` | 200 |
| `/api/v1/indie/editorial/types` | 401 |
| `/api/v1/indie/editorial/{feature_id}` | 404 |
| `/api/v1/indie/favorites/` | 401 |
| `/api/v1/indie/favorites/{ebook_id}/count` | 200 |
| `/api/v1/indie/favorites/{ebook_id}/status` | 401 |
| `/api/v1/indie/followed-authors` | 401 |
| `/api/v1/indie/follows/` | 401 |
| `/api/v1/indie/follows/{author_id}/count` | 200 |
| `/api/v1/indie/follows/{author_id}/status` | 401 |
| `/api/v1/indie/lending/borrow` | 401 |
| `/api/v1/indie/lending/borrows/active` | 401 |
| `/api/v1/indie/lending/download/{access_token}` | 401 |
| `/api/v1/indie/lists/{share_token}` | 404 |
| `/api/v1/indie/patron-type` | 200 |
| `/api/v1/indie/pod/admin/orders` | 401 |
| `/api/v1/indie/pod/admin/revenue` | 401 |
| `/api/v1/indie/pod/book/{ebook_id}` | 200 |
| `/api/v1/indie/pod/config/{config_id}/cost-estimate` | 401 |
| `/api/v1/indie/pod/my-titles` | 401 |
| `/api/v1/indie/pod/orders` | 401 |
| `/api/v1/indie/pod/orders/{order_id}` | 401 |
| `/api/v1/indie/preorders` | 200 |
| `/api/v1/indie/procurement/catalog` | 401 |
| `/api/v1/indie/procurement/history` | 401 |
| `/api/v1/indie/public/author/{slug}` | 404 |
| `/api/v1/indie/public/author/{slug}` | 404 |
| `/api/v1/indie/public/author/{slug}/books` | 404 |
| `/api/v1/indie/public/author/{slug}/books` | 404 |
| `/api/v1/indie/public/book/{slug}` | 404 |
| `/api/v1/indie/public/book/{slug}` | 404 |
| `/api/v1/indie/public/book/{slug}/recommendations` | 404 |
| `/api/v1/indie/public/book/{slug}/recommendations` | 404 |
| `/api/v1/indie/public/book/{slug}/reviews` | 404 |
| `/api/v1/indie/public/collection/{slug}` | 404 |
| `/api/v1/indie/public/collection/{slug}` | 404 |
| `/api/v1/indie/public/collections` | 200 |
| `/api/v1/indie/public/collections` | 200 |
| `/api/v1/indie/public/discover` | 200 |
| `/api/v1/indie/public/discover` | 200 |
| `/api/v1/indie/public/embed/author/{author_id}` | 200 |
| `/api/v1/indie/public/embed/author/{author_id}` | 200 |
| `/api/v1/indie/public/embed/book/{book_id}` | 200 |
| `/api/v1/indie/public/embed/book/{book_id}` | 200 |
| `/api/v1/indie/public/feed` | 200 |
| `/api/v1/indie/public/feed` | 200 |
| `/api/v1/indie/public/feed.atom` | 200 |
| `/api/v1/indie/public/feed.atom` | 200 |
| `/api/v1/indie/public/feed.rss` | 200 |
| `/api/v1/indie/public/feed.rss` | 200 |
| `/api/v1/indie/public/genre/{genre}` | 200 |
| `/api/v1/indie/public/genre/{genre}` | 200 |
| `/api/v1/indie/public/genres` | 200 |
| `/api/v1/indie/public/genres` | 200 |
| `/api/v1/indie/public/sitemap.xml` | 200 |
| `/api/v1/indie/public/sitemap.xml` | 200 |
| `/api/v1/indie/reading-lists` | 401 |
| `/api/v1/indie/reading-lists/` | 401 |
| `/api/v1/indie/reading-lists/{list_id}` | 401 |
| `/api/v1/indie/reading-lists/{list_id}` | 401 |
| `/api/v1/indie/recommendations` | 401 |
| `/api/v1/indie/settings/all` | 401 |
| `/api/v1/indie/settings/public` | 200 |
| `/api/v1/indie/similar-to/{ebook_id}` | 200 |
| `/api/v1/indie/staff/author-lists` | 401 |
| `/api/v1/indie/staff/author-lists/{list_id}` | 401 |
| `/api/v1/indie/staff/authors/pending` | 401 |
| `/api/v1/indie/staff/auto-returned` | 401 |
| `/api/v1/indie/staff/ebooks/{ebook_id}` | 401 |
| `/api/v1/indie/staff/ebooks/{ebook_id}/marc` | 401 |
| `/api/v1/indie/staff/ebooks/{ebook_id}/marc/export` | 401 |
| `/api/v1/indie/staff/marc/pending-cataloging` | 401 |
| `/api/v1/indie/staff/preorders/interest` | 401 |
| `/api/v1/indie/staff/review-queue` | 401 |
| `/api/v1/indie/tax/1099-status` | 401 |
| `/api/v1/indie/tax/compliance-status` | 401 |
| `/api/v1/indie/top-rated` | 200 |
| `/api/v1/indie/trending` | 200 |
| `/api/v1/indie/trending` | 000 **FAIL** |
| `/api/v1/indie/updates/author/{author_id}` | 200 |
| `/api/v1/indie/updates/feed` | 401 |
| `/api/v1/indie/updates/mine` | 401 |
| `/api/v1/indie/updates/pending` | 401 |
| `/api/v1/indie/updates/recent` | 200 |
| `/api/v1/indie/updates/types` | 401 |
| `/api/v1/indie/vault/admin/orders` | 401 |
| `/api/v1/indie/vault/admin/revenue` | 401 |
| `/api/v1/indie/vault/cards` | 401 |
| `/api/v1/indie/vault/cards/{card_id}` | 401 |
| `/api/v1/indie/vault/cards/{card_id}/download` | 401 |
| `/api/v1/indie/vault/orders` | 401 |
| `/api/v1/indie/vault/orders/{order_id}` | 401 |
| `/api/v1/indie/verification/my-evidence` | 401 |
| `/api/v1/indie/verification/my-level` | 401 |
| `/api/v1/indie/verification/staff/queue` | 401 |
| `/api/v1/intellectual-freedom-resources` | 200 |
| `/api/v1/intellectual-freedom-resources/{resource_id}` | 200 |
| `/api/v1/inventory/audits` | 401 |
| `/api/v1/inventory/audits/{audit_id}` | 401 |
| `/api/v1/inventory/audits/{audit_id}/complete` | 401 |
| `/api/v1/inventory/audits/{audit_id}/scan` | 401 |
| `/api/v1/inventory/copies` | 401 |
| `/api/v1/inventory/copies/{copy_id}` | 401 |
| `/api/v1/inventory/copies/{copy_id}/condition` | 401 |
| `/api/v1/inventory/copies/{copy_id}/condition-history` | 401 |
| `/api/v1/inventory/copies/{copy_id}/repair` | 401 |
| `/api/v1/inventory/copies/{copy_id}/withdraw` | 401 |
| `/api/v1/inventory/dashboard` | 401 |
| `/api/v1/inventory/lookup/{barcode}` | 401 |
| `/api/v1/inventory/sections` | 401 |
| `/api/v1/inventory/sections/{location}/items` | 401 |
| `/api/v1/item-issues` | 401 |
| `/api/v1/item-issues/stats/summary` | 401 |
| `/api/v1/knowledge` | 200 |
| `/api/v1/knowledge-pipeline/admin/retention-stats` | 401 |
| `/api/v1/knowledge-pipeline/conflicts` | 401 |
| `/api/v1/knowledge-pipeline/entries/{entry_id}/history` | 401 |
| `/api/v1/knowledge-pipeline/patron-opt-out/status` | 401 |
| `/api/v1/knowledge-pipeline/stats` | 401 |
| `/api/v1/knowledge-pipeline/training/export` | 401 |
| `/api/v1/knowledge-pipeline/training/readiness/{persona_domain}` | 401 |
| `/api/v1/knowledge-pipeline/training/review-queue` | 401 |
| `/api/v1/knowledge-pipeline/training/stats` | 401 |
| `/api/v1/knowledge/admin/entries/stats/summary` | 401 |
| `/api/v1/knowledge/admin/entries/{entry_id}` | 401 |
| `/api/v1/knowledge/faqs` | 200 |
| `/api/v1/knowledge/read-alikes` | 200 |
| `/api/v1/knowledge/{entry_id}` | 200 |
| `/api/v1/law-enforcement/reports/transparency/{year}` | 401 |
| `/api/v1/law-enforcement/requests` | 401 |
| `/api/v1/law-enforcement/requests/{request_id}` | 401 |
| `/api/v1/law-enforcement/requests/{request_id}/audit-log` | 401 |
| `/api/v1/law-enforcement/requests/{request_id}/checklist` | 401 |
| `/api/v1/law-enforcement/stats` | 401 |
| `/api/v1/law-enforcement/templates` | 401 |
| `/api/v1/law-enforcement/templates/{template_id}/render/{request_id}` | 401 |
| `/api/v1/learning-paths` | 200 |
| `/api/v1/learning-paths/courses/{path_course_id}` | 401 |
| `/api/v1/learning-paths/enrollments/my` | 401 |
| `/api/v1/learning-paths/{path_id}` | 404 |
| `/api/v1/learning-platform/analytics/courses/{course_id}` | 401 |
| `/api/v1/learning-platform/analytics/summary` | 401 |
| `/api/v1/learning-platform/assessments` | 401 |
| `/api/v1/learning-platform/badges` | 401 |
| `/api/v1/learning-platform/badges/earned` | 401 |
| `/api/v1/learning-platform/dashboard` | 401 |
| `/api/v1/learning-platform/interests` | 401 |
| `/api/v1/learning-platform/milestones` | 401 |
| `/api/v1/learning-platform/milestones/{milestone_id}` | 401 |
| `/api/v1/learning-platform/objectives` | 401 |
| `/api/v1/learning-platform/recommendations/courses` | 401 |
| `/api/v1/learning-platform/recommendations/paths` | 401 |
| `/api/v1/learning-platform/reports/latest` | 401 |
| `/api/v1/learning-platform/reports/my-learning` | 401 |
| `/api/v1/learning-platform/sessions/history` | 401 |
| `/api/v1/learning-platform/streak` | 401 |
| `/api/v1/learning/admin/courses` | 401 |
| `/api/v1/learning/admin/feedback` | 401 |
| `/api/v1/learning/certificates` | 401 |
| `/api/v1/learning/certificates/{cert_number}/verify` | 404 |
| `/api/v1/learning/certificates/{course_id}/download` | 401 |
| `/api/v1/learning/courses` | 200 |
| `/api/v1/learning/courses/{course_id}` | 404 |
| `/api/v1/learning/courses/{course_id}/certificate` | 401 |
| `/api/v1/learning/courses/{course_id}/certificate/pdf` | 401 |
| `/api/v1/learning/courses/{course_id}/enroll` | 401 |
| `/api/v1/learning/courses/{course_id}/modules` | 401 |
| `/api/v1/learning/courses/{course_id}/prerequisites` | 404 |
| `/api/v1/learning/courses/{course_id}/reviews` | 404 |
| `/api/v1/learning/external-resources` | 200 |
| `/api/v1/learning/external-resources/user/enrollments` | 401 |
| `/api/v1/learning/external-resources/{resource_id}` | 404 |
| `/api/v1/learning/external-resources/{resource_id}/click` | 401 |
| `/api/v1/learning/external-resources/{resource_id}/complete` | 401 |
| `/api/v1/learning/external-resources/{resource_id}/rate` | 401 |
| `/api/v1/learning/gamification/achievements` | 401 |
| `/api/v1/learning/gamification/analytics` | 401 |
| `/api/v1/learning/gamification/my-achievements` | 401 |
| `/api/v1/learning/gamification/stats` | 401 |
| `/api/v1/learning/gamification/weekly-activity` | 401 |
| `/api/v1/learning/lessons/{lesson_id}` | 401 |
| `/api/v1/learning/lessons/{lesson_id}/complete` | 401 |
| `/api/v1/learning/lessons/{lesson_id}/quiz/start` | 401 |
| `/api/v1/learning/lessons/{lesson_id}/quiz/submit` | 401 |
| `/api/v1/learning/my-bookmarks` | 401 |
| `/api/v1/learning/my-courses` | 401 |
| `/api/v1/learning/my-recent-courses` | 401 |
| `/api/v1/learning/preferences` | 401 |
| `/api/v1/learning/progress/{course_id}` | 401 |
| `/api/v1/legal/bankruptcy/courts` | 200 |
| `/api/v1/legal/bankruptcy/recent` | 200 |
| `/api/v1/legal/bankruptcy/search` | 422 |
| `/api/v1/legal/clinics` | 200 |
| `/api/v1/legal/clinics/registrations/{registration_id}` | 404 |
| `/api/v1/legal/clinics/upcoming` | 200 |
| `/api/v1/legal/clinics/{clinic_id}` | 404 |
| `/api/v1/legal/clinics/{clinic_id}/register` | 500 **BUG** |
| `/api/v1/legal/collections` | 500 **BUG** |
| `/api/v1/legal/collections/slug/{slug}` | 404 |
| `/api/v1/legal/collections/{collection_id}` | 500 **BUG** |
| `/api/v1/legal/collections/{collection_id}/analytics` | 401 |
| `/api/v1/legal/collections/{collection_id}/related` | 500 **BUG** |
| `/api/v1/legal/compliance/requirements` | 401 |
| `/api/v1/legal/compliance/requirements/{requirement_id}` | 401 |
| `/api/v1/legal/compliance/requirements/{requirement_id}/checklist` | 401 |
| `/api/v1/legal/courts` | 200 |
| `/api/v1/legal/courts/{court_id}` | 404 |
| `/api/v1/legal/deadlines/calculate` | 200 |
| `/api/v1/legal/deadlines/rules` | 200 |
| `/api/v1/legal/disclaimer` | 200 |
| `/api/v1/legal/documents` | 401 |
| `/api/v1/legal/documents/{document_id}` | 401 |
| `/api/v1/legal/documents/{document_id}/audit-log` | 401 |
| `/api/v1/legal/documents/{document_id}/versions` | 401 |
| `/api/v1/legal/emergency` | 200 |
| `/api/v1/legal/expungement/check` | 401 |
| `/api/v1/legal/fee-waiver/check` | 200 |
| `/api/v1/legal/feedback` | 500 **BUG** |
| `/api/v1/legal/forms` | 200 |
| `/api/v1/legal/forms/search` | 200 |
| `/api/v1/legal/forms/{form_id}` | 404 |
| `/api/v1/legal/forms/{form_id}/download` | 500 **BUG** |
| `/api/v1/legal/glossary` | 200 |
| `/api/v1/legal/glossary/{slug}` | 404 |
| `/api/v1/legal/guides` | 200 |
| `/api/v1/legal/guides/slug/{slug}` | 404 |
| `/api/v1/legal/guides/{guide_id}` | 404 |
| `/api/v1/legal/guides/{guide_id}/helpful` | 500 **BUG** |
| `/api/v1/legal/guides/{guide_id}/publish` | 500 **BUG** |
| `/api/v1/legal/know-your-rights` | 200 |
| `/api/v1/legal/know-your-rights/{slug}` | 404 |
| `/api/v1/legal/packets` | 200 |
| `/api/v1/legal/packets/slug/{slug}` | 404 |
| `/api/v1/legal/packets/{packet_id}` | 500 **BUG** |
| `/api/v1/legal/providers` | 500 **BUG** |
| `/api/v1/legal/providers/{provider_id}` | 404 |
| `/api/v1/legal/reporting/alerts` | 401 |
| `/api/v1/legal/reporting/compliance-summary` | 401 |
| `/api/v1/legal/reporting/dashboard` | 401 |
| `/api/v1/legal/reporting/enforcement-tracking` | 401 |
| `/api/v1/legal/reporting/regulatory-changes` | 401 |
| `/api/v1/legal/reviews/audit-log` | 401 |
| `/api/v1/legal/reviews/cycles` | 401 |
| `/api/v1/legal/reviews/cycles/{cycle_id}` | 401 |
| `/api/v1/legal/reviews/dashboard` | 401 |
| `/api/v1/legal/staff/guidelines` | 401 |
| `/api/v1/legal/staff/guidelines/{slug}` | 401 |
| `/api/v1/legal/topics` | 200 |
| `/api/v1/legal/topics/slug/{slug}` | 404 |
| `/api/v1/legal/topics/tree` | 200 |
| `/api/v1/legal/topics/{topic_id}` | 404 |
| `/api/v1/legal/wizard/{session_token}/progress` | 404 |
| `/api/v1/library-agents/` | 200 |
| `/api/v1/library-agents/chat-sessions` | 401 |
| `/api/v1/library-agents/chat-sessions/{session_id}/messages` | 401 |
| `/api/v1/library-agents/knowledge/search` | 422 |
| `/api/v1/library-agents/name/{agent_name}` | 404 |
| `/api/v1/library-agents/{agent_id}` | 200 |
| `/api/v1/library-documents` | 401 |
| `/api/v1/library-documents/stats` | 401 |
| `/api/v1/library-documents/{document_id}` | 401 |
| `/api/v1/library-hours/` | 200 |
| `/api/v1/library-hours/is-open` | 200 |
| `/api/v1/library-hours/overrides` | 401 |
| `/api/v1/librivox/audiobooks/{book_id}` | 404 |
| `/api/v1/librivox/search` | 200 |
| `/api/v1/librivox/stats` | 401 |
| `/api/v1/lifecycle/item-copy/{copy_id}` | 401 |
| `/api/v1/lifecycle/item/{item_id}` | 401 |
| `/api/v1/lifecycle/search` | 401 |
| `/api/v1/link-health/alerts` | 401 |
| `/api/v1/link-health/broken` | 401 |
| `/api/v1/link-health/check` | 401 |
| `/api/v1/link-health/check/external-resources` | 401 |
| `/api/v1/link-health/check/lesson-resources` | 401 |
| `/api/v1/link-health/check/platforms` | 401 |
| `/api/v1/link-health/cleanup` | 401 |
| `/api/v1/link-health/config` | 401 |
| `/api/v1/link-health/degraded` | 401 |
| `/api/v1/link-health/history` | 401 |
| `/api/v1/link-health/stats` | 401 |
| `/api/v1/linked-data/authority-links` | 200 |
| `/api/v1/linked-data/authority-links/lookup/{source}/{authority_id}` | 400 |
| `/api/v1/linked-data/contributors/{contributor_id}` | 404 |
| `/api/v1/linked-data/instances` | 200 |
| `/api/v1/linked-data/instances/{instance_id}` | 404 |
| `/api/v1/linked-data/items` | 200 |
| `/api/v1/linked-data/items/{item_id}` | 404 |
| `/api/v1/linked-data/schema-org/catalog/{catalog_item_id}` | 200 |
| `/api/v1/linked-data/schema-org/instance/{instance_id}` | 404 |
| `/api/v1/linked-data/schema-org/library` | 200 |
| `/api/v1/linked-data/schema-org/work/{work_id}` | 500 **BUG** |
| `/api/v1/linked-data/subjects/{subject_id}` | 404 |
| `/api/v1/linked-data/works` | 500 **BUG** |
| `/api/v1/linked-data/works/{work_id}` | 500 **BUG** |
| `/api/v1/lists` | 401 |
| `/api/v1/lists/{list_id}` | 401 |
| `/api/v1/literacy/cohorts/{cohort_id}` | 200 |
| `/api/v1/literacy/learners` | 422 |
| `/api/v1/literacy/learners/{learner_id}` | 200 |
| `/api/v1/literacy/learners/{learner_id}/goals` | 200 |
| `/api/v1/literacy/learners/{learner_id}/progress` | 200 |
| `/api/v1/literacy/matches/{match_id}` | 500 **BUG** |
| `/api/v1/literacy/outcomes` | 200 |
| `/api/v1/literacy/outcomes/ged-completions` | 200 |
| `/api/v1/literacy/reports/impact` | 422 |
| `/api/v1/literacy/reports/outcomes` | 200 |
| `/api/v1/literacy/sessions` | 200 |
| `/api/v1/literacy/sessions/{session_id}` | 200 |
| `/api/v1/literacy/tutors/search` | 422 |
| `/api/v1/literacy/tutors/{tutor_id}` | 500 **BUG** |
| `/api/v1/literacy/tutors/{tutor_id}/availability` | 200 |
| `/api/v1/literacy/tutors/{tutor_id}/training-history` | 200 |
| `/api/v1/lost-items` | 401 |
| `/api/v1/lost-items/auto-convert` | 401 |
| `/api/v1/lost-items/found` | 401 |
| `/api/v1/lost-items/mark` | 401 |
| `/api/v1/lost-items/{record_id}/write-off` | 401 |
| `/api/v1/makerspace/certifications/types` | 200 |
| `/api/v1/makerspace/certifications/types/{type_id}` | 200 |
| `/api/v1/makerspace/jobs/number/{job_number}` | 401 |
| `/api/v1/makerspace/jobs/{job_id}` | 401 |
| `/api/v1/makerspace/my/certifications` | 401 |
| `/api/v1/makerspace/my/jobs` | 401 |
| `/api/v1/makerspace/my/reservations` | 401 |
| `/api/v1/makerspace/my/waitlist` | 401 |
| `/api/v1/makerspace/my/workshops` | 401 |
| `/api/v1/makerspace/queue` | 200 |
| `/api/v1/makerspace/reservations/{reservation_id}` | 401 |
| `/api/v1/makerspace/resource-types` | 200 |
| `/api/v1/makerspace/resources` | 200 |
| `/api/v1/makerspace/resources/{resource_id}` | 200 |
| `/api/v1/makerspace/resources/{resource_id}/availability` | 422 |
| `/api/v1/makerspace/resources/{resource_id}/dynamic-availability` | 422 |
| `/api/v1/makerspace/resources/{resource_id}/operating-hours` | 200 |
| `/api/v1/makerspace/waitlist/{waitlist_id}/position` | 401 |
| `/api/v1/makerspace/workshops` | 200 |
| `/api/v1/makerspace/workshops/{workshop_id}` | 200 |
| `/api/v1/manga-cataloging/isbn/{isbn}/cover` | 401 |
| `/api/v1/manga-cataloging/isbn/{isbn}/lookup` | 401 |
| `/api/v1/manga-cataloging/series/{series_title}/info` | 401 |
| `/api/v1/manga-cataloging/stats` | 401 |
| `/api/v1/manga-cataloging/templates` | 401 |
| `/api/v1/manga-cataloging/templates/{template_id}` | 401 |
| `/api/v1/manga-cataloging/volumes` | 401 |
| `/api/v1/manga-cataloging/volumes/{volume_id}` | 401 |
| `/api/v1/manybooks/books/{book_id}` | 404 |
| `/api/v1/manybooks/search` | 200 |
| `/api/v1/manybooks/stats` | 401 |
| `/api/v1/marc-batch/export/{job_id}/download` | 401 |
| `/api/v1/marc-batch/jobs` | 401 |
| `/api/v1/marketing-hub/ai-status` | 401 |
| `/api/v1/marketing-hub/events` | 401 |
| `/api/v1/marketing-hub/history` | 401 |
| `/api/v1/marketing-hub/programs` | 401 |
| `/api/v1/marketing/admin/interests` | 401 |
| `/api/v1/marketing/alerts` | 401 |
| `/api/v1/marketing/alerts/{alert_id}` | 401 |
| `/api/v1/marketing/interests` | 200 |
| `/api/v1/marketing/interests/mine` | 401 |
| `/api/v1/marketing/newsletter/status` | 401 |
| `/api/v1/marketing/preferences` | 422 |
| `/api/v1/marketing/unsubscribe` | 422 |
| `/api/v1/material-costs` | 200 |
| `/api/v1/material-costs/summary` | 200 |
| `/api/v1/mending-queue` | 401 |
| `/api/v1/meta-tags` | 422 |
| `/api/v1/meta-tags/preview` | 422 |
| `/api/v1/migration-project/` | 401 |
| `/api/v1/migration-project/{project_id}` | 401 |
| `/api/v1/migration-project/{project_id}/report` | 401 |
| `/api/v1/migration/history` | 401 |
| `/api/v1/migration/{job_id}/preview` | 401 |
| `/api/v1/migration/{job_id}/status` | 401 |
| `/api/v1/navigation` | 401 |
| `/api/v1/navigation/check-access/{path:path}` | 401 |
| `/api/v1/notifications/digest-config` | 401 |
| `/api/v1/notifications/live` | 401 |
| `/api/v1/notifications/live/unread-count` | 401 |
| `/api/v1/notifications/preferences` | 401 |
| `/api/v1/notifications/preferences` | 401 |
| `/api/v1/notifications/quiet-hours` | 401 |
| `/api/v1/notifications/templates` | 401 |
| `/api/v1/onboarding` | 401 |
| `/api/v1/onboarding/config/checklist-categories` | 401 |
| `/api/v1/onboarding/config/feedback-types` | 401 |
| `/api/v1/onboarding/config/follow-up-periods` | 401 |
| `/api/v1/onboarding/config/periods` | 401 |
| `/api/v1/onboarding/me` | 401 |
| `/api/v1/onboarding/policies` | 401 |
| `/api/v1/onboarding/progress/summary` | 401 |
| `/api/v1/onboarding/systems` | 401 |
| `/api/v1/onboarding/{onboarding_id}` | 401 |
| `/api/v1/onboarding/{onboarding_id}/introduction-announcements` | 401 |
| `/api/v1/open-library/books/{book_id}` | 404 |
| `/api/v1/open-library/search` | 200 |
| `/api/v1/open-library/stats` | 401 |
| `/api/v1/open-library/sync/status` | 401 |
| `/api/v1/organization-features` | 200 |
| `/api/v1/organization-features/check/{feature_name}` | 200 |
| `/api/v1/outreach/bulk-checkouts` | 401 |
| `/api/v1/outreach/bulk-checkouts/{checkout_id}` | 401 |
| `/api/v1/outreach/dashboard` | 401 |
| `/api/v1/outreach/deposits` | 401 |
| `/api/v1/outreach/institutional-cards` | 401 |
| `/api/v1/outreach/institutional-cards/{card_id}` | 401 |
| `/api/v1/outreach/institutional-cards/{card_id}/checkouts` | 401 |
| `/api/v1/outreach/partners` | 401 |
| `/api/v1/outreach/partners/{partner_id}` | 401 |
| `/api/v1/outreach/partners/{partner_id}/contacts` | 401 |
| `/api/v1/outreach/statistics` | 401 |
| `/api/v1/outreach/statistics/monthly` | 401 |
| `/api/v1/outreach/visits` | 401 |
| `/api/v1/outreach/visits/{visit_id}` | 401 |
| `/api/v1/panic-alerts` | 401 |
| `/api/v1/panic-alerts/preferences/me` | 401 |
| `/api/v1/panic-alerts/stats/overview` | 401 |
| `/api/v1/panic-alerts/user/recent` | 401 |
| `/api/v1/panic-alerts/{alert_id}` | 401 |
| `/api/v1/panic-alerts/{alert_id}/timeline` | 401 |
| `/api/v1/parent-onboarding/care-assignments` | 401 |
| `/api/v1/parent-onboarding/care-assignments/{assignment_id}` | 401 |
| `/api/v1/parent-onboarding/care-assignments/{assignment_id}/check-ins` | 401 |
| `/api/v1/parent-onboarding/childcare/sessions` | 401 |
| `/api/v1/parent-onboarding/connection-groups` | 500 **BUG** |
| `/api/v1/parent-onboarding/connection-groups/{group_id}` | 500 **BUG** |
| `/api/v1/parent-onboarding/dashboard` | 401 |
| `/api/v1/parent-onboarding/home-visits` | 401 |
| `/api/v1/parent-onboarding/home-visits/{visit_id}` | 401 |
| `/api/v1/parent-onboarding/resource-guide/sections` | 200 |
| `/api/v1/parent-onboarding/service-enrollments` | 401 |
| `/api/v1/parent-onboarding/sessions` | 401 |
| `/api/v1/parent-onboarding/sessions/{session_id}` | 401 |
| `/api/v1/partner-collaboration/agreements/partner/{partner_id}` | 401 |
| `/api/v1/partner-collaboration/contacts/partner/{partner_id}` | 401 |
| `/api/v1/partner-collaboration/events/partner/{partner_id}` | 401 |
| `/api/v1/partner-collaboration/grants` | 401 |
| `/api/v1/partner-collaboration/impact-reports/partner/{partner_id}` | 401 |
| `/api/v1/partner-collaboration/meetings/partner/{partner_id}` | 401 |
| `/api/v1/partner-collaboration/programs/partner/{partner_id}` | 401 |
| `/api/v1/partner-collaboration/recognition/partner/{partner_id}` | 401 |
| `/api/v1/partner-collaboration/resource-requests/partner/{partner_id}` | 401 |
| `/api/v1/partner-collaboration/thank-you/partner/{partner_id}` | 401 |
| `/api/v1/patron-requests/libraries/search` | 422 |
| `/api/v1/patron-requests/stats/{library_directory_id}` | 404 |
| `/api/v1/patron-tags` | 401 |
| `/api/v1/patron/account` | 401 |
| `/api/v1/patron/account/transactions` | 401 |
| `/api/v1/patron/claims-returned/` | 401 |
| `/api/v1/patron/claims-returned/eligible-checkouts` | 401 |
| `/api/v1/patron/claims-returned/policy` | 401 |
| `/api/v1/patron/claims-returned/{claim_id}` | 401 |
| `/api/v1/patron/preferences` | 401 |
| `/api/v1/patron/preferences/{patron_id}` | 401 |
| `/api/v1/patron/profile` | 401 |
| `/api/v1/patron/profile/fines` | 401 |
| `/api/v1/patron/profile/fines/{fine_id}/payments` | 401 |
| `/api/v1/patrons/me/onboarding-status` | 422 |
| `/api/v1/perfectionism-antidotes/antidotes` | 200 |
| `/api/v1/perfectionism-antidotes/antidotes/{antidote_type}` | 400 |
| `/api/v1/perfectionism-antidotes/coaching-sessions` | 401 |
| `/api/v1/perfectionism-antidotes/manager/balance-model` | 401 |
| `/api/v1/perfectionism-antidotes/milestones` | 401 |
| `/api/v1/perfectionism-antidotes/reminders/pending` | 401 |
| `/api/v1/perfectionism-antidotes/user/antidotes` | 401 |
| `/api/v1/permissions` | 401 |
| `/api/v1/permissions/{permission_id}` | 401 |
| `/api/v1/pls-export/preview` | 401 |
| `/api/v1/print/alerts` | 401 |
| `/api/v1/print/jobs` | 401 |
| `/api/v1/print/jobs/{job_id}` | 401 |
| `/api/v1/print/jobs/{job_id}/preview` | 401 |
| `/api/v1/print/my-jobs` | 401 |
| `/api/v1/print/printers` | 401 |
| `/api/v1/print/printers/{printer_id}/stats` | 401 |
| `/api/v1/print/queue` | 401 |
| `/api/v1/print/quota` | 401 |
| `/api/v1/print/release-station/{station_id}` | 200 |
| `/api/v1/privacy/account` | 401 |
| `/api/v1/privacy/account/cancel-deletion` | 401 |
| `/api/v1/privacy/account/deletion-eligibility` | 401 |
| `/api/v1/privacy/account/request-deletion` | 401 |
| `/api/v1/privacy/child/consent` | 401 |
| `/api/v1/privacy/child/register` | 401 |
| `/api/v1/privacy/child/resend-consent` | 401 |
| `/api/v1/privacy/children` | 401 |
| `/api/v1/privacy/consent-records` | 401 |
| `/api/v1/privacy/corrections` | 401 |
| `/api/v1/privacy/data-sharing` | 401 |
| `/api/v1/privacy/deletion-verification` | 401 |
| `/api/v1/privacy/export` | 401 |
| `/api/v1/privacy/export/complete` | 401 |
| `/api/v1/privacy/settings` | 401 |
| `/api/v1/privacy/staff/patron/{patron_id}/deletion-eligibility` | 401 |
| `/api/v1/processing/queue` | 401 |
| `/api/v1/processing/queue/stats` | 401 |
| `/api/v1/professional-judgment/committees` | 401 |
| `/api/v1/professional-judgment/committees/{committee_id}` | 401 |
| `/api/v1/professional-judgment/committees/{committee_id}/members` | 401 |
| `/api/v1/professional-judgment/development/activities` | 401 |
| `/api/v1/professional-judgment/development/plans/me` | 401 |
| `/api/v1/professional-judgment/development/plans/{plan_id}` | 401 |
| `/api/v1/professional-judgment/expertise` | 401 |
| `/api/v1/professional-judgment/expertise/me` | 401 |
| `/api/v1/professional-judgment/feedback` | 401 |
| `/api/v1/professional-judgment/feedback/{feedback_id}` | 401 |
| `/api/v1/professional-judgment/overrides` | 401 |
| `/api/v1/professional-judgment/overrides/{override_id}` | 401 |
| `/api/v1/professional-judgment/projects` | 401 |
| `/api/v1/professional-judgment/projects/{project_id}` | 401 |
| `/api/v1/professional-judgment/recognitions/{staff_id}` | 401 |
| `/api/v1/program-planning/evaluations/by-plan/{plan_id}` | 401 |
| `/api/v1/program-planning/marketing-reminders` | 401 |
| `/api/v1/program-planning/plans/by-program/{program_id}` | 401 |
| `/api/v1/program-planning/plans/{plan_id}` | 401 |
| `/api/v1/program-planning/success-metrics` | 401 |
| `/api/v1/program-planning/supply-items/{plan_id}` | 401 |
| `/api/v1/program-planning/templates` | 401 |
| `/api/v1/program-planning/templates/{template_id}` | 401 |
| `/api/v1/pto-promotion/dashboard` | 401 |
| `/api/v1/pto-promotion/gradual-return/{request_id}` | 401 |
| `/api/v1/pto-promotion/pre-vacation-triage/{request_id}` | 401 |
| `/api/v1/pto/balance` | 401 |
| `/api/v1/pto/calendar` | 401 |
| `/api/v1/pto/conflicts` | 401 |
| `/api/v1/pto/reminders` | 401 |
| `/api/v1/pto/requests` | 401 |
| `/api/v1/pto/requests/{request_id}` | 401 |
| `/api/v1/pto/requests/{request_id}/delegation` | 401 |
| `/api/v1/pto/requests/{request_id}/inbox-return` | 401 |
| `/api/v1/pto/team-coverage` | 401 |
| `/api/v1/pto/upcoming` | 401 |
| `/api/v1/public-records` | 401 |
| `/api/v1/public-records/disclosure-log/{year}` | 401 |
| `/api/v1/public-records/overdue` | 401 |
| `/api/v1/public-records/statistics/{year}` | 401 |
| `/api/v1/public-records/{request_id}` | 401 |
| `/api/v1/public-records/{request_id}/audit-log` | 401 |
| `/api/v1/public-records/{request_id}/redactions` | 401 |
| `/api/v1/public/stats/monthly-trends` | 200 |
| `/api/v1/public/stats/overview` | 200 |
| `/api/v1/public/stats/popular-items` | 200 |
| `/api/v1/publishers` | 200 |
| `/api/v1/publishers/collection-development/{publisher_id}` | 500 **BUG** |
| `/api/v1/publishers/magazines` | 422 |
| `/api/v1/publishers/metadata/{work_id}` | 200 |
| `/api/v1/publishers/new-releases/{publisher_id}` | 500 **BUG** |
| `/api/v1/publishers/series` | 422 |
| `/api/v1/publishers/works/{work_id}/serializations` | 200 |
| `/api/v1/publishers/{publisher_id}` | 200 |
| `/api/v1/purchase-requests/check-duplicate` | 401 |
| `/api/v1/purchase-requests/decline-templates` | 401 |
| `/api/v1/purchase-requests/mine` | 401 |
| `/api/v1/purchase-requests/mine/{request_id}` | 401 |
| `/api/v1/purchase-requests/queue` | 401 |
| `/api/v1/purchase-requests/queue/{request_id}` | 401 |
| `/api/v1/purchase-requests/stats` | 401 |
| `/api/v1/reading-activity` | 401 |
| `/api/v1/reading-goals` | 404 |
| `/api/v1/reading-goals/{year}/progress` | 404 |
| `/api/v1/reading-lists/public` | 200 |
| `/api/v1/reading-lists/public/search/creators` | 422 |
| `/api/v1/reading-lists/public/stats/trending` | 200 |
| `/api/v1/reading-lists/public/{list_id}/preview` | 200 |
| `/api/v1/reading-lists/share/{token}` | 400 |
| `/api/v1/reading-milestones` | 401 |
| `/api/v1/reading-minutes/leaderboard` | 401 |
| `/api/v1/reading-minutes/status` | 401 |
| `/api/v1/reading-programs` | 200 |
| `/api/v1/reading-programs/join` | 401 |
| `/api/v1/reading-programs/log-entries` | 401 |
| `/api/v1/reading-programs/log-entries-with-achievements` | 401 |
| `/api/v1/reading-programs/log-entries/my` | 401 |
| `/api/v1/reading-programs/log-reading` | 401 |
| `/api/v1/reading-programs/my-programs` | 401 |
| `/api/v1/reading-programs/programs` | 200 |
| `/api/v1/reading-programs/programs/{program_id}` | 200 |
| `/api/v1/reading-programs/programs/{program_id}/leaderboard` | 401 |
| `/api/v1/reading-programs/progress` | 401 |
| `/api/v1/reading-programs/progress/{registration_id}` | 401 |
| `/api/v1/reading-programs/registrations` | 401 |
| `/api/v1/reading-programs/registrations/my` | 401 |
| `/api/v1/reading-programs/registrations/{registration_id}/badges` | 401 |
| `/api/v1/reading-programs/registrations/{registration_id}/streak` | 401 |
| `/api/v1/reading-progress/all/latest` | 401 |
| `/api/v1/reading-progress/{catalog_item_id}` | 401 |
| `/api/v1/reading-progress/{catalog_item_id}/pace` | 401 |
| `/api/v1/reading-status` | 401 |
| `/api/v1/reading-status/stats` | 401 |
| `/api/v1/reading/achievements` | 401 |
| `/api/v1/reading/balance` | 401 |
| `/api/v1/reading/certificates/admin/certificates` | 401 |
| `/api/v1/reading/certificates/my/certificates` | 401 |
| `/api/v1/reading/certificates/{certificate_code}` | 404 |
| `/api/v1/reading/certificates/{certificate_code}/download` | 401 |
| `/api/v1/reading/community` | 401 |
| `/api/v1/reading/history` | 401 |
| `/api/v1/reading/insights/genre-breakdown` | 401 |
| `/api/v1/reading/insights/heatmap` | 401 |
| `/api/v1/reading/insights/summary` | 401 |
| `/api/v1/reading/insights/velocity` | 401 |
| `/api/v1/reading/insights/year-in-review` | 401 |
| `/api/v1/reading/leaderboard` | 401 |
| `/api/v1/reading/leaderboards/` | 401 |
| `/api/v1/reading/leaderboards/programs/{program_id}/leaderboards` | 401 |
| `/api/v1/reading/leaderboards/{leaderboard_id}` | 401 |
| `/api/v1/reading/leaderboards/{leaderboard_id}/my-rank` | 401 |
| `/api/v1/reading/leaderboards/{leaderboard_id}/top` | 401 |
| `/api/v1/reading/logs` | 401 |
| `/api/v1/reading/my-stats` | 401 |
| `/api/v1/reading/pending` | 401 |
| `/api/v1/reading/prizes/admin/redemptions` | 401 |
| `/api/v1/reading/prizes/my/redemptions` | 401 |
| `/api/v1/reading/prizes/prizes/{prize_id}` | 401 |
| `/api/v1/reading/prizes/programs/{program_id}/prizes` | 401 |
| `/api/v1/reading/stats` | 401 |
| `/api/v1/reading/verify/{code}` | 404 |
| `/api/v1/releases/authors` | 401 |
| `/api/v1/releases/authors/create-and-follow` | 401 |
| `/api/v1/releases/authors/search` | 401 |
| `/api/v1/releases/librarian/create-po` | 401 |
| `/api/v1/releases/librarian/refresh-all` | 401 |
| `/api/v1/releases/librarian/refresh-author/{author_id}` | 401 |
| `/api/v1/releases/librarian/releases` | 401 |
| `/api/v1/releases/my-releases` | 401 |
| `/api/v1/releases/staff/authors` | 401 |
| `/api/v1/repairs` | 401 |
| `/api/v1/repairs/dashboard` | 401 |
| `/api/v1/repairs/{repair_id}` | 401 |
| `/api/v1/reports` | 401 |
| `/api/v1/reports/analytics/circulation-trends` | 401 |
| `/api/v1/reports/analytics/drifting-items` | 401 |
| `/api/v1/reports/analytics/popular-items` | 401 |
| `/api/v1/reports/analytics/top-readers` | 401 |
| `/api/v1/reports/charges-by-type` | 401 |
| `/api/v1/reports/circulation/daily` | 401 |
| `/api/v1/reports/circulation/fines` | 401 |
| `/api/v1/reports/circulation/holds` | 401 |
| `/api/v1/reports/circulation/overdue` | 401 |
| `/api/v1/reports/circulation/popular` | 401 |
| `/api/v1/reports/circulation/trends` | 401 |
| `/api/v1/reports/export` | 401 |
| `/api/v1/reports/export/{report_type}` | 401 |
| `/api/v1/reports/financial-summary` | 401 |
| `/api/v1/reports/inventory-summary` | 401 |
| `/api/v1/reports/inventory/summary` | 401 |
| `/api/v1/reports/lost-by-category` | 401 |
| `/api/v1/reports/lost-by-location` | 401 |
| `/api/v1/reports/monthly-trend` | 401 |
| `/api/v1/reports/patron-risk` | 401 |
| `/api/v1/review-responses/event/{review_id}` | 200 |
| `/api/v1/review-responses/indie-ebook/{borrow_id}` | 200 |
| `/api/v1/reviews/catalog-item/{catalog_item_id}` | 200 |
| `/api/v1/reviews/me` | 401 |
| `/api/v1/reviews/staff` | 200 |
| `/api/v1/rfid/batch-checkin` | 401 |
| `/api/v1/rfid/batch-checkout` | 401 |
| `/api/v1/rfid/dashboard` | 401 |
| `/api/v1/rfid/readers` | 401 |
| `/api/v1/rfid/readers/{reader_id}` | 401 |
| `/api/v1/rfid/security/alerts` | 401 |
| `/api/v1/rfid/sessions/{session_id}` | 401 |
| `/api/v1/rfid/sessions/{session_id}/scans` | 401 |
| `/api/v1/rfid/shelf-read/{session_id}/results` | 401 |
| `/api/v1/rfid/simulator/auto-scan/start` | 401 |
| `/api/v1/rfid/simulator/auto-scan/status` | 401 |
| `/api/v1/rfid/simulator/auto-scan/stop-all` | 401 |
| `/api/v1/rfid/simulator/auto-scan/stop/{session_id}` | 401 |
| `/api/v1/rfid/simulator/batch-scan` | 401 |
| `/api/v1/rfid/tags` | 401 |
| `/api/v1/rfid/tags/lookup/{barcode}` | 401 |
| `/api/v1/rfid/tags/{tag_id}` | 401 |
| `/api/v1/rfid/ws/session/{session_id}` | 401 |
| `/api/v1/rfid/ws/stats` | 401 |
| `/api/v1/roles` | 401 |
| `/api/v1/roles/{role_id}` | 401 |
| `/api/v1/rooms` | 200 |
| `/api/v1/rooms` | 200 |
| `/api/v1/rooms/amenities` | 200 |
| `/api/v1/rooms/availability/multi` | 422 |
| `/api/v1/rooms/bookings` | 422 |
| `/api/v1/rooms/equipment` | 200 |
| `/api/v1/rooms/my/reservations` | 401 |
| `/api/v1/rooms/my/reservations/{reservation_id}` | 401 |
| `/api/v1/rooms/my/waitlist` | 401 |
| `/api/v1/rooms/room-types` | 200 |
| `/api/v1/rooms/{room_id}` | 404 |
| `/api/v1/rooms/{room_id}/availability` | 422 |
| `/api/v1/rooms/{room_id}/availability` | 422 |
| `/api/v1/rooms/{room_id}/availability/range` | 422 |
| `/api/v1/rooms/{room_id}/availability/week` | 422 |
| `/api/v1/rubrics` | 200 |
| `/api/v1/rubrics/categories` | 200 |
| `/api/v1/rubrics/{rubric_id}` | 404 |
| `/api/v1/rubrics/{rubric_id}/assessments` | 401 |
| `/api/v1/rubrics/{rubric_id}/assessments/{assessment_id}` | 401 |
| `/api/v1/rubrics/{rubric_id}/stats` | 401 |
| `/api/v1/school-partnerships/bulk-checkout/{checkout_id}/program-recommendations` | 404 |
| `/api/v1/school-partnerships/consultation-slots/{school_id}` | 200 |
| `/api/v1/school-partnerships/consultation-slots/{school_id}/my-registrations` | 401 |
| `/api/v1/school-partnerships/family-challenges/{challenge_id}` | 200 |
| `/api/v1/school-partnerships/partnership-tiers` | 200 |
| `/api/v1/school-partnerships/reading-lists/{list_id}` | 200 |
| `/api/v1/school-partnerships/reports/school-comparison` | 401 |
| `/api/v1/school-partnerships/reports/school-program-impact/{school_id}` | 401 |
| `/api/v1/school-partnerships/schools` | 200 |
| `/api/v1/school-partnerships/schools/{school_id}/badges` | 200 |
| `/api/v1/school-partnerships/schools/{school_id}/bulk-checkouts` | 200 |
| `/api/v1/school-partnerships/schools/{school_id}/partnership-tier` | 200 |
| `/api/v1/school-partnerships/schools/{school_id}/programs` | 200 |
| `/api/v1/school-partnerships/schools/{school_id}/reading-lists` | 200 |
| `/api/v1/school-partnerships/schools/{school_id}/tier-benefits` | 200 |
| `/api/v1/school-partnerships/teacher-dashboard/{school_id}` | 401 |
| `/api/v1/school-partnerships/training-modules/{school_id}` | 200 |
| `/api/v1/search` | 422 |
| `/api/v1/search/autocomplete` | 422 |
| `/api/v1/search/cross-collection` | 422 |
| `/api/v1/search/embeddings/health` | 200 |
| `/api/v1/search/embeddings/progress/{entity_type}` | 401 |
| `/api/v1/search/embeddings/stats` | 401 |
| `/api/v1/search/hidden-gems` | 200 |
| `/api/v1/search/hybrid` | 422 |
| `/api/v1/search/pg` | 422 |
| `/api/v1/search/pg/health` | 200 |
| `/api/v1/search/pg/suggestions` | 422 |
| `/api/v1/search/semantic` | 422 |
| `/api/v1/search/semantic/suggestions` | 422 |
| `/api/v1/search/similar-authors` | 422 |
| `/api/v1/search/similar/{source}/{source_id}` | 200 |
| `/api/v1/search/unified` | 422 |
| `/api/v1/search/unified/item/{source}/{source_id}` | 200 |
| `/api/v1/search/unified/quick` | 422 |
| `/api/v1/search/unified/sources` | 200 |
| `/api/v1/serials/dashboard` | 401 |
| `/api/v1/serials/issues` | 401 |
| `/api/v1/serials/subscriptions` | 401 |
| `/api/v1/serials/titles` | 401 |
| `/api/v1/serials/titles/{title_id}` | 401 |
| `/api/v1/series/analytics` | 401 |
| `/api/v1/series/available-next-books` | 401 |
| `/api/v1/series/completion` | 401 |
| `/api/v1/series/completion/{series_title}` | 401 |
| `/api/v1/series/notifications/rules` | 401 |
| `/api/v1/series/popular` | 200 |
| `/api/v1/series/popularity/{series_title}` | 200 |
| `/api/v1/series/reading-history` | 401 |
| `/api/v1/series/reading-history/{series_title}` | 401 |
| `/api/v1/series/reading-order/{series_title}` | 404 |
| `/api/v1/series/recommendations` | 401 |
| `/api/v1/series/suggestions/next-books` | 401 |
| `/api/v1/series/trending` | 200 |
| `/api/v1/series/waitlist` | 401 |
| `/api/v1/series/{series_title}/info` | 401 |
| `/api/v1/sharing/analytics/platform-breakdown` | 401 |
| `/api/v1/sharing/analytics/top-shared` | 401 |
| `/api/v1/sharing/config` | 200 |
| `/api/v1/sharing/stats` | 401 |
| `/api/v1/sharing/stats/{resource_type}/{resource_id}` | 422 |
| `/api/v1/sharing/user/share-history` | 401 |
| `/api/v1/shelf-export` | 401 |
| `/api/v1/shelf-preferences` | 401 |
| `/api/v1/shelf-reading/leaderboard` | 401 |
| `/api/v1/shelf-reading/reports/accuracy` | 401 |
| `/api/v1/shelf-reading/reports/branches` | 401 |
| `/api/v1/shelf-reading/reports/history/{branch_id}` | 401 |
| `/api/v1/shelf-reading/schedules` | 401 |
| `/api/v1/shelf-reading/schedules/due` | 401 |
| `/api/v1/shelf-reading/schedules/{schedule_id}` | 401 |
| `/api/v1/shelf-reading/sessions` | 401 |
| `/api/v1/shelf-reading/sessions/{session_id}` | 401 |
| `/api/v1/shelf-reading/sessions/{session_id}/progress` | 401 |
| `/api/v1/shelf-reading/sessions/{session_id}/scans` | 401 |
| `/api/v1/shift-swap/dashboard` | 401 |
| `/api/v1/shift-swap/listings` | 401 |
| `/api/v1/shift-swap/listings/{listing_id}` | 401 |
| `/api/v1/shift-swap/listings/{listing_id}/claims` | 401 |
| `/api/v1/shift-swap/matches` | 401 |
| `/api/v1/shift-swap/notifications` | 401 |
| `/api/v1/shift-swap/preferences` | 401 |
| `/api/v1/shift-swap/reliability` | 401 |
| `/api/v1/shift-swap/reliability/{user_id}` | 401 |
| `/api/v1/signage/analytics/content/{content_id}` | 401 |
| `/api/v1/signage/analytics/display/{display_id}` | 401 |
| `/api/v1/signage/branch-content` | 401 |
| `/api/v1/signage/branch-content/{branch_content_id}` | 401 |
| `/api/v1/signage/branches/{branch_id}/content` | 401 |
| `/api/v1/signage/content` | 401 |
| `/api/v1/signage/content/{content_id}` | 401 |
| `/api/v1/signage/displays` | 401 |
| `/api/v1/signage/displays/{display_id}` | 401 |
| `/api/v1/signage/displays/{display_id}/current-content` | 500 **BUG** |
| `/api/v1/signage/emergency-messages` | 401 |
| `/api/v1/signage/event-promotions` | 401 |
| `/api/v1/signage/event-promotions/{promotion_id}` | 401 |
| `/api/v1/signage/events/{event_id}/promotions` | 401 |
| `/api/v1/signage/schedules/{display_id}` | 401 |
| `/api/v1/signage/status` | 401 |
| `/api/v1/signage/templates` | 401 |
| `/api/v1/signage/templates/{template_id}` | 401 |
| `/api/v1/signage/wayfinding/nodes` | 401 |
| `/api/v1/signage/wayfinding/nodes/{node_id}` | 401 |
| `/api/v1/sip2/stats/terminals` | 401 |
| `/api/v1/sip2/stats/transactions` | 401 |
| `/api/v1/sip2/terminals` | 401 |
| `/api/v1/sip2/terminals/{terminal_id}` | 401 |
| `/api/v1/sip2/transactions` | 401 |
| `/api/v1/sip2/transactions/{transaction_id}` | 401 |
| `/api/v1/sms/admin/dnd/global` | 401 |
| `/api/v1/sms/dnd` | 401 |
| `/api/v1/sms/preferences` | 401 |
| `/api/v1/sms/staff/patron/{patron_id}/history` | 401 |
| `/api/v1/sms/staff/queue` | 401 |
| `/api/v1/sms/staff/stats` | 401 |
| `/api/v1/sparql` | 200 |
| `/api/v1/sparql/examples` | 200 |
| `/api/v1/sparql/prefixes` | 200 |
| `/api/v1/sparql/query` | 422 |
| `/api/v1/staff` | 401 |
| `/api/v1/staff-knowledge/articles` | 401 |
| `/api/v1/staff-knowledge/articles/search` | 401 |
| `/api/v1/staff-knowledge/articles/{article_id}` | 401 |
| `/api/v1/staff-knowledge/bookmarks` | 401 |
| `/api/v1/staff-knowledge/decision-trees` | 401 |
| `/api/v1/staff-knowledge/decision-trees/{tree_id}` | 401 |
| `/api/v1/staff-knowledge/flags` | 401 |
| `/api/v1/staff-knowledge/onboarding-checklists/user/{user_id}` | 401 |
| `/api/v1/staff-knowledge/qa` | 401 |
| `/api/v1/staff-knowledge/video-tutorials` | 401 |
| `/api/v1/staff-knowledge/video-tutorials/{video_id}` | 401 |
| `/api/v1/staff/aed-locations` | 401 |
| `/api/v1/staff/batch-sessions/{session_id}` | 401 |
| `/api/v1/staff/batch-suggestions` | 401 |
| `/api/v1/staff/bright-spots` | 401 |
| `/api/v1/staff/catalog` | 401 |
| `/api/v1/staff/catalog/items` | 401 |
| `/api/v1/staff/catalog/{item_id}` | 401 |
| `/api/v1/staff/catalog/{item_id}/google-books-preview` | 401 |
| `/api/v1/staff/collection-alerts` | 401 |
| `/api/v1/staff/collection-alerts/summary` | 401 |
| `/api/v1/staff/collection-alerts/{alert_id}` | 401 |
| `/api/v1/staff/command-search` | 401 |
| `/api/v1/staff/daily-wins` | 401 |
| `/api/v1/staff/dashboard/active-patrons` | 401 |
| `/api/v1/staff/dashboard/activity` | 401 |
| `/api/v1/staff/dashboard/alerts` | 401 |
| `/api/v1/staff/dashboard/busiest-hour` | 401 |
| `/api/v1/staff/dashboard/circulation` | 401 |
| `/api/v1/staff/dashboard/collection-health` | 401 |
| `/api/v1/staff/dashboard/comparison` | 401 |
| `/api/v1/staff/dashboard/holds-queue` | 401 |
| `/api/v1/staff/dashboard/metrics` | 401 |
| `/api/v1/staff/dashboard/outreach` | 401 |
| `/api/v1/staff/dashboard/overdue` | 401 |
| `/api/v1/staff/dashboard/popular-items` | 401 |
| `/api/v1/staff/dashboard/stats` | 401 |
| `/api/v1/staff/dashboard/stats/enhanced` | 401 |
| `/api/v1/staff/dashboard/theme-velocity` | 401 |
| `/api/v1/staff/dashboard/trending` | 401 |
| `/api/v1/staff/directory` | 401 |
| `/api/v1/staff/directory/{staff_id}` | 401 |
| `/api/v1/staff/ebook-curation/collections` | 401 |
| `/api/v1/staff/ebook-curation/collections/{collection_id:int}/items` | 401 |
| `/api/v1/staff/ebook-curation/featured` | 401 |
| `/api/v1/staff/end-of-year-joy-review` | 401 |
| `/api/v1/staff/error-recovery/patrons/recoverable` | 401 |
| `/api/v1/staff/favorite-moment-anniversaries` | 401 |
| `/api/v1/staff/fines` | 401 |
| `/api/v1/staff/fines/patron/{patron_id}/detail` | 401 |
| `/api/v1/staff/fines/{fine_id}/receipt` | 401 |
| `/api/v1/staff/first-aid-kit-locations` | 401 |
| `/api/v1/staff/focus-time/analytics` | 401 |
| `/api/v1/staff/focus-time/approvals/pending` | 401 |
| `/api/v1/staff/focus-time/blocks` | 401 |
| `/api/v1/staff/focus-time/blocks/{block_id}` | 401 |
| `/api/v1/staff/focus-time/settings` | 401 |
| `/api/v1/staff/incident-patterns` | 401 |
| `/api/v1/staff/incident-reports` | 401 |
| `/api/v1/staff/incident-reports/{report_id}` | 401 |
| `/api/v1/staff/lost-damaged/bulk/mark-lost` | 401 |
| `/api/v1/staff/lost-damaged/bulk/mending-assign` | 401 |
| `/api/v1/staff/lost-damaged/bulk/mending-priority` | 401 |
| `/api/v1/staff/lost-damaged/bulk/write-off` | 401 |
| `/api/v1/staff/lost-damaged/claims-returned` | 401 |
| `/api/v1/staff/lost-damaged/claims-returned/file` | 401 |
| `/api/v1/staff/lost-damaged/claims-returned/overdue` | 401 |
| `/api/v1/staff/lost-damaged/claims-returned/patron/{patron_id}/history` | 401 |
| `/api/v1/staff/lost-damaged/claims-returned/resolve` | 401 |
| `/api/v1/staff/lost-damaged/claims-returned/start-review` | 401 |
| `/api/v1/staff/lost-damaged/claims-returned/start-search` | 401 |
| `/api/v1/staff/lost-damaged/config/loss-classifications` | 401 |
| `/api/v1/staff/lost-damaged/damaged-items` | 401 |
| `/api/v1/staff/lost-damaged/damaged-items/assess` | 401 |
| `/api/v1/staff/lost-damaged/damaged-items/mending` | 401 |
| `/api/v1/staff/lost-damaged/damaged-items/repair-complete` | 401 |
| `/api/v1/staff/lost-damaged/damaged-items/report` | 401 |
| `/api/v1/staff/lost-damaged/damaged-items/withdraw` | 401 |
| `/api/v1/staff/lost-damaged/item-issues` | 401 |
| `/api/v1/staff/lost-damaged/item-issues/stats/summary` | 401 |
| `/api/v1/staff/lost-damaged/lost-items` | 401 |
| `/api/v1/staff/lost-damaged/lost-items/auto-convert` | 401 |
| `/api/v1/staff/lost-damaged/lost-items/found` | 401 |
| `/api/v1/staff/lost-damaged/lost-items/mark` | 401 |
| `/api/v1/staff/lost-damaged/lost-items/{record_id}/write-off` | 401 |
| `/api/v1/staff/lost-damaged/mending-queue` | 401 |
| `/api/v1/staff/lost-damaged/reports/charges-by-type` | 401 |
| `/api/v1/staff/lost-damaged/reports/financial-summary` | 401 |
| `/api/v1/staff/lost-damaged/reports/inventory-summary` | 401 |
| `/api/v1/staff/lost-damaged/reports/lost-by-category` | 401 |
| `/api/v1/staff/lost-damaged/reports/lost-by-location` | 401 |
| `/api/v1/staff/lost-damaged/reports/monthly-trend` | 401 |
| `/api/v1/staff/lost-damaged/reports/patron-risk` | 401 |
| `/api/v1/staff/makerspace/certifications` | 401 |
| `/api/v1/staff/makerspace/certifications/expiring` | 401 |
| `/api/v1/staff/makerspace/consumables` | 401 |
| `/api/v1/staff/makerspace/consumables/low-stock` | 401 |
| `/api/v1/staff/makerspace/incidents` | 401 |
| `/api/v1/staff/makerspace/jobs` | 401 |
| `/api/v1/staff/makerspace/jobs/queue` | 401 |
| `/api/v1/staff/makerspace/maintenance` | 401 |
| `/api/v1/staff/makerspace/maintenance/overdue` | 401 |
| `/api/v1/staff/makerspace/maintenance/upcoming` | 401 |
| `/api/v1/staff/makerspace/reports/incidents` | 401 |
| `/api/v1/staff/makerspace/reports/popular-equipment` | 401 |
| `/api/v1/staff/makerspace/reports/revenue` | 401 |
| `/api/v1/staff/makerspace/reports/utilization` | 401 |
| `/api/v1/staff/makerspace/reservations` | 401 |
| `/api/v1/staff/makerspace/resources` | 401 |
| `/api/v1/staff/medical-emergency/active` | 401 |
| `/api/v1/staff/medical-emergency/{alert_id}/response-package` | 401 |
| `/api/v1/staff/medical-training/staff` | 401 |
| `/api/v1/staff/message-board` | 401 |
| `/api/v1/staff/message-board/categories` | 401 |
| `/api/v1/staff/message-board/{post_id}` | 401 |
| `/api/v1/staff/my-batch-sessions` | 401 |
| `/api/v1/staff/outreach/audit/partner-engagement` | 401 |
| `/api/v1/staff/outreach/audit/visit-completion-rate` | 401 |
| `/api/v1/staff/outreach/bulk-checkouts/bulk-extend` | 401 |
| `/api/v1/staff/outreach/deposits/bulk-forfeit` | 401 |
| `/api/v1/staff/outreach/export/bulk-checkouts` | 401 |
| `/api/v1/staff/outreach/export/deposits` | 401 |
| `/api/v1/staff/outreach/export/institutional-cards` | 401 |
| `/api/v1/staff/outreach/export/partners` | 401 |
| `/api/v1/staff/outreach/export/visits` | 401 |
| `/api/v1/staff/outreach/notification-logs` | 401 |
| `/api/v1/staff/outreach/notification-logs/stats` | 401 |
| `/api/v1/staff/outreach/notification-templates` | 401 |
| `/api/v1/staff/outreach/reports/deposit-summary` | 401 |
| `/api/v1/staff/outreach/reports/overdue-summary` | 401 |
| `/api/v1/staff/outreach/reports/partner-activity` | 401 |
| `/api/v1/staff/panic-alerts` | 401 |
| `/api/v1/staff/patron-boundaries` | 401 |
| `/api/v1/staff/patron-boundaries/analytics` | 401 |
| `/api/v1/staff/patron-groups` | 401 |
| `/api/v1/staff/patron-groups/{group_id}` | 401 |
| `/api/v1/staff/patron-groups/{group_id}/export` | 401 |
| `/api/v1/staff/patron-groups/{group_id}/members` | 401 |
| `/api/v1/staff/patron-groups/{group_id}/members/bulk` | 401 |
| `/api/v1/staff/patron-groups/{group_id}/members/{patron_id}` | 401 |
| `/api/v1/staff/patron-groups/{group_id}/message` | 401 |
| `/api/v1/staff/patron-groups/{group_id}/stats` | 401 |
| `/api/v1/staff/patron/{patron_id}/account` | 401 |
| `/api/v1/staff/patron/{patron_id}/transactions` | 401 |
| `/api/v1/staff/patrons` | 401 |
| `/api/v1/staff/patrons` | 401 |
| `/api/v1/staff/patrons/by-group/{group_id}` | 401 |
| `/api/v1/staff/patrons/by-tag/{tag_id}` | 401 |
| `/api/v1/staff/patrons/config/approval-statuses` | 401 |
| `/api/v1/staff/patrons/export` | 401 |
| `/api/v1/staff/patrons/merge-audit/{audit_id}` | 401 |
| `/api/v1/staff/patrons/statistics` | 401 |
| `/api/v1/staff/patrons/statistics` | 401 |
| `/api/v1/staff/patrons/status-filters` | 401 |
| `/api/v1/staff/patrons/{patron_id}` | 401 |
| `/api/v1/staff/patrons/{patron_id}` | 401 |
| `/api/v1/staff/patrons/{patron_id}/activity` | 401 |
| `/api/v1/staff/patrons/{patron_id}/card` | 401 |
| `/api/v1/staff/patrons/{patron_id}/checkouts` | 401 |
| `/api/v1/staff/patrons/{patron_id}/context-card` | 401 |
| `/api/v1/staff/patrons/{patron_id}/duplicates` | 401 |
| `/api/v1/staff/patrons/{patron_id}/estate-outstanding` | 401 |
| `/api/v1/staff/patrons/{patron_id}/family` | 401 |
| `/api/v1/staff/patrons/{patron_id}/fines/analytics` | 401 |
| `/api/v1/staff/patrons/{patron_id}/fines/history` | 401 |
| `/api/v1/staff/patrons/{patron_id}/fraud-alerts` | 401 |
| `/api/v1/staff/patrons/{patron_id}/holds` | 401 |
| `/api/v1/staff/patrons/{patron_id}/merge-history` | 401 |
| `/api/v1/staff/patrons/{patron_id}/messages` | 401 |
| `/api/v1/staff/patrons/{patron_id}/notes` | 401 |
| `/api/v1/staff/patrons/{patron_id}/notes/{note_id}/audit` | 401 |
| `/api/v1/staff/patrons/{patron_id}/password-info` | 401 |
| `/api/v1/staff/patrons/{patron_id}/payment-plan` | 401 |
| `/api/v1/staff/patrons/{patron_id}/payments` | 401 |
| `/api/v1/staff/patrons/{patron_id}/preferences` | 401 |
| `/api/v1/staff/patrons/{patron_id}/reading-minutes` | 401 |
| `/api/v1/staff/patrons/{patron_id}/settings` | 401 |
| `/api/v1/staff/patrons/{patron_id}/tags` | 401 |
| `/api/v1/staff/patrons/{patron_id}/tags/{tag_id}` | 401 |
| `/api/v1/staff/payments/pending-checks` | 401 |
| `/api/v1/staff/picks` | 401 |
| `/api/v1/staff/picks/public/lists` | 200 |
| `/api/v1/staff/picks/public/{list_id}` | 404 |
| `/api/v1/staff/picks/{list_id}` | 401 |
| `/api/v1/staff/policies/no-retaliation` | 401 |
| `/api/v1/staff/positivity` | 401 |
| `/api/v1/staff/positivity/advocacy` | 401 |
| `/api/v1/staff/positivity/digest` | 401 |
| `/api/v1/staff/positivity/moderation` | 401 |
| `/api/v1/staff/positivity/{entry_id}` | 401 |
| `/api/v1/staff/print-notices/batches` | 401 |
| `/api/v1/staff/print-notices/batches/{batch_id}` | 401 |
| `/api/v1/staff/print-notices/batches/{batch_id}/add-notices` | 401 |
| `/api/v1/staff/print-notices/batches/{batch_id}/add-pending` | 401 |
| `/api/v1/staff/print-notices/batches/{batch_id}/close` | 401 |
| `/api/v1/staff/print-notices/batches/{batch_id}/generate-pdfs` | 401 |
| `/api/v1/staff/print-notices/batches/{batch_id}/manifest` | 401 |
| `/api/v1/staff/print-notices/batches/{batch_id}/mark-mailed` | 401 |
| `/api/v1/staff/print-notices/batches/{batch_id}/mark-printed` | 401 |
| `/api/v1/staff/print-notices/batches/{batch_id}/merge` | 401 |
| `/api/v1/staff/print-notices/cost-config` | 401 |
| `/api/v1/staff/print-notices/cost-summary` | 401 |
| `/api/v1/staff/print-notices/dashboard-stats` | 401 |
| `/api/v1/staff/print-notices/history` | 401 |
| `/api/v1/staff/print-notices/notices` | 401 |
| `/api/v1/staff/print-notices/notices/{notice_id}` | 401 |
| `/api/v1/staff/print-notices/notices/{notice_id}/pdf` | 401 |
| `/api/v1/staff/print-notices/patrons-requiring-print` | 401 |
| `/api/v1/staff/priorities/today` | 401 |
| `/api/v1/staff/reports/circulation` | 401 |
| `/api/v1/staff/reports/popular` | 401 |
| `/api/v1/staff/rooms` | 401 |
| `/api/v1/staff/rooms/bookings/pending` | 401 |
| `/api/v1/staff/rooms/equipment` | 401 |
| `/api/v1/staff/rooms/equipment/{equipment_id:int}` | 401 |
| `/api/v1/staff/rooms/reports/no-shows` | 401 |
| `/api/v1/staff/rooms/reports/popular-times` | 401 |
| `/api/v1/staff/rooms/reports/utilization` | 401 |
| `/api/v1/staff/rooms/reservations/all` | 401 |
| `/api/v1/staff/rooms/reservations/pending` | 401 |
| `/api/v1/staff/rooms/reservations/{reservation_id:int}` | 401 |
| `/api/v1/staff/rooms/{room_id:int}` | 401 |
| `/api/v1/staff/safety-system/status` | 401 |
| `/api/v1/staff/search/recent` | 401 |
| `/api/v1/staff/search/unified` | 401 |
| `/api/v1/staff/shift-sessions/current` | 401 |
| `/api/v1/staff/support-resources` | 401 |
| `/api/v1/staff/tags` | 401 |
| `/api/v1/staff/tags/bulk-assign` | 401 |
| `/api/v1/staff/tech-booking/bookings` | 401 |
| `/api/v1/staff/tech-booking/my-bookings` | 401 |
| `/api/v1/staff/tech-booking/patron/{patron_id}/history` | 401 |
| `/api/v1/staff/tech-booking/patron/{patron_id}/impact` | 401 |
| `/api/v1/staff/tech-booking/staff/me` | 401 |
| `/api/v1/staff/tech-booking/stats/staff-workload` | 401 |
| `/api/v1/staff/tech-booking/volunteer-tutors` | 401 |
| `/api/v1/staff/training/config/lesson-types` | 401 |
| `/api/v1/staff/training/config/rating-scales` | 401 |
| `/api/v1/staff/training/modules` | 401 |
| `/api/v1/staff/workflows` | 401 |
| `/api/v1/staff/workflows/executions/all` | 401 |
| `/api/v1/staff/workflows/executions/{execution_id}` | 401 |
| `/api/v1/staff/workflows/{workflow_id}` | 401 |
| `/api/v1/staff/workflows/{workflow_id}/executions` | 401 |
| `/api/v1/staff/workflows/{workflow_id}/preview` | 401 |
| `/api/v1/staff/{staff_id:int}` | 401 |
| `/api/v1/standard-ebooks/books/{book_id}` | 404 |
| `/api/v1/standard-ebooks/search` | 200 |
| `/api/v1/standard-ebooks/stats` | 401 |
| `/api/v1/state-compliance/alerts` | 401 |
| `/api/v1/state-compliance/dashboard` | 401 |
| `/api/v1/state-compliance/dashboard/config` | 401 |
| `/api/v1/state-compliance/deadlines` | 401 |
| `/api/v1/state-compliance/effective/{state_code}` | 401 |
| `/api/v1/state-compliance/local/{state_code}` | 401 |
| `/api/v1/state-compliance/regulations` | 401 |
| `/api/v1/state-compliance/regulations/deadlines` | 401 |
| `/api/v1/state-compliance/regulations/requiring-action` | 401 |
| `/api/v1/state-compliance/states` | 401 |
| `/api/v1/state-compliance/states/{state_code}` | 401 |
| `/api/v1/state-compliance/states/{state_code}/accessibility` | 401 |
| `/api/v1/state-compliance/states/{state_code}/id-verification` | 401 |
| `/api/v1/state-compliance/states/{state_code}/law-enforcement` | 401 |
| `/api/v1/state-compliance/states/{state_code}/notification` | 401 |
| `/api/v1/state-compliance/states/{state_code}/reporting` | 401 |
| `/api/v1/state-compliance/states/{state_code}/retention` | 401 |
| `/api/v1/state-compliance/vpat/current` | 401 |
| `/api/v1/state-compliance/vpat/{vpat_id}/criteria` | 401 |
| `/api/v1/state-compliance/vpat/{vpat_id}/document` | 401 |
| `/api/v1/stats/community-pulse` | 200 |
| `/api/v1/stats/library-numbers` | 200 |
| `/api/v1/storytime/annual-plans/{year}` | 401 |
| `/api/v1/storytime/attendance/{session_id}` | 401 |
| `/api/v1/storytime/books` | 401 |
| `/api/v1/storytime/books/{book_id}` | 401 |
| `/api/v1/storytime/caregiver-communications` | 401 |
| `/api/v1/storytime/caregiver-contacts` | 401 |
| `/api/v1/storytime/craft-supplies` | 401 |
| `/api/v1/storytime/craft-supplies/low-stock` | 401 |
| `/api/v1/storytime/crafts` | 401 |
| `/api/v1/storytime/dashboard/summary` | 401 |
| `/api/v1/storytime/monthly-plans` | 401 |
| `/api/v1/storytime/repeat-attendees` | 401 |
| `/api/v1/storytime/rhymes` | 401 |
| `/api/v1/storytime/series` | 401 |
| `/api/v1/storytime/series/{series_id}` | 401 |
| `/api/v1/storytime/sessions` | 401 |
| `/api/v1/storytime/sessions/{session_id}` | 401 |
| `/api/v1/storytime/songs` | 401 |
| `/api/v1/storytime/sub-leader-assignments/{session_id}` | 401 |
| `/api/v1/storytime/sub-leaders` | 401 |
| `/api/v1/storytime/themes` | 401 |
| `/api/v1/storytime/themes/{theme_id}` | 401 |
| `/api/v1/storytime/weather-alerts` | 401 |
| `/api/v1/strategic/analytics` | 401 |
| `/api/v1/strategic/analytics` | 401 |
| `/api/v1/strategic/attachments/{attachment_id}` | 401 |
| `/api/v1/strategic/comments/{comment_id}` | 401 |
| `/api/v1/strategic/dashboard` | 200 |
| `/api/v1/strategic/dashboard` | 200 |
| `/api/v1/strategic/goals/{goal_id}` | 401 |
| `/api/v1/strategic/goals/{goal_id}` | 401 |
| `/api/v1/strategic/goals/{goal_id}/attachments` | 500 **BUG** |
| `/api/v1/strategic/goals/{goal_id}/comments` | 200 |
| `/api/v1/strategic/goals/{goal_id}/progress` | 401 |
| `/api/v1/strategic/goals/{goal_id}/progress` | 401 |
| `/api/v1/strategic/import` | 401 |
| `/api/v1/strategic/import` | 401 |
| `/api/v1/strategic/notifications` | 401 |
| `/api/v1/strategic/notifications/unread-count` | 401 |
| `/api/v1/strategic/our-story` | 200 |
| `/api/v1/strategic/our-story` | 200 |
| `/api/v1/strategic/plans` | 200 |
| `/api/v1/strategic/plans` | 200 |
| `/api/v1/strategic/plans/active` | 500 **BUG** |
| `/api/v1/strategic/plans/active` | 500 **BUG** |
| `/api/v1/strategic/plans/{plan_id}` | 500 **BUG** |
| `/api/v1/strategic/plans/{plan_id}` | 500 **BUG** |
| `/api/v1/strategic/plans/{plan_id}/board-report` | 401 |
| `/api/v1/strategic/plans/{plan_id}/board-report` | 401 |
| `/api/v1/strategic/plans/{plan_id}/export` | 401 |
| `/api/v1/strategic/plans/{plan_id}/export` | 401 |
| `/api/v1/strategic/plans/{plan_id}/goals` | 500 **BUG** |
| `/api/v1/strategic/plans/{plan_id}/goals` | 500 **BUG** |
| `/api/v1/strategic/plans/{plan_id}/milestones` | 500 **BUG** |
| `/api/v1/strategic/plans/{plan_id}/milestones` | 500 **BUG** |
| `/api/v1/strategic/staff/my-goals` | 401 |
| `/api/v1/strategic/staff/my-goals` | 401 |
| `/api/v1/strategic/templates` | 200 |
| `/api/v1/strategic/templates` | 200 |
| `/api/v1/strategic/templates/{template_id}` | 404 |
| `/api/v1/strategic/templates/{template_id}` | 404 |
| `/api/v1/streaming/availability/bulk` | 401 |
| `/api/v1/streaming/availability/{catalog_item_id}` | 401 |
| `/api/v1/streaming/budgets` | 401 |
| `/api/v1/streaming/checkouts` | 401 |
| `/api/v1/streaming/checkouts/patron/{patron_id}` | 401 |
| `/api/v1/streaming/checkouts/user/{patron_id}` | 401 |
| `/api/v1/streaming/config` | 401 |
| `/api/v1/streaming/dashboard` | 401 |
| `/api/v1/streaming/dashboard/stats` | 401 |
| `/api/v1/streaming/deeplink/{streaming_item_id}` | 401 |
| `/api/v1/streaming/limits/defaults` | 401 |
| `/api/v1/streaming/limits/patron/{patron_id}` | 401 |
| `/api/v1/streaming/reports/collection-development` | 401 |
| `/api/v1/streaming/search` | 401 |
| `/api/v1/support/tickets` | 401 |
| `/api/v1/support/tickets/user/me` | 401 |
| `/api/v1/support/tickets/{ticket_id}` | 401 |
| `/api/v1/system-status` | 200 |
| `/api/v1/system-status/auto-save/recover` | 401 |
| `/api/v1/system-status/degradation-info` | 200 |
| `/api/v1/system-status/health-metrics` | 401 |
| `/api/v1/system-status/health-summary` | 200 |
| `/api/v1/system-status/offline-mode/active` | 200 |
| `/api/v1/system-status/paper-backups` | 401 |
| `/api/v1/system-status/paper-backups/{procedure_id}/print` | 401 |
| `/api/v1/system-status/recent-recoveries` | 200 |
| `/api/v1/system-status/staff-notifications` | 401 |
| `/api/v1/system-status/status-page` | 200 |
| `/api/v1/tech-booking` | 401 |
| `/api/v1/tech-booking/availability` | 422 |
| `/api/v1/tech-booking/history` | 422 |
| `/api/v1/tech-booking/impact-summary` | 422 |
| `/api/v1/tech-booking/skill-levels` | 200 |
| `/api/v1/tech-booking/topics` | 200 |
| `/api/v1/tech-booking/volunteer-tutors` | 200 |
| `/api/v1/tech-booking/{booking_id}` | 200 |
| `/api/v1/tech-support/classes` | 200 |
| `/api/v1/tech-support/help-options` | 200 |
| `/api/v1/tech-support/quick-links` | 200 |
| `/api/v1/tech-support/resources` | 200 |
| `/api/v1/threat-response/alerts/{alert_id}/status` | 401 |
| `/api/v1/threat-response/branches/{branch_id}/evacuation-routes` | 401 |
| `/api/v1/threat-response/branches/{branch_id}/rally-points` | 401 |
| `/api/v1/training/skills` | 401 |
| `/api/v1/training/skills/gap-analysis` | 401 |
| `/api/v1/training/skills/{skill_id}` | 401 |
| `/api/v1/training/skills/{skill_id}/questions` | 401 |
| `/api/v1/training/skills/{skill_id}/users` | 401 |
| `/api/v1/unified-compliance/audit-trail` | 401 |
| `/api/v1/unified-compliance/audit-trail/verify-integrity` | 401 |
| `/api/v1/unified-compliance/dashboard` | 401 |
| `/api/v1/unified-compliance/incidents` | 401 |
| `/api/v1/unified-compliance/reports` | 401 |
| `/api/v1/unified-compliance/reports/{report_id}` | 401 |
| `/api/v1/unified-compliance/requirements` | 401 |
| `/api/v1/unified-compliance/retention-rules` | 401 |
| `/api/v1/unified-compliance/staff-access` | 401 |
| `/api/v1/unified-compliance/staff-access/summary` | 401 |
| `/api/v1/unified-compliance/violations` | 401 |
| `/api/v1/unified-reports/generate/{report_type}` | 401 |
| `/api/v1/unified-reports/progress/{report_id}` | 401 |
| `/api/v1/unified-reports/result/{report_id}` | 401 |
| `/api/v1/unified-reports/types` | 401 |
| `/api/v1/usage-statistics/circulation` | 401 |
| `/api/v1/usage-statistics/circulation/history` | 401 |
| `/api/v1/usage-statistics/circulation/summary` | 401 |
| `/api/v1/usage-statistics/collection` | 401 |
| `/api/v1/usage-statistics/collection/summary` | 401 |
| `/api/v1/usage-statistics/computer` | 401 |
| `/api/v1/usage-statistics/computer/summary` | 401 |
| `/api/v1/usage-statistics/dashboard` | 401 |
| `/api/v1/usage-statistics/imls-survey/{fiscal_year}` | 401 |
| `/api/v1/usage-statistics/imls-survey/{fiscal_year}/data` | 401 |
| `/api/v1/usage-statistics/patron/summary` | 401 |
| `/api/v1/usage-statistics/peers` | 401 |
| `/api/v1/usage-statistics/peers/comparison/{data_year}` | 401 |
| `/api/v1/usage-statistics/program/summary` | 401 |
| `/api/v1/usage-statistics/reference/questions` | 401 |
| `/api/v1/usage-statistics/reference/summary` | 401 |
| `/api/v1/usage-statistics/reports` | 401 |
| `/api/v1/usage-statistics/reports/{report_id}` | 401 |
| `/api/v1/usage-statistics/reports/{report_id}/download` | 401 |
| `/api/v1/usage-statistics/settings` | 401 |
| `/api/v1/usage-statistics/trends/month-over-month` | 401 |
| `/api/v1/usage-statistics/trends/year-over-year` | 401 |
| `/api/v1/usage-statistics/visits/counts` | 401 |
| `/api/v1/usage-statistics/visits/summary` | 401 |
| `/api/v1/users` | 401 |
| `/api/v1/users/bulk-activate` | 401 |
| `/api/v1/users/bulk-deactivate` | 401 |
| `/api/v1/users/bulk-delete` | 401 |
| `/api/v1/users/bulk-lock` | 401 |
| `/api/v1/users/bulk-unlock` | 401 |
| `/api/v1/users/export` | 401 |
| `/api/v1/users/me` | 401 |
| `/api/v1/users/stats` | 401 |
| `/api/v1/users/{user_id}` | 401 |
| `/api/v1/volunteers/applications` | 401 |
| `/api/v1/volunteers/config/roles` | 401 |
| `/api/v1/volunteers/config/skill-levels` | 401 |
| `/api/v1/volunteers/me` | 401 |
| `/api/v1/volunteers/shifts` | 200 |
| `/api/v1/volunteers/{volunteer_id}/appreciation` | 200 |
| `/api/v1/volunteers/{volunteer_id}/background-check` | 401 |
| `/api/v1/volunteers/{volunteer_id}/hours` | 401 |
| `/api/v1/volunteers/{volunteer_id}/milestones` | 200 |
| `/api/v1/volunteers/{volunteer_id}/reference-letters` | 401 |
| `/api/v1/volunteers/{volunteer_id}/skill-matches` | 401 |
| `/api/v1/volunteers/{volunteer_id}/training` | 401 |
| `/api/v1/walk-in/entrance-display` | 200 |
| `/api/v1/walk-in/queue-display/{room_id}` | 404 |
| `/api/v1/walk-in/rooms/available` | 401 |
| `/api/v1/weeding/candidates` | 401 |
| `/api/v1/weeding/candidates/{candidate_id}` | 401 |
| `/api/v1/weeding/duplicates` | 401 |
| `/api/v1/weeding/rules` | 401 |
| `/api/v1/weeding/section-pressure` | 401 |
| `/api/v1/weeding/summary` | 401 |
| `/api/v1/weeding/superseded` | 401 |
| `/api/v1/work-relationships/discovery/{series_name}` | 404 |
| `/api/v1/work-relationships/work/{work_id}/all-formats` | 500 **BUG** |
| `/api/v1/work-relationships/work/{work_id}/related` | 500 **BUG** |
| `/api/v1/work-relationships/work/{work_id}/suggestions` | 200 |
| `/api/v1/work-relationships/{relationship_id}` | 500 **BUG** |
| `/api/v1/ws/patron/health` | 200 |
