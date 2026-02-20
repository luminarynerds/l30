# LSC Feature Documentation

This directory contains comprehensive feature specification documents for the Little Schitt Creek Library System (LSC).

## Overview

Each feature document provides detailed information about a major system component, including:

- Overview and purpose
- User roles involved
- Database models and schema
- API endpoints
- Business rules
- Workflows
- Configuration options
- Common use cases
- Edge cases and limitations
- Performance considerations
- Testing recommendations

## Feature Documents

### 1. Circulation System
**File**: `circulation-system.md`

Complete documentation of the library circulation system covering:
- Patron self-checkout and staff-assisted checkout
- Hold queue management with automatic expiration
- Renewal system with configurable limits
- Fine calculation and payment tracking (monetary and reading minutes)
- Overdue detection and processing
- Lost item management
- Item lifecycle tracking

**Key Models**: Checkout, Hold, Fine, FinePolicy

**Key Endpoints**: `/circulation/*`, `/staff/checkout`, `/staff/checkin`

**Highlights**:
- Database-level concurrency controls prevent race conditions
- Fine-exempt users (children) use reading minutes instead of fines
- Automatic hold queue advancement with email notifications
- Background jobs for overdue processing and hold expiration

---

### 2. Learning System
**File**: `learning-system.md`

Complete documentation of the learning management system covering:
- Course and module structure
- Multiple lesson types (article, video, quiz, sandbox, lab)
- Progress tracking and completion
- Quiz assessments with explanations
- Certificate generation
- Skill-based learning paths
- Neurodivergent-friendly accessibility features

**Key Models**: Course, Module, Lesson, Enrollment, LessonProgress, Certificate, Skill

**Key Endpoints**: `/learning/*`

**Highlights**:
- Role-based course access (patron, staff, admin)
- Multiple lesson variants for different learning styles
- Gamification with opt-out (anxiety-free mode)
- Skill assessment system for staff development
- Dyslexia fonts, reduced motion, high contrast modes

---

### 3. Governance System
**File**: `governance-system.md`

Complete documentation of the board governance system covering:
- Board member directory (public)
- Meeting scheduling and management
- Agenda creation and publishing
- Meeting minutes with voting records
- Document management
- Attendance tracking
- Action item tracking
- AI-assisted meeting preparation

**Key Models**: BoardMember, BoardMeeting, AgendaItem, BoardMinutes, BoardVote, BoardDocument

**Key Endpoints**: `/board/*`

**Highlights**:
- Public transparency (meetings, documents, approved minutes)
- Roll call voting with individual vote records
- AI-generated meeting briefs for staff preparation
- Immutable approved minutes for legal compliance
- Action item tracking with status updates
- Capacity-aware governance: explicit trade-offs, stop/start decisions, and budget/staffing reality checks

---

### 4. Acquisitions System
**File**: `acquisitions-system.md`

Complete documentation of the acquisitions and purchasing system covering:
- Fund and budget management
- Vendor management
- Selection lists (wishlists)
- Purchase order workflow with approval
- Multi-item purchase orders
- Receiving and cataloging integration
- Fiscal year rollover
- External catalog search (Open Library, Google Books)

**Key Models**: Fund, Vendor, SelectionListItem, PurchaseOrder, PurchaseOrderItem

**Key Endpoints**: `/acquisition/*`

**Highlights**:
- Encumbrance tracking prevents over-spending
- Director approval workflow for purchase orders
- Fiscal year fund rollover with budget scaling
- PDF purchase order generation
- Integration with cataloging on receipt
- External catalog import for selection lists

---

### 5. Indie Author Program
**File**: `indie-author-program.md`

Complete documentation of the indie ebook publishing platform covering:
- Author registration and verification
- Ebook submission with metadata
- File upload with virus scanning
- AI-powered content review
- Staff approval workflow
- Limited concurrent lending (simulated ownership)
- Waitlist management
- MARC record generation and export
- Discovery integration with main catalog

**Key Models**: IndieAuthor, IndieEbook, EbookSubmissionReview, IndieEbookBorrow, IndieEbookWaitlist

**Key Endpoints**: `/indie/*`

