# Rooms Router Consolidation — Coverage Matrix

**Date:** 2026-05-07
**Decision:** Retire `backend/app/api/v1/meeting_rooms.py` (lean duplicate). Canonical routers are `backend/app/api/v1/rooms.py` and `backend/app/api/v1/staff/rooms.py`.

## Why retire `meeting_rooms.py`

Both `rooms.py` (registry.py:154-155) and `meeting_rooms.py` (registry.py:576-577, 990) mount under prefix `/rooms` and `/staff/rooms`. With both mounted, FastAPI dispatch on overlapping paths is non-deterministic per route. `rooms.py` is the strict superset:

- Uses `room_service.create_reservation` with row-level locking (`with_for_update()`) to prevent the room-double-book race.
- Sends confirmation emails on create and approval/rejection emails on staff decisions.
- Cascades recurring child reservations on parent approval/cancel.
- Returns the richer `ReservationResponse` (with `room_name`, `patron_name`, etc.).
- Has full waitlist, weekly/range availability, check-in, and update endpoints that `meeting_rooms.py` lacks.

`meeting_rooms.py` `create_booking` is missing the room lock; its staff approval path neither sends email nor handles recurring children.

## Frontend usage check

Searched `/home/user/l30/frontend/src` (excluding `api/generated/`) for path patterns unique to `meeting_rooms.py` (`rooms/bookings`, `staff/rooms/bookings/pending`, `.../approve`, `.../deny`):

- **No matches in non-generated frontend code.** The only references are inside `frontend/src/api/generated/schema.d.ts` (machine-generated openapi types), which will regenerate cleanly once the routes are no longer mounted.

The `meeting_rooms` schemas (`RoomResponse`, `BookingResponse`, etc., from `backend/app/schemas/meeting_rooms.py`) are imported only by `meeting_rooms.py` itself and `backend/tests/test_meeting_rooms_endpoints.py`. Tests import the handler functions directly (not via HTTP), so they continue to work after retirement; we leave them alone per scope.

## Coverage matrix

| meeting_rooms.py route | rooms.py / staff/rooms.py equivalent | Status | Notes |
|---|---|---|---|
| `GET /rooms` → `RoomListResponse` | `GET /rooms` (rooms.py:34) → `RoomListResponse` (richer schema, paginated, +amenity filter) | DIVERGENT (superior) | Same path. rooms.py wins. |
| `GET /rooms/{room_id}/availability?date=` → `RoomAvailabilityResponse` | `GET /rooms/{room_id}/availability` (rooms.py:784) | DIVERGENT (superior) | Same path. rooms.py uses `room_service.get_room_availability_slots`, validates past dates, advance-booking limit, returns reservations list. |
| `POST /rooms/bookings` → `BookingResponse` | `POST /rooms/{room_id}/reservations` (rooms.py:961) → `ReservationResponse` | DIVERGENT (superior) | Different path shape (room_id in URL, not body). rooms.py: row-locks the room, validates with `validate_reservation_rules`, sends confirmation email, supports recurring with child cascade. |
| `GET /rooms/bookings` (patron's own) → `BookingListResponse` | `GET /rooms/my/reservations` (rooms.py:308) → `ReservationListResponse` | DIVERGENT (superior) | Path moved to `/my/reservations`; supports `upcoming_only` filter, hydrates room/patron names. |
| `DELETE /rooms/bookings/{booking_id}` → 204 | `DELETE /rooms/my/reservations/{reservation_id}` (rooms.py:514) → 204 | DIVERGENT (superior) | Cancels recurring future occurrences when `cancel_future=true`; sends cancellation email. |
| `GET /staff/rooms/bookings/pending` → `BookingListResponse` | `GET /staff/rooms/reservations/pending` (staff/rooms.py:261) → `ReservationListResponse` | DIVERGENT (superior) | Adds `room_id` filter, uses `PaginationParams`, hydrates names. |
| `POST /staff/rooms/bookings/{booking_id}/approve` → `BookingResponse` | `POST /staff/rooms/reservations/{reservation_id}/approve` (staff/rooms.py:460) → `ReservationResponse` | DIVERGENT (superior) | Unified approve/reject via `ReservationApproval { approved: bool, rejection_reason, internal_notes }`. Locks row, re-checks conflicts before approving, sends approval/rejection email via `room_service.send_approval_notification`. |
| `POST /staff/rooms/bookings/{booking_id}/deny` → `BookingResponse` | Same `POST /staff/rooms/reservations/{reservation_id}/approve` with `approved=false` | DIVERGENT (superior, merged) | Reject is a sub-mode of the unified approve endpoint. |

**Verdict:** every meeting_rooms endpoint is covered by a strictly-superior handler in rooms.py / staff/rooms.py. No MISSING rows. Path shapes differ but are not in use by the frontend. Retirement is safe.

## Retirement actions taken (2026-05-07)

1. Commented out the two mounts in `backend/app/api/v1/registry.py`:
   - line 576-577 (patron router)
   - line 990 (staff sub-router)
   Each carries a `# RETIRED 2026-05-07: duplicate of rooms.py` marker. Lines preserved for fast rollback (uncomment to restore).
2. Added `# DEPRECATED — do not import` banner at top of `backend/app/api/v1/meeting_rooms.py`. Module body unchanged.
3. `backend/app/schemas/meeting_rooms.py` left in place — imported by `meeting_rooms.py` (still on disk) and by `backend/tests/test_meeting_rooms_endpoints.py`.

## Rollback

Uncomment the three lines in `registry.py` (576, 577, 990). No DB or schema impact.
