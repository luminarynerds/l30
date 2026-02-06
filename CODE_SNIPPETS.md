# Teen Volunteer System - Key Code Snippets

## 1. User Registration with Teen Volunteer Profile

**File**: `/opt/lsc/backend/app/api/v1/teen_volunteer.py` (Lines 54-105)

```python
@router.post("/register", response_model=TeenVolunteerProfile, status_code=status.HTTP_201_CREATED)
async def register_teen_volunteer(
    data: TeenVolunteerRegister,
    db: AsyncSession = Depends(get_db)
):
    """Register a new teen volunteer."""
    # Check if email already exists
    result = await db.execute(select(User).where(User.email == data.email))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    # Create user account first
    user = User(
        email=data.email,
        password_hash=hash_password(data.password),
        first_name=data.first_name,
        last_name=data.last_name,
        role=UserRole.PATRON,
        is_active=True,
        patron_type="teen"
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    # Create teen volunteer profile
    volunteer_data = {
        "date_of_birth": data.date_of_birth,
        "school_name": data.school_name,
        "school_district": data.school_district,
        "grade_level": data.grade_level,
        "guardian_name": data.guardian_name,
        "guardian_email": data.guardian_email,
        "guardian_phone": data.guardian_phone,
        "guardian_relationship": data.guardian_relationship,
        "emergency_contact_name": data.emergency_contact_name,
        "emergency_contact_phone": data.emergency_contact_phone,
        "interests": data.interests,
        "available_days": data.available_days,
        "available_time_start": data.available_time_start,
        "available_time_end": data.available_time_end,
        "max_hours_per_week": data.max_hours_per_week,
    }

    volunteer = await TeenVolunteerService.create_teen_volunteer(
        db, user.id, volunteer_data
    )

    return volunteer
```

---

## 2. Get Mentorship Pairings (Both Mentor and Mentee)

**File**: `/opt/lsc/backend/app/api/v1/teen_volunteer.py` (Lines 432-450)

```python
@router.get("/me/mentorship", response_model=dict)
async def get_my_mentorship(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's mentorship pairings."""
    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No teen volunteer profile found"
        )

    pairings = await MentorshipService.get_volunteer_pairings(
        db, current_user.teen_volunteer.id
    )
    return {
        "mentorships": pairings,
        "total": len(pairings)
    }
```

**Service Method**:

```python
@staticmethod
async def get_volunteer_pairings(
    db: AsyncSession,
    volunteer_id: int
) -> List[MentorshipPairing]:
    """Get all mentorship pairings for a volunteer (as mentor or mentee)."""
    result = await db.execute(
        select(MentorshipPairing).where(
            or_(
                MentorshipPairing.mentor_id == volunteer_id,
                MentorshipPairing.mentee_id == volunteer_id
            )
        ).order_by(MentorshipPairing.paired_date.desc())
    )
    return result.scalars().all()
```

---

## 3. Update Mentorship with Authorization

**File**: `/opt/lsc/backend/app/api/v1/teen_volunteer.py` (Lines 453-491)

```python
@router.put("/mentorship-pairings/{pairing_id}", response_model=MentorshipPairingResponse)
async def update_mentorship_pairing(
    pairing_id: int,
    data: MentorshipPairingUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update a mentorship pairing."""
    # Get the pairing to check authorization
    from ...models.teen_volunteer import MentorshipPairing as MentorshipPairingModel
    result = await db.execute(
        select(MentorshipPairingModel).where(MentorshipPairingModel.id == pairing_id)
    )
    pairing_model = result.scalar_one_or_none()

    if not pairing_model:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mentorship pairing not found"
        )

    # Check authorization: must be staff/admin or involved in the pairing
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.DIRECTOR]:
        if not current_user.teen_volunteer:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to update this pairing"
            )
        if (pairing_model.mentor_id != current_user.teen_volunteer.id and
            pairing_model.mentee_id != current_user.teen_volunteer.id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to update this pairing"
            )

    pairing = await MentorshipService.update_pairing(
        db, pairing_id, data.model_dump(exclude_unset=True)
    )
    return pairing
```

---

## 4. Get Comprehensive Statistics

**File**: `/opt/lsc/backend/app/api/v1/teen_volunteer.py` (Lines 593-657)

```python
@router.get("/me/stats", response_model=TeenVolunteerStatsResponse)
async def get_my_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get teen volunteer statistics."""
    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No teen volunteer profile found"
        )

    volunteer = current_user.teen_volunteer

    # Get recent achievements (limit to 5)
    from sqlalchemy import func
    achievements = await TeenAchievementService.get_volunteer_achievements(
        db, volunteer.id
    )
    recent_achievements = achievements[:5]

    # Get tasks in progress
    from sqlalchemy import and_
    from ...models.teen_volunteer import TeenVolunteerTask
    tasks_result = await db.execute(
        select(func.count()).select_from(TeenVolunteerTask).where(
            and_(
                TeenVolunteerTask.volunteer_id == volunteer.id,
                TeenVolunteerTask.status != "completed"
            )
        )
    )
    tasks_in_progress = tasks_result.scalar() or 0

    # Calculate average task rating
    avg_rating_result = await db.execute(
        select(func.avg(TeenVolunteerTask.difficulty_rating)).where(
            and_(
                TeenVolunteerTask.volunteer_id == volunteer.id,
                TeenVolunteerTask.difficulty_rating.isnot(None)
            )
        )
    )
    average_task_rating = avg_rating_result.scalar()

    stats = {
        "total_service_hours": volunteer.total_service_hours,
        "total_verified_hours": volunteer.total_verified_hours,
        "total_tasks_completed": volunteer.total_tasks_completed,
        "total_achievements": volunteer.total_achievements,
        "current_recognition_level": volunteer.current_recognition_level,
        "hours_until_next_level": max(0, 100 - volunteer.total_verified_hours),
        "recent_achievements": recent_achievements,
        "tasks_in_progress": tasks_in_progress,
        "average_task_rating": average_task_rating,
        "last_active": volunteer.last_active_at
    }
    return stats
```

