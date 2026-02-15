# Makerspace Endpoints Implementation Plan

**Status:** In Progress
**Total Endpoints:** 23 (5 patron + 18 staff)
**Date Started:** 2026-02-15

## Overview

This document tracks the implementation of the remaining makerspace endpoints, completing full CRUD operations and advanced features for equipment management, certifications, job queue, consumables, and incident reporting.

---

## Patron Makerspace (5 endpoints)

### 1. Cost Calculation [POST]
- **Endpoint:** `POST /makerspace/calculate-cost`
- **Purpose:** Calculate estimated cost for a job
- **Implementation:** CostCalculationRequest → CostEstimate
- **Business Logic:**
  - Machine time cost: resource.hourly_cost * duration_hours
  - Consumables cost: sum of (quantity * price_per_unit) for each consumable
  - Setup fee: resource.setup_fee
  - Total: machine + consumables + setup
- **Status:** TODO

### 2. Certification Enrollment [POST]
- **Endpoint:** `POST /makerspace/certifications/enroll/{type_id}`
- **Purpose:** Enroll patron in a certification training
- **Implementation:** CertificationCreate → CertificationResponse
- **Business Logic:**
  - Check prerequisites (if any)
  - Create MakerspaceCertification with status=pending
  - Record training_completed_at when training starts
  - Initialize quiz_attempts=0
- **Status:** TODO

### 3. Certification Training Complete [POST]
- **Endpoint:** `POST /makerspace/certifications/{certification_id}/complete-training`
- **Purpose:** Mark training as completed
- **Implementation:** CertificationUpdate → CertificationResponse
- **Business Logic:**
  - Update training_completed_at
  - Transition status from pending → allow quiz attempt
  - Prevent if already completed
- **Status:** TODO

### 4. Certification Quiz Submission [POST]
- **Endpoint:** `POST /makerspace/certifications/{certification_id}/submit-quiz`
- **Purpose:** Submit quiz answers for certification
- **Implementation:** QuizSubmission → QuizResult
- **Business Logic:**
  - Score against passing_score threshold
  - Increment quiz_attempts
  - On pass: update certified_at, expires_at, status=active
  - On fail: allow retry (track attempts)
  - Maximum attempts: configurable (default 3)
- **Status:** TODO

### 5. Job File Upload [POST]
- **Endpoint:** `POST /makerspace/jobs/upload`
- **Purpose:** Upload design files for makerspace jobs
- **Implementation:** FileUploadRequest → JobResponse
- **Business Logic:**
  - Accept .stl, .obj, .gcode (configurable per resource)
  - Store file on disk with security validation
  - Update MakerspaceJob.file_path, file_name, file_size_bytes, file_format
  - Optional: generate preview/thumbnail for 3D files
- **Status:** TODO

---

## Staff Makerspace (18 endpoints)

### Certification Management (5 endpoints)

#### 1. List Certification Types [GET]
- **Endpoint:** `GET /staff/makerspace/certification-types`
- **Purpose:** Retrieve all certification types
- **Response:** StaffCertificationListResponse (paginated)
- **Filters:** is_active, resource_type
- **Status:** TODO

#### 2. Get Certification Type by ID [GET]
- **Endpoint:** `GET /staff/makerspace/certification-types/{type_id}`
- **Purpose:** Retrieve specific certification type
- **Response:** CertificationTypeResponse with resource list
- **Status:** TODO

#### 3. Certify User [POST]
- **Endpoint:** `POST /staff/makerspace/certifications/{user_id}/certify`
- **Purpose:** Grant certification to patron
- **Implementation:** CertificationCreate → CertificationResponse
- **Business Logic:**
  - Check prerequisites met
  - Create active certification
  - Set certified_at, expires_at (based on validity_months)
  - Record certified_by_id
  - Notify patron
- **Status:** TODO

#### 4. Suspend Certification [POST]
- **Endpoint:** `POST /staff/makerspace/certifications/{certification_id}/suspend`
- **Purpose:** Suspend due to incident or violation
- **Implementation:** CertificationUpdate → CertificationResponse
- **Business Logic:**
  - Update status → suspended
  - Record suspended_at, suspended_by_id, suspended_reason
  - Prevent resource usage during suspension
