# Shift Swap Board

A comprehensive staff shift management system that allows library staff to post shifts they want to give away, claim shifts they want to pick up, and automatically match compatible swaps.

## Features

### Core Functionality

1. **Post Shifts**
   - Post shifts you want to give away
   - Post requests for shifts you want to pick up
   - Mark shifts as partial coverage (cover 2-5pm of a 12-5pm shift)
   - Add descriptions and special notes

2. **Claim Shifts**
   - One-click "I'll Take It" to claim available shifts
   - Optional swap: offer your own shift in return
   - View all claims on your listings
   - Approve or reject claims

3. **Automated Matching**
   - System automatically finds compatible swaps
   - Matches based on:
     - Same branch (40 points)
     - Same shift type (30 points)
     - Close shift dates (15 points)
     - User reliability scores (15 points)
   - 60% compatibility score threshold
   - Real-time notifications when matches found

4. **Staff Preferences**
   - Standing "I want extra hours" preferences
   - Preferred shift types and branches
   - Available days and time windows
   - Auto-claim compatible swaps
   - Maximum hours and consecutive days limits

5. **Reliability Scoring (Karma System)**
   - Tracks shift swap completion rate
   - Completion Rate = (Completed Swaps / Total Claims) × 100
   - Penalties for:
     - Cancelling after claiming (-5 points each)
     - Calling out after swap (-25 points each) **Major penalty**
     - No-shows (-15 points each)
   - Bonus for reliable behavior

6. **Gaming Prevention**
   - Detects when staff swaps a shift then calls out
   - Automatically applies significant penalty (-25 points)
   - Logs all swap activity for auditing
   - Flags patterns of unreliable behavior

## API Endpoints

### Listings

#### POST /api/v1/shift-swap/listings
Create a new shift swap listing

```json
{
  "branch_id": 1,
  "listing_type": "giving_away",
  "shift_date": "2026-02-15",
  "shift_start_time": "09:00",
  "shift_end_time": "17:00",
  "shift_type": "opening",
  "is_partial": false,
  "partial_description": null,
  "description": "Regular morning shift",
  "expires_at": "2026-03-15T00:00:00Z"
}
```

#### GET /api/v1/shift-swap/listings
Get shift swap listings with optional filters

Query Parameters:
- `branch_id` (int): Filter by branch
- `listing_type` (string): "giving_away" or "looking_for"
- `status` (string): "open", "claimed", "completed", "withdrawn", "expired"
- `date_from` (date): Start date filter
- `date_to` (date): End date filter
- `limit` (int): Results per page (default: 50, max: 100)
- `offset` (int): Pagination offset (default: 0)

Response:
```json
{
  "listings": [
    {
      "id": 1,
      "user_id": 123,
      "branch_id": 1,
      "listing_type": "giving_away",
      "shift_date": "2026-02-15",
      "shift_start_time": "09:00",
      "shift_end_time": "17:00",
      "shift_type": "opening",
      "is_partial": false,
      "status": "open",
      "created_at": "2026-02-05T10:00:00Z",
      "user_name": "John Doe",
      "branch_name": "Main Branch",
      "claims_count": 2,
      "is_owner": false,
      "has_claimed": false
    }
  ],
  "total": 50,
  "limit": 50,
  "offset": 0
}
```

#### GET /api/v1/shift-swap/listings/{listing_id}
Get detailed information about a specific listing

#### PUT /api/v1/shift-swap/listings/{listing_id}
Update a listing (owner only)

#### POST /api/v1/shift-swap/listings/{listing_id}/withdraw
Withdraw a listing (owner only)

### Claims

#### POST /api/v1/shift-swap/claims
Claim a shift listing

```json
{
  "listing_id": 1,
  "swap_shift_date": "2026-02-20",
  "swap_shift_start_time": "14:00",
  "swap_shift_end_time": "22:00",
  "message": "I can cover this and offer my evening shift in return"
}
```

#### GET /api/v1/shift-swap/listings/{listing_id}/claims
Get all claims for a listing (owner only)

#### POST /api/v1/shift-swap/claims/{claim_id}/approve
Approve a claim (listing owner only)

```json
{
  "approval_notes": "Approved, see you on the 15th"
}
```

#### POST /api/v1/shift-swap/claims/{claim_id}/reject
Reject a claim (listing owner only)

```json
{
  "rejection_reason": "Already approved another claim"
}
```

### Staff Preferences

#### GET /api/v1/shift-swap/preferences
Get current user's preferences

#### POST /api/v1/shift-swap/preferences
Create preferences

```json
{
  "wants_extra_hours": true,
  "preferred_shift_types": ["opening", "closing"],
  "preferred_branches": [1, 2],
  "preferred_days_of_week": ["Monday", "Tuesday", "Wednesday"],
  "days_available": ["Monday", "Wednesday", "Friday"],
  "earliest_available_time": "07:00",
  "latest_available_time": "21:00",
  "max_extra_hours_per_week": 10,
  "max_consecutive_days": 5,
  "auto_claim_compatible": false,
  "notify_on_new_matches": true,
  "notes": "Prefer morning shifts"
}
```

