# Database and Streaming Resource Access Audit

**Audit Date**: February 1, 2026
**Auditor**: Automated Security Audit
**Scope**: Database access, streaming services, authentication, remote access, subscriptions, usage statistics

---

## Executive Summary

This audit examines database and streaming resource access controls in the LSC Library system. Key findings indicate **robust internal access controls** but **significant gaps in proxy-based remote access infrastructure**.

| Area | Status | Risk Level |
|------|--------|------------|
| Proxy/Authentication URLs | **MISSING** | HIGH |
| EZproxy/OpenAthens Integration | **NOT IMPLEMENTED** | HIGH |
| Remote Access (Staff VPN) | Documented | MEDIUM |
| Database Subscription Management | **MISSING** | MEDIUM |
| Usage Statistics Collection | **IMPLEMENTED** | LOW |
| Patron Type Access Restrictions | **IMPLEMENTED** | LOW |

---

## 1. Proxy/Authentication URLs Configuration

### Finding: NO PROXY CONFIGURATION EXISTS

**Status**: NOT CONFIGURED
**Risk Level**: HIGH

The codebase does not implement any proxy URL rewriting or authentication proxy system for licensed database access.

#### What's Missing:
- No EZproxy URL prefix configuration (e.g., `https://proxy.library.org/login?url=`)
- No authentication proxy middleware
- No database vendor URL patterns
- No IP-based access detection
- No proxy configuration in `backend/app/core/config.py`

#### Current Digital Resource Access:
The system uses **direct API integrations** instead of proxied access:
- OverDrive: Direct OAuth API integration (`backend/app/models/overdrive.py`)
- Hoopla/Kanopy: Direct API with library credentials (`backend/app/models/streaming.py`)

#### Recommendation:
For licensed databases requiring proxy access (EBSCO, ProQuest, JSTOR, etc.), implement:
1. EZproxy or OpenAthens configuration
2. Proxy URL rewriting service
3. Database access logging for COUNTER statistics

---

## 2. EZproxy/OpenAthens Integration

### Finding: NO INTEGRATION IMPLEMENTED

**Status**: NOT IMPLEMENTED
**Risk Level**: HIGH

No evidence of EZproxy or OpenAthens integration in the codebase.

#### Search Results:
```
Pattern: "ezproxy|openathens|proxy.*url|remote.*access"
Files Found:
- docs/PRE_LAUNCH_FAQ_CHECKLIST.md (documentation only)
- training/DELIVERY_SUMMARY.md (documentation only)
- training/STAFF_QUICK_START.md (documentation only)
- training/SYSTEM_ACCESS.md (VPN documentation only)
```

#### Impact:
- Patrons cannot access licensed databases from off-site locations
- No seamless authentication for vendor resources
- No usage tracking for licensed content

#### Recommendation:
Implement one of the following:
1. **EZproxy Configuration**:
   - Add EZproxy server configuration
   - Create database stanza files
   - Implement URL rewriting for licensed resources

2. **OpenAthens Integration**:
   - SAML/SSO configuration
   - Attribute release to vendors
   - Access management rules

---

## 3. Remote Access for Off-Site Patrons

### Finding: VPN FOR STAFF ONLY

**Status**: PARTIAL IMPLEMENTATION
**Risk Level**: MEDIUM

#### Staff Remote Access:
Remote access is documented for **staff only** via VPN in `training/SYSTEM_ACCESS.md`:

```markdown
## Remote Access (VPN)

### Request VPN Access
If you need to work from home:
1. Request from: IT Support or your supervisor
2. What to provide:
   - Your name and staff ID
   - Reason for remote access
```

#### Patron Remote Access:
**NO patron remote access mechanism exists** for:
- Licensed databases
- Subscription resources
- Authenticated e-resources

#### Current Patron Access Methods:
| Resource Type | Remote Access | Authentication |
|--------------|---------------|----------------|
| OverDrive | YES | Barcode + PIN via API |
| Hoopla | YES | Library Card via API |
| Kanopy | YES | Library Card via API |
| Licensed Databases | **NO** | N/A |
| External Resources | YES (public URLs) | System login |

#### Recommendation:
1. Implement EZproxy for database access
2. Add patron authentication flow for proxied resources
3. Create "Access From Home" patron-facing documentation

---

## 4. Expired Database Subscriptions

### Finding: NO SUBSCRIPTION MANAGEMENT MODEL

**Status**: NOT IMPLEMENTED
**Risk Level**: MEDIUM

The codebase lacks a formal database subscription management system.

#### Missing Components:
- No `DatabaseSubscription` model
- No subscription expiration dates
- No renewal tracking
- No automated expiration warnings
- No vendor contract management

