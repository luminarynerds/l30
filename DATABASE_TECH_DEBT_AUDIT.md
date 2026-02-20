# LSC Database Tech Debt Audit Report

**Date**: 2026-02-20
**Scope**: Database schema, migrations, and SQLAlchemy models
**Models Analyzed**: 130+ files in `backend/app/models/`
**Database Tables**: 68 existing (out of 749 expected from models)

---

## Executive Summary

The LSC database has significant tech debt across multiple dimensions:

- **1,984 nullable String/Text fields** that are semantically required
- **30+ String columns** that should be database enums
- **12+ models missing `updated_at` timestamps** for change tracking
- **Only 7 models (5%)** using soft delete patterns
- **Multiple naming convention inconsistencies** (snake_case vs camelCase, temporal field naming)
- **Missing unique constraints** on critical fields
- **Inconsistent DateTime handling** across models
- **Missing indexes** on frequently queried columns
- **Schema vs model definition drift** (683 missing tables)

---

## Section 1: Nullable Fields That Should Be Required

### Issue Description
Approximately 1,984 String/Text columns are marked `nullable=True` but are semantically required for business logic. This allows invalid data states and complicates query logic.

### High-Priority Examples

| File | Field | Model | Impact |
|------|-------|-------|--------|
| `workflows.py:106` | `name` | Workflow | Cannot filter workflows without null checks |
| `workflows.py:151,162` | `template_name`, `delay_unit` | WorkflowStep | Status field can be null, causing logic errors |
| `cipa_compliance.py:84-96` | `patron_type`, `ip_address`, `user_agent`, `workstation_id` | InternetPolicyAcceptance | CIPA compliance data incomplete |
| `board/document.py:40-41` | `file_size_bytes`, `mime_type` | BoardDocument | Document metadata missing |
| `support_ticket.py:47,50-52` | `phone`, `guide_title`, `step_number` | SupportTicket | Support workflow incomplete |
| `overdrive.py:87-88,105` | `author`, `publisher`, `cover_url` | OverDriveCheckout | Metadata queries fail |
| `user.py:83-91` | `suspension_reason`, `blocked_at`, `preferred_contact_method` | User | User state management broken |

### Remediation Strategy

**Phase 1 (Critical - 2 weeks)**:
```python
# Current (wrong):
name = Column(String(255), nullable=True)

# Correct:
name = Column(String(255), nullable=False)
```

For existing databases:
1. Add `DEFAULT ''` clause to nullable columns being converted
2. Run data migration to populate empty values with sensible defaults
3. Update column definition to `NOT NULL`
4. Update model to remove `nullable=True`

**Affected Models**: workflows.py, cipa_compliance.py, board/document.py, support_ticket.py, overdrive.py, user.py (and 20+ others)

---

## Section 2: String Columns That Should Be Enums

### Issue Description
Status, type, and category fields stored as VARCHAR are error-prone and lack database-level validation. No referential integrity for valid values.

### Examples

| File | Column | Current | Should Be | Possible Values |
|------|--------|---------|-----------|-----------------|
| `board/meeting.py:21` | `meeting_type` | String(30) | SQLEnum | REGULAR, SPECIAL, EMERGENCY, CLOSED |
| `board/document.py:34` | `document_type` | String(30) | SQLEnum | AGENDA, MINUTES, REPORT, MOTION |
| `board/minutes.py:22` | `status` | String(30) | SQLEnum | DRAFT, APPROVED, PUBLISHED |
| `board/attendance.py:31` | `rsvp_status` | String(50) | SQLEnum | ACCEPTED, DECLINED, TENTATIVE, NO_RESPONSE |
| `board/motion.py:56-57` | `motion_type`, `status` | String(30) | SQLEnum | MAIN_MOTION, AMENDMENT, SUBSTITUTE |
| `ai_agents.py` | `personality` | String(50) | SQLEnum | FRIENDLY, FORMAL, TECHNICAL, CASUAL |
| `ai_tools.py` | `model` | String(100) | SQLEnum | LLAMA3_2_3B, CLAUDE_3_HAIKU, etc. |
| `cannabis_strain.py` | `difficulty_level` | String(100) | SQLEnum | BEGINNER, INTERMEDIATE, ADVANCED |
| `book_club.py:62` | `meeting_frequency` | String(100) | SQLEnum | WEEKLY, BIWEEKLY, MONTHLY, QUARTERLY |
| `book_drop.py` | `severity` | String(20) | SQLEnum | LOW, NORMAL, HIGH, CRITICAL |
| `bibframe.py` | `language`, `condition`, `contributor_type` | String | SQLEnum | Multiple valid values per field |