- **Status:** TODO

#### 5. Reinstate Certification [POST]
- **Endpoint:** `POST /staff/makerspace/certifications/{certification_id}/reinstate`
- **Purpose:** Restore suspended certification
- **Implementation:** CertificationUpdate → CertificationResponse
- **Business Logic:**
  - Update status → active (or expired if past expires_at)
  - Clear suspended_at, suspended_reason
  - Record reinstatement
- **Status:** TODO

### Consumables Inventory (3 endpoints)

#### 6. Get Consumable by ID [GET]
- **Endpoint:** `GET /staff/makerspace/consumables/{consumable_id}`
- **Purpose:** Retrieve consumable details with usage history
- **Response:** ConsumableResponse with usage trends
- **Status:** TODO

#### 7. Adjust Stock Level [POST]
- **Endpoint:** `POST /staff/makerspace/consumables/{consumable_id}/adjust-stock`
- **Purpose:** Add/remove inventory
- **Implementation:** ConsumableStockAdjustment → ConsumableResponse
- **Business Logic:**
  - Validate quantity (prevent negative stock unless configured)
  - Create audit record
  - Trigger reorder alert if below threshold
  - Update last_order_date
- **Status:** TODO

#### 8. List Consumables (Low Stock Alert) [GET]
- **Endpoint:** `GET /staff/makerspace/consumables/low-stock`
- **Purpose:** List items below reorder threshold
- **Response:** ConsumableInventoryReport
- **Status:** Already implemented, verify

### Incident Reporting (3 endpoints)

#### 9. Get Incident by ID [GET]
- **Endpoint:** `GET /staff/makerspace/incidents/{incident_id}`
- **Purpose:** Retrieve full incident details
- **Response:** SafetyIncidentWithDetails
- **Status:** TODO

#### 10. Resolve Incident [POST]
- **Endpoint:** `POST /staff/makerspace/incidents/{incident_id}/resolve`
- **Purpose:** Mark incident as resolved
- **Implementation:** SafetyIncidentResolve → SafetyIncidentResponse
- **Business Logic:**
  - Update is_resolved=True, resolved_at, resolved_by_id
  - If corrective actions incomplete, require them first
  - Log as audit event
  - Notify reporter
- **Status:** TODO

#### 11. Create Incident [POST]
- **Endpoint:** `POST /staff/makerspace/incidents`
- **Purpose:** Report safety incident
- **Response:** SafetyIncidentResponse with incident_number
- **Business Logic:**
  - Generate unique incident_number (e.g., INC-2026-001)
  - Set reported_by_id from current_user
  - Require severity, title, description
  - Create investigation task
  - Alert management if severity >= serious
- **Status:** Already implemented, verify

### Job Queue Management (5 endpoints)

#### 12. Review Job [POST]
- **Endpoint:** `POST /staff/makerspace/jobs/{job_id}/review`
- **Purpose:** Staff reviews and approves/rejects job
- **Implementation:** JobReview → JobResponse
- **Business Logic:**
  - Update status: pending_review → (approved|rejected)
  - Calculate estimated_cost from estimates
  - Update estimated_print_time_minutes, estimated_material_grams
  - Record reviewed_by_id, reviewed_at
  - Set queue_position if approved
  - Send notification on decision
- **Status:** TODO

#### 13. Start Job [POST]
- **Endpoint:** `POST /staff/makerspace/jobs/{job_id}/start`
- **Purpose:** Begin processing job
- **Implementation:** JobStatusUpdate → JobResponse
- **Business Logic:**
  - Verify approved status
  - Update status → in_progress
  - Record started_at
  - Dequeue from queue_position
- **Status:** TODO

#### 14. Complete Job [POST]
- **Endpoint:** `POST /staff/makerspace/jobs/{job_id}/complete`
- **Purpose:** Mark job as finished
- **Implementation:** JobComplete → JobResponse
- **Business Logic:**
  - Record actual_print_time_minutes, actual_material_grams
  - Calculate actual_cost from actuals
  - Update status → ready_pickup
  - Record completed_at
  - Schedule pickup notification
  - Log consumable usage
- **Status:** TODO

