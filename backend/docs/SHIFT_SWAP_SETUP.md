# Shift Swap Board Setup & Integration Guide

This guide explains how to set up and integrate the shift swap board system into your LSC installation.

## Prerequisites

- Python 3.11+
- PostgreSQL with asyncpg
- SQLAlchemy 2.0+
- FastAPI
- APScheduler (for background jobs)

## Installation Steps

### 1. Database Migration

Run the Alembic migration to create all necessary tables:

```bash
cd backend
alembic upgrade ss001_add_shift_swap_board
```

This creates:
- `shift_swap_listings`
- `shift_swap_claims`
- `staff_preference_profiles`
- `swapper_reliability_scores`
- `shift_swap_matches`
- `shift_swap_notifications`
- `shift_swap_audits`

### 2. Register API Routes

The shift swap API is already registered in `app/main.py`:

```python
from app.api.v1 import shift_swap
app.include_router(shift_swap.router, prefix="/api/v1")
```

No additional setup needed here.

### 3. Register Background Jobs

Update `app/main.py` to register shift swap jobs with the scheduler:

```python
from app.services.shift_swap_jobs import register_shift_swap_jobs

@app.on_event("startup")
async def startup_event():
    """Initialize scheduler with shift swap jobs"""
    init_scheduler()

    # Get the scheduler instance
    from app.services.scheduler_service import scheduler

    # Register shift swap jobs
    register_shift_swap_jobs(scheduler)

    logger.info("Shift swap background jobs registered")
```

### 4. Frontend Route Registration

The shift swap board route is already registered in `AppRoutes.tsx`:

```typescript
const ShiftSwapBoard = lazy(() => import('../pages/ShiftSwapBoard'))

// In routes:
<Route path="shift-swap" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><ShiftSwapBoard /></RequireAuth>} />
<Route path="staff/shift-swap" element={<RequireAuth requiredRoles={['STAFF', 'ADMIN']}><ShiftSwapBoard /></RequireAuth>} />
```

Access via:
- `/shift-swap`
- `/staff/shift-swap`

## Background Jobs

### Scheduled Tasks

The system runs several background jobs:

1. **Find and Notify Matches** (Every 1 hour)
   - Finds compatible shifts
   - Sends match notifications
   - Updates match status

2. **Expire Old Listings** (Every 6 hours)
   - Marks expired listings with status "expired"
   - Prevents claiming of old listings

3. **Expire Soon Notifications** (Every 6 hours)
   - Notifies users 24 hours before listing expiration
   - Allows for reposting or extension

4. **Clean Old Notifications** (Daily at 3 AM)
   - Deletes notifications older than 30 days
   - Helps manage database size

5. **Calculate Reliability Scores** (Daily at 2 AM)
   - Recalculates all user reliability scores
   - Updates karma/trust metrics
   - Off-peak processing for performance

6. **Process Pending Matches** (Every 30 minutes)
   - Ensures all pending matches are notified
   - Handles missed notifications
   - Retries failed notifications

### Job Monitoring

Monitor job execution in logs:

```bash
tail -f logs/app.log | grep "shift_swap"
```

Look for:
- `Finding compatible shift swaps...`
- `Expired N listings`
- `Notified owners of N listings expiring soon`
- `Updated N reliability scores`

## API Endpoints

All endpoints require `STAFF` or `ADMIN` role.

### Listings
```
POST   /api/v1/shift-swap/listings           Create listing
GET    /api/v1/shift-swap/listings           List with filters
GET    /api/v1/shift-swap/listings/{id}      Get details
PUT    /api/v1/shift-swap/listings/{id}      Update
POST   /api/v1/shift-swap/listings/{id}/withdraw  Withdraw
```

### Claims
```
POST   /api/v1/shift-swap/claims             Claim shift
GET    /api/v1/shift-swap/listings/{id}/claims  Get claims
POST   /api/v1/shift-swap/claims/{id}/approve    Approve
POST   /api/v1/shift-swap/claims/{id}/reject     Reject
```

### Preferences
```
GET    /api/v1/shift-swap/preferences        Get your preferences
POST   /api/v1/shift-swap/preferences        Create/update
PUT    /api/v1/shift-swap/preferences        Update
```

### Reliability & Dashboard
```
GET    /api/v1/shift-swap/reliability        Get your score
GET    /api/v1/shift-swap/reliability/{id}   Get user's score
GET    /api/v1/shift-swap/notifications      Get notifications
GET    /api/v1/shift-swap/dashboard          Get dashboard summary
```

