"""
API endpoints for storytime program management.

Provides endpoints for:
- Storytime series management
- Session scheduling
- Attendance tracking
- Theme and book management
- Craft supply planning
- Caregiver communication
- Sub leader scheduling
- Annual planning
"""

from datetime import datetime, date
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ...core.database import get_db
from .dependencies import get_current_user
from ...models import (
    User, StorytimeSeries, StorytimeSession, StorytimeAttendance, RepeatAttendee,
    StorytimeTheme, StorytimeBook, StorytimeSong, StorytimeRhyme, StorytimeCraft,
    CraftSupplyInventory, CaregiverContact, CaregiverCommunication,
    StorytimeSubLeader, SubLeaderAssignment, StorytimeAnnualPlan,
    StorytimeMonthlyPlan, WeatherAlert
)
from ...schemas import (
    StorytimeSeriesCreate, StorytimeSeriesUpdate, StorytimeSeriesResponse,
    StorytimeSessionCreate, StorytimeSessionUpdate, StorytimeSessionResponse,
    StorytimeAttendanceCreate, StorytimeAttendanceResponse,
    StorytimeThemeCreate, StorytimeThemeUpdate, StorytimeThemeResponse,
    StorytimeBookCreate, StorytimeBookUpdate, StorytimeBookResponse,
    StorytimeSongCreate, StorytimeSongResponse,
    StorytimeRhymeCreate, StorytimeRhymeResponse,
    StorytimeCraftCreate, StorytimeCraftResponse,
    CraftSupplyInventoryCreate, CraftSupplyInventoryResponse,
    CaregiverContactCreate, CaregiverContactUpdate, CaregiverContactResponse,
    CaregiverCommunicationCreate, CaregiverCommunicationResponse,
    StorytimeSubLeaderCreate, StorytimeSubLeaderUpdate, StorytimeSubLeaderResponse,
    SubLeaderAssignmentCreate, SubLeaderAssignmentResponse,
    StorytimeAnnualPlanCreate, StorytimeAnnualPlanResponse,
    StorytimeMonthlyPlanCreate, StorytimeMonthlyPlanResponse,
    WeatherAlertCreate, WeatherAlertResponse,
)

router = APIRouter(prefix="/storytime", tags=["storytime"])


# ============================================================================
# Storytime Series Endpoints
# ============================================================================

