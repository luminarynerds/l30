"""Room reservation reporting endpoints."""

import logging
from datetime import datetime, timedelta, timezone
from typing import Dict, List

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy import func, select, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.rate_limit import limiter
from ...models.room import RoomReservation, ReservationStatus, Room
from ...models.user import User, UserRole
from .auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/rooms/reports", tags=["room-reports"])


def require_staff(current_user: User = Depends(get_current_user)) -> User:
    """Dependency to require staff access for room reports."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        from fastapi import HTTPException, status
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Staff access required for room reports"
        )
    return current_user


@router.get("/utilization")
@limiter.limit("30/minute")
async def get_room_utilization(
    request: Request,
    start_date: str | None = Query(None, description="Start date YYYY-MM-DD"),
    end_date: str | None = Query(None, description="End date YYYY-MM-DD"),
    branch_id: int | None = Query(None, description="Filter by branch"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Get room utilization statistics.

    Returns metrics on room usage including total reservations, hours booked,
    cancellation rates, and utilization by room.
    """
    # Parse date range or default to last 30 days
    if end_date:
        end = datetime.strptime(end_date, "%Y-%m-%d").replace(tzinfo=timezone.utc, hour=23, minute=59, second=59)
    else:
        end = datetime.now(timezone.utc)

    if start_date:
        start = datetime.strptime(start_date, "%Y-%m-%d").replace(tzinfo=timezone.utc, hour=0, minute=0, second=0)
    else:
        start = end - timedelta(days=30)

    # Base query for reservations in date range
    base_query = select(RoomReservation).where(
        and_(
            RoomReservation.start_time >= start,
            RoomReservation.start_time <= end
        )
    )

    # Filter by branch if specified
    if branch_id:
        base_query = base_query.join(Room).where(Room.branch_id == branch_id)

    # Get total reservations
    result = await db.execute(base_query)
    all_reservations = result.scalars().all()

    total_reservations = len(all_reservations)
    confirmed_reservations = sum(1 for r in all_reservations if r.status in [
        ReservationStatus.confirmed, ReservationStatus.checked_in, ReservationStatus.completed
    ])
    cancelled_reservations = sum(1 for r in all_reservations if r.status == ReservationStatus.cancelled)
    no_show_reservations = sum(1 for r in all_reservations if r.status == ReservationStatus.no_show)

    # Calculate total hours booked
    total_hours = sum(
        (r.end_time - r.start_time).total_seconds() / 3600
        for r in all_reservations
        if r.status in [ReservationStatus.confirmed, ReservationStatus.checked_in, ReservationStatus.completed]
    )

    # Get utilization by room
    rooms_query = select(Room).where(Room.is_active == True)
    if branch_id:
        rooms_query = rooms_query.where(Room.branch_id == branch_id)

    rooms_result = await db.execute(rooms_query)
    rooms = rooms_result.scalars().all()

    room_utilization = []
    for room in rooms:
        room_reservations = [r for r in all_reservations if r.room_id == room.id]
        room_confirmed = sum(1 for r in room_reservations if r.status in [
            ReservationStatus.confirmed, ReservationStatus.checked_in, ReservationStatus.completed
        ])
        room_hours = sum(
            (r.end_time - r.start_time).total_seconds() / 3600
            for r in room_reservations
            if r.status in [ReservationStatus.confirmed, ReservationStatus.checked_in, ReservationStatus.completed]
        )

        # Calculate potential available hours (assuming 12 hours/day availability)
        days_in_period = (end - start).days + 1
        available_hours = days_in_period * 12  # Simplified calculation
        utilization_rate = (room_hours / available_hours * 100) if available_hours > 0 else 0

        room_utilization.append({
            "room_id": room.id,
            "room_name": room.name,
            "room_type": room.room_type.value,
            "total_reservations": len(room_reservations),
            "confirmed_reservations": room_confirmed,
            "hours_booked": round(room_hours, 2),
            "utilization_rate": round(utilization_rate, 2),
        })

    cancellation_rate = (cancelled_reservations / total_reservations * 100) if total_reservations > 0 else 0
    no_show_rate = (no_show_reservations / total_reservations * 100) if total_reservations > 0 else 0

    return {
        "period": {
            "start_date": start.strftime("%Y-%m-%d"),
            "end_date": end.strftime("%Y-%m-%d"),
        },
        "summary": {
            "total_reservations": total_reservations,
            "confirmed_reservations": confirmed_reservations,
            "cancelled_reservations": cancelled_reservations,
            "no_show_reservations": no_show_reservations,
            "total_hours_booked": round(total_hours, 2),
            "cancellation_rate": round(cancellation_rate, 2),
            "no_show_rate": round(no_show_rate, 2),
        },
        "by_room": sorted(room_utilization, key=lambda x: x["hours_booked"], reverse=True),
    }