---

## 5. Lazy-Loaded College Support

**File**: `/opt/lsc/backend/app/api/v1/teen_volunteer.py` (Lines 498-527)

```python
@router.get("/me/college-support", response_model=CollegeApplicationSupportResponse)
async def get_college_support(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get college application support."""
    if not current_user.teen_volunteer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No teen volunteer profile found"
        )

    from ...models.teen_volunteer import CollegeApplicationSupport
    result = await db.execute(
        select(CollegeApplicationSupport).where(
            CollegeApplicationSupport.volunteer_id == current_user.teen_volunteer.id
        )
    )
    support = result.scalar_one_or_none()

    if not support:
        # Create default support record if it doesn't exist
        support = CollegeApplicationSupport(
            volunteer_id=current_user.teen_volunteer.id
        )
        db.add(support)
        await db.commit()
        await db.refresh(support)

    return support
```

---

## 6. Director-Only Board Member Addition

**File**: `/opt/lsc/backend/app/api/v1/teen_volunteer.py` (Lines 674-696)

```python
@router.post("/board-members", response_model=TeenAdvisoryBoardMemberResponse)
async def add_board_member(
    volunteer_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Add volunteer to teen advisory board (director only)."""
    if current_user.role not in [UserRole.DIRECTOR, UserRole.ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only director can add board members"
        )

    # Get the date for term_start
    from datetime import date as dateclass
    member_data = {
        "term_start": dateclass.today()
    }

    member = await TeenAdvisoryBoardService.add_board_member(
        db, volunteer_id, member_data
    )
    return member
```

---

## 7. Service Layer Pattern - Get Consent

**File**: `/opt/lsc/backend/app/services/teen_volunteer_service.py` (Lines 184-194)

```python
@staticmethod
async def get_consent(
    db: AsyncSession,
    volunteer_id: int
) -> Optional[ParentGuardianConsent]:
    """Get parent/guardian consent for a volunteer."""
    result = await db.execute(
        select(ParentGuardianConsent)
        .where(ParentGuardianConsent.volunteer_id == volunteer_id)
    )
    return result.scalar_one_or_none()
```

---

## 8. List with Filtering - Board Members

**File**: `/opt/lsc/backend/app/services/teen_volunteer_service.py` (Lines 711-720)

```python
@staticmethod
async def list_board_members(
    db: AsyncSession
) -> List[TeenAdvisoryBoardMember]:
    """List all active teen advisory board members."""
    result = await db.execute(
        select(TeenAdvisoryBoardMember)
        .where(TeenAdvisoryBoardMember.is_active == True)
        .order_by(TeenAdvisoryBoardMember.joined_date.desc())
    )
    return result.scalars().all()
```

---

## 9. Partial Updates - Mentorship

**File**: `/opt/lsc/backend/app/services/teen_volunteer_service.py` (Lines 584-604)

```python
@staticmethod
async def update_pairing(
    db: AsyncSession,
    pairing_id: int,
    data: dict
) -> MentorshipPairing:
    """Update a mentorship pairing."""
    result = await db.execute(
        select(MentorshipPairing).where(MentorshipPairing.id == pairing_id)
    )
    pairing = result.scalar_one_or_none()
    if not pairing:
        raise ValueError("Pairing not found")

    for key, value in data.items():
        if value is not None:
            setattr(pairing, key, value)

    pairing.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(pairing)
    return pairing
```

---

## 10. Ordered List Query - Achievements

**File**: `/opt/lsc/backend/app/services/teen_volunteer_service.py` (Lines 694-704)

```python
@staticmethod
async def get_volunteer_achievements(
    db: AsyncSession,
    volunteer_id: int
) -> List[TeenAchievement]:
    """Get all achievements for a volunteer."""
    result = await db.execute(
        select(TeenAchievement)
        .where(TeenAchievement.volunteer_id == volunteer_id)
        .order_by(TeenAchievement.earned_date.desc())
    )
    return result.scalars().all()
```

---

## Key Patterns Used

### Pattern 1: Authorization Checks
```python
if current_user.role not in [UserRole.DIRECTOR, UserRole.ADMIN]:
    raise HTTPException(status_code=403, detail="Only directors can...")
```

### Pattern 2: Owner-Based Authorization
```python
if pairing.mentor_id != user_id and pairing.mentee_id != user_id:
    raise HTTPException(status_code=403, detail="Not authorized...")
```

### Pattern 3: Lazy Initialization
```python
if not support:
    support = CollegeApplicationSupport(volunteer_id=volunteer_id)
    db.add(support)
    await db.commit()
```

### Pattern 4: Partial Updates
```python
for key, value in data.items():
    if value is not None:
        setattr(model, key, value)
```

### Pattern 5: Aggregate Queries
```python
result = await db.execute(
    select(func.sum(TeenVolunteerHourLog.hours))
    .where(TeenVolunteerHourLog.volunteer_id == volunteer_id)
)
total = result.scalar() or 0
```

---