#### PUT /api/v1/shift-swap/preferences
Update preferences

### Reliability Scores

#### GET /api/v1/shift-swap/reliability
Get current user's reliability score

#### GET /api/v1/shift-swap/reliability/{user_id}
Get a specific user's reliability score

Response:
```json
{
  "id": 1,
  "user_id": 123,
  "total_completed_swaps": 15,
  "total_swap_claims": 18,
  "reliability_score": 85.5,
  "completion_rate": 83.33,
  "cancelled_after_claiming_count": 2,
  "called_out_after_swap_count": 1,
  "no_show_count": 0,
  "times_stood_up": 15,
  "times_let_down": 2,
  "last_swap_date": "2026-02-01",
  "flags": "Generally reliable"
}
```

### Notifications

#### GET /api/v1/shift-swap/notifications
Get user's shift swap notifications

Query Parameters:
- `limit` (int): Results per page (default: 20, max: 100)
- `offset` (int): Pagination offset (default: 0)

Response:
```json
{
  "notifications": [
    {
      "id": 1,
      "user_id": 123,
      "notification_type": "new_match",
      "title": "New shift swap match found",
      "message": "Someone is looking for a 2026-02-15 shift that you're offering",
      "match_id": 5,
      "listing_id": 1,
      "claim_id": null,
      "is_read": false,
      "read_at": null,
      "created_at": "2026-02-05T14:30:00Z"
    }
  ],
  "total": 5,
  "unread_count": 3
}
```

### Dashboard

#### GET /api/v1/shift-swap/dashboard
Get user's shift swap dashboard

Response:
```json
{
  "user_summary": {
    "active_listings_count": 3,
    "pending_claims_count": 1,
    "approved_swaps_count": 15,
    "completed_swaps_count": 15,
    "reliability_score": 85.5,
    "total_swaps": 18,
    "open_matches_count": 2
  },
  "recent_listings": [...],
  "recent_notifications": [...],
  "recent_matches": [...],
  "preference_profile": {...}
}
```

## Data Models

### ShiftSwapListing
- `id`: Primary key
- `user_id`: Staff member posting the listing
- `branch_id`: Library location
- `listing_type`: "giving_away" or "looking_for"
- `shift_date`: Date of the shift
- `shift_start_time`: Shift start time
- `shift_end_time`: Shift end time
- `shift_type`: "opening", "closing", "mid_day", "full_day", "partial"
- `is_partial`: Whether this is partial coverage
- `partial_description`: Details about partial coverage
- `status`: "open", "claimed", "completed", "withdrawn", "expired"
- `description`: Additional notes
- `expires_at`: When the listing expires
- `created_at`: Timestamp
- `updated_at`: Timestamp
- `withdrawn_at`: When withdrawn (if applicable)

### ShiftSwapClaim
- `id`: Primary key
- `listing_id`: References the listing being claimed
- `claimer_id`: Staff member making the claim
- `status`: "pending", "approved", "completed", "cancelled", "rejected"
- `swap_shift_date`: Optional swap shift date
- `swap_shift_start_time`: Optional swap shift start
- `swap_shift_end_time`: Optional swap shift end
- `message`: Claim message
- `approved_at`: When approved
- `approved_by_id`: Who approved it
- `approved_notes`: Approval notes
- `rejected_at`: When rejected
- `rejected_reason`: Rejection reason
- `completed_at`: When marked complete

### StaffPreferenceProfile
- `user_id`: Staff member
- `wants_extra_hours`: Boolean flag
- `preferred_shift_types`: Array of shift types
- `preferred_branches`: Array of branch IDs
- `preferred_days_of_week`: Array of day names
- `days_available`: Array of available days
- `earliest_available_time`: Earliest available time
- `latest_available_time`: Latest available time
- `max_extra_hours_per_week`: Maximum extra hours
- `max_consecutive_days`: Maximum consecutive days
- `auto_claim_compatible`: Auto-claim matching shifts
- `notify_on_new_matches`: Notify on matches
- `notes`: Additional preferences

### SwapperReliabilityScore
- `user_id`: Staff member
- `total_completed_swaps`: Number of completed swaps
- `total_swap_claims`: Total claims made
- `reliability_score`: Score (0-100)
- `completion_rate`: Percentage of completed claims
- `cancelled_after_claiming_count`: Times cancelled after claiming
- `called_out_after_swap_count`: Times called out after swap
- `no_show_count`: Times didn't show up
- `times_stood_up`: Times others depended on them
- `times_let_down`: Times they let others down
- `last_swap_date`: Date of last swap
- `flags`: Admin notes

