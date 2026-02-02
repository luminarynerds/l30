# Session Expiration Handling Review

**Date:** 2026-02-02
**Reviewer:** Claude Code Review
**Branch:** claude/review-session-expiration-J5fKQ

## Overview

This document reviews the session expiration handling implementation across the Little Schitt Creek Library application, evaluating user experience, security, and accessibility considerations.

---

## Review Checklist

### 1. Warning Before Session Expires

**Status:** ✅ Implemented

**Implementation:**
- `SessionTimeoutWarning.tsx` displays a warning modal 2 minutes before session expires
- Warning includes a countdown timer in MM:SS format with `aria-live="polite"` for screen reader updates
- WCAG 2.2.1 Level A "Timing Adjustable" requirement is met

**Files:**
- `frontend/src/components/SessionTimeoutWarning.tsx`
- `frontend/src/contexts/AuthContext.tsx:91-97` (warning timer setup)

**Code snippet from AuthContext.tsx:93-97:**
```typescript
const warningDelay = REFRESH_INTERVAL_MS + (REFRESH_INTERVAL_MS / 2) - TIMEOUT_WARNING_MS
timeoutWarningTimerRef.current = window.setTimeout(() => {
  setShowTimeoutWarning(true)
  setTimeoutSeconds(120)
}, warningDelay)
```

---

### 2. Extend Session Option in Modal

**Status:** ✅ Implemented

**Implementation:**
- "Stay Signed In" button prominently displayed with `autoFocus` attribute
- Clicking triggers `handleExtendSession()` which:
  1. Hides the warning modal
  2. Refreshes the access token via `doRefreshToken()`
  3. Restarts all refresh timers
- Informative text: "This will extend your session for another 15 minutes"

**Files:**
- `frontend/src/components/SessionTimeoutWarning.tsx:113-123`
- `frontend/src/contexts/AuthContext.tsx:100-104`

---

### 3. Work-in-Progress Preservation on Timeout

**Status:** ✅ Implemented

**Implementation:**
- **Indie book drafts:** `useAutoSave.ts` saves to localStorage every 30 seconds with conflict detection
- **Patron forms:** `usePatronAutoSave.ts` saves form data with 2-second debounce
- **Visual feedback:** `AutoSaveIndicator.tsx` shows save status
- **Session warning modal** includes reassuring message: "Don't worry - your work is safe"

**Files:**
- `frontend/src/hooks/useAutoSave.ts`
- `frontend/src/hooks/usePatronAutoSave.ts`
- `frontend/src/components/AutoSaveIndicator.tsx`
- `frontend/src/components/SessionTimeoutWarning.tsx:101-108`

**Draft expiry policies:**
| Content Type | Auto-save Interval | Draft Expiry |
|--------------|-------------------|--------------|
| Indie book drafts | 30 seconds | 7 days |
| Patron forms | 2 seconds (debounced) | 24 hours |

---

### 4. Clear Messaging About Why Logout Happened

**Status:** ⚠️ Partially Implemented

**What exists:**
- Translation key: `"sessionExpired": "Your session has expired. Please sign in again."` (en.json:484, en.json:628)
- Logout success message: `"logoutSuccess": "You have been signed out"` (en.json:474)

**Issues Found:**

1. **No message displayed when session expires due to timeout**
   - When `doRefreshToken()` fails in `AuthContext.tsx:68-74`, it silently calls `clearAuth()` without showing any user feedback
   - Users may be confused about why they were suddenly logged out

2. **No differentiation between user-initiated logout and timeout**
   - Both scenarios use the same silent logout flow
   - Users cannot distinguish between "I clicked logout" vs "my session timed out"

**Recommendation:** Display a toast notification when session expires involuntarily, using the existing `sessionExpired` translation.

---

### 5. Redirect to Login Preserves Intended Destination

**Status:** ❌ Not Implemented

**Current behavior:**
- `LoginPage.tsx:50` always redirects to `/account` after successful login:
  ```typescript
  navigate('/account')
  ```
- No `location.state` or `returnTo` query parameter is checked
- No `ProtectedRoute` or `RequireAuth` wrapper component exists

**Issues Found:**

1. **No protected route wrapper** - All routes are publicly accessible in `AppRoutes.tsx`, with authentication checks happening at the component level rather than at the routing level

2. **No return URL preservation** - When a user's session expires while viewing `/staff/patrons`, they are simply logged out. After re-authenticating, they go to `/account` instead of back to `/staff/patrons`

3. **No URL parameter for login redirect** - The login page doesn't accept `?returnTo=/original-path` or similar

**Impact:** Poor user experience, especially for staff users deep in administrative workflows.

**Recommendation:**
1. Create a `RequireAuth` component that captures the current location
2. Pass intended destination via `location.state.from` when redirecting to login
3. Update `LoginPage.tsx` to check for and use `location.state.from`