@router.post("/series", response_model=StorytimeSeriesResponse)
def create_storytime_series(
    series: StorytimeSeriesCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new storytime series."""
    db_series = StorytimeSeries(**series.dict())
    db.add(db_series)
    db.commit()
    db.refresh(db_series)
    return db_series


@router.get("/series", response_model=List[StorytimeSeriesResponse])
def list_storytime_series(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    is_active: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List storytime series with optional filtering."""
    query = db.query(StorytimeSeries)
    if is_active is not None:
        query = query.filter(StorytimeSeries.is_active == is_active)
    return query.offset(skip).limit(limit).all()


@router.get("/series/{series_id}", response_model=StorytimeSeriesResponse)
def get_storytime_series(
    series_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific storytime series."""
    series = db.query(StorytimeSeries).filter(StorytimeSeries.id == series_id).first()
    if not series:
        raise HTTPException(status_code=404, detail="Series not found")
    return series


@router.patch("/series/{series_id}", response_model=StorytimeSeriesResponse)
def update_storytime_series(
    series_id: int,
    series_update: StorytimeSeriesUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a storytime series."""
    series = db.query(StorytimeSeries).filter(StorytimeSeries.id == series_id).first()
    if not series:
        raise HTTPException(status_code=404, detail="Series not found")

    update_data = series_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(series, field, value)

    db.commit()
    db.refresh(series)
    return series


@router.delete("/series/{series_id}")
def delete_storytime_series(
    series_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a storytime series."""
    series = db.query(StorytimeSeries).filter(StorytimeSeries.id == series_id).first()
    if not series:
        raise HTTPException(status_code=404, detail="Series not found")

    db.delete(series)
    db.commit()
    return {"deleted": True}


# ============================================================================
# Storytime Session Endpoints
# ============================================================================

@router.post("/sessions", response_model=StorytimeSessionResponse)
def create_storytime_session(
    session: StorytimeSessionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new storytime session."""
    db_session = StorytimeSession(**session.dict())
    db.add(db_session)
    db.commit()
    db.refresh(db_session)
    return db_session


@router.get("/sessions", response_model=List[StorytimeSessionResponse])
def list_storytime_sessions(
    series_id: Optional[int] = None,
    session_date: Optional[date] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List storytime sessions with optional filtering."""
    query = db.query(StorytimeSession)
    if series_id:
        query = query.filter(StorytimeSession.series_id == series_id)
    if session_date:
        query = query.filter(StorytimeSession.session_date == session_date)
    return query.offset(skip).limit(limit).all()


@router.get("/sessions/{session_id}", response_model=StorytimeSessionResponse)
def get_storytime_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific storytime session."""
    session = db.query(StorytimeSession).filter(StorytimeSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session


@router.patch("/sessions/{session_id}", response_model=StorytimeSessionResponse)
def update_storytime_session(
    session_id: int,
    session_update: StorytimeSessionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a storytime session."""
    session = db.query(StorytimeSession).filter(StorytimeSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    update_data = session_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(session, field, value)

    db.commit()
    db.refresh(session)
    return session


# ============================================================================
# Attendance Endpoints
# ============================================================================

@router.post("/attendance", response_model=StorytimeAttendanceResponse)
def record_attendance(
    attendance: StorytimeAttendanceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Record attendance for a storytime session (walk-in)."""
    db_attendance = StorytimeAttendance(**attendance.dict())
    db.add(db_attendance)

    # Update session actual attendance
    session = db.query(StorytimeSession).filter(
        StorytimeSession.id == attendance.session_id
    ).first()
    if session:
        session.actual_attendance = (session.actual_attendance or 0) + 1

    db.commit()
    db.refresh(db_attendance)
    return db_attendance


@router.get("/attendance/{session_id}", response_model=List[StorytimeAttendanceResponse])
def get_session_attendance(
    session_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get attendance records for a session."""
    return db.query(StorytimeAttendance).filter(
        StorytimeAttendance.session_id == session_id
    ).offset(skip).limit(limit).all()


# ============================================================================
# Theme Management Endpoints
# ============================================================================

@router.post("/themes", response_model=StorytimeThemeResponse)
def create_theme(
    theme: StorytimeThemeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new storytime theme."""
    db_theme = StorytimeTheme(**theme.dict())
    db.add(db_theme)
    db.commit()
    db.refresh(db_theme)
    return db_theme


@router.get("/themes", response_model=List[StorytimeThemeResponse])
def list_themes(
    series_id: Optional[int] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List storytime themes."""
    query = db.query(StorytimeTheme)
    if series_id:
        query = query.filter(StorytimeTheme.series_id == series_id)
    return query.offset(skip).limit(limit).all()


@router.get("/themes/{theme_id}", response_model=StorytimeThemeResponse)
def get_theme(
    theme_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific storytime theme."""
    theme = db.query(StorytimeTheme).filter(StorytimeTheme.id == theme_id).first()
    if not theme:
        raise HTTPException(status_code=404, detail="Theme not found")
    return theme


@router.patch("/themes/{theme_id}", response_model=StorytimeThemeResponse)
def update_theme(
    theme_id: int,
    theme_update: StorytimeThemeUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a storytime theme."""
    theme = db.query(StorytimeTheme).filter(StorytimeTheme.id == theme_id).first()
    if not theme:
        raise HTTPException(status_code=404, detail="Theme not found")

    update_data = theme_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(theme, field, value)

    db.commit()
    db.refresh(theme)
    return theme


# ============================================================================
# Book Management Endpoints
# ============================================================================

@router.post("/books", response_model=StorytimeBookResponse)
def create_book(
    book: StorytimeBookCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new storytime book."""
    db_book = StorytimeBook(**book.dict())
    db.add(db_book)
    db.commit()
    db.refresh(db_book)
    return db_book


@router.get("/books", response_model=List[StorytimeBookResponse])
def list_books(
    age_group: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List storytime books."""
    query = db.query(StorytimeBook)
    return query.offset(skip).limit(limit).all()


@router.get("/books/{book_id}", response_model=StorytimeBookResponse)
def get_book(
    book_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific storytime book."""
    book = db.query(StorytimeBook).filter(StorytimeBook.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    return book


# ============================================================================
# Song and Rhyme Library Endpoints
# ============================================================================

@router.post("/songs", response_model=StorytimeSongResponse)
def create_song(
    song: StorytimeSongCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new storytime song."""
    db_song = StorytimeSong(**song.dict())
    db.add(db_song)
    db.commit()
    db.refresh(db_song)
    return db_song


@router.get("/songs", response_model=List[StorytimeSongResponse])
def list_songs(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List storytime songs."""
    return db.query(StorytimeSong).offset(skip).limit(limit).all()


@router.post("/rhymes", response_model=StorytimeRhymeResponse)
def create_rhyme(
    rhyme: StorytimeRhymeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new storytime rhyme."""
    db_rhyme = StorytimeRhyme(**rhyme.dict())
    db.add(db_rhyme)
    db.commit()
    db.refresh(db_rhyme)
    return db_rhyme


@router.get("/rhymes", response_model=List[StorytimeRhymeResponse])
def list_rhymes(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List storytime rhymes."""
    return db.query(StorytimeRhyme).offset(skip).limit(limit).all()


# ============================================================================
# Craft Management Endpoints
# ============================================================================

@router.post("/crafts", response_model=StorytimeCraftResponse)
def create_craft(
    craft: StorytimeCraftCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new storytime craft."""
    db_craft = StorytimeCraft(**craft.dict())
    db.add(db_craft)
    db.commit()
    db.refresh(db_craft)
    return db_craft


@router.get("/crafts", response_model=List[StorytimeCraftResponse])
def list_crafts(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List storytime crafts."""
    return db.query(StorytimeCraft).offset(skip).limit(limit).all()


@router.post("/craft-supplies", response_model=CraftSupplyInventoryResponse)
def create_craft_supply(
    supply: CraftSupplyInventoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new craft supply inventory item."""
    db_supply = CraftSupplyInventory(**supply.dict())
    db.add(db_supply)
    db.commit()
    db.refresh(db_supply)
    return db_supply


@router.get("/craft-supplies", response_model=List[CraftSupplyInventoryResponse])
def list_craft_supplies(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List craft supply inventory."""
    query = db.query(CraftSupplyInventory)
    # Show items that need restocking
    return query.offset(skip).limit(limit).all()


@router.get("/craft-supplies/low-stock")
def get_low_stock_supplies(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get craft supplies that are low in stock."""
    return db.query(CraftSupplyInventory).filter(
        CraftSupplyInventory.quantity_on_hand <= CraftSupplyInventory.reorder_level
    ).all()


# ============================================================================
# Caregiver Communication Endpoints
# ============================================================================

@router.post("/caregiver-contacts", response_model=CaregiverContactResponse)
def create_caregiver_contact(
    contact: CaregiverContactCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new caregiver contact."""
    db_contact = CaregiverContact(**contact.dict())
    db.add(db_contact)
    db.commit()
    db.refresh(db_contact)
    return db_contact


@router.get("/caregiver-contacts", response_model=List[CaregiverContactResponse])
def list_caregiver_contacts(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List caregiver contacts."""
    return db.query(CaregiverContact).offset(skip).limit(limit).all()


@router.patch("/caregiver-contacts/{contact_id}", response_model=CaregiverContactResponse)
def update_caregiver_contact(
    contact_id: int,
    contact_update: CaregiverContactUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a caregiver contact."""
    contact = db.query(CaregiverContact).filter(CaregiverContact.id == contact_id).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")

    update_data = contact_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(contact, field, value)

    db.commit()
    db.refresh(contact)
    return contact


@router.post("/caregiver-communications", response_model=CaregiverCommunicationResponse)
def create_communication(
    communication: CaregiverCommunicationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new caregiver communication."""
    db_comm = CaregiverCommunication(**communication.dict())
    db.add(db_comm)
    db.commit()
    db.refresh(db_comm)
    return db_comm


@router.get("/caregiver-communications", response_model=List[CaregiverCommunicationResponse])
def list_communications(
    caregiver_contact_id: Optional[int] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List caregiver communications."""
    query = db.query(CaregiverCommunication)
    if caregiver_contact_id:
        query = query.filter(CaregiverCommunication.caregiver_contact_id == caregiver_contact_id)
    return query.offset(skip).limit(limit).all()


# ============================================================================
# Sub Leader Endpoints
# ============================================================================

@router.post("/sub-leaders", response_model=StorytimeSubLeaderResponse)
def create_sub_leader(
    leader: StorytimeSubLeaderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new sub storytime leader."""
    db_leader = StorytimeSubLeader(**leader.dict())
    db.add(db_leader)
    db.commit()
    db.refresh(db_leader)
    return db_leader


@router.get("/sub-leaders", response_model=List[StorytimeSubLeaderResponse])
def list_sub_leaders(
    status: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List sub storytime leaders."""
    query = db.query(StorytimeSubLeader)
    if status:
        query = query.filter(StorytimeSubLeader.status == status)
    return query.offset(skip).limit(limit).all()


@router.patch("/sub-leaders/{leader_id}", response_model=StorytimeSubLeaderResponse)
def update_sub_leader(
    leader_id: int,
    leader_update: StorytimeSubLeaderUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a sub storytime leader."""
    leader = db.query(StorytimeSubLeader).filter(StorytimeSubLeader.id == leader_id).first()
    if not leader:
        raise HTTPException(status_code=404, detail="Sub leader not found")

    update_data = leader_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(leader, field, value)

    db.commit()
    db.refresh(leader)
    return leader


@router.post("/sub-leader-assignments", response_model=SubLeaderAssignmentResponse)
def create_assignment(
    assignment: SubLeaderAssignmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a sub leader assignment."""
    db_assignment = SubLeaderAssignment(**assignment.dict())
    db.add(db_assignment)
    db.commit()
    db.refresh(db_assignment)
    return db_assignment


@router.get("/sub-leader-assignments/{session_id}", response_model=List[SubLeaderAssignmentResponse])
def get_session_assignments(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get sub leader assignments for a session."""
    return db.query(SubLeaderAssignment).filter(
        SubLeaderAssignment.session_id == session_id
    ).all()


# ============================================================================
# Planning Endpoints
# ============================================================================

@router.post("/annual-plans", response_model=StorytimeAnnualPlanResponse)
def create_annual_plan(
    plan: StorytimeAnnualPlanCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create an annual storytime plan."""
    db_plan = StorytimeAnnualPlan(**plan.dict())
    db.add(db_plan)
    db.commit()
    db.refresh(db_plan)
    return db_plan


@router.get("/annual-plans/{year}", response_model=StorytimeAnnualPlanResponse)
def get_annual_plan(
    year: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get annual plan for a specific year."""
    plan = db.query(StorytimeAnnualPlan).filter(StorytimeAnnualPlan.year == year).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Annual plan not found")
    return plan


@router.post("/monthly-plans", response_model=StorytimeMonthlyPlanResponse)
def create_monthly_plan(
    plan: StorytimeMonthlyPlanCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a monthly storytime plan."""
    db_plan = StorytimeMonthlyPlan(**plan.dict())
    db.add(db_plan)
    db.commit()
    db.refresh(db_plan)
    return db_plan


@router.get("/monthly-plans")
def list_monthly_plans(
    year: Optional[int] = None,
    month: Optional[int] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List monthly plans."""
    query = db.query(StorytimeMonthlyPlan)
    if year:
        query = query.filter(StorytimeMonthlyPlan.year == year)
    if month:
        query = query.filter(StorytimeMonthlyPlan.month == month)
    return query.offset(skip).limit(limit).all()


# ============================================================================
# Weather Alert Endpoints
# ============================================================================

@router.post("/weather-alerts", response_model=WeatherAlertResponse)
def create_weather_alert(
    alert: WeatherAlertCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a weather alert."""
    db_alert = WeatherAlert(**alert.dict())
    db.add(db_alert)
    db.commit()
    db.refresh(db_alert)
    return db_alert


@router.get("/weather-alerts", response_model=List[WeatherAlertResponse])
def list_weather_alerts(
    active_only: bool = True,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List weather alerts."""
    query = db.query(WeatherAlert)
    if active_only:
        now = datetime.now(datetime.timezone.utc)
        query = query.filter(WeatherAlert.effective_from <= now)
        query = query.filter(
            (WeatherAlert.effective_until.is_(None)) |
            (WeatherAlert.effective_until >= now)
        )
    return query.offset(skip).limit(limit).all()


# ============================================================================
# Dashboard Endpoints
# ============================================================================

@router.get("/dashboard/summary")
def get_storytime_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get storytime program dashboard summary."""
    total_series = db.query(StorytimeSeries).count()
    active_series = db.query(StorytimeSeries).filter(StorytimeSeries.is_active).count()

    today = date.today()
    sessions_this_week = db.query(StorytimeSession).filter(
        StorytimeSession.session_date >= today
    ).count()

    total_attendees = db.query(StorytimeAttendance).count()
    repeat_attendees = db.query(RepeatAttendee).count()

    books_in_library = db.query(StorytimeBook).filter(StorytimeBook.is_in_collection).count()
    crafts_available = db.query(StorytimeCraft).count()

    low_stock_supplies = db.query(CraftSupplyInventory).filter(
        CraftSupplyInventory.quantity_on_hand <= CraftSupplyInventory.reorder_level
    ).count()

    return {
        "total_series": total_series,
        "active_series": active_series,
        "sessions_this_week": sessions_this_week,
        "total_attendees": total_attendees,
        "repeat_attendees": repeat_attendees,
        "books_in_library": books_in_library,
        "crafts_available": crafts_available,
        "low_stock_supplies": low_stock_supplies,
    }
