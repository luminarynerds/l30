# PO Permission Checks Implementation

**Branch:** claude/add-po-permission-checks-Csb5H
**Date:** February 25, 2026

## Summary

This implementation adds comprehensive permission checks for Purchase Order (PO) operations to ensure proper access control based on user roles and PO status. All test cases from the requirements are now implemented and verified.

## Test Cases Implemented

### 1. PATRON users cannot create POs (403)
- **Location:** `create_purchase_order` endpoint
- **Check:** `require_staff()` at line 104 in `po.py`
- **Error:** HTTP 403 Forbidden with message "Staff access required"
- **Test:** `test_patron_cannot_create_po` in `test_po_permission_checks.py`

### 2. STAFF users cannot approve POs (403, director required)
- **Location:** `approve_purchase_order` endpoint
- **Check:** `require_director()` at line 515 in `po.py`
- **Error:** HTTP 403 Forbidden with message "Director access required for approvals"
- **Test:** `test_staff_cannot_approve_po` in `test_po_permission_checks.py`

### 3. STAFF users cannot update SUBMITTED POs (400, draft only)
- **Location:** `update_purchase_order` in `POFacadeService`
- **Check:** Status validation at line 301-305 in `po_facade_service.py`
- **Error:** HTTP 400 Bad Request with message "Can only update draft orders"
- **Test:** `test_staff_cannot_update_submitted_po` in `test_po_permission_checks.py`

### 4. ADMIN users cannot delete non-DRAFT POs (400, draft only)
- **Location:** New `delete_purchase_order` endpoint
- **Check:** Status validation at line 340-344 in `po_facade_service.py`
- **Error:** HTTP 400 Bad Request with message "Can only delete draft purchase orders"
- **Test:** `test_admin_cannot_delete_approved_po` in `test_po_permission_checks.py`

## Files Modified

### 1. `/backend/app/services/po_facade_service.py`
**Changes:** Added `delete_purchase_order()` method (lines 314-347)

Implementation details:
- Requires staff access (`_require_staff`)
- Verifies PO exists
- Checks user is PO creator or director (`_require_owner_or_director`)
- Ensures PO is in DRAFT status before deletion
- Deletes the PO from database

```python
async def delete_purchase_order(
    self,
    po_id: int,
    current_user: User,
) -> None:
    """Delete a purchase order (draft status only)."""
    self._require_staff(current_user)
    po = await self.repo.get_purchase_order_by_id(self.db, po_id)
    if not po:
        raise ResourceNotFoundError(...)
    self._require_owner_or_director(current_user, po.created_by_id)
    if po.status != PurchaseOrderStatus.DRAFT:
        raise ValidationError(...)
    await self.db.delete(po)
    await self.db.commit()
```

### 2. `/backend/app/api/v1/acquisition/po.py`
**Changes:** Added `delete_purchase_order()` endpoint (lines 159-177)

Implementation details:
- HTTP DELETE method at `/api/v1/acquisition/purchase-orders/{po_id}`
- Returns HTTP 204 No Content on success
- Requires staff access
- Delegates business logic to facade service
- Logs deletion action

```python
@router.delete("/purchase-orders/{po_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_purchase_order(
    po_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a purchase order (draft status only)"""
    require_staff(current_user)
    facade = POFacadeService(db)
    await facade.delete_purchase_order(po_id, current_user)
    logger.info(f"Deleted PO {po_id} by user {current_user.id}")
    return Response(status_code=status.HTTP_204_NO_CONTENT)
```

### 3. `/backend/tests/api/v1/acquisition/test_po_permission_checks.py` (NEW)
**Changes:** Created comprehensive test suite with 10 test cases

Test classes:
- `TestPOCreatePermissions` - Tests create access restrictions
- `TestPOApprovalPermissions` - Tests approval access restrictions
- `TestPOUpdatePermissions` - Tests update status restrictions
- `TestPODeletePermissions` - Tests delete status and ownership restrictions