#### 15. Job Pickup [POST]
- **Endpoint:** `POST /staff/makerspace/jobs/{job_id}/pickup`
- **Purpose:** Patron collects finished job
- **Implementation:** JobPickup → JobResponse
- **Business Logic:**
  - Update status → picked_up
  - Record picked_up_at, picked_up_by_id
  - Initiate payment if not already paid
  - Archive job
- **Status:** TODO

#### 16. Fail Job [POST]
- **Endpoint:** `POST /staff/makerspace/jobs/{job_id}/fail`
- **Purpose:** Record job failure
- **Implementation:** JobStatusUpdate → JobResponse
- **Business Logic:**
  - Update status → failed
  - Record failed_at, failure_reason
  - Refund patron (waive cost or full refund)
  - Offer reprinting option
  - Log incident
- **Status:** TODO

### Equipment Maintenance (3 endpoints)

#### 17. Start Maintenance [POST]
- **Endpoint:** `POST /staff/makerspace/maintenance/{maintenance_id}/start`
- **Purpose:** Begin scheduled maintenance
- **Implementation:** Maintenance update → MaintenanceResponse
- **Business Logic:**
  - Update status → in_progress
  - Record started_at, performed_by_id
  - Set resource.status → maintenance
- **Status:** TODO

#### 18. Complete Maintenance [POST]
- **Endpoint:** `POST /staff/makerspace/maintenance/{maintenance_id}/complete`
- **Purpose:** Finish maintenance task
- **Implementation:** MaintenanceComplete → MaintenanceResponse
- **Business Logic:**
  - Record completed_at
  - Update resource.last_maintenance_date
  - Update resource.next_maintenance_date (from interval)
  - Calculate cost
  - Resume resource.status → available
  - Log parts replaced, labor hours
- **Status:** TODO

---

## Implementation Priority

### Phase 1 (High Priority - Core Features)
1. Cost calculation (patron feature, blocking)
2. Certification enrollment + quiz (user-facing)
3. Job file upload (core job workflow)
4. Job review/approval (staff workflow)
5. Job completion + payment (revenue feature)

### Phase 2 (Medium Priority - Operations)
6. Equipment maintenance (safety, required)
7. Safety incident reporting (compliance)
8. Consumables inventory (operations)
9. Certification suspension/reinstate (compliance)

### Phase 3 (Lower Priority - Reporting)
10. Incident resolution
11. Certification type management
12. Reports/analytics

---

## Cost Calculation Business Logic

```
RESERVATION COST:
  base_cost = resource.hourly_cost * (end_time - start_time in hours)
  setup_fee = resource.setup_fee (if first use in period)
  consumables = sum(quantity_used * consumable.price_per_unit)
  total = base_cost + setup_fee + consumables

JOB COST:
  material_cost = (actual_material_grams / 1000) * consumable.price_per_unit
  machine_cost = (actual_print_time_minutes / 60) * resource.hourly_cost
  total = material_cost + machine_cost

CERTIFICATION COST:
  certification_fee = certification_type.certification_fee
  renewal_fee = certification_type.renewal_fee (on renewal)
```

---

## File Upload Strategy

### Constraints
- Max file size: 100MB (configurable)
- Allowed formats: .stl, .obj, .gcode, .zip (per resource)
- Virus scanning: Enable on production
- Storage: `/var/makerspace/jobs/{job_id}/{filename}`

### Implementation
1. Validate file extension against resource.supported_file_formats
2. Scan for viruses using ClamAV (optional)
3. Store with randomized filename
4. Create audit log entry
5. Generate thumbnail for preview (if 3D file)
6. Return file_path for UI access

---

## Authorization Model

- **Patron endpoints:** require authentication, own data only
- **Staff endpoints:** require STAFF|ADMIN role
- **Admin endpoints:** require ADMIN role
- **Certifications:** Patron can view own, Staff can certify/suspend others

---

## Next Steps

1. Implement cost calculation service
2. Add certification enrollment flow
3. Complete job lifecycle endpoints
4. Add file upload handler
5. Implement safety incident workflows
6. Add consumables tracking
7. Create maintenance scheduling
8. Add notifications for state changes
9. Wire up payment processing
10. Create comprehensive tests