### Remediation Strategy

**Migration Path**:
```python
# Step 1: Create enum in database
from sqlalchemy import Enum as SQLEnum

class MeetingType(str, Enum):
    REGULAR = "regular"
    SPECIAL = "special"
    EMERGENCY = "emergency"
    CLOSED = "closed"

# Step 2: Update model
meeting_type = Column(SQLEnum(MeetingType), nullable=False, default=MeetingType.REGULAR)

# Step 3: Create and run migration
# ALTER TABLE board_meetings ADD COLUMN meeting_type_new TEXT;
# UPDATE board_meetings SET meeting_type_new = COALESCE(meeting_type, 'regular');
# ALTER TABLE board_meetings DROP COLUMN meeting_type;
# ALTER TABLE board_meetings RENAME COLUMN meeting_type_new TO meeting_type;
# CREATE TYPE meeting_type_enum AS ENUM ('regular', 'special', 'emergency', 'closed');
# ALTER TABLE board_meetings ALTER COLUMN meeting_type TYPE meeting_type_enum;
```

**Priority List** (30+ fields to convert):
1. **Critical** (5 fields): meeting_type, document_type, motion_type, notification_status, request_type
2. **High** (12 fields): rsvp_status, attendance_status, hold_status, fine_status, payment_status
3. **Medium** (13+ fields): personality, model, difficulty_level, meeting_frequency, severity

---

## Section 3: Missing or Inconsistent Timestamps

### Issue Description
Inconsistent timestamp implementation prevents proper audit trails and change tracking.

### 3A: Models Missing `updated_at`

| File | Model | Missing Field | Impact |
|------|-------|----------------|--------|
| `workflows.py:185-236` | WorkflowExecution | `updated_at` | Cannot track execution changes |
| `board/motion.py:44-126` | BoardMotion | `updated_at` | No amendment tracking |
| `board/motion.py:128-197` | BoardResolution | `updated_at` | No resolution history |
| `circulation.py:98-120` | Hold | `updated_at` | Hold status changes untracked |
| `notification.py:273-313` | NotificationQueue | `created_at` | Message origin time unknown |
| `notification.py:316-339` | NotificationHistory | `created_at` | Delivery timeline missing |
| `notification.py:352-386` | TrainingAnnouncement | `created_at`, `updated_at` | Training history missing |
| `board/document.py` | BoardDocumentVersion | `updated_at` | Version change timing untracked |

### 3B: Inconsistent Timestamp Patterns

```python
# Pattern 1: Server-side default (preferred)
created_at = Column(DateTime, server_default=func.now())

# Pattern 2: Python lambda (problematic)
created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

# Pattern 3: Missing `server_default` (problematic)
created_at = Column(DateTime, nullable=False)

# Files with inconsistency:
# - support_ticket.py:64 uses lambda instead of server_default
# - notification.py mixes server_default with manual setting
# - circulation.py uses commented-out timestamps
```

### Remediation Strategy

**Standard Pattern**:
```python
from sqlalchemy import DateTime, func
from datetime import datetime, timezone

# For all models:
created_at = Column(
    DateTime,
    nullable=False,
    server_default=func.now()
)
updated_at = Column(
    DateTime,
    nullable=False,
    server_default=func.now(),
    onupdate=func.now()
)
```