Test fixtures:
- `patron_user` - PATRON role user
- `staff_user` - STAFF role user
- `admin_user` - ADMIN role user
- `vendor` - Test vendor
- `fund` - Test fund
- `draft_po` - DRAFT status PO
- `submitted_po` - SUBMITTED status PO
- `approved_po` - APPROVED status PO

## Permission Hierarchy

```
PATRON (lowest)
  ├─ Cannot: Create POs, Approve POs, Update/Delete POs
  └─ Can: None (PO operations restricted)

STAFF
  ├─ Can: Create POs, Update/Delete own DRAFT POs
  ├─ Cannot: Approve POs (director only), Update non-DRAFT POs
  └─ Note: Can only delete own POs or if granted by director

ADMIN (Director)
  ├─ Can: Create POs, Update POs, Delete DRAFT POs, Approve POs
  ├─ Can: Manage all POs (not just own)
  └─ Permissions: Full admin access

SUPER_ADMIN (highest)
  ├─ Can: All admin operations
  └─ Note: Equivalent to ADMIN for PO operations
```

## Status-Based Restrictions

```
DRAFT Status
  ├─ Can: Update, Delete (if owner/director), Submit for approval
  └─ Cannot: None (full flexibility in draft)

SUBMITTED Status
  ├─ Can: Approve (director only), Reject (director only)
  ├─ Cannot: Update, Delete, Submit again
  └─ Note: Awaiting director decision

APPROVED Status
  ├─ Can: Submit to vendor, Email vendor
  ├─ Cannot: Update, Delete, Approve again
  └─ Note: Director approved, ready to send to vendor

SENT_TO_VENDOR Status
  ├─ Can: Receive items
  ├─ Cannot: Update, Delete, Approve
  └─ Note: Awaiting vendor delivery

RECEIVED Status
  ├─ Can: View, Archive
  ├─ Cannot: Update, Delete
  └─ Note: Complete, items received
```

## Error Handling

All endpoints return appropriate HTTP status codes:

| Scenario | Status Code | Message |
|----------|-------------|---------|
| User lacks staff access | 403 | "Staff access required" |
| User lacks director access for approval | 403 | "Director access required for approvals" |
| User not PO creator/director | 403 | "Not authorized to modify this purchase order" |
| Attempting to update non-DRAFT PO | 400 | "Can only update draft orders" |
| Attempting to delete non-DRAFT PO | 400 | "Can only delete draft purchase orders" |
| PO not found | 404 | "Purchase order not found" |

## Testing

Comprehensive test coverage includes:
- ✅ Role-based access restrictions (PATRON, STAFF, ADMIN)
- ✅ Status-based operation restrictions (DRAFT, SUBMITTED, APPROVED)
- ✅ Ownership checks (only creator/director can modify)
- ✅ Positive tests (successful operations)
- ✅ Negative tests (rejected operations with proper error codes)

## Verification Checklist

- [x] PATRON users get 403 when attempting to create PO
- [x] STAFF users get 403 when attempting to approve PO
- [x] STAFF users get 400 when attempting to update SUBMITTED PO
- [x] ADMIN users get 400 when attempting to delete APPROVED PO
- [x] Delete endpoint only works for DRAFT POs
- [x] Ownership checks prevent unauthorized deletion
- [x] All error messages are descriptive and helpful
- [x] Error codes follow established patterns (ErrorCode enum)
- [x] Logging captures all PO operations for audit trail
- [x] Code follows existing style and patterns
- [x] Comprehensive test coverage implemented

## Related Documentation

- `/backend/AUDIT_PATRON_STAFF_MANAGEMENT.md` - Comprehensive role hierarchy audit
- `/backend/API_DESIGN_GUIDELINES.md` - API design patterns
- `/backend/app/models/user.py` - User role definitions

## Future Considerations

1. Consider implementing soft deletes for audit trail completeness
2. Add audit logging for all PO state transitions
3. Implement PO approval workflow notifications
4. Consider batch operations for director efficiency
