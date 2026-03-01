# School Version Implementation Plan

**Date:** 2026-02-28
**Status:** Draft / Ready for Review
**Scope:** Transform the LSC Library System into a dual-mode platform supporting both public library and K-12 school library deployments

---

## Executive Summary

The LSC Library System is already **60-70% of the way to a school version**. This document details a comprehensive implementation plan covering all 6 gap areas, grounded in the actual codebase architecture. Each section identifies what already exists, what needs to be built, specific files to modify, new models/APIs/pages to create, and implementation priority.

### Existing School-Ready Infrastructure (Already Built)

| Feature | Location | Status |
|---------|----------|--------|
| Outreach partner model with school fields | `backend/app/models/outreach.py` | Complete |
| School levels (preschool→college) | `SchoolLevel` enum in outreach.py | Complete |
| Bulk/classroom checkout system | `BulkCheckout`, `BulkCheckoutItem` models | Complete |
| Institutional card system | `InstitutionalCard`, `InstitutionalCheckout` | Complete |
| Reading programs with grade levels | `ReadingProgram.grade_levels`, `reading_levels` | Complete |
| Read to Reduce (reading minutes) | `ReadingLog`, `ReadingStats` models | Complete |
| Reading export with teacher/school fields | `ReadingExport.teacher_name`, `school_name` | Complete |
| COPPA compliance (age verification, parental consent) | `User` model fields | Complete |
| Parent-child relationships | `User.parent_guardian_id`, `User.children` | Complete |
| CHILD role | `UserRole.CHILD` enum | Complete |
| Household linking | `User.household_id`, `HouseholdLink` model | Complete |
| Feature flag system | `OrganizationFeatures` schema | Complete |
| Multi-branch with hierarchy | `LibrarySystem` > `Region` > `Branch` | Complete |
| Equipment lending (laptops, tablets, etc.) | `Equipment`, `EquipmentCheckout` models | Complete |
| Learning paths and courses | `LearningPath`, `PathCourse`, `PathEnrollment` | Complete |
| Gamification (achievements, XP, streaks) | `Achievement`, `UserStats`, `UserAchievement` | Complete |
| Rubrics and assessments | `Rubric`, `RubricCriterion`, `RubricAssessment` | Complete |
| Cohort-based training | `Cohort`, `CohortMember`, `CohortTraining` | Complete |
| Outreach visit scheduling | `OutreachVisit` with grade_levels | Complete |
| Teacher reading dashboard (frontend) | `TeacherReadingDashboardPage.tsx` | Complete |
| Teacher reading lists (frontend) | `TeacherReadingListsPage.tsx` | Complete |
| Deposit management | `OutreachDeposit`, `DepositApplication` | Complete |
| Outreach statistics/reporting | `OutreachStatistics` model | Complete |

---

## Phase 1: Classroom Organization

### 1.1 What Exists

- **OutreachPartner** already models schools with `school_level`, `school_district`, `student_count`, `teacher_count`
- **BulkCheckout** has `classroom_name`, `grade_level`, `requestor_name`
- **OutreachVisit** has `grade_levels` (JSONB array)
- **Cohort** model exists for grouping users with roles (MEMBER, LEAD, ADMIN)
- **User.household_id** links family members

### 1.2 What Needs to Be Built

#### New Models: `backend/app/models/school.py`

