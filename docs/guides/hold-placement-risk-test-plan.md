# Hold Placement Risk Test Plan (Patron Perspective)

Focus: **P0/P1** only, written as a patron attempting to place a hold and uncovering everything that can go wrong. Includes recommended **exact UI text** for errors and confirmations (short, clear, non-judgmental). All text below is suggested copy to standardize UX.

---

## P0 — Must-Handle Failures (blocking or integrity risks)

### 1) Logged-out user clicks **“Place Hold”**
**Why it can fail:** hold creation requires authentication; should not silently fail.  
**Test steps**
1. Open an item detail page while logged out.
2. Click **Place Hold**.
3. Observe the immediate response and route change.

**Expected behavior**
- User is routed to sign-in (modal or page).
- After successful sign-in, the system returns the user to the same item and resumes the hold flow (or reopens the hold dialog).

**Recommended UI text**
- Error/Prompt: **“Sign in to place a hold.”**
- CTA button: **“Sign in”**
- Secondary link: **“Create account”**

---

### 2) Wrong PIN / expired card / blocked account
**Why it can fail:** authentication succeeds or fails, but patron is not eligible for holds.  
**Test steps**
1. Attempt to place a hold and authenticate with a wrong PIN.
2. Attempt again with an expired card.
3. Attempt again with a blocked account.

**Expected behavior**
- Wrong PIN blocks sign-in and does not allow the hold flow to continue.
- Expired/blocked accounts can sign in (if policy allows) but cannot place a hold.

**Recommended UI text**
- Wrong PIN: **“PIN is incorrect. Try again.”**
- Expired card: **“Your card is expired. Update it to place holds.”**
- Blocked account: **“Your account is blocked. Contact the library for help.”**

---

### 3) Hold limits reached
**Why it can fail:** system rejects hold due to max active holds.  
**Test steps**
1. Ensure patron has max active holds.
2. Attempt to place another hold.

**Expected behavior**
- Hold is rejected; no duplicate or pending hold is created.
- UX provides a clear next step (view/cancel existing holds).

**Recommended UI text**
- Error: **“Hold limit reached (5). Cancel a hold to place a new one.”**
- CTA: **“Go to My Holds”**

---

### 4) Item not holdable (reference-only, new release restriction, etc.)
**Why it can fail:** item is restricted by policy.  
**Test steps**
1. Select a **Reference Only** item.
2. Select a **New Release** item with hold restriction.
3. Try to place a hold on each.

**Expected behavior**
- Hold is blocked with a policy-specific reason.
- Hold button is disabled or replaced with a “Not holdable” state.

**Recommended UI text**
- Reference-only: **“This item is reference-only and can’t be placed on hold.”**
- New release: **“Holds are not available for this new release yet.”**

---

### 5) Race condition: click **Place Hold** twice rapidly
**Why it can fail:** duplicate hold creation or queue position corruption.  
**Test steps**
1. Click **Place Hold** twice rapidly (or double-tap on mobile).
2. Observe resulting hold records.

**Expected behavior**
- Only one hold is created.
- Second attempt is ignored or returns a friendly duplicate message.

**Recommended UI text**
- Success toast: **“Hold placed.”**
- Duplicate protection message: **“You already placed a hold for this item.”**

---

### 6) Cancel hold (including while item is in transit)
**Why it can fail:** cancellation might be disallowed or inconsistent in transit.  
**Test steps**
1. Place a hold, then cancel it while status is **Pending**.
2. Cancel while status is **Ready**.
3. Cancel while status is **In Transit**.

**Expected behavior**
- All cancellations succeed unless policy forbids (then explain why).
- Status updates immediately and queue positions reflow correctly.

**Recommended UI text**
- Cancel confirm modal: **“Cancel this hold?”**
- Confirm button: **“Cancel hold”**
- Success: **“Hold cancelled.”**
- If not allowed: **“This hold can’t be cancelled right now.”**

---

### 7) Undo cancel
**Why it can fail:** inability to restore prior hold, or queue corruption.  
**Test steps**
1. Cancel a hold.
2. Click **Undo** within the allowed time window.

**Expected behavior**
- Hold is restored to a valid queue position (not duplicated).
- If the undo window expired, user gets clear feedback.

**Recommended UI text**
- Undo toast: **“Hold cancelled. Undo?”**
- Undo success: **“Hold restored.”**
- Undo expired: **“Undo period ended. Place a new hold to rejoin the queue.”**

---

### 8) Confirmation screen + email/SMS confirmation (if configured)
**Why it can fail:** user never receives confirmation or lacks pickup details.  
**Test steps**
1. Place a hold successfully.
2. Verify confirmation UI content.
3. Verify email/SMS (if notification channels enabled).

**Expected behavior**
- Confirmation screen shows item title, pickup location, and pickup window.
- Email/SMS is sent with the same details and a link to manage holds.
  - If notifications are not configured, the UI should not imply delivery.

**Recommended UI text**
- Confirmation header: **“Hold placed.”**
- Body: **“We’ll notify you when it’s ready for pickup.”**
- Detail labels: **“Pickup location”**, **“Pickup window”**
- Email/SMS subject: **“Your hold was placed”**
- Email/SMS body line: **“We’ll let you know when it’s ready to pick up at {branch}.”**
- If notifications unavailable: **“Notifications aren’t set up for this account.”**

---

## P1 — High-Impact UX/Eligibility Gaps

### 9) Multiple pickup locations; default pickup location behavior
**Why it can fail:** incorrect default or unclear selection.  
**Test steps**
1. User with multiple eligible pickup locations opens hold flow.
2. Verify default selection.
3. Change selection and submit.

**Expected behavior**
- Default is the user’s saved preference (or nearest/home branch if no preference).
- User can change location before submitting.
- Confirmation reflects the selected branch.

**Recommended UI text**
- Selector label: **“Pickup location”**
- Helper text: **“Default is your preferred branch.”**
- Error (if none selected): **“Choose a pickup location.”**

---

### 10) Pickup hours shown for selected branch
**Why it can fail:** user doesn’t know when to pick up.  
**Test steps**
1. Open pickup location selector.
2. Choose a different branch.
3. Verify pickup hours update immediately.

**Expected behavior**
- Hours shown are for the selected branch.
- If hours are unavailable, show a fallback message.

**Recommended UI text**
- Label: **“Pickup hours”**
- Fallback: **“Hours unavailable. Check the branch page for details.”**

---

### 11) Mobile: hold button visible and not covered by sticky nav
**Why it can fail:** CTA overlaps with navigation or is off-screen.  
**Test steps**
1. Open item detail page on mobile viewport.
2. Scroll to the hold button area.
3. Confirm the button is visible and tappable without overlap.

**Expected behavior**
- Hold button remains visible or reachable without being blocked.
- Sticky nav does not cover the button or confirmation toasts.

**Recommended UI text (if blocked)**
- None (UI layout fix).  

---

### 12) Accessibility: hold flow usable keyboard-only
**Why it can fail:** focus traps, non-accessible dialogs, or missing focus states.  
**Test steps**
1. Navigate to **Place Hold** using keyboard only (Tab/Shift+Tab).
2. Trigger hold dialog or flow via Enter/Space.
3. Complete hold placement and cancellation with keyboard only.

**Expected behavior**
- Visible focus state for button and form controls.
- Focus moves to dialog title on open; returns to triggering element on close.
- All actions are reachable without a mouse.

**Recommended UI text**
- None (a11y behavior).  
