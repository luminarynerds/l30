<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Treasurer Dashboard Permissions Guide

## Overview

The Treasurer Dashboard implements fine-grained role-based access control (RBAC) to ensure only authorized staff can manage consortium billing and payments.

## Role Levels

### Admin / Super Admin (Full Access)
- ✅ **View** all consortium invoices
- ✅ **Download** invoices as PDF/CSV
- ✅ **Record** payments for invoices
- ✅ **Export** bulk invoices
- ✅ **Manage** all consortium billing
- **Route**: `/admin/treasurer`

### Staff (Read-Only)
- ✅ **View** all consortium invoices
- ✅ **Download** invoices as PDF/CSV
- ❌ **Record** payments (restricted)
- ✅ **Export** bulk invoices
- **Route**: `/admin/treasurer`

### All Other Roles
- ❌ **Access Denied**
- Redirected with "Access Denied" message

## Permission Matrix

| Action | Admin | Super Admin | Staff | Other |
|--------|-------|-------------|-------|-------|
| View Invoices | ✅ | ✅ | ✅ | ❌ |
| Download PDF | ✅ | ✅ | ✅ | ❌ |
| Download CSV | ✅ | ✅ | ✅ | ❌ |
| Export All | ✅ | ✅ | ✅ | ❌ |
| Record Payment | ✅ | ✅ | ❌ | ❌ |
| Dispute Invoice | ✅ | ✅ | ❌ | ❌ |

## Implementation Details

### Frontend Permissions (TypeScript)

```typescript
// In TreasurerDashboardPage.tsx
const canManagePayments = user && ['ADMIN', 'SUPER_ADMIN'].includes(user.role)
const canDownload = user && ['ADMIN', 'STAFF', 'SUPER_ADMIN'].includes(user.role)

// Page access
if (!user || !['ADMIN', 'STAFF', 'SUPER_ADMIN'].includes(user.role)) {
  return <AccessDeniedPage />
}
```

**Permission Checks:**
1. **Page Load**: Checks if user has required role
2. **Action Buttons**: Shows/hides buttons based on `canManagePayments` and `canDownload`
3. **Modal Actions**: Validates permissions before executing API call
4. **API Errors**: Gracefully handles 403 Forbidden responses

### Backend Permissions (FastAPI)

```python
# In /api/v1/consortiums.py
@router.post("/billing/{billing_id}/record-payment")
async def record_payment(
    billing_id: int,
    current_user: User = Depends(require_role(['ADMIN', 'SUPER_ADMIN'])),
):
    """Only ADMIN/SUPER_ADMIN can record payments"""
    # Implementation...
```

**Route Protection:**
- All admin routes use `@require_role(UserRole.ADMIN)`
- Payment recording is admin-only
- Downloads are available to staff
- API returns 403 Forbidden if user lacks permission

## Audit Logging

All treasurer actions should be logged for compliance:

### Actions Logged:
- ✅ Invoice downloads (PDF/CSV)
- ✅ Bulk exports
- ✅ Payment recordings
- ✅ Invoice disputes
- ✅ Access denials

### Log Format:
```json
{
  "timestamp": "2024-01-15T10:30:00Z",
  "user_id": 123,
  "user_role": "ADMIN",
  "action": "record_payment",
  "resource_id": 456,
  "resource_type": "consortium_billing",
  "status": "success",
  "details": {
    "billing_id": 456,
    "amount": 1250.00,
    "payment_reference": "CHK-98765"
  }
}
```

## Adding More Granular Permissions

If you want to add custom permission levels, update:

### 1. Create Permission Constants
```python
# backend/app/core/permissions.py
class TreasurerPermissions:
    VIEW_INVOICES = "treasurer:view"
    DOWNLOAD_INVOICES = "treasurer:download"
    RECORD_PAYMENTS = "treasurer:record_payment"
    MANAGE_ALL = "treasurer:admin"
```

### 2. Assign to Roles
```python
# backend/app/models/user.py
class UserRole(str, Enum):
    TREASURER_VIEWER = "TREASURER_VIEWER"
    TREASURER_MANAGER = "TREASURER_MANAGER"
```

### 3. Check in Routes
```python
@router.post("/billing/{id}/record-payment")
async def record_payment(
    billing_id: int,
    current_user: User = Depends(require_permission("treasurer:record_payment"))
):
    pass
```

## Security Considerations

1. **Authentication**: All endpoints require valid JWT token
2. **Authorization**: Role-based checks on every action
3. **Data Isolation**: Users can only see consortium data they're authorized for
4. **Audit Trail**: All actions are logged with user ID and timestamp
5. **Token Validation**: Tokens expire after 24 hours
6. **HTTPS Only**: All API calls require HTTPS in production

## Testing Permissions

### Test as Admin:
```bash
curl -H "Authorization: Bearer ADMIN_TOKEN" \
  http://localhost:8000/api/v1/consortiums/billing/1/record-payment
# Returns: 200 OK
```

### Test as Staff:
```bash
curl -H "Authorization: Bearer STAFF_TOKEN" \
  http://localhost:8000/api/v1/consortiums/billing/1/record-payment
# Returns: 403 Forbidden
```

### Test as Unauthorized User:
```bash
curl -H "Authorization: Bearer USER_TOKEN" \
  http://localhost:8000/admin/treasurer
# Returns: 403 Forbidden
```

## Troubleshooting

### User Can't See Dashboard
- ✅ Check user role (must be ADMIN, SUPER_ADMIN, or STAFF)
- ✅ Verify token is valid
- ✅ Check browser console for 403 errors

### Can't Record Payments
- ✅ Verify user is ADMIN or SUPER_ADMIN (not STAFF)
- ✅ Check invoice status is "INVOICED" (not PENDING or PAID)
- ✅ Verify payment reference is filled in

### Downloads Not Working
- ✅ Check browser pop-up blocker
- ✅ Verify API endpoint is accessible
- ✅ Check backend logs for errors

## Support

For permission issues, contact your system administrator with:
1. Your username and role
2. What action you're trying to perform
3. Error message (if any)
4. Browser console logs