```python
class School(Base):
    """
    Extends OutreachPartner for school-specific deployment.
    In school mode, a School IS the primary organizational unit (replaces Branch).
    """
    __tablename__ = "schools"

    id = Column(Integer, primary_key=True, index=True)
    outreach_partner_id = Column(Integer, ForeignKey("outreach_partners.id"), unique=True)

    # School identifiers
    nces_id = Column(String(20), unique=True, index=True)  # National Center for Education Statistics ID
    state_school_id = Column(String(50), index=True)  # State-assigned school ID
    sis_school_id = Column(String(100), index=True)  # ID in the SIS system

    # School details
    school_type = Column(String(50))  # public, private, charter, magnet, virtual
    grade_range_low = Column(String(5))  # "PK", "K", "1"..."12"
    grade_range_high = Column(String(5))
    calendar_type = Column(String(50))  # traditional, year_round, modified

    # Academic year
    academic_year_start = Column(Date)
    academic_year_end = Column(Date)
    current_semester = Column(String(20))  # fall, spring, summer

    # SIS integration
    sis_provider = Column(String(50))  # powerschool, clever, classlink, none
    sis_tenant_id = Column(String(200))
    sis_api_endpoint = Column(String(500))
    sis_last_sync = Column(DateTime(timezone=True))
    sis_sync_enabled = Column(Boolean, default=False)

    # Library-specific
    library_budget = Column(Numeric(12, 2))
    library_space_sqft = Column(Integer)
    has_dedicated_librarian = Column(Boolean, default=True)

    # Relationships
    outreach_partner = relationship("OutreachPartner")
    classrooms = relationship("Classroom", back_populates="school", cascade="all, delete-orphan")
    school_years = relationship("SchoolYear", back_populates="school", cascade="all, delete-orphan")


class SchoolYear(Base):
    """Academic year configuration for a school."""
    __tablename__ = "school_years"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False)

    name = Column(String(50), nullable=False)  # "2025-2026"
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    is_current = Column(Boolean, default=False)

    # Semester/term configuration
    terms = Column(JSONB, default=list)  # [{name: "Fall", start: ..., end: ...}]

    school = relationship("School", back_populates="school_years")


class Classroom(Base):
    """
    A classroom within a school. Students are grouped by class/teacher.
    Extends the Cohort concept for school-specific use.
    """
    __tablename__ = "classrooms"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False)
    school_year_id = Column(Integer, ForeignKey("school_years.id", ondelete="CASCADE"))

    # Classroom identification
    name = Column(String(200), nullable=False)  # "Mrs. Smith's 3rd Grade"
    grade_level = Column(String(10), nullable=False)  # "3", "K", "PK"
    section = Column(String(50))  # "A", "B", "Period 1"
    room_number = Column(String(20))
    subject = Column(String(100))  # For middle/high: "English", "Science"

    # Teacher assignment
    teacher_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), index=True)

    # SIS mapping
    sis_section_id = Column(String(100), index=True)

    # Reading program linkage
    reading_program_id = Column(Integer, ForeignKey("reading_programs.id", ondelete="SET NULL"))

    # Class-level reading goals
    reading_goal_minutes_per_week = Column(Integer)
    reading_goal_books_per_semester = Column(Integer)

    # Status
    is_active = Column(Boolean, default=True)

    # Relationships
    school = relationship("School", back_populates="classrooms")
    teacher = relationship("User", foreign_keys=[teacher_id])
    students = relationship("ClassroomStudent", back_populates="classroom", cascade="all, delete-orphan")
    reading_program = relationship("ReadingProgram")


class ClassroomStudent(Base):
    """
    Student enrollment in a classroom.
    A student can be in multiple classrooms (middle/high school schedules).
    """
    __tablename__ = "classroom_students"

    id = Column(Integer, primary_key=True, index=True)
    classroom_id = Column(Integer, ForeignKey("classrooms.id", ondelete="CASCADE"), nullable=False)
    student_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    # Enrollment metadata
    enrolled_at = Column(DateTime(timezone=True), server_default=func.now())
    withdrawn_at = Column(DateTime(timezone=True))
    is_active = Column(Boolean, default=True)

    # SIS mapping
    sis_enrollment_id = Column(String(100))

    # Relationships
    classroom = relationship("Classroom", back_populates="students")
    student = relationship("User")

    __table_args__ = (
        UniqueConstraint("classroom_id", "student_id", name="uq_classroom_student"),
    )
```

#### New API Routes: `backend/app/api/v1/school.py`

- `GET /api/v1/schools` - List schools (admin)
- `POST /api/v1/schools` - Create school from outreach partner
- `GET /api/v1/schools/{id}` - School details
- `PUT /api/v1/schools/{id}` - Update school
- `GET /api/v1/schools/{id}/classrooms` - List classrooms
- `POST /api/v1/schools/{id}/classrooms` - Create classroom
- `PUT /api/v1/classrooms/{id}` - Update classroom
- `DELETE /api/v1/classrooms/{id}` - Archive classroom
- `GET /api/v1/classrooms/{id}/students` - List students
- `POST /api/v1/classrooms/{id}/students` - Enroll students
- `DELETE /api/v1/classrooms/{id}/students/{student_id}` - Withdraw student
- `GET /api/v1/classrooms/{id}/reading-stats` - Classroom reading statistics
- `GET /api/v1/teachers/{id}/classrooms` - Teacher's classrooms

#### Frontend Pages

| Page | Route | Description |
|------|-------|-------------|
| `SchoolDashboardPage.tsx` | `/staff/school/dashboard` | School library overview with classroom grid |
| `ClassroomManagementPage.tsx` | `/staff/school/classrooms` | CRUD for classrooms |
| `ClassroomDetailPage.tsx` | `/staff/school/classrooms/:id` | Student list, reading stats, bulk checkout history |
| `StudentRosterPage.tsx` | `/staff/school/classrooms/:id/roster` | Student management per classroom |

### 1.3 Implementation Notes

- **School extends OutreachPartner** via 1:1 FK rather than inheritance, keeping the public library outreach system intact
- **Classroom extends the Cohort concept** but with school-specific fields (grade, section, room, teacher FK)
- In "school mode" (feature flag), the Branch selector becomes a School selector
- ClassroomStudent is a join table allowing middle/high school students to be in multiple class sections

---

## Phase 2: SIS Integration (PowerSchool / Clever / ClassLink)

### 2.1 What Exists

- OutreachPartner already tracks school district, student count, teacher count
- The system has import infrastructure (`ImportJob` model in `backend/app/models/import_job.py`)
- Bulk patron operations exist in staff tools
- Card application processing exists

### 2.2 What Needs to Be Built

#### New Models: `backend/app/models/sis_integration.py`

