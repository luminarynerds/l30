# Patron Data Control Mechanisms Audit

Date: 2026-05-07

## Holds History

**Patron-facing:**
- `GET /holds/active` and `GET /holds` show only pending/ready holds (actively filtered to `HoldStatus.pending` and `HoldStatus.ready`) -- `circulation/holds.py:63-65`, `circulation/holds.py:258-260`
- No patron-facing endpoint exists to view fulfilled, cancelled, or expired holds
- Patrons can cancel their own holds via `DELETE /holds/{hold_id}` -- `circulation/holds.py:329`

**Staff-facing:**
- `GET /staff/patrons/{patron_id}/holds` also filters to active only (pending/ready) -- `staff/main.py:1572-1582`
- Patron activity timeline (`staff/main.py:948-1042`) shows all hold statuses (placed, fulfilled, cancelled, expired) as historical events

**Data export:**
- `GET /privacy/export` includes ALL holds regardless of status -- `privacy/data_export.py:93-103`
- `GET /privacy/export/complete` includes same full hold history -- `privacy/data_export.py:290-300`

**Gap:** Patrons cannot view their own past (fulfilled/cancelled/expired) holds through the UI. They can only see this data via the GDPR data export endpoint. No dedicated hold history browsing endpoint exists.

## Search Activity

**Not logged per-patron.** Catalog search endpoints (`catalog/search.py`, `catalog/browse.py`) do not record which patron performed a search. Searches are anonymous -- no `user_id` is associated with queries.

- Search results are cached at the catalog level (`core/cache_strategies.py:49`, `core/cache.py:65`) without patron association
- No `SearchLog` or `SearchHistory` model exists anywhere in the codebase
- The knowledge base seed (`seed_knowledge_base_public.py:258`) explicitly states: "Computer session logs are deleted after 30 days"
- Staff privacy training (`seed_batch_staff_facing.py:113`) lists "Computer use records (sites visited, search history)" as confidential but the system does not collect per-patron search logs

**Status:** Privacy-by-design -- search activity is not tracked per-patron, so there is nothing for patrons to view or delete.

## Notification Logs

**Patron-facing (in-app notifications):**
- `GET /notifications/live` -- live notification feed with pagination, unread filtering, and category filtering -- `notifications.py:273-340`
- `GET /notifications/live/unread-count` -- unread badge count -- `notifications.py:351-356`
- `POST /notifications/live/{id}/read` -- mark as read -- `notifications.py:373`
- `POST /notifications/live/read-all` -- mark all as read -- `notifications.py:428`
- `POST /notifications/live/{id}/dismiss` -- dismiss/soft-delete -- `notifications.py:452`
- Notification preferences: `GET/PUT /notification-preferences` -- `notification_preferences.py:28,37`
- Privacy setting for notification frequency: `PUT /privacy/settings` supports `instant`, `daily`, `weekly`, `never` -- `privacy/account_deletion.py:344`

**Backend notification infrastructure:**
- `PatronNotification` model (`models/notification.py:156`) tracks: category, title, message, source event, related hold/loan/fine IDs, read/dismissed status
- `sms_delivery_log` table exists for SMS delivery tracking -- `models/sms.py:135`
- `print_notice_history` table exists for printed notices -- `models/print_notice.py:293`
- `OutreachNotificationLog` exists for staff outreach tracking -- `staff/outreach.py:1078-1123` (staff-only)

**Gap:** Patrons can view and manage in-app notifications. However, there is no patron-facing endpoint to view the history of SMS messages sent to them (`sms_delivery_log`) or printed notices (`print_notice_history`). Outreach notification logs are staff-only. Notification history is also not included in the GDPR data export.

## Export/Delete

**Data export (GDPR Article 20 -- Right to Data Portability):**
- Basic: `GET /privacy/export` -- `privacy/data_export.py:36`
  - Profile, checkouts, holds, fines, reading history (if opted in), favorites, reading lists, event registrations, AI conversations, ebook checkouts, privacy change history
- Complete: `GET /privacy/export/complete` -- `privacy/data_export.py:235`
  - Everything in basic, plus: consent records, data sharing log, data corrections, full audit trail
- Both endpoints create audit log entries when used

**Account deletion (GDPR Article 17 -- Right to Erasure):**
- Eligibility check: `GET /privacy/account/deletion-eligibility` -- `privacy/account_deletion.py:53`
- Immediate deletion: `DELETE /privacy/account` -- requires `DELETE` confirmation + password -- `privacy/account_deletion.py:86`
- Scheduled deletion (30-day grace): `POST /privacy/account/request-deletion` -- `privacy/account_deletion.py:170`
- Cancel scheduled deletion: `POST /privacy/account/cancel-deletion` -- `privacy/account_deletion.py:271`
- Deletion verification/transparency: `GET /privacy/deletion-verification` -- `privacy/account_deletion.py:398`
  - Documents exactly what is hard-deleted, anonymized, and retained

**Deletion behavior:**
- Hard-deleted: auth tokens, favorites, reading lists, reading logs, personal profile data
- Anonymized: checkout history (user_id NULLed), fines (user_id NULLed), event registrations (email hashed), audit logs (user IDs NULLed)
- 90-day email re-registration block after deletion
- Backup purge within 30 days

**Privacy settings (patron-controlled):**
- `GET/PUT /privacy/settings` -- `privacy/account_deletion.py:316-395`
  - `track_reading_history`: opt-in (default false) -- `models/user.py:206`
  - `discreet_receipts`: hides titles from printed notices
  - `allow_staff_access_to_history`: controls staff visibility of reading history (default false)
  - `notification_frequency`: instant/daily/weekly/never

## Summary

| Feature | Status |
|---------|--------|
| View active holds | Implemented (patron-facing) |
| View hold history (past holds) | Partial -- available only via GDPR export, no browsing endpoint |
| Search activity logging | Not implemented (privacy-by-design, no per-patron tracking) |
| In-app notification feed | Implemented (view, read, dismiss) |
| SMS/print notification history | Not implemented for patrons (staff-only tables exist) |
| Notification history in data export | Not implemented |
| Data export (basic) | Implemented (GDPR Article 20) |
| Data export (complete) | Implemented (full subject access request) |
| Account deletion (immediate) | Implemented (GDPR Article 17) |
| Account deletion (scheduled/grace) | Implemented (30-day grace period) |
| Deletion transparency | Implemented (documents exactly what happens) |
| Reading history opt-in/out | Implemented (default off) |
| Discreet receipts | Implemented |
| Staff history access control | Implemented (patron-controlled) |
| Notification frequency control | Implemented |
