# LSC Library System - Troubleshooting Guide

**Read time: 10 minutes**

Quick reference guide for resolving common issues with the Little Schitt Creek Library system. For complex issues, escalate to IT support.

---

## Table of Contents
1. [System Access Issues](#system-access-issues)
2. [Circulation Problems](#circulation-problems)
3. [Patron Account Issues](#patron-account-issues)
4. [Catalog Issues](#catalog-issues)
5. [Performance Issues](#performance-issues)
6. [Network Issues](#network-issues)
7. [Data Issues](#data-issues)
8. [When to Escalate](#when-to-escalate)
9. [Emergency Contacts](#emergency-contacts)

---

## System Access Issues

### Can't Log In

| Error Message | Cause | Solution |
|---------------|-------|----------|
| "Invalid username or password" | Wrong credentials | Check CAPS LOCK, verify staff ID, try Forgot Password |
| "Account locked" | Too many failed attempts | Wait 15 minutes or contact supervisor to unlock |
| "Invalid token" | Session expired | Log out completely and log back in |
| "Server not responding" | System down | Check system status page, wait 5 minutes, try again |

**Step-by-step**:
1. Verify your internet connection (ping 8.8.8.8)
2. Check browser compatibility (Chrome, Firefox, Safari recommended)
3. Clear browser cache (Ctrl+Shift+Del) and try again
4. Try different browser if available
5. Contact IT if still failing after 5 minutes

### Forgot Password

1. Go to login page
2. Click **"Forgot Password"**
3. Enter staff email address
4. Check email (check spam folder too)
5. Click link in email
6. Enter new password
7. Log in with new password

**If email doesn't arrive**:
- Check spam folder
- Verify email address in system is correct
- Contact supervisor or IT to reset

### 2-Factor Authentication (2FA) Issues

**Can't access authenticator app**:
1. Use backup codes (save these somewhere safe)
2. Click "Use backup code" on 2FA screen
3. Enter one of your 10 backup codes
4. Log in successfully

**Lost all backup codes**:
1. Contact your supervisor or IT immediately
2. Will need to prove identity
3. IT can reset 2FA for your account

### Session Timeout

If logged in but nothing responds:
1. Click your name (top right)
2. Click "Logout"
3. Log back in
4. Normal timeout is 4 hours

---

## Circulation Problems

### Checkout Won't Process

**Problem: "Patron over checkout limit"**
- Patron has 50+ items already checked out
- Solution: Ask patron to return items first, or supervisor can override

**Problem: "Item not available"**
- Item already checked out to another patron
- Solution: Offer to place hold, or check for item in processing

**Problem: "Patron account suspended"**
- Patron has unpaid fines or disciplinary issue
- Solution: Check account status, unsuspend if issue resolved

**Problem: "Barcode not found"**
- Item doesn't exist in catalog
- Solution: Verify barcode, check if new item needs to be added, try manual entry

### Barcode Scanner Won't Work

1. **Check physical connection**:
   - Is USB cable connected?
   - Is cable plugged into workstation?
   - Try different USB port

2. **Try basic scanning**:
   - Scan known item (something you know is in system)
   - Does barcode appear in search field?

3. **If still not working**:
   - Restart workstation
   - Use manual entry (type barcode)
   - Call IT: extension 5000

### Can't Process Return

**"Item not in system"**:
- Item barcode damaged or from different library
- Solution: Try manual entry with title/author

**"Return successful but fine seems wrong"**:
- Check due date (may have renewed)
- Fine accrues daily until returned
- Solution: Verify correct, or manager can waive if error

### Receipt Won't Print

1. Check printer is powered on
2. Check paper in printer
3. Click **"Print"** button again
4. Try **"Email Receipt"** instead
5. Call IT if printer not responding

---

## Patron Account Issues

### Can't Find Patron

1. **Try different search**:
   - Search by phone number (more reliable)
   - Search by email
   - Search by partial last name

2. **Check if account inactive**:
   - Use Advanced Search filter "Inactive"
   - Inactive accounts can be reactivated

3. **Verify correct name spelling**:
   - Try alternate spellings
   - Nickname vs legal name

4. **Multiple branches?**:
   - If multi-branch system, patron may be in different location
   - Contact other branches

**If still not found**:
- Patron may not have account yet
- Create new patron account
- Ask for ID to verify information

### Patron Fine Amount Wrong

1. **Verify item due date**:
   - Click item in Reading History
   - Check Due Date field
   - Some items have shorter durations (DVDs = 7 days, not 28)

2. **Check renewal status**:
   - If renewed, due date resets
   - Fine only calculates on CURRENT due date

3. **Verify fine rate**:
   - Library policy: $0.25/day per item
   - Some items may have different rate
   - Fine usually capped at $10 per item

4. **If error confirmed**:
   - Supervisor can waive fine
   - Document reason in patron notes

### Patron Says Item Checked Out But System Shows Available

1. **Refresh screen** (may be processing delay)
   - Log out and back in
   - Wait 2-3 minutes

2. **Check item status**:
   - Is item actually marked Checked Out?
   - Is item in right location?

3. **Verify with barcode scan**:
   - Physically locate item
   - Scan barcode to confirm status

4. **If discrepancy exists**:
   - Item may be shelved incorrectly
   - Mark location in system
   - Update status if needed

### Patron Account Locked

1. **Check why locked**:
   - Open account, check status
   - Read lock reason note

2. **If locked in error**:
   - Click "Unlock Account"
   - Verify patron identity
   - Apologize for inconvenience

3. **If legitimately locked**:
   - Explain reason to patron
   - Outline steps to resolve
   - Offer payment plan for large fines
   - Set resolution deadline

---

## Catalog Issues

### Can't Find Item in Catalog

1. **Verify search fields**:
   - Exact title may not be required
   - Search for key words ("harry" for "harry potter")
   - Try author last name

2. **Check if new item added to system yet**:
   - New donations may not be cataloged
   - Very recent acquisitions not processed

3. **Verify item actually owned**:
   - Check acquisition records
   - May not have been purchased yet
   - Offer to place special order

4. **Try advanced search**:
   - Filter by subject/category
   - May find under different classification

### Item Record Shows Incorrect Information

1. **Verify information** against physical item
2. **Update record**:
   - Click item
   - Click "Edit Record"
   - Correct information
   - Save changes

3. **If multiple copies**:
   - Update just the affected copy
   - Or update main catalog record

### Can't Add Item to Catalog (Bulk Import Failed)

1. **Download error report**:
   - Shows which rows failed
   - Shows error message for each

2. **Common errors**:
   - Duplicate barcode (scan file for duplicates)
   - Missing required field (title, publication date)
   - Invalid ISBN format
   - Barcode in wrong column

3. **Fix spreadsheet**:
   - Correct errors
   - Remove duplicates
   - Verify all required fields
   - Re-upload or manually add items

---

## Performance Issues

### System Very Slow

1. **Check your connection**:
   - Are you on WiFi? Try ethernet
   - Speed test: https://www.speedtest.net

2. **Check local workstation**:
   - Is workstation fan loud? (CPU maxed out)
   - Close other applications
   - Restart workstation

3. **Refresh screen**:
   - Press Ctrl+Shift+R (hard refresh)
   - Log out and back in

4. **Wait for system to catch up**:
   - During busy times (lunch) system slower
   - May need to wait or try during off-peak

5. **Report to IT if persists**:
   - IT can check server load
   - May need infrastructure upgrade

### Page Takes Long Time to Load

1. **Wait up to 30 seconds**
   - Complex reports can take time

2. **Check for spinning wheel**:
   - If no spinner and nothing happens:
     - Page may not have loaded
     - Try clicking something else
     - Or refresh page

3. **If consistently slow**:
   - Try different browser
   - Report to IT with specifics (which page, what time)

---

## Network Issues

### Lost Internet Connection

1. **Check network icon** (computer level):
   - Windows: Check WiFi icon
   - Mac: Check WiFi icon

2. **If WiFi**:
   - Reconnect to network
   - Enter WiFi password if prompted
   - Wait 30 seconds to reconnect

3. **If Ethernet**:
   - Check cable physical connection
   - Try reseating cable (unplug/replug)
   - Check if other devices have internet

4. **If still no connection**:
   - Restart computer
   - Call IT: extension 5000

### Can't Connect to Library Network

1. **Verify WiFi network**:
   - Should see "LibrarySSID" in networks list
   - Don't connect to "LibraryGuest"

2. **Enter network password**:
   - Contact IT for WiFi password
   - Ask supervisor if you don't know

3. **If still can't connect**:
   - Forget network and reconnect
   - Restart computer and try again
   - Call IT

---

## Data Issues

### Missing Data After Saving

1. **Refresh page**:
   - Data may not have saved
   - Ctrl+Shift+R for hard refresh

2. **Check if changes were saved**:
   - Look for "Saved successfully" message
   - If no message, click save again

3. **If data still missing**:
   - Contact supervisor immediately
   - Do not re-enter data yet
   - May need to restore from backup

### Duplicate Patron Accounts

1. **Identify duplicates**:
   - Search by name
   - Multiple entries with same person

2. **Verify duplicates**:
   - Check contact info to confirm same person

3. **Merge accounts**:
   - Open one account
   - Click "Merge Account"
   - Select duplicate account
   - System combines checkouts, fines, history
   - Select which account to keep

4. **If unsure**:
   - Ask supervisor before merging
   - Merging is permanent (though history retained)

### Data Appears Corrupted

**Example: Weird characters, scrambled text**

1. **Refresh page** (often fixes display issue)
2. **Clear browser cache**:
   - Ctrl+Shift+Del
   - Select all time
   - Clear all
3. **Try different browser**
4. **If persists**: Contact IT

---

## When to Escalate

### Escalate to Supervisor

These issues need management decision:
- Patron disputes fine amount
- Patron requests exception to policy
- Staff disciplinary issue
- Unusual patron situation

### Escalate to IT Support

These are technical issues:
- System won't load
- Barcode scanner not working
- Printer not working
- Can't log in after password reset
- Data corruption or missing data
- System very slow across whole library
- Network connectivity issues

### Escalate to System Administrator

These are critical/security issues:
- Suspected data breach
- Lost/stolen staff device
- Multiple staff accounts compromised
- System completely down
- Accidental data deletion (might need restore)

---

## Emergency Contacts

### During Business Hours (9 AM - 6 PM, Mon-Fri)

**IT Support Desk**
- Extension: 5000
- Email: support@littleschitt.com
- Response time: 5-15 minutes

**Supervisor/Manager**
- Extension: 4001
- Ask at front desk if you don't have direct number
- Response time: Immediate

**Department Head**
- Contact through supervisor
- For policy/procedure questions

### After Hours (Emergency Only)

**On-Call Engineer** (for system down situations only)
- Phone: (555) 123-4999
- Email: security.contact@littleschitt.com
- Response time: 30-60 minutes

---

## Quick Troubleshooting Checklist

Before contacting support, try these:

- [ ] Refresh page (Ctrl+Shift+R)
- [ ] Log out completely and log back in
- [ ] Restart your workstation
- [ ] Check internet connection
- [ ] Try different browser
- [ ] Wait 5 minutes and try again
- [ ] Check system status page
- [ ] Ask supervisor if it's a policy question
- [ ] Document what you tried (for support ticket)

---

## Common Error Messages

| Error | Meaning | Action |
|-------|---------|--------|
| "Database connection timeout" | Server overloaded | Wait 5 min, try again |
| "Invalid session token" | Logged out automatically | Log back in |
| "Access denied" | Don't have permission | Contact supervisor |
| "Item ID not found" | Item doesn't exist | Check barcode/title |
| "Duplicate entry" | Barcode already exists | Verify barcode number |
| "File too large" | Upload exceeds limit | Break into smaller files |
| "Network error" | Connection lost | Check WiFi/ethernet |
| "Something went wrong" | Unknown error | Refresh and try again |

---

## Best Practices

### Prevention
- Keep workstation locked when stepping away
- Don't share login credentials
- Log out at end of shift
- Report issues immediately (before they get worse)
- Follow procedures to prevent errors

### Documentation
- Keep a log of issues and solutions
- Note troubleshooting steps you tried
- Document times issues occurred
- Share knowledge with other staff

### Communication
- Ask supervisor before trying advanced fixes
- Don't experiment with settings
- Don't bypass security controls
- Report data issues immediately
- Update team on known issues

---

## Useful Information to Collect When Reporting Issues

When contacting IT support, have ready:

1. **Your information**:
   - Your name and staff ID
   - Your workstation/device
   - Your location/branch

2. **Issue details**:
   - What were you trying to do?
   - What happened instead?
   - When did it start happening?
   - Is it still happening now?

3. **Error messages**:
   - Exact error message text
   - Screenshot if possible
   - Steps to reproduce the issue

4. **Troubleshooting attempted**:
   - What have you already tried?
   - Did anything fix it temporarily?
   - What was the result?

5. **Priority/Impact**:
   - Is this preventing you from working?
   - Affects other staff?
   - How many patrons impacted?

---

**Version**: 1.0.0
**Last Updated**: January 21, 2026
**Status**: Ready for Staff

For additional support:
- See IT_SUPPORT.md for technical documentation
- See RUNBOOKS.md for operational procedures
- Contact IT Support: extension 5000