```python
class SISProvider(str, enum.Enum):
    """Supported SIS providers."""
    CLEVER = "clever"
    CLASSLINK = "classlink"
    POWERSCHOOL = "powerschool"
    ONEROSTER = "oneroster"  # Generic OneRoster API
    CSV = "csv"  # Manual CSV import

class SISSyncStatus(str, enum.Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    PARTIAL = "partial"

class SISConnection(Base):
    """Configuration for a SIS provider connection."""
    __tablename__ = "sis_connections"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False)

    provider = Column(SQLEnum(SISProvider), nullable=False)
    display_name = Column(String(200))

    # OAuth / API credentials (encrypted at rest)
    client_id = Column(String(255))
    client_secret_encrypted = Column(Text)  # AES-256 encrypted
    api_endpoint = Column(String(500))
    tenant_id = Column(String(200))
    bearer_token_encrypted = Column(Text)  # For token-based auth

    # Sync configuration
    sync_enabled = Column(Boolean, default=True)
    sync_frequency = Column(String(20), default="daily")  # daily, hourly, manual
    sync_time = Column(String(10), default="02:00")  # Preferred sync time
    auto_create_accounts = Column(Boolean, default=True)
    auto_deactivate_withdrawn = Column(Boolean, default=True)
    sync_teachers = Column(Boolean, default=True)
    sync_students = Column(Boolean, default=True)
    sync_classrooms = Column(Boolean, default=True)

    # Mapping configuration
    role_mapping = Column(JSONB, default=dict)  # {"teacher": "STAFF", "student": "CHILD"}
    grade_mapping = Column(JSONB, default=dict)  # Custom grade code mappings
    default_patron_type = Column(String(20), default="child")

    # Status
    is_active = Column(Boolean, default=True)
    last_sync_at = Column(DateTime(timezone=True))
    last_sync_status = Column(String(20))
    last_error = Column(Text)

    # Relationships
    school = relationship("School")
    sync_logs = relationship("SISSyncLog", back_populates="connection", cascade="all, delete-orphan")


class SISSyncLog(Base):
    """Log of each SIS sync operation."""
    __tablename__ = "sis_sync_logs"

    id = Column(Integer, primary_key=True, index=True)
    connection_id = Column(Integer, ForeignKey("sis_connections.id", ondelete="CASCADE"), nullable=False)

    # Sync details
    sync_type = Column(String(20))  # full, incremental, manual
    status = Column(SQLEnum(SISSyncStatus), nullable=False)
    started_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True))

    # Counters
    students_created = Column(Integer, default=0)
    students_updated = Column(Integer, default=0)
    students_deactivated = Column(Integer, default=0)
    teachers_created = Column(Integer, default=0)
    teachers_updated = Column(Integer, default=0)
    classrooms_created = Column(Integer, default=0)
    classrooms_updated = Column(Integer, default=0)
    enrollments_created = Column(Integer, default=0)
    enrollments_removed = Column(Integer, default=0)
    errors_count = Column(Integer, default=0)

    # Error details
    error_log = Column(JSONB, default=list)  # [{entity: "student", sis_id: "...", error: "..."}]

    # Summary
    summary = Column(Text)

    # Relationships
    connection = relationship("SISConnection", back_populates="sync_logs")


class SISUserMapping(Base):
    """Maps SIS user IDs to LSC user accounts."""
    __tablename__ = "sis_user_mappings"

    id = Column(Integer, primary_key=True, index=True)
    connection_id = Column(Integer, ForeignKey("sis_connections.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    sis_user_id = Column(String(200), nullable=False)  # ID in the SIS
    sis_role = Column(String(50))  # teacher, student, admin
    sis_grade = Column(String(10))  # Grade level from SIS
    sis_data = Column(JSONB, default=dict)  # Full SIS record for reference

    last_synced_at = Column(DateTime(timezone=True))

    __table_args__ = (
        UniqueConstraint("connection_id", "sis_user_id", name="uq_sis_user_mapping"),
        Index("ix_sis_user_mappings_user", "user_id"),
    )
```

#### New Services: `backend/app/services/sis/`

```
backend/app/services/sis/
  __init__.py
  base.py           # Abstract SIS provider interface
  clever.py          # Clever API integration (OAuth2, REST)
  classlink.py       # ClassLink OneRoster integration
  powerschool.py     # PowerSchool API integration
  oneroster.py       # Generic OneRoster 1.1/1.2 support
  csv_import.py      # CSV roster import (fallback)
  sync_engine.py     # Orchestrates sync: diff, create, update, deactivate
  roster_diff.py     # Compares SIS roster to local DB, produces changeset
```

#### SIS Provider Interface (base.py)

```python
class SISProviderBase(ABC):
    """Abstract interface all SIS providers must implement."""

    @abstractmethod
    async def authenticate(self, connection: SISConnection) -> bool: ...

    @abstractmethod
    async def get_students(self, school_sis_id: str) -> list[SISStudent]: ...

    @abstractmethod
    async def get_teachers(self, school_sis_id: str) -> list[SISTeacher]: ...

    @abstractmethod
    async def get_sections(self, school_sis_id: str) -> list[SISSection]: ...

    @abstractmethod
    async def get_enrollments(self, section_sis_id: str) -> list[SISEnrollment]: ...
```

#### API Routes: `backend/app/api/v1/sis.py`

- `GET /api/v1/schools/{id}/sis/connection` - Get SIS connection config
- `POST /api/v1/schools/{id}/sis/connection` - Create/update SIS connection
- `POST /api/v1/schools/{id}/sis/test` - Test SIS connection
- `POST /api/v1/schools/{id}/sis/sync` - Trigger manual sync
- `GET /api/v1/schools/{id}/sis/sync-logs` - Sync history
- `GET /api/v1/schools/{id}/sis/sync-logs/{id}` - Sync log details with errors
- `POST /api/v1/schools/{id}/sis/import-csv` - Upload CSV roster
- `GET /api/v1/schools/{id}/sis/preview` - Preview changes before applying
- `POST /api/v1/schools/{id}/sis/apply` - Apply previewed changes

#### Frontend Pages

| Page | Route | Description |
|------|-------|-------------|
| `SISIntegrationPage.tsx` | `/admin/school/sis` | SIS provider selection, connection config |
| `SISConnectionWizard.tsx` | `/admin/school/sis/setup` | Step-by-step connection wizard |
| `SISSyncDashboard.tsx` | `/admin/school/sis/sync` | Sync status, history, error log |
| `RosterImportPage.tsx` | `/admin/school/sis/import` | CSV upload with preview/diff |
| `SISMappingReview.tsx` | `/admin/school/sis/mappings` | Review user/classroom mappings |

