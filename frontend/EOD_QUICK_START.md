<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# EOD Management UI - Quick Start Guide

Get up and running with the EOD Management frontend in 5 minutes.

---

## Prerequisites

1. **Backend Running:**
   ```bash
   # Backend must be running at http://localhost:8000
   cd /opt/l30/backend
   uvicorn app.main:app --reload
   ```

2. **Seed Data Loaded:**
   ```bash
   # Ensure EOD tables are seeded with templates
   python -m app.seeds.end_of_day_seed
   ```

3. **Staff User:**
   - You need a user account with `STAFF` or `ADMIN` role
   - Login at `/login`

---

## Quick Test

### 1. Start Frontend
```bash
cd /opt/l30/frontend
npm install  # If first time
npm run dev
```

Open browser: `http://localhost:5173`

### 2. Navigate to EOD Dashboard
```
http://localhost:5173/eod
```

You should see:
- "Begin Closing Procedure" section
- "Quick Close" option
- Statistics cards
- Quick actions buttons

### 3. Test Quick Close (Fastest Way)

1. Click **"Quick Close"** button
2. System automatically:
   - Creates a new session
   - Executes all tasks
   - Shows completion status
3. You'll be redirected to session details page

**Expected Time:** ~5 seconds

### 4. Test Step-by-Step Session

1. From dashboard, click **"Start Session"**
2. Select a template (or use default)
3. Click **"Start Session"**
4. You'll see task checklist
5. Click any task to expand it
6. Fill in form fields (e.g., register count, cash total)
7. Click **"Execute Task"**
8. Watch progress bar update
9. Complete all tasks
10. Click **"Complete Session"**

### 5. View History

Navigate to: `http://localhost:5173/eod/history`

- See past sessions in table format
- Switch to calendar view
- Filter by date range
- Click any session to view details

### 6. Manage Templates

Navigate to: `http://localhost:5173/eod/templates`

- View existing templates
- Click **"New Template"**
- Configure tasks
- Set as default
- Save template

### 7. View Statistics

Navigate to: `http://localhost:5173/eod/statistics`

- See summary metrics
- Toggle date range (week/month/year)
- Export CSV

---

## Common Test Scenarios

### Scenario 1: Complete Daily Closing (Manual)
```
1. Go to /eod
2. Click "Start Session"
3. Complete each task:
   - Close Registers (enter cash total)
   - Process Holds (auto-execute)
   - Send Notices (auto-execute)
   - Backup Check (manual confirm)
   - Security Check (checkboxes)
   - Statistics (auto-generate)
4. Complete session
5. Schedule auto-logout
```

**Time:** 2-3 minutes

### Scenario 2: Quick Close (Automated)
```
1. Go to /eod
2. Click "Quick Close"
3. Done!
```

**Time:** 5 seconds

### Scenario 3: Resume Interrupted Session
```
1. Start a session but don't complete it
2. Close browser/navigate away
3. Return to /eod
4. See "Session In Progress" banner
5. Click "Resume"
6. Continue where you left off
```

### Scenario 4: Create Custom Template
```
1. Go to /eod/templates
2. Click "New Template"
3. Name: "Express Closing"
4. Remove non-essential tasks
5. Set estimated times lower
6. Mark as default
7. Save
8. Use in next session
```

### Scenario 5: View Historical Trends
```
1. Go to /eod/statistics
2. Select "Last Month"
3. Review metrics
4. Export CSV for reporting
5. Share with management
```

---

## API Test Examples

### Create Session
```bash
curl -X POST http://localhost:8000${API_BASE}/eod/sessions \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "branch_location": "Main",
    "template_id": 1
  }'
```

### Execute Task
```bash
curl -X POST http://localhost:8000${API_BASE}/eod/tasks/1/execute \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Quick Close
```bash
curl -X POST "http://localhost:8000${API_BASE}/eod/quick-close?branch_location=Main" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## Troubleshooting

### Issue: "Failed to load dashboard data"
**Solution:** Check backend is running and accessible at `http://localhost:8000`

### Issue: "Staff access required" redirect
**Solution:** Ensure your user has `STAFF` or `ADMIN` role

### Issue: "No templates found"
**Solution:** Run seed script: `python -m app.seeds.end_of_day_seed`

### Issue: Auto-save not working
**Solution:** Check console for errors. Verify session ID is valid.

### Issue: Tasks not executing
**Solution:**
1. Check backend logs
2. Verify task type is supported
3. Try retry button

### Issue: Statistics not showing
**Solution:** Complete at least one session to generate statistics

---

## Development Tips

### Hot Reload
Frontend auto-reloads on file changes. Backend requires manual restart unless using `--reload`.

### Dev Tools
- React DevTools: Component inspection
- Network Tab: API request monitoring
- Console: Error debugging

### Testing Auth
Use these credentials (if seeded):
```
Username: staff@library.com
Password: staff123
Role: STAFF
```

### Mock Data
To test without backend, modify `eodApi` methods to return mock data:
```typescript
listTemplates: async () => {
  return [
    {
      id: 1,
      template_name: "Standard Closing",
      // ... mock data
    }
  ]
}
```

---

## Feature Checklist

Test all features before QA:

- [ ] Dashboard loads without errors
- [ ] Can start new session
- [ ] Can execute quick close
- [ ] Timer updates every second
- [ ] Progress bar updates correctly
- [ ] Can expand/collapse tasks
- [ ] Forms accept input
- [ ] Auto-save works (check indicator)
- [ ] Can skip tasks with reason
- [ ] Can retry failed tasks
- [ ] Session completes successfully
- [ ] Can schedule auto-logout
- [ ] History table displays sessions
- [ ] Calendar view works
- [ ] Filters apply correctly
- [ ] Search works
- [ ] CSV export downloads
- [ ] Can create template
- [ ] Can edit template
- [ ] Task configuration saves
- [ ] Statistics load correctly
- [ ] Date range selector works
- [ ] Mobile layout responsive
- [ ] All buttons are clickable
- [ ] No console errors

---

## Next Steps

1. **QA Testing:** Run through all test scenarios
2. **User Testing:** Get feedback from library staff
3. **Performance:** Test with large datasets
4. **Accessibility:** Run axe DevTools audit
5. **Documentation:** Update user manual
6. **Deployment:** Build production bundle

---

## Quick Reference

**Routes:**
- `/eod` - Dashboard
- `/eod/session/:id` - Active session
- `/eod/history` - Past sessions
- `/eod/templates` - Template management
- `/eod/statistics` - Performance metrics

**Key Files:**
- API Client: `/src/api/eod-api.ts`
- Dashboard: `/src/pages/eod/EODDashboard.tsx`
- Session: `/src/pages/eod/EODSessionPage.tsx`
- Routes: `/src/components/AppRoutes.tsx`

**Backend Endpoints:**
- Base URL: `http://localhost:8000${API_BASE}/eod/`
- Docs: `http://localhost:8000/docs`

---

**Ready to test!** 🚀

Start with Quick Close to verify everything works, then try the manual step-by-step flow.
