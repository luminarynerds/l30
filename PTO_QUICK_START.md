# PTO Request System - Quick Start Guide

## ⚡ 60-Second PTO Request Walkthrough

### Scenario: Jane needs a week off for vacation

**Step 1: Navigate to PTO** (5 seconds)
- Click menu → "PTO & Time Off"
- See your balance: 15 vacation days available ✓

**Step 2: Click "Request Time Off"** (5 seconds)
- Button reveals quick request form
- Form loads with today's data pre-filled

**Step 3: Select Dates** (15 seconds)
- Start Date: March 10, 2025
- End Date: March 14, 2025
- Form shows: "5 business days requested"
- Check: Team members off those dates? No conflicts ✓

**Step 4: Choose Type** (5 seconds)
- Select: "Vacation (return refreshed)"
- Your balance: 15 days available ✓

**Step 5: Optional Additions** (20 seconds)
- Add reason: "Spring break trip with family" (optional)
- Note coverage: "Sarah covering emails, John on calls" (optional)
- Enable gradual return: Yes (check box)

**Step 6: Review & Submit** (5 seconds)
- All looks good ✓
- Click "Submit Request"
- **Confirmation:** "✓ PTO request submitted!"

**⏱️ Total Time: 60 seconds** ✅

---

## 📱 Feature Examples

### Example 1: Half-Day Request

**Request:** Leave early on Friday

```
1. Navigate to PTO
2. Click "Request Time Off"
3. Start: March 14, 2025
4. End: March 14, 2025 (same day)
5. Form detects single day → shows options:
   - ☐ Full Day Off
   - ☐ Morning Off (back afternoon)
   - ✓ Leave Early (morning only)
6. Select "Leave Early"
7. Submit
✓ Done!
```

**Result:** Only 0.5 days deducted from balance

---

### Example 2: Weekly Recurring Class

**Request:** Every Wednesday afternoon for professional development

```
1. Navigate to PTO
2. Click "Request Time Off"
3. Start: March 12, 2025 (first Wednesday)
4. End: March 12, 2025 (same day)
5. Partial Day: "Leave Early" (afternoon off)
6. Check: "Make this Recurring"
7. Pattern: "Every Wednesday"
8. Add notes: "Professional development class"
9. Submit
✓ Recurring set! Every Wednesday, leave early
```

**Result:** System creates recurring request - no need to submit weekly

---

### Example 3: Medical with Doctor's Note

**Request:** Sick leave with documentation

```
1. Navigate to PTO
2. Click "Request Time Off"
3. Start: March 5, 2025
4. End: March 5, 2025
5. Type: "Medical"
6. Upload: Select doctor's_note.pdf
7. Reason: "Doctor recommended rest day"
8. Submit
✓ Request submitted with documentation attached
```

**Result:** Manager can see attached document during approval

---

### Example 4: Check Balance Before Requesting

**Your PTO Balance displayed at top:**

```
┌─────────────────────────────────┐
│ Your PTO Balance                │
├─────────────────────────────────┤
│ Vacation:    ████████░░░░░░░░░░ 15 days |
│ Sick:        ██░░░░░░░░░░░░░░░░  2 days |
│ Personal:    ███████░░░░░░░░░░░  7 days |
│ Bereavement: ██████████░░░░░░░░  3 days |
├─────────────────────────────────┤
│ Year-end carryover: 5 days max  │
│ Calendar year resets: Dec 31    │
└─────────────────────────────────┘
```

**If insufficient balance:**
- Form warns: "Only 5 days available (requesting 7)"
- Cannot submit until fixed
- Can request partial week or check conflicts

---

### Example 5: See Team Coverage

**Before submitting, check who else is off:**

```
┌─────────────────────────────────┐
│ Team Calendar Peek              │
├─────────────────────────────────┤
│ Sarah Smith                     │
│ March 3-7 (vacation)            │
│                                 │
│ John Rodriguez                  │
│ March 10-12 (sick)              │
│                                 │
│ Maya Patel                      │
│ March 14 (personal day)         │
├─────────────────────────────────┤
│ Your requested dates:           │
│ March 10-14                     │
│ ⚠️ 2 people already out         │
│    (might be tight coverage)    │
└─────────────────────────────────┘
```

**Make informed decision:** Adjust dates if too many out

---

## 👔 Manager Approval Workflow

### Scenario: Manager Jane has 3 requests to approve

**Dashboard → PTO Approvals Queue**

```
Pending Approvals (3)
═══════════════════════════════════════════

1. ✓ Sarah Smith - March 10-14 (Vacation)
   Reason: Family trip
   Coverage: Assigned to Jennifer
   Conflicts: None
   Action: [Approve] [Deny] [More Info]

2. ✓ John Rodriguez - March 5-5 (Sick)
   Reason: Doctor appointment
   Coverage: Team coordinating
   Conflicts: None
   Action: [Approve] [Deny] [More Info]

3. ✓ Maya Patel - Every Wednesday (Class)
   Reason: Professional development
   Coverage: Morning only
   Conflicts: None
   Action: [Approve] [Deny] [More Info]
```