### 2.3 Implementation Notes

- **Clever** is the most common K-12 SSO/rostering platform (used by 65% of US K-12 schools). Implement first.
- **OneRoster 1.1** is the IMS standard; ClassLink and many SIS systems expose OneRoster APIs
- **CSV import** as a fallback for schools without API access
- Sync engine should produce a **preview diff** before applying changes (show what will be created/updated/deactivated)
- **FERPA compliance**: SIS data contains PII. All SIS credentials must be encrypted at rest. Sync logs should not contain student PII.
- Auto-create accounts should generate library cards using a configurable pattern (e.g., school code + student ID)
- Withdrawn students should be **deactivated, not deleted** (preserve checkout history)

---

## Phase 3: Teacher and Parent Roles

### 3.1 What Exists

- `UserRole` enum: `SUPER_ADMIN, ADMIN, DIRECTOR, LEGAL, STAFF, PATRON, CHILD, BOOKMOBILE, HOMEBOND`
- `User.parent_guardian_id` with self-referential FK (parent-child linking)
- `User.parental_consent_*` fields for COPPA
- `User.household_id` for family grouping
- `HouseholdLink` model for link requests
- Frontend already has `TeacherReadingDashboardPage.tsx` and `TeacherReadingListsPage.tsx`

### 3.2 What Needs to Be Built

#### Extend UserRole Enum

Add to `backend/app/models/user.py`:

```python
class UserRole(str, Enum):
    SUPER_ADMIN = "SUPER_ADMIN"
    ADMIN = "ADMIN"
    DIRECTOR = "DIRECTOR"
    LEGAL = "LEGAL"
    STAFF = "STAFF"
    PATRON = "PATRON"
    CHILD = "CHILD"
    BOOKMOBILE = "BOOKMOBILE"
    HOMEBOND = "HOMEBOND"
    # New school-specific roles
    TEACHER = "TEACHER"        # Classroom teacher - can view student reading, manage class checkouts
    SCHOOL_ADMIN = "SCHOOL_ADMIN"  # School principal/admin - can manage all classrooms
    SCHOOL_LIBRARIAN = "SCHOOL_LIBRARIAN"  # School librarian - full library management for school
    PARENT = "PARENT"          # Parent/guardian - can view child's activity, approve reading logs
    STUDENT = "STUDENT"        # Student (alias for CHILD with school context)
```

#### Extend User Model

Add to `User` in `backend/app/models/user.py`:

```python
# School-specific fields (added for school version)
school_id = Column(Integer, ForeignKey("schools.id", ondelete="SET NULL"), nullable=True, index=True)
grade_level = Column(String(10), nullable=True)  # Student's current grade
student_id_number = Column(String(50), nullable=True, index=True)  # School-assigned student ID
teacher_id_number = Column(String(50), nullable=True, index=True)  # School-assigned teacher ID
```

#### Permission Matrix

| Capability | STUDENT | PARENT | TEACHER | SCHOOL_LIBRARIAN | SCHOOL_ADMIN |
|------------|---------|--------|---------|------------------|--------------|
| View own checkouts/holds | Yes | Yes (own + children) | Yes | Yes | Yes |
| View child's reading activity | - | Yes | - | - | - |
| View classroom reading stats | - | - | Own classes | All | All |
| Approve reading logs | - | Own children | Own students | All students | All students |
| Create bulk checkouts | - | - | Own classes | All | All |
| Manage classrooms | - | - | - | Yes | Yes |
| Manage student accounts | - | - | - | Yes | Yes |
| Manage teacher accounts | - | - | - | - | Yes |
| View school-wide reports | - | - | Own classes | Yes | Yes |
| Configure SIS integration | - | - | - | - | Yes |
| Manage feature flags | - | - | - | - | Yes |

#### New Middleware: `backend/app/middleware/school_auth.py`

```python
def require_school_role(*roles):
    """Decorator to require specific school roles."""
    ...

def require_classroom_access(classroom_id_param="classroom_id"):
    """Ensure user is teacher of, or school admin for, the classroom."""
    ...

def require_student_access(student_id_param="student_id"):
    """Ensure user is teacher of student's class, parent, or school admin."""
    ...
```

#### API Routes: `backend/app/api/v1/school_users.py`

- `GET /api/v1/schools/{id}/teachers` - List teachers
- `POST /api/v1/schools/{id}/teachers` - Add teacher (manual or SIS)
- `GET /api/v1/schools/{id}/students` - List all students
- `POST /api/v1/schools/{id}/students` - Add student
- `GET /api/v1/teachers/{id}/students` - Teacher's students across classrooms
- `GET /api/v1/parents/{id}/children` - Parent's linked children (extends existing household)
- `POST /api/v1/parents/{id}/link-child` - Link parent to student (generates consent flow)

#### Frontend Pages

| Page | Route | Description |
|------|-------|-------------|
| `TeacherDashboardPage.tsx` | `/teacher/dashboard` | Overview: my classes, reading stats, alerts |
| `TeacherClassView.tsx` | `/teacher/classrooms/:id` | Single classroom: student list, reading progress |
| `ParentDashboardPage.tsx` | `/parent/dashboard` | Child's checkouts, reading progress, holds |
| `ParentReadingApproval.tsx` | `/parent/reading-approval` | Approve/reject child's reading logs |
| `SchoolAdminUsersPage.tsx` | `/school-admin/users` | Manage teachers, students, parents |

