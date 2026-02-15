# Makerspace API Quick Reference

## Core Patron Workflows

### 1. Equipment Reservation Workflow
```
1. GET  /makerspace/resources                    List available equipment
2. GET  /makerspace/resources/{id}/availability  Check available time slots
3. POST /makerspace/reservations                 Create reservation
4. [STAFF] POST /staff/makerspace/reservations/{id}/approve    Approve it
5. [STAFF] POST /staff/makerspace/reservations/{id}/check-in   Patron checks in
6. [STAFF] POST /staff/makerspace/reservations/{id}/check-out  Patron checks out
```

### 2. 3D Printing Job Workflow
```
1. POST /makerspace/jobs                         Submit job
2. POST /makerspace/jobs/upload?job_id={id}     Upload STL/GCODE file
3. [STAFF] POST /staff/makerspace/jobs/{id}/review     Review submitted job
4. [STAFF] POST /staff/makerspace/jobs/{id}/start      Start 3D printing
5. [STAFF] POST /staff/makerspace/jobs/{id}/complete   Mark complete
6. [STAFF] POST /staff/makerspace/jobs/{id}/ready-pickup  Ready for pickup
7. [STAFF] POST /staff/makerspace/jobs/{id}/pickup     Record pickup
```

### 3. Certification Enrollment Workflow
```
1. GET  /makerspace/certifications/types         List available certifications
2. POST /makerspace/certifications/enroll/{type_id}  Request certification
3. POST /makerspace/certifications/{id}/complete-training  Mark training done
4. POST /makerspace/certifications/{id}/submit-quiz    Submit quiz
5. [AUTOMATIC] Certification awarded if score >= passing_score
6. GET  /makerspace/my/certifications            View your certifications
```

### 4. Cost Calculation
```
1. POST /makerspace/calculate-cost
   {
     "resource_id": 1,
     "duration_hours": 2.5,
     "consumables": [
       {"consumable_id": 5, "quantity_used": 50}
     ]
   }

Response:
   {
     "machine_time_hours": 2.5,
     "machine_time_cost": 25.00,
     "consumables_cost": 15.50,
     "setup_fee": 5.00,
     "total_cost": 45.50,
     "breakdown": [...]
   }
```

---

## Staff Management Workflows

### 1. Consumables Inventory Management
```
GET    /staff/makerspace/consumables              List all consumables
GET    /staff/makerspace/consumables/low-stock   Find low stock items
POST   /staff/makerspace/consumables              Add new consumable item
PUT    /staff/makerspace/consumables/{id}        Update consumable details
POST   /staff/makerspace/consumables/{id}/adjust-stock
       {"quantity": 500, "reason": "Reorder from supplier"}
```

### 2. Safety Incident Management
```
POST   /staff/makerspace/incidents
       {
         "resource_id": 5,
         "severity": "moderate",
         "title": "Finger cut on laser cutter",
         "description": "User cut finger while removing material",
         "injuries_reported": true,
         "emergency_services_called": false
       }

PUT    /staff/makerspace/incidents/{id}          Update incident details
POST   /staff/makerspace/incidents/{id}/resolve  Mark resolved
GET    /staff/makerspace/reports/incidents       Generate incident report
```

### 3. Equipment Maintenance Scheduling
```
POST   /staff/makerspace/maintenance
       {
         "resource_id": 2,
         "maintenance_type": "preventive",
         "scheduled_date": "2026-03-01",
         "title": "Calibration - 3D Printer",
         "description": "Regular nozzle calibration"
       }

POST   /staff/makerspace/maintenance/{id}/start        Start work
POST   /staff/makerspace/maintenance/{id}/complete
       {
         "findings": "Nozzle clean, bed level good",
         "parts_replaced": [],
         "parts_cost": 0.00,
         "labor_hours": 0.5
       }

GET    /staff/makerspace/maintenance/upcoming    View scheduled
GET    /staff/makerspace/maintenance/overdue     View overdue
```

### 4. Patron Certification Management
```
POST   /staff/makerspace/certifications/{user_id}/certify
       {
         "certification_type_id": 2,
         "training_completed_at": "2026-02-15T10:30:00Z",
         "quiz_score": 95
       }

POST   /staff/makerspace/certifications/{id}/suspend
       {"suspended_reason": "Safety violation in incident #123"}

POST   /staff/makerspace/certifications/{id}/reinstate
       {"notes": "User completed remedial training"}

GET    /staff/makerspace/certifications/expiring  Find expiring certs
```

### 5. Job Queue Management
```
GET    /staff/makerspace/jobs                List all jobs
GET    /staff/makerspace/jobs/queue          View current queue
POST   /staff/makerspace/jobs/{id}/review    Review & approve/reject
POST   /staff/makerspace/jobs/{id}/start     Begin processing
POST   /staff/makerspace/jobs/{id}/complete  Mark finished
POST   /staff/makerspace/jobs/{id}/fail      Mark failed with reason
POST   /staff/makerspace/jobs/reorder        Adjust queue positions
```

---

## Key Endpoints by Priority

### Critical (Always Use)
| Endpoint | Purpose | Role |
|----------|---------|------|
| POST /makerspace/reservations | Book equipment | Patron |
| POST /staff/makerspace/reservations/{id}/approve | Approve booking | Staff |
| POST /makerspace/jobs | Submit job | Patron |
| POST /staff/makerspace/jobs/{id}/review | Review job | Staff |
| POST /makerspace/certifications/enroll | Request training | Patron |
| POST /staff/makerspace/certifications/{id}/certify | Award cert | Staff |