**Manager Reviews:**
1. Check coverage plan
2. Look for conflicts
3. Click [Approve]
4. Add note: "Coverage plan looks good"
5. Click [Submit Approval]

**Result:**
- Staff member gets email: "✓ Your PTO request was approved!"
- Calendar updated: Team sees they're out
- Balance updated: Used days tracked

---

## 🎯 Common Workflows

### Request Calendar Workflow

```
Open PTO Page
    ↓
View Balance (Are days available?)
    ↓
View Calendar (When can I go? Who else is off?)
    ↓
Click "Request Time Off"
    ↓
Select Dates
    ↓
Check Conflicts (Any overlap?)
    ↓
Add Coverage Plan (Who's covering?)
    ↓
Submit
    ↓
✓ Confirmation Email
    ↓
Wait for Manager Review (24-48 hours)
    ↓
✓ Approval Email or ✗ Denial Email
```

### Manager Approval Workflow

```
Notification: New PTO Request
    ↓
Click "PTO Approvals"
    ↓
Review Coverage Plan
    ↓
Check for Conflicts
    ↓
Ask for Info if needed
    ↓
Decision: Approve or Deny?
    ↓
Add Comment (optional)
    ↓
Submit Approval
    ↓
✓ Staff notified via email
✓ Calendar updated
✓ Balance reconciled
```

---

## ⏰ Expected Timeline

| Step | Time | Notes |
|------|------|-------|
| **Staff submits** | 60 sec | Quick form submission |
| **Manager notified** | 5 min | Email notification |
| **Manager reviews** | 24-48 hrs | During business day |
| **Manager approves/denies** | 2 min | Quick action |
| **Staff notified** | 5 min | Email confirmation |
| **Calendar updated** | Instant | Team sees immediately |

---

## 🚀 Getting Started

### First Time Setup

**For IT/Admin:**
1. Run database migration: `alembic upgrade head`
2. Initialize staff balances: 20 vacation days each
3. Add PTO link to navigation menu
4. Set up email templates for notifications
5. Configure scheduled jobs for accrual

**For Staff:**
1. Navigate to PTO & Time Off section
2. Check your balance
3. Review calendar
4. Submit your first request
5. Wait for manager approval

**For Managers:**
1. Check PTO Approvals queue
2. Review pending requests
3. Approve or deny with feedback
4. Monitor team coverage

---

## 💡 Pro Tips

✅ **Do:**
- Check balance before requesting
- Request with 2+ weeks advance notice
- Plan coverage with your team
- Use recurring for regular time off
- Enable gradual inbox return for vacations

❌ **Don't:**
- Request more days than available
- Request at last minute
- Leave coverage notes blank
- Use for one-off requests on recurring form
- Forget to update coverage if plans change

---

## ❓ FAQs

**Q: How long does approval take?**
A: Usually 24-48 hours during business days. Managers typically review same-day.

**Q: Can I request more than I have available?**
A: No, the system prevents over-requesting. It shows warning if insufficient balance.

**Q: Can I edit after submitting?**
A: Yes, but only if status is "Draft" or "Submitted". Once approved, contact your manager.

**Q: What if I get denied?**
A: Manager provides reason via email. You can try different dates or discuss with manager.

**Q: Can I cancel a request?**
A: Yes, if it's in "Draft" or "Submitted" status. Click the [Cancel] button.

**Q: How are partial days calculated?**
A: Morning off or leave early = 0.5 days deducted. Full day = 1 day deducted.

**Q: What about recurring requests?**
A: Set pattern once (weekly, monthly), system auto-generates each occurrence.

**Q: Can my team see my requests?**
A: Yes, calendar is shared. Team can see you're out but not detailed reasons.

---

## 📞 Need Help?

- **Technical Issues:** Contact IT Help
- **Policy Questions:** Contact HR
- **Feature Requests:** Contact your manager

---

## 🎓 Video Tutorial

*[Link to demo video]*
- **0:00-0:30** - Navigate to PTO section
- **0:30-1:30** - Submit vacation request (quick form)
- **1:30-2:00** - Check calendar view
- **2:00-3:00** - Manager approval workflow
- **3:00-3:30** - View status and confirmation

---

## ✅ Checklist: Your First PTO Request

- [ ] Navigate to PTO section
- [ ] Check your balance
- [ ] View calendar
- [ ] Click "Request Time Off"
- [ ] Select dates
- [ ] Choose PTO type
- [ ] (Optional) Add partial day
- [ ] (Optional) Add coverage notes
- [ ] Review request
- [ ] Submit
- [ ] Receive confirmation email ✓
- [ ] Receive approval email ✓
- [ ] See yourself on calendar ✓

---

**Time to master PTO system: ~5 minutes** ⏱️
**Time to request time off: ~60 seconds** ✨

Happy time off! 🌴☀️