### 3.3 Implementation Notes

- **TEACHER** is a specialized STAFF role scoped to their classrooms
- **PARENT** extends the existing parent_guardian mechanism with UI access
- **STUDENT** is functionally a CHILD with school_id context; can reuse CHILD for backwards compatibility
- The existing `TeacherReadingDashboardPage.tsx` already exists — wire it to the classroom data model
- Parent consent flow (COPPA) is already built — PARENT role enables self-service consent
- Route guards should check `user.school_id` to scope access to a single school

---

## Phase 4: Textbook and Device Tracking

### 4.1 What Exists

- **Equipment** model: full lending system with serial numbers, barcodes, asset tags, maintenance, condition tracking, reservations, agreements, and alerts
- **EquipmentType** enum: LAPTOP, HOTSPOT, PROJECTOR, TABLET, E_READER, CALCULATOR, etc.
- **EquipmentCheckout** with condition tracking at checkout/return
- **Equipment lending agreements** with digital signature
- **CatalogItem** and **ItemCopy** for library materials (books)

### 4.2 What Needs to Be Built

#### Extend EquipmentType Enum

Add to `backend/app/models/equipment.py`:

```python
class EquipmentType(str, enum.Enum):
    # ... existing types ...
    # New school-specific types
    TEXTBOOK = "textbook"
    WORKBOOK = "workbook"
    CLASSROOM_SET = "classroom_set"  # Set of same textbook
    CHROMEBOOK = "chromebook"
    IPAD = "ipad"
    GRAPHING_CALCULATOR = "graphing_calculator"
    LAB_EQUIPMENT = "lab_equipment"
    MUSICAL_INSTRUMENT = "musical_instrument"
    SPORTS_EQUIPMENT = "sports_equipment"
    ART_SUPPLIES = "art_supplies"
```

#### New Model: `backend/app/models/textbook.py`

```python
class Textbook(Base):
    """
    Textbook-specific tracking that extends Equipment.
    Textbooks have adoption cycles, course assignments, and edition tracking.
    """
    __tablename__ = "textbooks"

    id = Column(Integer, primary_key=True, index=True)
    equipment_id = Column(Integer, ForeignKey("equipment.id", ondelete="CASCADE"), unique=True)

    # Academic details
    isbn = Column(String(20), index=True)
    edition = Column(String(50))
    publisher = Column(String(200))
    subject = Column(String(100), index=True)  # "Algebra I", "US History"
    grade_levels = Column(JSONB, default=list)  # ["9", "10"]

    # Adoption tracking
    adoption_year = Column(Integer)  # When adopted by school/district
    adoption_expires = Column(Date)  # When adoption cycle ends
    is_current_adoption = Column(Boolean, default=True)

    # Classroom assignment
    assigned_classroom_id = Column(Integer, ForeignKey("classrooms.id", ondelete="SET NULL"))
    assigned_student_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"))

    # Copy tracking
    copy_number = Column(Integer)  # Copy 1 of 30
    total_copies = Column(Integer)

    # Condition at issue
    condition_issued = Column(String(50))
    condition_current = Column(String(50))

    # Relationships
    equipment = relationship("Equipment")
    assigned_classroom = relationship("Classroom")
    assigned_student = relationship("User")


class DeviceAssignment(Base):
    """
    1:1 device assignment for school-issued devices (Chromebooks, iPads).
    Extends EquipmentCheckout for long-term assignments (semester/year).
    """
    __tablename__ = "device_assignments"

    id = Column(Integer, primary_key=True, index=True)
    equipment_id = Column(Integer, ForeignKey("equipment.id", ondelete="CASCADE"), nullable=False)
    student_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    school_year_id = Column(Integer, ForeignKey("school_years.id", ondelete="SET NULL"))

    # Assignment details
    assigned_at = Column(DateTime(timezone=True), server_default=func.now())
    returned_at = Column(DateTime(timezone=True))
    expected_return_date = Column(Date)  # End of school year

    # Device state
    condition_at_assignment = Column(String(50))
    condition_at_return = Column(String(50))

    # Insurance/agreement
    insurance_opted_in = Column(Boolean, default=False)
    insurance_fee = Column(Numeric(10, 2))
    agreement_signed = Column(Boolean, default=False)
    agreement_signed_by = Column(String(200))  # Parent name for minors
    agreement_signed_at = Column(DateTime(timezone=True))

    # Damage tracking
    damage_reports = Column(JSONB, default=list)
    repair_count = Column(Integer, default=0)
    total_repair_cost = Column(Numeric(10, 2), default=0)

    # Status
    is_active = Column(Boolean, default=True)

    # Relationships
    equipment = relationship("Equipment")
    student = relationship("User")
    school_year = relationship("SchoolYear")

    __table_args__ = (
        Index("ix_device_assignments_active", "equipment_id", unique=True,
              postgresql_where=text("is_active = true")),
    )
```

#### API Routes: `backend/app/api/v1/school_equipment.py`