---

### 6. Idle Detection Accuracy

**Status:** ❌ Not Implemented

**Current behavior:**
- Session timeout is purely time-based: warning appears 13 minutes after last token refresh
- No tracking of user activity (mouse movement, keyboard input, scroll, clicks)
- Warning can appear while user is actively working

**Files reviewed:**
- `frontend/src/contexts/AuthContext.tsx` - No idle detection
- `frontend/src/features/accessibility/components/SessionTimeAwareness.tsx` - This is for wellness/break reminders, NOT security-based idle detection

**Issues Found:**

1. **False positive warnings** - User actively typing a long document will still see "Session Expiring Soon" at 13 minutes

2. **No activity-based refresh** - Session doesn't extend based on user activity, only on explicit token refresh

3. **Inconsistent with user expectations** - Most applications extend sessions when users are actively engaged

**Recommendation:** Implement activity tracking that:
- Monitors `mousemove`, `keydown`, `scroll`, `click` events (throttled)
- Resets the warning timer on activity
- Optionally auto-extends the session when active (configurable)

---

## Security Considerations

### What's Working Well

| Aspect | Implementation |
|--------|---------------|
| Token storage | Access tokens in memory only (XSS protection) |
| Refresh tokens | httpOnly cookies with `secure` and `samesite=lax` flags |
| Token expiration | 15-minute access tokens, 7-day refresh tokens |
| Multi-session management | Users can view and revoke other sessions |
| Token blacklist | Redis-based with JWT signature validation fallback |

### Areas for Improvement

1. **Session fixation** - No explicit session ID regeneration on authentication
2. **Absolute timeout** - No forced logout after X hours regardless of activity (configurable max session lifetime)

---

## Accessibility Compliance

### WCAG 2.2.1 - Timing Adjustable (Level A) ✅

- 2-minute warning before timeout
- User can extend session with single action
- Clear countdown display
- Auto-focused "Stay Signed In" button

### Additional Accessibility Features ✅

- `role="alertdialog"` on warning modal
- `aria-labelledby` and `aria-describedby` properly connected
- `aria-live="polite"` on countdown for screen reader updates
- Keyboard accessible (Tab, Enter, Escape)
- Dismiss button available

---

## Summary of Issues

| Issue | Severity | Status |
|-------|----------|--------|
| Warning before timeout | - | ✅ Implemented |
| Extend session option | - | ✅ Implemented |
| Work-in-progress preservation | - | ✅ Implemented |
| Session expired messaging | Medium | ✅ Fixed - Toast notification added |
| Redirect preserves destination | High | ✅ Fixed - RequireAuth component + LoginPage update |
| Idle detection | Medium | ✅ Fixed - Activity-based timer reset |

---

## Implemented Fixes

### 1. Session Expired Messaging (✅ Fixed)

Added toast notification when session expires due to timeout:
- Toast displays: "Your session has expired. Please sign in again."
- Uses `toast.error()` with 5-second duration and deduplication
- Session expired banner shown on login page with context about return URL

**Files modified:** `AuthContext.tsx`, `LoginPage.tsx`

### 2. Return URL Preservation (✅ Fixed)

Created `RequireAuth` component that:
- Wraps protected routes
- Saves current location to `state.from` when redirecting to login
- Supports role-based access control via `requiredRoles` prop

Updated `LoginPage` to:
- Read `location.state.from` for intended destination
- Redirect to original page after successful login
- Show banner when returning from session expiration

**Files created:** `RequireAuth.tsx`
**Files modified:** `LoginPage.tsx`, `AppRoutes.tsx`

### 3. Idle Detection (✅ Fixed)

Implemented activity-based session timeout:
- Tracks user activity via `mousedown`, `keydown`, `scroll`, `touchstart`, `click` events
- Resets warning timer when user is active (throttled to 30-second intervals)
- Hides warning modal if user becomes active while warning is shown
- Warning only appears for truly idle users

**Files modified:** `AuthContext.tsx`

### Future Enhancements (Low Priority)

1. **Add configurable absolute session timeout** for compliance with security policies
2. **Implement session activity logging** for audit purposes

---

## Files Reviewed

| File | Purpose |
|------|---------|
| `frontend/src/contexts/AuthContext.tsx` | Session management, token refresh, warning orchestration |
| `frontend/src/components/SessionTimeoutWarning.tsx` | Warning modal UI |
| `frontend/src/hooks/useAutoSave.ts` | Draft auto-save for indie books |
| `frontend/src/hooks/usePatronAutoSave.ts` | Draft auto-save for patron forms |
| `frontend/src/pages/LoginPage.tsx` | Login flow and redirect |
| `frontend/src/components/AppRoutes.tsx` | Route definitions |
| `frontend/src/i18n/translations/en.json` | User-facing messages |
| `backend/app/core/config.py` | Token expiration configuration |