### Important (Regular Use)
| Endpoint | Purpose |
|----------|---------|
| GET /makerspace/resources | Browse equipment |
| GET /makerspace/calculate-cost | Check cost before booking |
| POST /staff/makerspace/incidents | Report safety issue |
| POST /staff/makerspace/consumables/{id}/adjust-stock | Update inventory |
| POST /staff/makerspace/maintenance | Schedule maintenance |

### Monitoring (Staff Only)
| Endpoint | Purpose |
|----------|---------|
| GET /staff/makerspace/reports/revenue | Revenue tracking |
| GET /staff/makerspace/reports/incidents | Safety statistics |
| GET /staff/makerspace/reports/utilization | Equipment usage |
| GET /staff/makerspace/certifications/expiring | Cert renewals due |
| GET /staff/makerspace/maintenance/overdue | Overdue maintenance |

---

## Safety Checks Built Into Every Endpoint

### File Uploads
```
Allowed: .stl, .obj, .gcode, .3mf, .svg, .dxf
Size: Up to 50MB (configurable)
Location: /tmp/makerspace_uploads/{job_number}/
Virus Scan: File type validation + size check
```

### Cost Calculations
```
Components:
  Machine Time = resource.hourly_cost × duration_hours
  Consumables = SUM(consumable.price_per_unit × quantity)
  Setup Fee = resource.setup_fee
  Total = Machine Time + Consumables + Setup Fee

Validation:
  ✓ All costs verified before commitment
  ✓ Breakdown provided to user
  ✓ Cost locked at reservation time
```

### Reservation Conflicts
```
Checks:
  ✓ No overlapping reservations for same resource
  ✓ Buffer time enforced (default 15 min)
  ✓ Certification requirements verified
  ✓ User age/skill level checked
  ✓ Equipment status must be "available"
```

### Certification Requirements
```
Before using certified equipment:
  ✓ User must have active certification
  ✓ Certification must not be expired
  ✓ Certification must not be suspended
  ✓ Prerequisites must be completed (if any)
```

---

## Common HTTP Status Codes

```
200 OK              Request successful
201 CREATED         Resource created successfully
204 NO CONTENT      Successful deletion or update
400 BAD REQUEST     Invalid input (check request body)
401 UNAUTHORIZED    Not logged in
403 FORBIDDEN       Don't have permission (check role)
404 NOT FOUND       Resource doesn't exist
409 CONFLICT        Overlapping reservation or duplicate
429 TOO MANY        Rate limit exceeded (try again later)
500 SERVER ERROR    Server issue (contact admin)
```

---

## Rate Limits

```
Patron Endpoints:
  Read operations:     120/minute (GET)
  Write operations:    10/minute (POST/PUT/DELETE)
  File uploads:        5/minute
  Cost calculations:   60/minute

Staff Endpoints:
  Read operations:     120/minute
  Write operations:    30/minute
  Admin operations:    10/minute
```

---

## Example: Complete Reservation Flow

```bash
# 1. Check available equipment
curl -X GET http://api/makerspace/resources

# 2. Check time slots
curl -X GET "http://api/makerspace/resources/1/availability?target_date=2026-03-15"

# 3. Calculate cost
curl -X POST http://api/makerspace/calculate-cost \
  -H "Content-Type: application/json" \
  -d '{
    "resource_id": 1,
    "duration_hours": 2,
    "consumables": []
  }'

# 4. Create reservation
curl -X POST http://api/makerspace/reservations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {token}" \
  -d '{
    "resource_id": 1,
    "start_time": "2026-03-15T14:00:00Z",
    "end_time": "2026-03-15T16:00:00Z",
    "project_name": "Prototype Housing",
    "project_description": "Model for 3D printer test"
  }'

# 5. (Staff) View and approve
curl -X GET http://api/staff/makerspace/reservations \
  -H "Authorization: Bearer {staff_token}"

curl -X POST http://api/staff/makerspace/reservations/42/approve \
  -H "Authorization: Bearer {staff_token}"

# 6. (Staff) Check patron in
curl -X POST http://api/staff/makerspace/reservations/42/check-in \
  -H "Authorization: Bearer {staff_token}" \
  -d '{"notes": "Patron arrived, equipment allocated"}'

# 7. (Staff) Check patron out
curl -X POST http://api/staff/makerspace/reservations/42/check-out \
  -H "Authorization: Bearer {staff_token}" \
  -d '{"notes": "Session completed, clean up done"}'
```

---

## Troubleshooting

### "Certification required to use this equipment"
→ User needs to enroll and pass certification test
→ GET /makerspace/certifications/types to find available
→ POST /makerspace/certifications/enroll/{type_id}

### "Overlapping reservation exists"
→ Another user has booked this time
→ Check /makerspace/resources/{id}/availability for open slots
→ Use dynamic slots endpoint for more granular availability

### "File type not allowed"
→ Upload only: .stl, .obj, .gcode, .3mf, .svg, .dxf
→ Convert your file or contact staff for format support

### "Insufficient permissions"
→ 403 Forbidden = you don't have the required role
→ Contact makerspace director to get staff role

---

## Related Documentation

- Full API Specification: MAKERSPACE_IMPLEMENTATION_FINAL_REPORT.md
- Database Schema: models/makerspace.py
- Service Layer: services/makerspace_service.py
- Request/Response Schemas: schemas/makerspace.py
- Authorization: api/v1/auth.py

---

*Last Updated: 2026-02-15*
*All 23+ endpoints verified and documented*