#### Related Models Found:
- `StreamingServiceConfig.is_active` - Boolean toggle, no date-based expiration
- `StreamingCatalogItem.available_until` - Per-item availability, not subscription-level
- `CollectionStatistics.electronic_databases` - Count only, no detail

#### Impact:
- Expired subscriptions may remain listed and accessible (or broken links)
- No proactive renewal notifications
- Manual tracking required

#### Recommendation:
Create a `DatabaseSubscription` model with:
```python
class DatabaseSubscription(Base):
    __tablename__ = "database_subscriptions"

    id = Column(Integer, primary_key=True)
    name = Column(String(200), nullable=False)
    vendor = Column(String(100))
    access_url = Column(String(500))
    proxy_url = Column(String(500))  # EZproxy URL
    subscription_start = Column(Date)
    subscription_end = Column(Date)  # CRITICAL
    renewal_reminder_days = Column(Integer, default=60)
    is_active = Column(Boolean, default=True)
    access_notes = Column(Text)
    cost = Column(Numeric(12, 2))
    contact_email = Column(String(255))
```

---

## 5. Usage Statistics Collection

### Finding: COMPREHENSIVE IMPLEMENTATION

**Status**: FULLY IMPLEMENTED
**Risk Level**: LOW

The system has robust usage statistics collection for IMLS/PLA reporting.

#### Statistics Models (`backend/app/models/usage_statistics.py`):

| Model | Purpose | Key Metrics |
|-------|---------|-------------|
| `CirculationStatistics` | Checkouts/holds by period | Total checkouts, renewals, ILL |
| `CollectionStatistics` | Holdings snapshots | Items by format, e-resources |
| `PatronStatistics` | Registration/activity | Active borrowers, demographics |
| `ProgramStatistics` | Events/attendance | Programs by age group |
| `ComputerUsageStatistics` | Public computers | Sessions, WiFi, printing |
| `ReferenceQuestion` | Individual questions | Type, method, duration |
| `ReferenceStatistics` | Aggregated reference | Questions by type/method |
| `VisitCount` | Door counts | Daily counts by branch |
| `VisitStatistics` | Aggregated visits | Peak times, per capita |
| `PeerComparisonLibrary` | Benchmarking | Peer library data |
| `StatisticalReport` | Generated reports | IMLS Survey, custom reports |
| `UsageStatisticsSettings` | Configuration | Auto-generation, fiscal year |

#### Statistics Service (`backend/app/services/usage_statistics_service.py`):
- Daily/weekly/monthly/yearly aggregation
- Trend analysis (MoM, YoY)
- IMLS Public Libraries Survey formatting
- Peer comparison with percentile ranking

#### API Endpoints (`backend/app/api/v1/usage_statistics.py`):
- Dashboard aggregation
- Export functionality (CSV, Excel, PDF)
- Rate limiting (10/hour for exports)

#### Streaming Usage Tracking:
- `StreamingUsageStats` - Hoopla/Kanopy usage
- `OverDriveCirculationStat` - OverDrive usage by day
- Checkouts by format breakdown

#### Gap Identified:
- **No proxy/remote access logging** (cannot track database usage)
- **No COUNTER-compliant statistics** for licensed databases

---

## 6. Access Restrictions by Patron Type

### Finding: WELL-IMPLEMENTED

**Status**: FULLY IMPLEMENTED
**Risk Level**: LOW

Multiple layers of access control exist based on user roles and patron types.

#### Role-Based Access (`backend/app/models/user.py`):

```python
class UserRole(str, Enum):
    SUPER_ADMIN = "super_admin"
    ADMIN = "admin"
    DIRECTOR = "director"
    LEGAL = "legal"
    STAFF = "staff"
    PATRON = "patron"
    CHILD = "child"
    BOOKMOBILE = "bookmobile"
    HOMEBOUND = "homebound"
```

#### Role Settings (`backend/app/models/permission.py:47-86`):

| Setting | Description |
|---------|-------------|
| `max_checkouts` | Checkout limit per role |
| `max_holds` | Hold limit per role |
| `max_renewals` | Renewal limit per role |
| `checkout_duration_days` | Loan period per role |
| `can_use_digital_resources` | Digital access flag |
| `can_access_adult_content` | Adult content flag |
| `can_book_meeting_rooms` | Room booking flag |
| `can_use_3d_printer` | Makerspace access |
| `requires_guardian` | Minor supervision |

#### Access Level Implementation (`backend/app/api/v1/learning.py:34-42`):

```python
def can_access_course(user: User, course: Course) -> bool:
    """Check if user has permission to access a course based on role and access_level."""
    if course.access_level == "patron":
        return True
    if course.access_level == "staff" and user.role in [UserRole.STAFF, UserRole.ADMIN]:
        return True
    if course.access_level == "admin" and user.role == UserRole.ADMIN:
        return True
    return False
```