**Highlights**:
- AI-assisted quality scoring and content analysis
- Trust level system (new, established, trusted authors)
- DRM-lite access control with download limits
- Public domain hash detection prevents plagiarism
- Professional MARC cataloging for ILS integration
- Version history with rollback capability
- Unified search with main catalog


---

### 6. Print Management System
**File**: `print-management-system.md`

Complete documentation of the print management system covering:
- Device-agnostic print submission
- Release station workflows with card scan
- Payment handling (card, cash, account balance)
- Cost preview and color/B&W pricing
- Scan-to-email and copy machine integration
- Quota tracking, staff alerts, and refunds

**Key Models**: PrintJob, Printer, PrintPricing, PrintQuota, PrintRefund, PrintReleaseStation

**Key Endpoints**: `/print/*`

**Highlights**:
- Pre-release visibility into cost and job details
- Release controls that support card scan and release code
- Operational alerts for low paper and toner
- Refund workflow for failed print jobs

---


### 6. Volunteer Management System
**File**: `volunteer-management-system.md`

Complete documentation of volunteer lifecycle management covering:
- Application, onboarding, and staff review
- Background check tracking and renewal
- Training assignment and completion
- Shift scheduling, sign-up, and attendance
- Hour logging and verification
- Skills and opportunity matching
- Milestones, appreciation, and reference letters
- Volunteer communications and availability preferences

**Key Models**: Volunteer, VolunteerApplication, BackgroundCheck, TrainingRecord, VolunteerShift, GeneralVolunteerHourLog

**Key Endpoints**: `/volunteers/*`

**Highlights**:
- End-to-end lifecycle from applicant to recognized contributor
- Compliance tracking for background checks and training
- Auditable hours with staff verification workflows
- Recognition-first design including milestone and appreciation records
- Structured references to support volunteer career and education goals

---

### 6. Curbside Service
**File**: `curbside-service.md`

Complete documentation of curbside pickup operations covering:
- Patron "I'm here" arrival notifications
- Parking spot assignment and occupancy tracking
- Staff pickup queue display and prioritization
- Order assembly and delivery-to-car workflow
- Contactless handoff preferences
- Wait time estimates with peak-hour handling
- SMS communication lifecycle
- No-show handling and recovery
- Service statistics and branch performance reporting

**Key Models**: curbside_pickups, curbside_arrivals, curbside_parking_spots, curbside_status_events

**Key Endpoints**: `/curbside/*`, `/staff/curbside/*`, `/reports/curbside/*`

**Highlights**:
- Designed for convenience that remained important post-pandemic
- End-to-end workflow from check-in to car delivery confirmation
- Real-time operational queueing for front desk and runners
- Built-in analytics for staffing and service-level optimization

---


### 6. Device Lending Program
**File**: `device-lending-program.md`

Documentation of LSC's digital equity lending operations covering:
- Hotspots, laptops, tablets, and e-readers
- Charger/cable lending support
- Agreement signature capture and checkout governance
- Overdue alerting and damage assessment workflows
- Replacement cost tracking and expansion analytics

**Key Models**: Equipment, EquipmentCheckout, EquipmentAgreement, EquipmentAlert, EquipmentConditionLog

**Key Endpoints**: `/equipment/*`, `/equipment/agreements/*`, `/equipment/reports/demand-analytics`

**Highlights**:
- Strong patron accountability via signed lending agreements
- Return inspections and deposit deduction reasoning for damage handling
- Demand scoring and recommended additional units by device type
- Mission focus on bridging the digital divide

---


### 6. Device Lending Program
**File**: `device-lending-program.md`

Documentation of LSC's digital equity lending operations covering:
- Hotspots, laptops, tablets, and e-readers
- Charger/cable lending support
- Agreement signature capture and checkout governance
- Overdue alerting and damage assessment workflows
- Replacement cost tracking and expansion analytics

**Key Models**: Equipment, EquipmentCheckout, EquipmentAgreement, EquipmentAlert, EquipmentConditionLog

**Key Endpoints**: `/equipment/*`, `/equipment/agreements/*`, `/equipment/reports/demand-analytics`