- `GET /api/v1/schools/{id}/textbooks` - List textbooks with filters (subject, grade, adoption status)
- `POST /api/v1/schools/{id}/textbooks/bulk-import` - Import textbook inventory from CSV
- `POST /api/v1/classrooms/{id}/textbooks/assign` - Assign textbooks to classroom students
- `GET /api/v1/classrooms/{id}/textbooks` - Textbooks assigned to classroom
- `POST /api/v1/schools/{id}/devices/assign` - Assign device to student (long-term)
- `GET /api/v1/schools/{id}/devices` - All device assignments
- `GET /api/v1/schools/{id}/devices/unassigned` - Available devices for assignment
- `POST /api/v1/devices/{id}/return` - Process device return with condition assessment
- `GET /api/v1/students/{id}/assigned-items` - All textbooks and devices assigned to student
- `POST /api/v1/schools/{id}/textbooks/adoption` - Create/update textbook adoption record

#### Frontend Pages

| Page | Route | Description |
|------|-------|-------------|
| `TextbookInventoryPage.tsx` | `/staff/school/textbooks` | Textbook inventory management |
| `TextbookAssignmentPage.tsx` | `/staff/school/textbooks/assign` | Assign to classrooms/students |
| `DeviceAssignmentPage.tsx` | `/staff/school/devices` | 1:1 device assignment dashboard |
| `DeviceCheckoutPage.tsx` | `/staff/school/devices/assign` | Assign/return devices |
| `StudentItemsPage.tsx` | `/staff/school/students/:id/items` | All items assigned to student |
| `TextbookAdoptionPage.tsx` | `/admin/school/textbook-adoption` | Adoption cycle management |

### 4.3 Implementation Notes

- **Textbook extends Equipment** via 1:1 FK — inherits all barcode scanning, condition tracking, and maintenance features
- **DeviceAssignment** is distinct from EquipmentCheckout because school devices are long-term (year-long) assignments, not short-term loans
- The existing Equipment agreement system supports both school device agreements and parental consent forms
- Condition tracking at issue/return enables damage assessment and replacement fee calculation
- Textbook adoption tracking supports the school's budget cycle (typically 5-7 year adoption cycles)
- Bulk import from CSV is essential for initial setup (schools may have hundreds of textbooks)

---

## Phase 5: School-Specific Reporting

### 5.1 What Exists

- `OutreachStatistics` model with partner-level metrics
- `ReadingExport` with `teacher_name` and `school_name` fields
- `ReadingStats` per-user with streaks, XP, approved minutes
- Frontend pages: `TeacherReadingDashboardPage.tsx`, various admin analytics pages
- Existing report infrastructure in staff routes (circulation, makerspace, room, lost/damaged reports)

### 5.2 What Needs to Be Built

#### New Models: `backend/app/models/school_reports.py`

```python
class SchoolReport(Base):
    """Generated school-level report."""
    __tablename__ = "school_reports"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False)

    report_type = Column(String(50), nullable=False)  # SchoolReportType enum values
    title = Column(String(300), nullable=False)

    # Period
    period_start = Column(Date, nullable=False)
    period_end = Column(Date, nullable=False)
    school_year_id = Column(Integer, ForeignKey("school_years.id", ondelete="SET NULL"))

    # Filters applied
    grade_level = Column(String(10))  # null = all grades
    classroom_id = Column(Integer, ForeignKey("classrooms.id", ondelete="SET NULL"))
    teacher_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"))

    # Report data (JSON snapshot for fast retrieval)
    data = Column(JSONB, nullable=False)

    # Export
    format = Column(String(20), default="json")  # json, csv, pdf
    file_url = Column(String(500))

    # Audit
    generated_at = Column(DateTime(timezone=True), server_default=func.now())
    generated_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"))

    # Relationships
    school = relationship("School")
    school_year = relationship("SchoolYear")
    classroom = relationship("Classroom")
    teacher = relationship("User", foreign_keys=[teacher_id])
    generated_by = relationship("User", foreign_keys=[generated_by_id])
```

#### Report Types

```python
class SchoolReportType(str, Enum):
    # Circulation reports
    CIRCULATION_BY_GRADE = "circulation_by_grade"
    CIRCULATION_BY_CLASSROOM = "circulation_by_classroom"
    CIRCULATION_BY_TEACHER = "circulation_by_teacher"
    MOST_POPULAR_TITLES = "most_popular_titles"
    OVERDUE_BY_CLASSROOM = "overdue_by_classroom"

    # Reading reports
    READING_MINUTES_BY_GRADE = "reading_minutes_by_grade"
    READING_MINUTES_BY_CLASSROOM = "reading_minutes_by_classroom"
    READING_GOALS_PROGRESS = "reading_goals_progress"
    READING_LEVEL_DISTRIBUTION = "reading_level_distribution"
    TOP_READERS = "top_readers"

    # Collection reports
    COLLECTION_USAGE = "collection_usage"
    GENRE_DISTRIBUTION = "genre_distribution"
    WEEDING_CANDIDATES = "weeding_candidates"

    # Device/textbook reports
    DEVICE_ASSIGNMENT_STATUS = "device_assignment_status"
    DEVICE_DAMAGE_REPORT = "device_damage_report"
    TEXTBOOK_INVENTORY = "textbook_inventory"
    TEXTBOOK_CONDITION = "textbook_condition"

    # Administrative
    LIBRARY_USAGE_SUMMARY = "library_usage_summary"
    MONTHLY_STATISTICS = "monthly_statistics"
    ANNUAL_REPORT = "annual_report"
    STATE_REPORT = "state_report"  # State-required library statistics
```

#### API Routes: `backend/app/api/v1/school_reports.py`

