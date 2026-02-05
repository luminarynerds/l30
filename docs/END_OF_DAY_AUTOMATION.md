# End-of-Day Automation System

## Overview

The End-of-Day (EOD) Automation System automates library closing procedures, reducing close time from **20 minutes to ~5 minutes**. It provides a guided workflow with one-click closing capability, automated task execution, and comprehensive tracking.

## Features

### Core Functionality
- **Auto-generated Closing Checklist** - Configurable per-branch templates
- **One-Click Quick Close** - Execute all tasks automatically
- **Individual Task Control** - Manual execution of specific tasks
- **Real-time Progress Tracking** - Visual progress bar and elapsed time
- **Automated Tasks:**
  - Close Registers (manual confirmation)
  - Process Holds (identify ready items)
  - Send Overdue Notices (queue patron notifications)
  - Backup Confirmation (verify daily backup)
  - Security Checks (prompt staff verification)
  - Statistics Summary (generate daily metrics)
  - Tomorrow's Events (staff reminders)
  - Holds Pull List (generate tomorrow's work)

### Additional Features
- Confirmation dialogs for critical actions
- Session history and audit trail
- Auto-logout after closing
- Mobile-responsive design
- Error recovery and retry mechanisms
- Metrics dashboard for performance tracking

## Installation

### Prerequisites
- Python 3.11+ (backend)
- Node.js 18+ (frontend)
- PostgreSQL 16
- Redis (optional, for caching)

### Backend Setup

1. **Create Database Migrations**
```bash
cd backend
alembic upgrade head
```

This creates the necessary EOD tables:
- `eod_templates` - Closing templates per branch
- `eod_sessions` - Individual closing sessions
- `eod_tasks` - Tasks within sessions
- `eod_security_checks` - Security check results
- `eod_statistics` - Daily summaries

2. **Backend Dependencies**

The EOD system uses these existing dependencies:
- FastAPI for API endpoints
- SQLAlchemy for database ORM
- APScheduler for job scheduling
- Pydantic for validation

No additional dependencies required.

3. **Start Backend**
```bash
python -m uvicorn app.main:app --reload
```

### Frontend Setup

1. **Install Dependencies**
```bash
cd frontend
npm install
```

2. **Start Frontend**
```bash
npm run dev
```

3. **Build for Production**
```bash
npm run build
```

## Usage Guide

### For Staff

#### Starting a Closing Session

1. Navigate to **Staff Dashboard** → **Close Library**
2. Choose one of two options:
   - **Start Session**: Manual control, execute tasks one-by-one
   - **Quick Close**: Automatic execution of all tasks (1-click)

#### Quick Close (Fastest Path)
1. Click "Quick Close (1-Click)"
2. Confirm in the dialog
3. System automatically executes:
   - Close registers
   - Process holds
   - Send overdue notices
   - Backup confirmation
   - Security checks
   - Statistics summary
   - Tomorrow's events
   - Holds pull list

**Time**: ~5 minutes for most branches

#### Manual Closing

1. Click "Start Session"
2. Execute tasks individually:
   - View task details by expanding the task card
   - Click "Execute Task" for each item
   - Review task results
   - Move to next task

#### Completing the Session

1. Once all required tasks are complete:
   - Click "Complete Session"
   - Confirm in dialog
2. Review session summary:
   - Total time elapsed
   - Tasks completed/failed
   - Daily statistics

#### Auto-Logout

1. After session is complete:
   - Click "Schedule Auto-Logout"
   - Confirm in dialog (marked as dangerous action)
2. You will be automatically logged out in 5 minutes
3. Provides time to review everything before logout

### For Administrators

#### Managing EOD Templates

**Create a Branch Template** (via API):
```bash
POST /api/v1/end-of-day/sessions
{
  "branch_location": "Main Branch",
  "assisted_by_ids": [2, 3]  # optional
}
```

**View Sessions**:
```bash
GET /api/v1/end-of-day/sessions?branch_location=Main%20Branch&status=completed
```

**View Statistics**:
```bash
GET /api/v1/end-of-day/statistics?branch_location=Main%20Branch&start_date=2026-01-01
```

#### Customizing Templates

Edit templates in database:
```sql
UPDATE eod_templates
SET task_configs = '[
  {"task_type": "close_registers", "required": true},
  {"task_type": "process_holds", "required": true},
  {"task_type": "security_check", "required": true}
]'
WHERE branch_location = 'Main Branch';
```

## API Reference

### Sessions

#### Create Session
```
POST /api/v1/end-of-day/sessions
Authorization: Bearer {token}
Content-Type: application/json

{
  "branch_location": "Main Branch",
  "assisted_by_ids": [2, 3]
}

Response: {
  "id": 1,
  "session_code": "EOD-ABC12345",
  "status": "started",
  "total_tasks": 8,
  "completed_tasks": 0,
  "tasks": [...]
}
```

#### Get Session
```
GET /api/v1/end-of-day/sessions/{session_id}
Authorization: Bearer {token}

Response: EODSession with full task details
```

#### List Sessions
```
GET /api/v1/end-of-day/sessions?branch_location=Main%20Branch&status=completed&limit=50
Authorization: Bearer {token}

Response: [EODSession, ...]
```

#### Complete Session
```
POST /api/v1/end-of-day/sessions/{session_id}/complete
Authorization: Bearer {token}

Response: EODSession (marked as completed)
```

### Tasks

#### Execute Task
```
POST /api/v1/end-of-day/tasks/{task_id}/execute
Authorization: Bearer {token}

Response: {
  "id": 1,
  "status": "completed",
  "task_data": {...},
  "duration_seconds": 45
}
```

#### Get Task
```
GET /api/v1/end-of-day/tasks/{task_id}
Authorization: Bearer {token}

Response: EODTask
```

#### Skip Task
```
POST /api/v1/end-of-day/tasks/{task_id}/skip?reason=Not%20applicable
Authorization: Bearer {token}

Response: {"message": "Task skipped"}
```

### Quick Close

#### One-Click Closing
```
POST /api/v1/end-of-day/quick-close?branch_location=Main%20Branch&skip_overdue_notices=false
Authorization: Bearer {token}

Response: {
  "message": "Quick close completed successfully",
  "session_code": "EOD-ABC12345",
  "session_id": 1,
  "total_duration_seconds": 285,
  "tasks_completed": 8
}
```

### Auto-Logout

#### Schedule Auto-Logout
```
POST /api/v1/end-of-day/sessions/{session_id}/schedule-logout?logout_delay_minutes=5
Authorization: Bearer {token}

Response: {
  "message": "Auto-logout scheduled",
  "logout_at": "2026-02-05T17:30:00Z"
}
```

### Statistics

#### Get Daily Statistics
```
GET /api/v1/end-of-day/statistics/2026-02-05/Main%20Branch
Authorization: Bearer {token}

Response: {
  "closing_date": "2026-02-05",
  "branch_location": "Main Branch",
  "total_checkouts": 150,
  "total_checkins": 148,
  "total_fines_amount": 45.50,
  "total_sessions": 2,
  "avg_closing_time_minutes": 4.5
}
```

#### List Statistics
```
GET /api/v1/end-of-day/statistics?branch_location=Main%20Branch&start_date=2026-01-01&limit=30
Authorization: Bearer {token}

Response: [EODStatistics, ...]
```

## Architecture

### Database Schema

```
eod_templates
├── id (PK)
├── name
├── branch_location (IX)
├── is_active
├── estimated_duration_minutes
├── task_configs (JSON)
└── created_by_id (FK: users)

eod_sessions
├── id (PK)
├── session_code (UQ, IX)
├── template_id (FK)
├── branch_location (IX)
├── closing_date (IX)
├── staff_id (FK)
├── assisted_by_ids (JSON)
├── status (IX)
├── total_duration_seconds
├── completed_tasks / failed_tasks / skipped_tasks
├── backup_status
├── security_checks (JSON)
├── statistics_summary (JSON)
└── auto_logout_at

eod_tasks
├── id (PK)
├── session_id (FK, IX)
├── task_type (IX)
├── display_name
├── status (IX)
├── task_data (JSON)
├── duration_seconds
├── assigned_to_id (FK)
├── completed_by_id (FK)
└── error_message

eod_security_checks
├── id (PK)
├── session_id (FK, IX)
├── check_type (IX)
├── display_name
├── passed
├── notes
└── checked_by_id (FK)

eod_statistics
├── id (PK)
├── closing_date (IX)
├── branch_location
├── total_checkouts
├── total_checkins
├── overdue_items_count
├── total_fines_amount
├── total_sessions
├── avg_closing_time_minutes
└── (UQ: closing_date + branch_location)
```

### Service Architecture

```
EndOfDayService
├── create_closing_session()
├── execute_task()
│   ├── _close_registers()
│   ├── _process_holds()
│   ├── _send_overdue_notices()
│   ├── _backup_confirmation()
│   ├── _security_check_prompts()
│   ├── _statistics_summary()
│   ├── _tomorrow_events()
│   └── _holds_pull_list()
├── complete_session()
├── schedule_auto_logout()
└── create_daily_statistics()
```

### Frontend Components

```
EndOfDayPage
├── ConfirmationDialog (reusable)
├── Session Creation UI
├── Task List
│  ├── Task Card (expandable)
│  ├── Task Status Badge
│  ├── Task Icon
│  └── Task Results
├── Session Summary Sidebar
│  ├── Summary Stats
│  ├── Today's Statistics
│  └── Action Buttons
└── Dialogs
   ├── Quick Close Confirmation
   ├── Complete Session Confirmation
   └── Auto-Logout Confirmation
```

## Scheduler Integration

The EOD system integrates with the existing APScheduler:

```python
# Auto-logout job runs every minute
scheduler.add_job(
    process_eod_auto_logouts,
    CronTrigger(minute="*"),  # Every minute
    id="eod_auto_logout_processing",
    misfire_grace_time=60,
)
```

The scheduler checks for sessions that have reached their auto-logout time and marks them for completion.

## Testing

### Unit Tests
```bash
cd backend
pytest tests/services/test_end_of_day_service.py -v
```

Includes 13 tests covering:
- Session creation
- Task execution (all 8 types)
- Session completion
- Auto-logout scheduling
- Statistics generation
- Error handling

### E2E Tests
```bash
cd frontend
npm run test:e2e
```

Includes 15 test scenarios covering:
- Complete closing workflow
- Confirmation dialogs
- Task execution
- Progress tracking
- Error handling
- Mobile responsiveness

## Troubleshooting

### Common Issues

#### "Session not found"
- Verify session ID is correct
- Check session hasn't been deleted
- Ensure user has permission to access session

#### "Failed to execute task"
- Check server logs for details
- Verify database connection
- Review task-specific requirements

#### "Auto-logout not triggering"
- Verify scheduler is running
- Check `auto_logout_at` is set on session
- Review scheduler logs

### Debug Mode

Enable detailed logging:
```python
import logging
logging.basicConfig(level=logging.DEBUG)
```

Check scheduler job status:
```bash
# View active jobs
curl http://localhost:8000/api/v1/scheduler/jobs

# View failed jobs
curl http://localhost:8000/api/v1/scheduler/failed-jobs
```

### Performance Optimization

For large branches with many holds/checkouts:
1. Use quick-close instead of manual task execution
2. Enable database query caching
3. Configure Redis for session caching
4. Monitor database indexes

## Security Considerations

### Authentication & Authorization
- All EOD endpoints require staff authentication
- Session isolation per user
- Audit logging of all closing activities

### Data Protection
- Backup confirmation verifies data integrity
- Security checks prevent unauthorized closing
- Encrypted backup locations
- Session data retention per policy

### Best Practices
1. **Always confirm critical actions** - Dialogs prevent accidents
2. **Review auto-logout timing** - Don't set to less than 5 minutes
3. **Monitor failed tasks** - Review error messages
4. **Backup verification** - Confirm backups before logout
5. **Security checks** - Don't skip security verification

## Metrics & Analytics

### Key Metrics Tracked
- Average closing time per branch
- Task success/failure rates
- Backup completion rates
- Security check status
- Staff efficiency trends

### Dashboard Access
```
Admin → Analytics → End-of-Day Metrics
```

View:
- Daily closing summaries
- Staff performance
- Branch comparisons
- Trend analysis

## Roadmap

### Planned Enhancements
- [ ] Mobile native app for EOD
- [ ] Voice-guided closing workflow
- [ ] AI-powered bottleneck detection
- [ ] Predictive task recommendations
- [ ] Multi-location closing coordination
- [ ] Integration with POS systems
- [ ] SMS alerts for critical issues

### Known Limitations
- Currently per-branch closing (no multi-location yet)
- Manual register closing (no integration with cash system)
- No override capability for required tasks
- Auto-logout cannot be extended once scheduled

## Support & Feedback

For issues, bugs, or feature requests:
1. Check this documentation
2. Review troubleshooting section
3. Contact library IT support
4. File issue on project repository

## Related Documentation

- [Staff Operations Guide](./STAFF_OPERATIONS.md)
- [API Reference](./API_REFERENCE.md)
- [Database Schema](./DATABASE.md)
- [Deployment Guide](./DEPLOYMENT.md)