**Implementation Steps**:
1. Create mixin for consistent timestamp handling
2. Apply to all models missing timestamps
3. Create migrations for existing tables
4. Add database constraints: `DEFAULT CURRENT_TIMESTAMP`

---

## Section 4: Soft Delete Implementation Gaps

### Issue Description
Only 7 models (5%) implement soft deletes (`deleted_at` or `is_deleted`). This prevents proper historical auditing and compliance.

### Models WITH Soft Delete (Good Pattern)

1. `user.py` - `deleted_at` field
2. `cannabis_strain.py` - `deleted_at` field
3. `indie_author.py` - `deleted_at` field
4. `patron_boundaries.py` - `deleted_at` field
5. `patron_communication.py` - `deleted_at` field
6. `staff_safety.py` - `deleted_at` field
7. `version_history.py` - `deleted_at` field

### Models MISSING Soft Delete (Critical)

**Audit-Critical**:
- `workflows.py` - Workflow, WorkflowStep, WorkflowExecution
- `notification.py` - Notification, PatronNotification, NotificationQueue, NotificationHistory
- `board/` (all) - BoardMeeting, BoardDocument, BoardMotion, BoardMinutes, BoardResolution
- `circulation.py` - Checkout, Hold
- `fine.py` - Fine, FinePaymentHistory
- `program.py` - Program
- `event.py` - Event
- `law_enforcement_request.py` - LawEnforcementRequest (CRITICAL for legal compliance)
- `public_records_request.py` - PublicRecordsRequest (CRITICAL for legal compliance)

### Remediation Strategy

```python
# Standard pattern to adopt
class AuditedModel(Base):
    __abstract__ = True

    id = Column(Integer, primary_key=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    deleted_at = Column(DateTime, nullable=True)  # NULL = not deleted

    @property
    def is_deleted(self):
        return self.deleted_at is not None

    def soft_delete(self):
        self.deleted_at = datetime.now(timezone.utc)

    def restore(self):
        self.deleted_at = None

# In queries:
# SELECT * FROM workflows WHERE deleted_at IS NULL  # Active only
# SELECT * FROM workflows  # All including deleted
```

**Priority**:
1. **Critical** (legal/compliance): law_enforcement_request, public_records_request
2. **High** (audit trail): workflows, notification, circulation, board models
3. **Medium** (operational): program, event, fine

---

## Section 5: Naming Convention Inconsistencies

### Issue Description
Inconsistent field naming makes code harder to maintain and creates query errors.

### Specific Issues

**5A: Temporal Field Naming**

```python
# Inconsistent patterns found:
board/meeting.py:26-27
- start_time (missing "at" suffix)
- end_time (missing "at" suffix)
- scheduled_date (inconsistent naming)
SHOULD BE: started_at, ended_at, scheduled_date OR all use "at"

board/minutes.py:27-28
- meeting_called_to_order_at (verbose, "at" in middle)
- meeting_adjourned_at (verbose, "at" in middle)
SHOULD BE: called_to_order_at, adjourned_at

board/attendance.py:32,37
- rsvp_at (uses "at")
- checked_in_at (uses "at")
- last_activity (no "at")
SHOULD BE: rsvp_at, checked_in_at, last_activity_at
```

**5B: Field Structure Mixing**

```python
user.py:111-112
- phone (denormalized)
- address (denormalized)
- address_line1, city, state, zip (normalized structure)
INCONSISTENCY: Mix of denormalized and normalized fields

REMEDIATION: Either full normalization to address table
or keep all address fields together with consistent naming
```

**5C: Status Field Naming**

```python
Multiple models use different status field names:
- status (most common)
- state (workflows.py)
- request_status (law_enforcement_request.py)
- approval_status (pto.py)
- circulation_status (bibframe.py)
RECOMMENDATION: Standardize to status where applicable
```

### Remediation Strategy

**Standard Naming Conventions**:

| Pattern | Example | Usage |
|---------|---------|-------|
| Timestamp (event happened) | `created_at`, `updated_at`, `deleted_at` | All timestamps |
| Time point | `started_at`, `ended_at`, `scheduled_at` | Event timing |
| Status/State | `status`, not `state` | Object state |
| Type/Category | `type`, `category`, `kind` | Classification |
| Count | `count`, `total`, `amount` | Numeric aggregates |
| ID reference | `{entity}_id`, not `{entity}_guid` | Foreign keys |
| Boolean flags | `is_active`, `has_attachment`, `can_delete` | True/false fields |
| Soft delete | `deleted_at` (not `is_deleted`) | Deletion tracking |

---

## Section 6: Missing Unique Constraints

### Issue Description
Many models lack proper unique constraints that prevent duplicate records and ensure data integrity.

### Examples

| File | Model | Missing Constraint | Current State | Impact |
|------|-------|-------------------|----------------|--------|
| `board/minutes.py` | BoardMinutes | Unique index defined | Via SQL comment, not SQLAlchemy | Hard to maintain |
| `circulation.py` | Checkout | Partial unique index | Via SQL comment | Unclear constraints |
| `support_ticket.py` | SupportTicket | Unique index | `unique=True` set | Good, but index not defined |
| `overdrive.py` | OverDriveCheckout | Compound unique | Only on `overdrive_checkout_id` | Missing `(user_id, overdrive_checkout_id)` |
| `law_enforcement_request.py` | LawEnforcementRequest | Missing entirely | No constraint on `request_id` | Duplicates possible |
| `notification.py` | PatronNotification | Good pattern | `UniqueConstraint` defined | Good example to follow |
| `notification.py` | NotificationPreferences | Good pattern | Unique index on `user_id` | Good example to follow |

### Proper Pattern

```python
from sqlalchemy import UniqueConstraint, Index

class OverDriveCheckout(Base):
    __tablename__ = 'overdrive_checkouts'

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=False)
    overdrive_checkout_id = Column(String(255), nullable=False)

    # Good: Compound unique constraint
    __table_args__ = (
        UniqueConstraint('user_id', 'overdrive_checkout_id',
                        name='uq_overdrive_user_checkout'),
    )

class PatronNotification(Base):
    __tablename__ = 'patron_notifications'

    # Good: Explicit unique constraint
    __table_args__ = (
        UniqueConstraint('source_event_id', 'patron_id',
                        name='uq_notification_source_patron'),
        Index('idx_patron_created', 'patron_id', 'created_at'),
    )
```

**Models Needing Constraints**:
- board/minutes.py - Add `UniqueConstraint('meeting_id')`
- circulation.py - Add compound constraint on (patron_id, item_id, checkout_date)
- overdrive.py - Add compound constraint on (user_id, overdrive_checkout_id)
- law_enforcement_request.py - Add `UniqueConstraint('request_id')`

---

## Section 7: Missing Indexes on Frequently Queried Columns

### Issue Description
Queries on unindexed columns cause full table scans, impacting performance.

### Identified Gaps

| File | Model | Unindexed Column | Query Pattern | Impact |
|------|-------|-----------------|----------------|--------|
| `workflows.py` | WorkflowExecution | `workflow_id` | Join on workflow | 10-100x slower |
| `workflows.py` | WorkflowExecution | `status` | Filter by status | Full table scan |
| `workflows.py` | WorkflowExecution | `triggered_at` | Range query | Slow reports |
| `notification.py` | NotificationQueue | `status` | Filter pending | Unprocessed queue scans |
| `notification.py` | NotificationQueue | `scheduled_for` | Find ready messages | Message dispatch slow |
| `circulation.py` | Checkout | `due_date` | Overdue detection | Slow reports |
| `circulation.py` | Hold | `position` | Queue lookup | Slow hold queries |
| `board/` | All meeting data | `meeting_date` | Historical queries | Board history slow |

### Remediation Pattern

