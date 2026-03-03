# Family Proxy Mode — Design Document

**Date:** 2026-03-02
**Status:** Approved for implementation

## Problem

Parents with multiple children at Little Schitt Creek Regional Library cannot manage their kids' accounts without logging in and out of each one separately. The household linking system exists (link requests, approval, aggregated overview) but the FamilyAccountSwitcher was deferred — parents can see linked accounts but can't act on behalf of children.

## Solution

A "proxy mode" that lets parents switch into a child's account view from a dropdown in the header. The entire UI renders as the child's perspective with a persistent banner. All existing pages work automatically — no per-page changes needed.

## Architecture

### Virtual Session Model

- `AuthContext` gains `proxyUser` state alongside `authenticatedUser`
- New `useEffectiveUser()` hook returns `proxyUser ?? authenticatedUser`
- All components use effective user for data fetching
- Parent's JWT remains the only auth token — child never "logs in"
- API client attaches `X-Proxy-For: {child_user_id}` header when proxy is active

### Backend Middleware

New `resolve_proxy_user` middleware on every request:

1. Check for `X-Proxy-For` header
2. Validate parent has APPROVED household link to target child
3. Set `request.state.effective_user` to child's record
4. Set `request.state.proxy_active = True`
5. Return 403 if link doesn't exist or isn't approved

### Blocked Actions in Proxy Mode

When `proxy_active` is true, reject:
- `PUT/DELETE /users/me` (account changes)
- `POST /privacy/*` (privacy settings, data export, anonymization)
- `POST /auth/*` (password reset, token refresh)
- `DELETE /households/*` (can't unlink while proxying)

Everything else passes through: checkouts, holds, renewals, reading logs, catalog, events, achievements.

### Audit Trail

Every proxy action logs both parent ID and child ID. New `proxy_parent_id` column on audit_logs table. Staff sees: "Parent Jane renewed 'Captain Underpants' on behalf of Emma."

## UI Design

### Account Switcher (Header)

Existing `FamilyAccountSwitcher.tsx` completed:
- Lives in main navigation header next to user avatar
- Dropdown lists:
  - "Your Account" (checkmark when active)
  - Each linked child: name, age, school (e.g., "Emma, 9 — Little Schitt Elementary")
  - "Manage Family" link to FamilyOverview page
- Clicking a child calls `setProxyUser(childId)`

### Proxy Banner

Sticky banner below header when proxy is active:
- Indigo/purple background — distinct and unmistakable
- Text: "[Child's Name]'s Account — You're managing this account"
- "Switch back" button on the right
- Cannot be scrolled away
- Avatar in header changes to child's initials

### Child Notifications

None. Parent acts silently. Same pattern as family Netflix management. Age-dependent notifications (for teens) can be added later using existing age classification.

### Destructive Action Guard

Account page hides: delete account, change email/password, privacy settings when proxy is active. Backend middleware also rejects these as a safety net.

## School Reading Summary Card

When a parent views their child's dashboard in proxy mode and the child has an active school reading partnership:

- **Header:** School name + teacher name
- **Progress bar:** Minutes completed vs. assigned this week
- **Status badge:** "On Track" / "Behind" / "Complete"
- **Current book:** If teacher assigned a specific title
- **Link:** "View full reading log"

New lightweight endpoint: `GET /api/v1/school-reading-partnerships/summary/{user_id}`

Card only renders when partnership exists. No partnership = no card = no wasted API call.

## Files

### New Files
| File | Purpose |
|------|---------|
| `backend/app/core/proxy_middleware.py` | Proxy resolution, validation, blocked-action list |
| `frontend/src/hooks/useEffectiveUser.ts` | Hook: returns proxy user or authenticated user |
| `frontend/src/components/dashboard/SchoolReadingSummaryCard.tsx` | School reading progress card |
| `backend/app/api/v1/school_reading_summary.py` | Summary endpoint for current week |

### Modified Files
| File | Change |
|------|--------|
| `backend/app/main.py` | Register proxy middleware |
| `backend/app/models/audit_log.py` | Add `proxy_parent_id` column |
| `backend/app/schemas/audit_log.py` | Add proxy field to schema |
| `backend/app/services/audit_service.py` | Populate proxy_parent_id when proxy active |
| `frontend/src/contexts/AuthContext.tsx` | Add proxyUser, setProxyUser, effective user |
| `frontend/src/api/api.ts` | Attach X-Proxy-For header when proxy active |
| `frontend/src/components/account/FamilyAccountSwitcher.tsx` | Complete switcher with proxy activation |
| `frontend/src/components/layout/Header.tsx` | Show proxy banner, swap avatar |
| `frontend/src/pages/AccountPage.tsx` | Hide destructive actions in proxy mode |

### Database
```sql
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS proxy_parent_id INTEGER REFERENCES users(id) DEFAULT NULL;
```

## Defaults & Constraints

- Proxy only works for APPROVED household links
- Parent can proxy any linked child regardless of age group
- No concurrent session conflicts — transparent proxy, no child notification
- All existing pages work via useEffectiveUser() without modification
- School reading card only for children with active school partnerships
