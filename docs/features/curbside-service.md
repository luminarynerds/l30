# Curbside Service

The Little Schitt Creek Library (LSC) curbside service supports fast, low-contact pickup for patrons who prefer to stay in their car. This service extends hold pickup with arrival check-in, parking spot assignment, assembly tracking, and staff handoff workflows.

## Overview

Curbside service includes:

- Patron "I'm here" notifications
- Parking spot assignment and status
- Staff pickup queue display
- Order assembly tracking
- Delivery-to-car workflow
- Contactless handoff options
- Wait time estimates
- SMS communication
- No-show handling
- Peak-time queue management
- Service statistics and reporting

This reflects a convenience workflow that remained popular post-pandemic.

## User Roles

### Patron

- Opts into curbside pickup during hold checkout
- Sends an "I'm here" arrival notice (web, app, or SMS keyword)
- Confirms parking spot number and vehicle details
- Receives wait-time updates and SMS status changes
- Marks pickup completed or reports an issue

### Front Desk / Circulation Staff

- Monitors live curbside queue
- Assigns parking spots and adjusts priority
- Assembles orders and updates readiness state
- Delivers to car and records handoff confirmation
- Marks no-show or failed handoff outcomes

### Supervisor / Branch Manager

- Configures curbside hours and staffing rules
- Monitors peak load and queue thresholds
- Reviews throughput, wait times, and no-show rates
- Tunes policies for contactless handling and escalation

## Core Data Model

Suggested entities for implementation alignment:

### `curbside_pickups`

- `id`
- `hold_id` (FK to hold/request)
- `patron_id`
- `branch_id`
- `status` (`pending_arrival`, `arrived`, `assembling`, `ready_runner`, `delivering`, `completed`, `no_show`, `cancelled`)
- `scheduled_window_start`, `scheduled_window_end`
- `arrival_at`, `ready_at`, `delivered_at`, `closed_at`
- `contactless_preference` (boolean)
- `notes`

### `curbside_arrivals`

- `id`
- `curbside_pickup_id`
- `checkin_source` (`web`, `mobile`, `sms`, `staff_override`)
- `vehicle_color`
- `vehicle_make_model`
- `license_plate_partial`
- `parking_spot_id` (nullable)
- `checked_in_at`

### `curbside_parking_spots`

- `id`
- `branch_id`
- `label` (e.g., "Spot 1")
- `active`
- `sort_order`
- `accessibility_priority`

### `curbside_status_events`

- `id`
- `curbside_pickup_id`
- `from_status`
- `to_status`
- `actor_user_id` (nullable for automated)
- `event_type` (`manual_update`, `auto_timeout`, `sms_reply`, `system_rule`)
- `created_at`
- `metadata` (JSONB)

## Workflow

### 1) Reservation and Preparation

1. Patron selects **curbside pickup** for eligible holds.
2. System confirms branch, date, and pickup window.
3. Patron can pre-fill vehicle details and contactless preference.
4. Pickup appears in staff queue as `pending_arrival`.

### 2) Patron Arrival ("I'm here")

1. Patron sends check-in via app/web button or SMS keyword (`HERE`).
2. System captures arrival timestamp and vehicle details.
3. Spot assignment engine selects an available space (or requests manual assignment).
4. Patron receives spot confirmation and first ETA update via SMS.

### 3) Staff Queue and Assembly

1. Queue board ranks arrivals by SLA, arrival time, and accessibility flags.
2. Staff claims an order and moves it to `assembling`.
3. All items are scanned/verified before status changes to `ready_runner`.
4. If assembly delay occurs, ETA is recalculated and patron notified.

### 4) Delivery to Car

1. Runner takes assembled order to assigned parking spot.
2. Runner verifies patron identity and item count.
3. Contactless option:
   - Place items in trunk/back seat
   - Step back before patron interaction
4. Staff marks order `completed` and records handoff timestamp.

### 5) No-Show Handling

