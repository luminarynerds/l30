# Manual Testing Instructions - Essentials Mode

This document provides step-by-step instructions for manually testing the essentials mode switching and persistence feature.

## Prerequisites

1. Dev server running on http://localhost:5173/
2. Backend API running on http://localhost:8000/
3. Browser with DevTools available (Chrome/Firefox/Safari)
4. Test account credentials (see below)

## Test Account Credentials

For testing, you can:
- Create a new account during testing
- Use any existing test account
- Login with email and password

## Test Execution Steps

### STEP 1: Verify Frontend Code is Correct

Before testing in browser, verify the implementation:

```bash
# Check EssentialsModeContext exists and is properly structured
cat /opt/lsc/frontend/src/contexts/EssentialsModeContext.tsx | grep -A 5 "toggleMode"

# Check EssentialsHomePage component exists
cat /opt/lsc/frontend/src/components/EssentialsHomePage.tsx | head -20

# Check EssentialsAccountPage component exists
cat /opt/lsc/frontend/src/components/EssentialsAccountPage.tsx | head -20

# Verify HomePage has conditional rendering
grep -n "isEssentialsMode" /opt/lsc/frontend/src/pages/HomePage.tsx

# Verify AccountPage has conditional rendering
grep -n "isEssentialsMode" /opt/lsc/frontend/src/pages/AccountPage.tsx

# Verify Layout has toggle button
grep -n "toggleMode\|Full Mode" /opt/lsc/frontend/src/components/Layout.tsx
```

### STEP 2: Open Browser and Start Testing

1. Open browser (Chrome recommended for best DevTools)
2. Navigate to http://localhost:5173/
3. Open DevTools: Press F12
4. Go to Console tab - you should see NO red errors

### STEP 3: Test 1 - Guest Essentials Default

1. If already logged in, logout first
2. Navigate to http://localhost:5173/
3. Look at the page layout
   - EXPECTED: 4 large buttons (Search Catalog, My Account, Events, Ask a Librarian)
   - EXPECTED: Toggle button in header says "≡ Full Mode"