```python
from sqlalchemy import Index

class WorkflowExecution(Base):
    __tablename__ = 'workflow_executions'

    id = Column(Integer, primary_key=True)
    workflow_id = Column(Integer, ForeignKey('workflows.id'))
    status = Column(String(50))
    triggered_at = Column(DateTime)

    # Add indexes:
    __table_args__ = (
        Index('idx_execution_workflow_status', 'workflow_id', 'status'),
        Index('idx_execution_triggered', 'triggered_at'),
        Index('idx_execution_status_created', 'status', 'created_at'),
    )
```

**Priority Indexes**:
1. Foreign key columns (automatic in some cases)
2. Filter columns (WHERE clauses)
3. Join columns (ON predicates)
4. Sort columns (ORDER BY)
5. Range query columns (BETWEEN, >, <)

---

## Section 8: Foreign Key Constraints

### Issue Description
Missing NOT NULL constraints on foreign key columns allow orphaned records and query anomalies.

### Examples

| File | Model | FK Column | Current | Should Be |
|------|-------|-----------|---------|-----------|
| `board/motion.py:70` | BoardMotion | `moved_by_id` | `nullable=True` | `nullable=False` |
| `board/motion.py:155` | BoardResolution | `proposed_by_id` | `nullable=True` | `nullable=False` |
| `workflows.py:94-96` | Workflow | `created_by_id` | `nullable=True` | `nullable=False` |
| `notification.py` | Notification | `user_id` | `nullable=True` | `nullable=False` |
| `circulation.py` | Checkout | `patron_id` | Check current | Should be enforced |

### Remediation

```python
# Current (wrong):
moved_by_id = Column(Integer, ForeignKey('users.id'), nullable=True)

# Correct:
moved_by_id = Column(Integer, ForeignKey('users.id'), nullable=False)

# For referential integrity:
__table_args__ = (
    ForeignKeyConstraint(['moved_by_id'], ['users.id'],
                        ondelete='RESTRICT'),  # Prevent deletion of referenced user
)
```

---

## Section 9: Schema vs Model Definition Drift

### Issue Description
Critical mismatch: 683 missing tables (749 expected - 68 existing).

### Gap Summary

- **Expected tables from models**: 749
- **Actual database tables**: 68
- **Missing tables**: 681 (91% gap)

### By Priority

**P0 - User-Facing Features** (50 tables):
- Reading programs (8 tables) - Summer reading, challenges blocked
- Events & registration (4 tables)
- Announcements (1 table)
- Book clubs (3 tables)
- Gutenberg, OverDrive, streaming, indie author (12 tables)
- Favorites (1 table)

**P1 - Staff Operations** (100+ tables):
- Acquisitions & purchasing (5 tables)
- Cataloging workflow (3 tables)
- Circulation management (3 tables)
- Staff tools: inventory, equipment, volunteer (15+ tables)
- Notifications & communication (8 tables)

**P2 - Infrastructure** (500+ tables):
- Compliance tracking (50+ tables)
- System monitoring (20+ tables)
- AI agents & embeddings (15+ tables)
- Security integration (20+ tables)
- Advanced features (400+ tables)

### Remediation Strategy

See `/home/user/lsc/docs/schema-audit-report.md` for detailed P0/P1/P2 breakdown with implementation recommendations.

---

## Section 10: Inconsistent Data Types

### Issue Description
Type mismatches create data integrity issues and query complications.

### Examples

| File | Field | Current Type | Correct Type | Issue |
|------|-------|-------------|--------------|-------|
| `board/minutes.py:37` | `quorum_count` | String(50) | Integer | Cannot do arithmetic |
| `board/minutes.py:47` | `recording_duration_minutes` | String(50) | Integer | Duration calculations fail |
| `board/meeting.py` | Date fields | String | DateTime | Sorting/filtering broken |
| `support_ticket.py:42` | `ticket_number` | String(50) | Could be Integer | Sort order wrong |
| `notification.py` | Phone fields | String(20) | Could be validated | No format checking |