### ShiftSwapMatch
- `giver_listing_id`: Shift being offered
- `taker_listing_id`: Shift being sought
- `compatibility_score`: Match score (0-100)
- `status`: "pending_notification", "notified", "accepted", "rejected", "completed"
- `notified_at`: When both parties were notified
- `accepted_at`: When accepted
- `rejected_at`: When rejected
- `rejection_reason`: Why rejected

### ShiftSwapNotification
- `user_id`: Recipient
- `notification_type`: Type of notification
- `match_id`: Related match (if applicable)
- `listing_id`: Related listing (if applicable)
- `claim_id`: Related claim (if applicable)
- `title`: Notification title
- `message`: Notification message
- `is_read`: Read status
- `created_at`: Timestamp

### ShiftSwapAudit
- `user_id`: Staff member
- `action`: Type of action (created_listing, claimed_shift, etc.)
- `shift_date`: Date of shift
- `description`: Action details
- `metadata`: Additional context (JSON)
- `created_at`: Timestamp

## Database Tables

- `shift_swap_listings`
- `shift_swap_claims`
- `staff_preference_profiles`
- `swapper_reliability_scores`
- `shift_swap_matches`
- `shift_swap_notifications`
- `shift_swap_audits`

## Enums

### ShiftSwapListingType
- `giving_away`: Offering a shift
- `looking_for`: Seeking a shift

### ShiftSwapListingStatus
- `open`: Available for claiming
- `claimed`: Someone has claimed it
- `completed`: Swap completed
- `withdrawn`: Listing withdrawn
- `expired`: Past the shift date

### ShiftType
- `opening`: Morning shift
- `closing`: Evening shift
- `mid_day`: Afternoon shift
- `full_day`: Full 8+ hour shift
- `partial`: Partial coverage

### ShiftSwapClaimStatus
- `pending`: Awaiting approval
- `approved`: Approved by listing owner
- `completed`: Swap completed
- `cancelled`: Cancelled by claimer
- `rejected`: Rejected by listing owner

### NotificationType
- `new_match`: Compatible match found
- `match_accepted`: Match was accepted
- `match_rejected`: Match was rejected
- `swap_claimed`: Your listing was claimed
- `swap_expiring`: Listing expiring soon
- `claim_approved`: Your claim was approved
- `claim_rejected`: Your claim was rejected

## Reliability Scoring Algorithm

### Scoring Calculation
1. **Base Score**: 100 points
2. **Penalties**:
   - Each cancellation after claiming: -5 points
   - Each call-out after swap: -25 points **Major**
   - Each no-show: -15 points

3. **Final Score**: base - penalties = reliability_score
4. **Completion Rate**: (completed_swaps / total_claims) × 100%

### Score Tiers
- **90+**: ⭐⭐⭐ Excellent
- **75-89**: ⭐⭐ Good
- **50-74**: ⭐ Fair
- **<50**: ⚠️ Low - May face restrictions

## Gaming Prevention

The system prevents staff from swapping a shift and then calling out on that shift by:

1. **Tracking all shifts**: Every shift swap is logged with dates and times
2. **Detecting patterns**: When a staff member calls out, the system checks recent swaps
3. **Automatic penalties**: If call-out is within 7 days of swapped shift, major penalty applied (-25 points)
4. **Audit trail**: All actions logged to `shift_swap_audits` table
5. **Admin review**: Suspicious patterns flagged for management review

### Example
- Staff member swaps a 2/15 9-5 shift from another staff member
- Approved and completed on 2/15
- Staff member calls out on 2/15
- System detects the gaming attempt
- Reliability score reduced by 25 points
- Action logged to audit trail with "gaming_detected" flag

## Security & Authorization

- **Staff role required**: Only staff can create listings and claim shifts
- **Owner authorization**: Only listing owner can approve/reject claims
- **Admin oversight**: Admins can view all swap activity
- **Audit logging**: All actions logged for compliance

## Frontend Routes

- `/shift-swap/board` - Main shift swap board
- `/shift-swap/dashboard` - User dashboard and summary

## Notes

- Listings expire 30 days after creation or 2 days before shift date (whichever is sooner)
- Approved claims can be marked as completed by either party or admin
- Only one claim per listing can be approved (others auto-rejected)
- Partial coverage allows flexible scheduling (e.g., "cover 2-5pm of 12-5pm shift")
- Reliability scores recalculated in real-time as actions occur
- Notifications sent immediately upon match, claim, or approval
- Email/SMS notifications configurable via notification preferences (if enabled)

## Future Enhancements

- Email/SMS notifications for important events
- Integration with main staff scheduling system
- Bulk shift swap management
- Recurring shift swaps
- Department/team-based swapping
- Shift trading history reports
- Advanced analytics and insights
- Waitlist functionality for popular shifts
- Multi-step approval workflows for management