@router.get("/popular-times")
@limiter.limit("30/minute")
async def get_popular_booking_times(
    request: Request,
    start_date: str | None = Query(None, description="Start date YYYY-MM-DD"),
    end_date: str | None = Query(None, description="End date YYYY-MM-DD"),
    branch_id: int | None = Query(None, description="Filter by branch"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Get popular booking times analysis.

    Returns data on when rooms are most frequently booked by hour of day and day of week.
    """
    # Parse date range or default to last 30 days
    if end_date:
        end = datetime.strptime(end_date, "%Y-%m-%d").replace(tzinfo=timezone.utc, hour=23, minute=59, second=59)
    else:
        end = datetime.now(timezone.utc)

    if start_date:
        start = datetime.strptime(start_date, "%Y-%m-%d").replace(tzinfo=timezone.utc, hour=0, minute=0, second=0)
    else:
        start = end - timedelta(days=30)

    # Base query for confirmed reservations in date range
    base_query = select(RoomReservation).where(
        and_(
            RoomReservation.start_time >= start,
            RoomReservation.start_time <= end,
            RoomReservation.status.in_([
                ReservationStatus.confirmed,
                ReservationStatus.checked_in,
                ReservationStatus.completed
            ])
        )
    )

    # Filter by branch if specified
    if branch_id:
        base_query = base_query.join(Room).where(Room.branch_id == branch_id)

    result = await db.execute(base_query)
    reservations = result.scalars().all()

    # Initialize counters for hours (0-23) and days (0-6, Monday=0)
    hourly_counts: Dict[int, int] = {i: 0 for i in range(24)}
    daily_counts: Dict[int, int] = {i: 0 for i in range(7)}

    # Count bookings by hour and day
    for reservation in reservations:
        hour = reservation.start_time.hour
        day_of_week = reservation.start_time.weekday()
        hourly_counts[hour] += 1
        daily_counts[day_of_week] += 1

    # Convert to sorted lists
    day_names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

    hourly_data = [
        {
            "hour": hour,
            "hour_label": f"{hour:02d}:00",
            "bookings": count,
        }
        for hour, count in sorted(hourly_counts.items())
    ]

    daily_data = [
        {
            "day_of_week": day,
            "day_name": day_names[day],
            "bookings": count,
        }
        for day, count in sorted(daily_counts.items())
    ]

    return {
        "period": {
            "start_date": start.strftime("%Y-%m-%d"),
            "end_date": end.strftime("%Y-%m-%d"),
        },
        "by_hour": hourly_data,
        "by_day": daily_data,
        "total_bookings": len(reservations),
    }


@router.get("/no-shows")
@limiter.limit("30/minute")
async def get_no_show_tracking(
    request: Request,
    start_date: str | None = Query(None, description="Start date YYYY-MM-DD"),
    end_date: str | None = Query(None, description="End date YYYY-MM-DD"),
    branch_id: int | None = Query(None, description="Filter by branch"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """
    Get no-show tracking and statistics.

    Returns data on no-show reservations including patron patterns and trends over time.
    """
    # Parse date range or default to last 30 days
    if end_date:
        end = datetime.strptime(end_date, "%Y-%m-%d").replace(tzinfo=timezone.utc, hour=23, minute=59, second=59)
    else:
        end = datetime.now(timezone.utc)

    if start_date:
        start = datetime.strptime(start_date, "%Y-%m-%d").replace(tzinfo=timezone.utc, hour=0, minute=0, second=0)
    else:
        start = end - timedelta(days=30)

    # Get all reservations in range
    all_query = select(RoomReservation).where(
        and_(
            RoomReservation.start_time >= start,
            RoomReservation.start_time <= end
        )
    )

    # Get no-show reservations
    no_show_query = select(RoomReservation).where(
        and_(
            RoomReservation.start_time >= start,
            RoomReservation.start_time <= end,
            RoomReservation.status == ReservationStatus.no_show
        )
    )

    # Filter by branch if specified
    if branch_id:
        all_query = all_query.join(Room).where(Room.branch_id == branch_id)
        no_show_query = no_show_query.join(Room).where(Room.branch_id == branch_id)

    all_result = await db.execute(all_query)
    all_reservations = all_result.scalars().all()

    no_show_result = await db.execute(no_show_query)
    no_show_reservations = no_show_result.scalars().all()

    total_expected = sum(
        1 for r in all_reservations
        if r.status in [
            ReservationStatus.confirmed,
            ReservationStatus.checked_in,
            ReservationStatus.completed,
            ReservationStatus.no_show
        ]
    )

    no_show_count = len(no_show_reservations)
    no_show_rate = (no_show_count / total_expected * 100) if total_expected > 0 else 0

    # Get patron no-show patterns
    from ...models.user import User as UserModel
    patron_stats: Dict[int, Dict] = {}

    for reservation in no_show_reservations:
        patron_id = reservation.patron_id
        if patron_id not in patron_stats:
            patron_stats[patron_id] = {
                "patron_id": patron_id,
                "no_show_count": 0,
                "patron_name": None,
                "patron_email": None,
            }
        patron_stats[patron_id]["no_show_count"] += 1

    # Get patron details
    if patron_stats:
        patron_ids = list(patron_stats.keys())
        patrons_result = await db.execute(
            select(UserModel).where(UserModel.id.in_(patron_ids))
        )
        patrons = patrons_result.scalars().all()

        for patron in patrons:
            if patron.id in patron_stats:
                patron_stats[patron.id]["patron_name"] = f"{patron.first_name} {patron.last_name}"
                patron_stats[patron.id]["patron_email"] = patron.email

    # Sort by no-show count
    top_no_shows = sorted(
        patron_stats.values(),
        key=lambda x: x["no_show_count"],
        reverse=True
    )[:10]  # Top 10

    # No-show trend over time (by week)
    weekly_data: Dict[str, Dict] = {}
    for reservation in all_reservations:
        # Get the Monday of the week for this reservation
        week_start = reservation.start_time - timedelta(days=reservation.start_time.weekday())
        week_key = week_start.strftime("%Y-%m-%d")

        if week_key not in weekly_data:
            weekly_data[week_key] = {
                "week_start": week_key,
                "total_reservations": 0,
                "no_shows": 0,
            }

        if reservation.status in [
            ReservationStatus.confirmed,
            ReservationStatus.checked_in,
            ReservationStatus.completed,
            ReservationStatus.no_show
        ]:
            weekly_data[week_key]["total_reservations"] += 1

        if reservation.status == ReservationStatus.no_show:
            weekly_data[week_key]["no_shows"] += 1

    weekly_trend = [
        {
            **data,
            "no_show_rate": round((data["no_shows"] / data["total_reservations"] * 100) if data["total_reservations"] > 0 else 0, 2)
        }
        for data in sorted(weekly_data.values(), key=lambda x: x["week_start"])
    ]

    return {
        "period": {
            "start_date": start.strftime("%Y-%m-%d"),
            "end_date": end.strftime("%Y-%m-%d"),
        },
        "summary": {
            "total_expected_reservations": total_expected,
            "no_show_count": no_show_count,
            "no_show_rate": round(no_show_rate, 2),
            "checked_in_count": sum(
                1 for r in all_reservations
                if r.status in [ReservationStatus.checked_in, ReservationStatus.completed]
            ),
        },
        "top_no_show_patrons": top_no_shows,
        "weekly_trend": weekly_trend,
    }