## Validation

The system includes comprehensive validation:

### Time Validation
- Start time must be before end time
- Maximum shift length: 12 hours
- Valid time format: HH:MM

### Date Validation
- Shift date must be in the future
- Maximum 1 year in advance
- Valid date format: YYYY-MM-DD

### Partial Shift Validation
- Partial shifts require description (max 255 chars)
- Example: "2-5pm of 12-5pm shift"

### Business Rules
- Cannot claim own listings
- Cannot claim twice
- Cannot offer swap when claiming "looking_for"
- Swap shift must have date, start time, and end time

## Reliability Scoring

### Algorithm

```
Base Score = 100 points
Final Score = Base - Penalties

Penalties:
- Each cancellation after claiming: -5 points
- Each call-out after swap: -25 points (MAJOR)
- Each no-show: -15 points

Score Tiers:
- 90+: ⭐⭐⭐ Excellent
- 75-89: ⭐⭐ Good
- 50-74: ⭐ Fair
- <50: ⚠️ Low
```

### Gaming Prevention

The system automatically detects and penalizes gaming:

1. **Detection**: If staff member calls out within 7 days of completing a swap
2. **Penalty**: -25 point reliability penalty
3. **Logging**: Action logged to `shift_swap_audits` table
4. **Alert**: Warning message sent to staff

Example:
- Staff swaps 2/15 9-5 shift
- Staff calls out on 2/15
- System detects gaming
- Reliability score reduced by 25 points
- Action logged for review

## Testing

Run the comprehensive test suite:

```bash
pytest tests/test_shift_swap_service.py -v
```

Tests cover:
- Listing CRUD operations
- Claim management
- Reliability scoring
- Matching algorithm
- Gaming prevention
- Staff preferences

## Troubleshooting

### Background Jobs Not Running

1. Check that APScheduler is initialized:
   ```python
   from app.services.scheduler_service import scheduler
   print(scheduler.get_jobs())
   ```

2. Check logs for errors:
   ```bash
   grep "shift_swap" logs/app.log
   ```

3. Verify database connection:
   ```python
   async with async_session_factory() as session:
       result = await session.execute(select(ShiftSwapListing))
       listings = result.scalars().all()
       print(f"Found {len(listings)} listings")
   ```

### Matches Not Being Created

1. Verify listings exist with compatible parameters:
   - Same branch (primary factor)
   - Same or compatible shift type
   - Close dates (within 30 days)
   - Adequate reliability scores (>60)

2. Check match threshold (60% compatibility required)

3. Ensure one listing is "giving_away" and other is "looking_for"

### Notifications Not Sent

1. Verify notification service is configured
2. Check that users have notification preferences enabled
3. Review `shift_swap_notifications` table for pending notifications
4. Check "Process Pending Matches" job logs

## Performance Considerations

### Database Optimization

- Indexes created on: user_id, branch_id, status, dates, expires_at
- Consider partitioning `shift_swap_audits` by date for large datasets
- Archive old completed listings (>90 days) to cold storage

### Batch Operations

For large installations, consider:
- Batching match calculations
- Async notification sending
- Throttling background jobs during peak hours

### Caching

Consider adding Redis caching for:
- User reliability scores (cache 1 hour)
- Preference profiles (cache 1 hour)
- Recent matches (cache 15 minutes)

## Future Enhancements

1. **Email/SMS Notifications** - Integrate with notification_service for email/SMS
2. **Manager Approval** - Add optional manager approval before swap
3. **Recurring Swaps** - Allow recurring shift swaps
4. **Team Swaps** - Swap with entire teams
5. **Analytics Dashboard** - Swap activity reports
6. **Machine Learning** - Predict good matches based on history

## Support

For issues or questions:
1. Check `/backend/docs/SHIFT_SWAP_BOARD.md` for API details
2. Review test cases in `/backend/tests/test_shift_swap_service.py`
3. Check logs: `tail -f logs/app.log | grep shift_swap`
4. Review database schema: `\dt shift_swap*` (in psql)

## Security Considerations

1. **Authorization**: Only STAFF/ADMIN can access endpoints
2. **Validation**: All inputs validated before processing
3. **Audit Trail**: All actions logged to `shift_swap_audits`
4. **Rate Limiting**: Consider adding rate limits for claiming
5. **Data Privacy**: Notifications contain minimal personal info

## Compliance

The system ensures:
- No unauthorized access to shift data
- Complete audit trail for all operations
- GDPR compliance for personal data
- No shared access to sensitive scheduling info