1. If patron checks in but cannot be found at spot, staff triggers a 1st follow-up SMS.
2. After configurable timeout (e.g., 10 minutes), send final reminder.
3. If unresolved at timeout threshold (e.g., 20 minutes), mark `no_show`.
4. Items return to hold shelf and patron gets rebooking instructions.

## Queue and Peak-Time Management

### Queue prioritization signals

- First-in-first-out baseline
- Accessibility/assistance flags
- Expiring hold urgency
- Multi-item assembly complexity
- Branch-defined service-level targets

### Peak controls

- Auto-expand ETA windows when queue exceeds threshold
- Temporary check-in pacing messages ("Higher than usual demand")
- Escalation indicator when active queue > staffed capacity
- Supervisor override to rebalance assignments

## SMS Communication Templates

1. **Arrival Confirmed**
   - "You're checked in for curbside pickup at {branch}. Park in {spot}. Current wait: ~{eta} min."
2. **Delay Update**
   - "Thanks for waiting. We're finishing your order now. New ETA: ~{eta} min."
3. **Runner On The Way**
   - "A staff member is heading to your car now."
4. **No-Show Warning**
   - "We couldn't locate your vehicle. Reply with your spot number or vehicle details."
5. **Pickup Complete**
   - "Pickup complete. Thanks for using LSC curbside service!"

## Wait Time Estimation

Suggested ETA formula inputs:

- Current active queue depth
- Average assembly time per item class
- Average handoff duration
- Real-time staff availability
- Peak-hour multiplier based on branch historical patterns

Expose:

- Patron-facing ETA band (e.g., 8-12 minutes)
- Staff confidence level and drift warning
- Post-event actual vs predicted delta for calibration

## Reporting and Service Statistics

Track at branch/day/week/month levels:

- Total curbside requests
- Completed pickups
- No-show count and rate
- Median and P90 wait time
- Avg assembly duration
- Avg delivery-to-car duration
- Peak hour volume distribution
- Contactless adoption rate
- SMS delivery and response rates

Dashboard views should include trend lines, staffing correlation, and branch comparisons.

## API Surface (Proposed)

### Patron

- `POST /api/v1/curbside/check-in`
- `POST /api/v1/curbside/{id}/update-vehicle`
- `GET /api/v1/curbside/{id}/status`
- `POST /api/v1/curbside/{id}/cancel`

### Staff

- `GET /api/v1/staff/curbside/queue`
- `POST /api/v1/staff/curbside/{id}/assign-spot`
- `POST /api/v1/staff/curbside/{id}/status`
- `POST /api/v1/staff/curbside/{id}/mark-no-show`

### Analytics

- `GET /api/v1/reports/curbside/summary`
- `GET /api/v1/reports/curbside/wait-times`
- `GET /api/v1/reports/curbside/no-show`

## Business Rules

1. Curbside only allowed at branches with enabled curbside hours.
2. Patrons must have a valid hold in `ready` state before check-in.
3. Parking spots can be auto-assigned only if active and not occupied.
4. Contactless preference should persist per patron but remain editable per pickup.
5. No-show auto-close must create an auditable event record.
6. SMS failures should trigger in-app fallback messaging where available.

## Edge Cases

- Patron checks in before branch curbside hours
- Duplicate "I'm here" events from rapid SMS retries
- Spot occupied by wrong vehicle
- Runner cannot verify identity
- Mixed orders where one item is missing at handoff time
- Patron leaves and returns later within same pickup window

## Accessibility and Inclusion

- Large-tap "I'm here" action for mobile
- Clear plain-language ETA and instructions
- Accessible parking priority routing
- Alternative communication path when SMS unavailable
- Reduced-interaction scripts for anxious or immunocompromised patrons

## Implementation Notes

- Reuse existing hold state transitions where possible
- Integrate with existing notification infrastructure for SMS/email fallback
- Add audit logging hooks for status changes and no-show actions
- Ensure staff queue updates support near-real-time refresh
- Include branch-level feature toggle for phased rollout