4. Try clicking the toggle button
   - EXPECTED: Button should be disabled or nothing happens (guests can't toggle)
5. Check Console (F12) for errors
   - EXPECTED: No red errors

### STEP 4: Test 2 - Login and Test Mode Switching

1. Click on "My Account" button or find login button
2. Login with your test account credentials
   - Email: your_test_email@example.com
   - Password: your_password
3. You should be redirected to /account page in essentials mode
4. Look at the page layout
   - EXPECTED: Simplified account page with 3 main sections:
     - Quick Status (Checkouts/Holds/Fines)
     - Your Checkouts
     - Your Holds
   - EXPECTED: Settings/Logout buttons at bottom

### STEP 5: Test Mode Toggle

1. Look at the header (top of page)
2. Find the toggle button that says "≡ Full Mode"
3. Click the toggle button
   - EXPECTED: Page layout changes INSTANTLY
   - EXPECTED: AccountPage transforms to full mode with more tabs/options
   - EXPECTED: NO page reload occurs (same URL, no refresh animation)
   - EXPECTED: Button now says "✓ Essentials Mode"
4. Click toggle again
   - EXPECTED: Page transforms back to essentials layout
   - EXPECTED: Button says "≡ Full Mode" again
5. Try clicking toggle 3-4 more times
   - EXPECTED: Layout continues to switch smoothly
   - EXPECTED: No errors in console
   - EXPECTED: No lag or stuttering

### STEP 6: Test Mode Persistence Across Navigation

1. Make sure you're in Essentials Mode (button says "≡ Full Mode")
2. Click on the "Search Catalog" button in the essentials view
3. You should navigate to the catalog page
   - EXPECTED: Catalog shows in essentials layout (simplified)
4. Click back to Account
5. Click "My Account" or navigate to /account
   - EXPECTED: Account page STILL shows essentials layout
   - Mode preference PERSISTED across navigation
6. Toggle to Full Mode
7. Navigate away and back
   - EXPECTED: Full Mode persists

### STEP 7: Test Database Persistence

1. While in essentials mode, open DevTools (F12)
2. Go to Network tab
3. Click the toggle button to switch to Full Mode
4. Watch the Network tab
   - EXPECTED: You should see a PATCH request to /api/v1/patrons/me/ui-mode
   - EXPECTED: Request includes {"ui_mode": "full"}
   - EXPECTED: Response returns 200 with user data including "ui_mode": "full"
5. Go to Application tab → Storage
6. Look for Local Storage or check what's stored
7. Refresh the page (F5)
   - EXPECTED: Mode PERSISTS after refresh
   - User should remain in Full Mode (not reset to essentials)

### STEP 8: Test Account Page Mode Switching

1. Make sure you're logged in
2. Navigate to /account
3. If you're in essentials mode, click toggle to switch to Full Mode
4. Verify the page layout changes
   - EXPECTED: See additional tabs/sections (Password, Notifications, etc.)
   - EXPECTED: Different layout than essentials version
5. Click toggle back to Essentials Mode
   - EXPECTED: Page simplifies back
   - EXPECTED: Only shows Quick Status, Checkouts, Holds
6. Try clicking Settings button to verify it works in essentials mode
   - EXPECTED: Settings panel expands/collapses

### STEP 9: Console Error Check

Throughout all testing:
1. Keep DevTools Console open (F12 → Console tab)
2. As you perform all the above steps, watch for red error messages
3. Note any errors that appear
4. Expected: NO red errors
5. Warnings (yellow) are okay, but document them

### STEP 10: Logout and Re-login Test

1. While in Full Mode, click Log Out
   - EXPECTED: Redirect to home page
2. You should now be a guest, seeing essentials layout
3. Click "My Account" or login again
4. Login with the same account
   - EXPECTED: Mode persists - you should still be in Full Mode
   - Backend remembered the preference

---

## Test Results Summary

After completing all steps above, fill out:

- [ ] Test 1: Guest essentials default - PASS/FAIL
- [ ] Test 2: Login successful - PASS/FAIL
- [ ] Test 3: Mode toggle works - PASS/FAIL
- [ ] Test 4: Mode persistence across navigation - PASS/FAIL
- [ ] Test 5: Database persistence (PATCH works) - PASS/FAIL
- [ ] Test 6: Page refresh preserves mode - PASS/FAIL
- [ ] Test 7: Account page mode switching - PASS/FAIL
- [ ] Test 8: Console has no errors - PASS/FAIL
- [ ] Test 9: Logout/login preserves preference - PASS/FAIL

---

## Troubleshooting

### Issue: Toggle button not showing
- Check if you're logged in (button only works for authenticated users)
- Check browser console for errors
- Verify Layout.tsx has the useEssentialsMode hook

### Issue: Page reloads when clicking toggle
- This shouldn't happen - check if API call is failing
- Check Network tab to see if PATCH request completes
- Look for console errors

### Issue: Mode doesn't persist after refresh
- Check if PATCH /api/v1/patrons/me/ui-mode is returning success
- Verify user.ui_mode is being updated in database
- Check if AuthContext is properly loading user.ui_mode

### Issue: EssentialsMode components don't load
- Verify EssentialsHomePage and EssentialsAccountPage files exist
- Check that HomePage and AccountPage import them correctly
- Check for TypeScript compilation errors

---

## Expected Behavior Summary

| Action | Expected Behavior |
|--------|-------------------|
| Guest visits home | Essentials layout (4 buttons) |
| Guest clicks toggle | Nothing (button disabled or hidden) |
| Authenticated user visits | Sees their preferred mode (essentials or full) |
| Click toggle button | Layout changes instantly, no page reload |
| Toggle in essentials | See 4 buttons → full layout |
| Toggle in full | See complex layout → 4 buttons |
| Navigate between pages | Mode preference follows user |
| Refresh page | Mode persists from database |
| Logout/Login | Mode preference remembered |
| Toggle button text | Changes to reflect opposite mode |

---

## Sign-Off

- Tested by: _______________
- Date: _______________
- All tests passed: [ ] Yes [ ] No
- Issues found: _______________