**Highlights**:
- Strong patron accountability via signed lending agreements
- Return inspections and deposit deduction reasoning for damage handling
- Demand scoring and recommended additional units by device type
- Mission focus on bridging the digital divide

---

## System-Wide Features

### Cross-Cutting Concerns

All features share common characteristics:

1. **Role-Based Access Control**: Patron, Staff, Admin, Super Admin roles
2. **Privacy Controls**: User data respects privacy preferences
3. **Audit Trails**: Critical operations logged for compliance
4. **API-First Design**: RESTful APIs with comprehensive endpoints
5. **Performance Optimization**: Pagination, caching, database indexing
6. **Security**: Authentication, authorization, input validation
7. **Concurrency Control**: Database locks prevent race conditions
8. **Error Handling**: Comprehensive error messages and HTTP status codes

### Technology Stack

- **Backend**: FastAPI (Python)
- **Database**: PostgreSQL with SQLAlchemy ORM
- **File Storage**: External storage (S3-compatible)
- **AI Services**: Ollama for AI-assisted features
- **Email**: SMTP for notifications
- **Task Queue**: Background jobs for scheduled operations

### Database Design Principles

1. **Foreign Keys**: Maintain referential integrity
2. **Cascade Deletes**: Appropriate cleanup on deletion
3. **SET NULL**: Preserve audit trails on user deletion
4. **Unique Constraints**: Prevent duplicate data
5. **Indexes**: Optimize common query patterns
6. **JSONB**: Flexible data structures where appropriate
7. **Enums**: Type-safe status fields

### API Design Principles

1. **RESTful**: Resource-based URLs and standard HTTP methods
2. **Versioned**: `/api/v1/` prefix for version control
3. **Paginated**: Large result sets use pagination
4. **Filtered**: Query parameters for filtering and sorting
5. **Authenticated**: Protected endpoints require valid tokens
6. **Documented**: OpenAPI/Swagger documentation

### Testing Strategy

Each feature should have:

1. **Unit Tests**: Test individual functions and methods
2. **Integration Tests**: Test API endpoints and workflows
3. **Concurrency Tests**: Verify race condition prevention
4. **Edge Case Tests**: Handle unusual scenarios
5. **Performance Tests**: Ensure scalability
6. **Security Tests**: Verify access controls

## Using These Documents

### For Developers

- Read the relevant feature document before implementing changes
- Understand the business rules and workflows
- Follow the database schema and API patterns
- Write tests based on the testing recommendations
- Consider edge cases and limitations

### For Product Managers

- Use as reference for feature capabilities
- Understand user workflows and use cases
- Identify gaps and enhancement opportunities
- Communicate feature scope to stakeholders

### For Technical Writers

- Use as source material for user documentation
- Extract user-facing workflows and use cases
- Understand system capabilities and limitations
- Create user guides and help articles

### For QA Engineers

- Use workflows for test scenario creation
- Reference edge cases for edge case testing
- Verify business rules are enforced
- Check API endpoints function correctly

### For System Administrators

- Understand configuration options
- Plan deployment and scaling
- Configure background jobs
- Monitor system performance

## Maintenance

These documents should be updated when:

1. New features are added
2. Business rules change
3. Database schema evolves
4. API endpoints are added/modified
5. Edge cases are discovered
6. Performance optimizations are implemented

## Related Documentation

- **API Documentation**: OpenAPI/Swagger docs at `/api/v1/docs`
- **Database Schema**: ERD diagrams in `/docs/database/`
- **Deployment Guide**: `/docs/deployment/`
- **Configuration Guide**: `/docs/configuration/`
- **User Guides**: `/docs/user-guides/`

## Contributing

When adding new features:

1. Create a new feature document following the template
2. Include all sections (Overview, Models, Endpoints, Rules, etc.)
3. Provide comprehensive workflows and use cases
4. Document edge cases and limitations
5. Add testing recommendations
6. Update this README with a summary

## Questions or Feedback

For questions about these feature specifications:

- Open an issue in the repository
- Contact the development team
- Review the code in `/opt/lsc/backend/app/`

---

**Last Updated**: January 2026

**Documentation Version**: 1.0

**System Version**: LSC v1.0