---

## Section 11: Missing Database Constraints

### Issue Description
Absence of CHECK and DEFAULT constraints allows invalid data.

### Missing Constraints

```sql
-- Should exist but don't:
ALTER TABLE workflows
  ADD CONSTRAINT chk_delay_unit
  CHECK (delay_unit IN ('seconds', 'minutes', 'hours', 'days'));

ALTER TABLE fines
  ADD CONSTRAINT chk_amount_positive
  CHECK (amount > 0);

ALTER TABLE board_attendance
  ADD CONSTRAINT chk_rsvp_valid
  CHECK (rsvp_status IN ('accepted', 'declined', 'tentative', 'no_response'));

-- Missing DEFAULTs:
ALTER TABLE workflows
  ALTER COLUMN status SET DEFAULT 'draft';

ALTER TABLE notifications
  ALTER COLUMN retries SET DEFAULT 0;
```

---

## Remediation Roadmap

### Phase 1: Foundation (Weeks 1-2)
- [ ] Add `updated_at` timestamps to 12+ models
- [ ] Standardize timestamp patterns (use `server_default=func.now()`)
- [ ] Add soft delete to audit-critical models (workflows, board, law_enforcement, public_records)
- [ ] Convert top 10 String status fields to SQLEnum

### Phase 2: Data Quality (Weeks 3-4)
- [ ] Add NOT NULL constraints to 1,984 nullable String fields
- [ ] Add UniqueConstraint to models lacking them
- [ ] Fix nullable FK columns
- [ ] Add missing indexes to frequently queried columns

### Phase 3: Consistency (Weeks 5-6)
- [ ] Standardize naming conventions across all models
- [ ] Unify DateTime handling patterns
- [ ] Add database-level CHECK constraints
- [ ] Document patterns in style guide

### Phase 4: Cleanup (Weeks 7-8)
- [ ] Remove orphaned fields (e.g., legacy `item_id` in circulation.py)
- [ ] Review and consolidate duplicate models
- [ ] Implement data type corrections
- [ ] Add comprehensive tests

---

## Deployment Checklist

### Before Migration
- [ ] Backup production database
- [ ] Test migrations on staging
- [ ] Create rollback plans
- [ ] Document field mappings
- [ ] Coordinate with application team

### During Migration
- [ ] Run migrations in maintenance window
- [ ] Monitor for performance degradation
- [ ] Verify data integrity
- [ ] Test all affected queries

### After Migration
- [ ] Run comprehensive test suite
- [ ] Monitor application logs
- [ ] Validate data consistency
- [ ] Document lessons learned

---

## Tools & Scripts

### Schema Analysis Script
```python
# Run: python backend/schema_check.py
# Located at: backend/schema_check.py
# Provides: Current table structure and missing columns
```

### Migration Verification
```bash
# Verify pending migrations:
./scripts/migrations/verify-migrations.sh

# Backup before migration:
./scripts/migrations/backup-migration.sh
```

---

## Conclusion

The LSC database has accumulated significant tech debt across:
- Data type consistency (1,984+ nullable fields)
- Enum conversion (30+ String status fields)
- Audit trails (12+ models missing timestamps)
- Soft delete patterns (only 5% adoption)
- Naming standards (multiple inconsistent patterns)
- Constraint enforcement (missing unique/FK constraints)

**Critical Path**: Focus on Phases 1-2 to reduce data integrity issues and improve query performance. Phases 3-4 can follow as resources allow.

**Estimated Effort**: 40-60 engineer-hours across 8 weeks (4-6 hours/week)

**Risk Level**: Medium (schema changes) - requires careful testing and rollback plans

---

## References

- Schema Gap Analysis: `/home/user/lsc/docs/schema-audit-report.md`
- Migration Documentation: `/home/user/lsc/docs/migrations/`
- Model Files: `/home/user/lsc/backend/app/models/`
- Migration Files: `/home/user/lsc/backend/migrations/`