- `GET /api/v1/schools/{id}/reports` - List available report types
- `POST /api/v1/schools/{id}/reports/generate` - Generate report
- `GET /api/v1/schools/{id}/reports/{report_id}` - Get report data
- `GET /api/v1/schools/{id}/reports/{report_id}/export` - Export as CSV/PDF
- `GET /api/v1/schools/{id}/dashboard-stats` - Real-time dashboard metrics
- `GET /api/v1/classrooms/{id}/reading-report` - Classroom reading summary
- `GET /api/v1/teachers/{id}/class-report` - Teacher's cross-classroom report

#### Frontend Pages

| Page | Route | Description |
|------|-------|-------------|
| `SchoolReportsPage.tsx` | `/staff/school/reports` | Report gallery with type selection |
| `CirculationByGradeReport.tsx` | `/staff/school/reports/circulation-grade` | Bar charts by grade level |
| `ReadingProgressReport.tsx` | `/staff/school/reports/reading-progress` | Reading minutes heatmap by class |
| `DeviceStatusReport.tsx` | `/staff/school/reports/devices` | Device assignment/condition overview |
| `TextbookInventoryReport.tsx` | `/staff/school/reports/textbooks` | Textbook status by adoption/subject |
| `StateReportGenerator.tsx` | `/admin/school/state-report` | Generate state-required statistics |
| `SchoolAnnualReportPage.tsx` | `/admin/school/annual-report` | Annual metrics summary |

### 5.3 Key Report Visualizations

1. **Circulation by Grade**: Stacked bar chart showing checkouts per grade per month
2. **Reading Minutes Heatmap**: Calendar heatmap per classroom showing daily reading totals
3. **Reading Goals Thermometer**: Progress toward class/school reading goals
4. **Overdue Dashboard**: Real-time list of overdue items grouped by teacher/classroom
5. **Collection Age Analysis**: Pie chart showing collection age by Dewey/subject area
6. **Device Health Dashboard**: Status grid showing assigned/available/repair/retired devices
7. **Top Readers Leaderboard**: Gamified display of top readers per grade (respecting privacy settings)

---

## Phase 6: Frontend Simplification for K-12

### 6.1 What Exists

- Feature flag system (`OrganizationFeatures`) that enables/disables features
- `EssentialsModeProvider` for simplified neurodivergent-friendly UI
- `FocusModeLayout` for distraction-free views
- Role-based route guards in `StaffRoutes.tsx`, `AdminRoutes.tsx`
- Separate route files for different feature areas (Board, Indie, Learn, Genealogy)
- The existing Layout component with navigation

### 6.2 What Needs to Be Built

#### New Feature Flag: `school_mode_enabled`

Add to `OrganizationFeaturesBase` in `backend/app/schemas/organization_features.py`:

```python
# School mode
school_mode_enabled: bool = False
school_mode_hide_public_features: bool = True
school_mode_student_age_group: str = "all"  # elementary, middle, high, all
```

#### New Context: `frontend/src/contexts/SchoolModeContext.tsx`

```typescript
interface SchoolModeState {
  isSchoolMode: boolean;
  schoolId: number | null;
  userSchoolRole: 'student' | 'teacher' | 'parent' | 'librarian' | 'admin' | null;
  currentSchoolYear: SchoolYear | null;
  studentAgeGroup: 'elementary' | 'middle' | 'high' | 'all';
}
```

#### Navigation Changes When School Mode is Active

**Remove/Hide from navigation:**
- Genealogy (entire section)
- Cannabis/Seed Library
- Indie Author section
- Book Challenges (banned books)
- Legal resources
- Home Delivery
- Business resources
- Board governance (unless school board)
- Streaming services
- Computer reservations (replace with device assignments)

**Add to navigation:**
- My Classroom (teacher) / My Classes (student)
- Reading Progress
- Textbooks & Devices
- School Reports (librarian/admin)
- Class Reading Challenge

**Rebrand existing features:**
- "Branch" → "School" / "Library"
- "Patron" → "Student" / "Reader"
- "Staff" → "Library Staff" / "Librarian"
- "Checkout" → "Borrow" (for younger students)
- "Hold" → "Reserve"
- "Fines" → hidden for elementary, shown for high school

#### New Layout: `frontend/src/components/SchoolLayout.tsx`

```typescript
// Simplified header for school mode
// - School logo + name
// - Simplified nav (Catalog, My Books, Reading, Help)
// - User avatar with role badge (Student/Teacher/Librarian)
// - No complex mega-menus
// For elementary: larger buttons, simpler language, more icons
// For high school: similar to standard layout but with school-specific nav
```

#### New Route File: `frontend/src/routes/SchoolRoutes.tsx`

