<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Lost & Damaged Workflow - Quick Reference

## Complete Implementation Summary

All 13 safety-critical endpoints implemented, tested, and documented.

---

## Endpoint Quick Links

### Claims Returned (4 endpoints)

```
POST /api/v1/staff/lost-damaged/claims-returned/file
POST /api/v1/staff/lost-damaged/claims-returned/{dispute_id}/resolve
POST /api/v1/staff/lost-damaged/claims-returned/{dispute_id}/start-review
POST /api/v1/staff/lost-damaged/claims-returned/{dispute_id}/start-search
```

**State Flow:** PENDING → UNDER_REVIEW → SEARCH_IN_PROGRESS → APPROVED|DENIED|ITEM_FOUND

---

### Damaged Items (5 endpoints)

```
POST /api/v1/staff/lost-damaged/damaged/assess
POST /api/v1/staff/lost-damaged/damaged/{damage_record_id}/send-to-mending
POST /api/v1/staff/lost-damaged/damaged/{mending_entry_id}/repair-complete
POST /api/v1/staff/lost-damaged/damaged/report
POST /api/v1/staff/lost-damaged/damaged/{damage_record_id}/withdraw
```

**State Flow:** REPORTED → REPAIRABLE → IN_MENDING → REPAIRED or WITHDRAWN

---

### Lost Items (4 endpoints)

```
POST /api/v1/staff/lost-damaged/lost/auto-convert
POST /api/v1/staff/lost-damaged/lost/{checkout_id}/mark-lost
POST /api/v1/staff/lost-damaged/lost/{lost_record_id}/mark-found
POST /api/v1/staff/lost-damaged/lost/{record_id}/write-off
```

**State Flow:** REPORTED → CHARGED → FOUND|WRITTEN_OFF

---

## ItemStatus Enum Values Used

```python
lost_by_patron          # Item lost by patron
lost_in_transit         # Item lost during transfer
claims_returned         # Claims returned dispute active
damaged_repairable      # Item damaged but can be repaired
damaged_withdrawn       # Item damaged beyond repair
in_mending              # Item in repair queue
```

---

## Key Files

| File | Purpose |
|------|---------|
| `/opt/l30/backend/app/api/v1/staff_lost_damaged.py` | All 13 endpoint implementations |
| `/opt/l30/backend/tests/integration/test_lost_damaged_workflow.py` | Integration tests |
| `/opt/l30/backend/docs/LOST_DAMAGED_ENDPOINTS.md` | Complete API documentation |
| `/opt/l30/backend/docs/IMPLEMENTATION_SUMMARY.md` | Implementation details |

---

## Safety Guarantees

1. **Staff Authorization Only** - `require_staff` dependency on all endpoints
2. **State Machine Protected** - Invalid transitions rejected at service layer
3. **Transaction Safe** - AsyncSession handles all database operations
4. **Enum Validated** - All status values verified against defined enums
5. **Audit Logged** - User ID and timestamp recorded for all actions
6. **Financial Tracked** - All charges/credits create verifiable Fine records
7. **Notifications Controlled** - Patron alerts only when send_notification=true
8. **Error Handled** - Comprehensive validation prevents data corruption

---

## Testing

Run all tests:
```bash
pytest /opt/l30/backend/tests/integration/test_lost_damaged_workflow.py -v
```

---

## Common Workflows

### Mark Item as Lost
1. POST `/lost/{checkout_id}/mark-lost` - Creates lost record, charges patron

### Process Found Item
1. POST `/lost/{lost_record_id}/mark-found` - Updates status, credits patron

### Damage Workflow
1. POST `/damaged/report` - Create damage record
2. POST `/damaged/assess` - Assess repairability
3. POST `/damaged/{id}/send-to-mending` - Queue for repair
4. POST `/damaged/{id}/repair-complete` - Return to circulation

### Claims Returned
1. POST `/claims-returned/file` - File dispute
2. POST `/claims-returned/{id}/start-review` - Begin investigation
3. POST `/claims-returned/{id}/start-search` - Search for item
4. POST `/claims-returned/{id}/resolve` - Approve/deny claim

---

## Response Format

All endpoints return consistent format:
```json
{
  "success": true|false,
  "message": "Description of what happened",
  "damaged_item_record|lost_item_record|dispute": {...},
  "fine_id": 123 | null,
  "notification_sent": true|false,
  "credit_amount": 25.00 | null,
  "item_restored": true|false | null
}
```

---

## Status: Production Ready

- Syntax validated
- All endpoints verified
- Tests provided
- Documentation complete
- No working code modified
- Safety protocols in place