#### Streaming Limits by Role (`backend/app/models/streaming.py:275-292`):

```python
class DefaultPatronStreamingLimit(Base):
    """Default monthly streaming limits by user role."""
    service_config_id = Column(Integer, ...)
    user_role = Column(String(50))  # "PATRON", "STAFF", "CHILD"
    monthly_limit = Column(Integer, default=5)
```

#### Age-Based Restrictions:
- `COPPA_AGE_THRESHOLD = 13` in user model
- `can_access_adult_content` setting per role
- `requires_guardian` flag for minors
- `parent_guardian_id` linking for consent

---

## Summary of Findings

### Critical Gaps Requiring Immediate Action:

1. **No EZproxy/OpenAthens** - Patrons cannot access licensed databases remotely
2. **No database subscription management** - Risk of expired subscriptions remaining visible
3. **No proxy authentication URLs** - Off-site access broken for vendor resources

### Well-Implemented Areas:

1. **Usage statistics** - Comprehensive IMLS/PLA-compliant tracking
2. **Role-based access** - Granular permissions per user role
3. **Digital resource limits** - Per-patron streaming quotas
4. **Age-based restrictions** - COPPA compliance implemented

---

## Recommended Actions

### Priority 1 (Immediate):
1. Implement EZproxy or OpenAthens for licensed database access
2. Create `DatabaseSubscription` model with expiration tracking
3. Add database access logging for COUNTER statistics

### Priority 2 (Short-term):
1. Create patron-facing "Access From Home" documentation
2. Add subscription renewal notification scheduler
3. Implement database availability status checks

### Priority 3 (Medium-term):
1. Add COUNTER-compliant usage reporting for databases
2. Create database A-Z list with proxy URLs
3. Implement federated search across licensed databases

---

## Files Reviewed

| File | Purpose |
|------|---------|
| `backend/app/core/config.py` | System configuration |
| `backend/app/models/streaming.py` | Streaming service models |
| `backend/app/models/overdrive.py` | OverDrive integration |
| `backend/app/models/learning.py` | External resources |
| `backend/app/models/usage_statistics.py` | Statistics models |
| `backend/app/models/permission.py` | Role settings |
| `backend/app/models/user.py` | User roles |
| `backend/app/api/v1/learning.py` | Access control logic |
| `backend/app/api/v1/usage_statistics.py` | Statistics API |
| `training/SYSTEM_ACCESS.md` | Remote access docs |

---

---

## Remediation Status

The following issues identified in this audit have been addressed:

### Completed Remediations

| Issue | Resolution | Files Added/Modified |
|-------|------------|---------------------|
| No EZproxy Configuration | Added `ProxyConfiguration` model with EZproxy/OpenAthens/Shibboleth support | `backend/app/models/database_subscription.py` |
| No Database Subscription Model | Created comprehensive `DatabaseSubscription` model with expiration tracking | `backend/app/models/database_subscription.py` |
| No Subscription Management API | Added full CRUD API for subscriptions, vendors, and proxy configs | `backend/app/api/v1/database_subscriptions.py` |
| No Renewal Notifications | Added scheduled job for 60/30/7-day renewal reminders | `backend/app/services/scheduler_service.py` |
| No Usage Statistics for Databases | Added COUNTER-compliant `DatabaseUsageStats` model | `backend/app/models/database_subscription.py` |
| No Remote Access Documentation | Created patron-facing guide for accessing resources from home | `training/PATRON_REMOTE_ACCESS_GUIDE.md` |

### New Features Added

1. **Proxy Configuration System**
   - Support for EZproxy, OpenAthens, Shibboleth, and direct access
   - On-site IP range detection
   - Automatic proxy URL generation

2. **Database Subscription Management**
   - Full subscription lifecycle tracking
   - Vendor contact management
   - Cost and contract tracking
   - A-Z public database list with patron type filtering

3. **Automated Notifications**
   - Daily status updates at 1 AM
   - Renewal reminders at 8 AM (60, 30, 7, 0 days before expiration)
   - Email notifications to configured contacts

4. **Access Logging**
   - Privacy-conscious logging (hashed IPs)
   - On-site vs off-site tracking
   - Patron type and role tracking

### Database Migration

A new migration (`add_database_subscriptions`) creates the following tables:
- `proxy_configurations`
- `database_vendors`
- `database_subscriptions`
- `database_usage_stats`
- `database_access_logs`
- `database_renewal_notifications`

---

**Audit Completed**: February 1, 2026
**Remediation Completed**: February 1, 2026