```typescript
// School-specific routes that replace public routes when school_mode_enabled
const SchoolRoutes = [
  // Student routes
  { path: "/", element: <SchoolHomePage /> },
  { path: "/catalog", element: <CatalogSearchPage /> },  // Reuse existing
  { path: "/my-books", element: <StudentCheckoutsPage /> },
  { path: "/reading", element: <StudentReadingPage /> },
  { path: "/reading/log", element: <ReadingLogPage /> },  // Reuse existing
  { path: "/my-classes", element: <StudentClassesPage /> },
  { path: "/achievements", element: <AchievementsPage /> },  // Reuse existing

  // Teacher routes
  { path: "/teacher/dashboard", element: <TeacherDashboardPage /> },
  { path: "/teacher/classrooms/:id", element: <TeacherClassView /> },
  { path: "/teacher/reading-approval", element: <ReadingApprovalPage /> },
  { path: "/teacher/bulk-checkout", element: <BulkCheckoutPage /> },  // Reuse existing

  // Parent routes
  { path: "/parent/dashboard", element: <ParentDashboardPage /> },
  { path: "/parent/child/:id", element: <ParentChildView /> },

  // Librarian routes (reuse many staff routes)
  { path: "/librarian/dashboard", element: <SchoolLibrarianDashboard /> },
  { path: "/librarian/circulation", element: <CirculationPage /> },  // Reuse
  { path: "/librarian/classrooms", element: <ClassroomManagementPage /> },
  { path: "/librarian/textbooks", element: <TextbookInventoryPage /> },
  { path: "/librarian/devices", element: <DeviceAssignmentPage /> },
  { path: "/librarian/reports", element: <SchoolReportsPage /> },

  // Admin routes
  { path: "/admin/school", element: <SchoolAdminDashboard /> },
  { path: "/admin/school/sis", element: <SISIntegrationPage /> },
  { path: "/admin/school/users", element: <SchoolAdminUsersPage /> },
  { path: "/admin/school/settings", element: <SchoolSettingsPage /> },
];
```

#### Age-Appropriate UI Adaptations

**Elementary (K-5):**
- Larger touch targets (48px minimum)
- Icon-heavy navigation with text labels
- Simplified language ("Borrow" not "Checkout")
- Reading progress shown as visual progress bars and badges
- Book covers prominently displayed
- No fines display
- Fun achievement animations

**Middle School (6-8):**
- Standard touch targets
- Text + icon navigation
- Standard library language
- Reading challenges with class leaderboard
- Genre-based discovery

**High School (9-12):**
- Closest to standard library interface
- Research tools enabled (databases, citations)
- Advanced search features
- Print/scan services
- College prep resources section

### 6.3 Implementation Notes

- **School mode is a configuration, not a fork** — the same codebase serves both public and school deployments
- Feature flags control which sections are visible; route guards control access
- The existing EssentialsMode provider is a model for how SchoolMode should work
- Reuse as many existing pages as possible — most staff circulation, cataloging, and reporting pages work for school librarians
- New pages are primarily for the **student, teacher, and parent** personas

---

## Migration Strategy

### Database Migrations

All new tables should be created in a single migration batch. No existing tables need structural changes except:

1. **`users` table**: Add `school_id`, `grade_level`, `student_id_number`, `teacher_id_number` columns
2. **`user_role` enum**: Add `TEACHER`, `SCHOOL_ADMIN`, `SCHOOL_LIBRARIAN`, `PARENT`, `STUDENT` values
3. **`equipment_type` enum**: Add `TEXTBOOK`, `CHROMEBOOK`, etc.
4. **`organization_features`**: Add `school_mode_enabled`, `school_mode_hide_public_features`, `school_mode_student_age_group` columns

### New Tables

```
schools
school_years
classrooms
classroom_students
sis_connections
sis_sync_logs
sis_user_mappings
textbooks
device_assignments
school_reports
```

### Feature Flag Rollout

School mode should be gated behind `school_mode_enabled = false` by default. A public library deployment never sees school features. A school deployment enables school mode and optionally hides public library features.

---

## Implementation Priority & Timeline

### Priority 1 (Foundation)
1. **Phase 1: Classroom Organization** — School, SchoolYear, Classroom, ClassroomStudent models + API
2. **Phase 3: Teacher and Parent Roles** — Role enum extension, permission middleware, route guards

### Priority 2 (Core Features)
3. **Phase 6: Frontend Simplification** — SchoolMode context, SchoolLayout, SchoolRoutes
4. **Phase 4: Textbook/Device Tracking** — Textbook and DeviceAssignment models + API

### Priority 3 (Integration & Reporting)
5. **Phase 5: School-Specific Reporting** — Report models, generation service, frontend pages
6. **Phase 2: SIS Integration** — Most complex; requires external API work, OAuth flows, sync engine

### Estimated New Code

| Area | New Models | New API Routes | New Frontend Pages | New Services |
|------|-----------|----------------|-------------------|--------------|
| Classroom Organization | 4 | 13 | 4 | 1 |
| SIS Integration | 3 | 9 | 5 | 7 |
| Teacher/Parent Roles | 0 (extensions) | 7 | 5 | 1 |
| Textbook/Device Tracking | 2 | 10 | 6 | 1 |
| School Reporting | 1 | 7 | 7 | 1 |
| Frontend Simplification | 0 | 0 | 8+ | 0 |
| **Total** | **10** | **46** | **35+** | **11** |

---

## Key Architectural Decisions

1. **Same codebase, not a fork** — School version is a configuration mode, not a separate application. This ensures all improvements benefit both versions.

2. **Extend, don't replace** — School models extend existing models (School extends OutreachPartner via FK, Textbook extends Equipment via FK) rather than replacing them.

3. **Feature flags gate everything** — `school_mode_enabled` controls visibility of school features. Public library features are hidden (not removed) when school mode is active.

4. **Roles are additive** — New roles (TEACHER, PARENT, etc.) are added to the existing UserRole enum. Existing roles continue to work unchanged.

5. **SIS is optional** — Schools can use CSV import or manual entry if they don't have API access to their SIS. The sync engine is a nice-to-have, not a requirement.

6. **FERPA compliance** — Student data visibility is strictly role-scoped. Teachers only see their classroom students. Parents only see their children. Reports aggregate data; student-level data requires authorization.

7. **Backwards compatible** — All changes are additive. No existing API contracts change. Public library deployments are unaffected by the presence of school tables/code.
