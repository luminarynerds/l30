# Intelligent Problem Resolution for Checkout Operations

## Overview

The Intelligent Problem Resolution system transforms generic checkout errors into actionable solutions with one-click resolution. Instead of hunting for the problem, staff see:

- **WHY** the checkout failed
- **WHAT** the issue is (with specific context)
- **HOW** to fix it (with suggested solutions)
- **ONE-CLICK ACTIONS** to resolve the issue immediately

## Features

### 1. Rich Problem Context

When a checkout fails, staff now see detailed information:

- **Item on Hold**: Shows who the item is on hold for, position in queue
- **Outstanding Fines**: Shows total amount, number of fines, breakdown by type
- **Card Expired**: Shows expiration date, days expired, renewal option
- **Checkout Limit**: Shows current checkouts, max limit, which items are checked out
- **Item Status**: Shows current status (lost, damaged, missing) with update option
- **Patron Suspension**: Shows reason and duration

### 2. Suggested Solutions

Each problem includes 2-3 suggestions:

- "Ask patron to return the overdue item"
- "Check if item was misplaced"
- "Verify patron ID for card renewal"
- "Suggest patron place a hold for this item"

### 3. One-Click Resolution Actions

Staff can resolve issues with single button clicks:

- **Waive Fines**: Forgive outstanding fine balance
- **Collect Payment**: Record fine payment from checkout desk
- **Override**: Allow checkout despite issue (with reason tracking)
- **Renew Card**: Extend library card expiration
- **Update Status**: Mark lost/damaged item as available
- **Swap Items**: Return one item and checkout another (bypasses limit)
- **Clear Suspension**: Remove overdue suspension

### 4. Problem Severity Levels

Problems are color-coded by severity:

- **INFO** (Blue): Informational, not blocking
- **WARNING** (Yellow): Requires attention, may block checkout
- **ERROR** (Red): Blocks checkout, requires resolution
- **CRITICAL** (Orange): Serious issue, management required

## Backend Implementation

### New Services

#### `CheckoutProblemResolver`
```python
# File: backend/app/services/checkout_problem_resolution.py

async def resolve_problem(
    error_code: ErrorCode,
    patron: User,
    item: Optional[CatalogItem],
    context: Optional[Dict[str, Any]]
) -> Optional[ProblemDetails]
```

Analyzes checkout validation errors and returns detailed problem information with solutions.

#### `CheckoutResolutionService`
```python
# File: backend/app/services/checkout_resolution_service.py

async def waive_fines(patron_id, waive_reason, staff_member_id)
async def record_fine_payment(patron_id, amount_paid, payment_method)
async def override_fine_block(patron_id, override_reason)
async def override_item_hold(item_id, override_reason)
async def swap_items(patron_id, item_to_return_id, item_to_checkout_id)
async def clear_patron_suspension(patron_id)
async def renew_patron_card(patron_id, new_expiry_days)
```

Handles one-click resolution actions for checkout problems.

### Enhanced Error Responses

When a checkout error occurs, the API now returns:

```json
{
  "code": "ITEM_ON_HOLD",
  "message": "Item is on hold for another patron",
  "status_code": 409,
  "details": [
    {
      "problem": {
        "problem_type": "on_hold",
        "title": "This item is ON HOLD for Jane Smith",
        "description": "'The Great Gatsby' is reserved for another patron and cannot be checked out at this time.",
        "context": {
          "item_id": 123,
          "item_title": "The Great Gatsby",
          "hold_patron": "Jane Smith",
          "hold_position": 1
        },
        "solutions": [
          "Suggest the patron place a hold when available",
          "Look for another copy of this item"
        ],
        "actions": [
          {
            "action_type": "override",
            "label": "Check Out Anyway",
            "description": "Override hold for this patron",
            "icon": "lock-open"
          }
        ],
        "severity": "warning"
      }
    }
  ]
}
```

### API Endpoints for Resolution

All resolution endpoints require staff authentication:

```
POST /staff/resolution/override-fine-block/{patron_id}
  Body: { override_reason?: string }

POST /staff/resolution/record-payment/{patron_id}
  Body: { amount_paid: decimal, payment_method: string }

POST /staff/resolution/waive-fines/{patron_id}
  Body: { waive_reason?: string }

POST /staff/resolution/override-card-expiration/{patron_id}
  Body: { verification_notes?: string }

POST /staff/resolution/override-checkout-limit/{patron_id}
  Body: { override_reason?: string }

POST /staff/resolution/override-item-hold/{item_id}
  Body: { override_reason?: string }

POST /staff/resolution/update-item-status/{item_id}
  Body: {}

POST /staff/resolution/swap-items/{patron_id}
  Body: { item_to_return_id: int, item_to_checkout_id: int }

POST /staff/resolution/clear-suspension/{patron_id}
  Body: {}

POST /staff/resolution/renew-card/{patron_id}
  Body: { new_expiry_days: int }
```

### Integration Points

The problem resolution is integrated into the existing checkout validation:

1. **unified_circulation_service.py**: Enhanced error handling to include problem details
2. **error_codes.py**: Error codes remain unchanged, details added via `details` field
3. **exceptions.py**: Uses existing `details` field in exception classes

All existing error codes and messages remain unchanged - problem details are additive.

## Frontend Implementation

### New Components

#### `ProblemResolutionAlert`
```tsx
// File: frontend/src/components/circulation/ProblemResolutionAlert.tsx

export interface CheckoutProblem {
  problem_type: string
  title: string
  description: string
  context: { [key: string]: any }
  solutions: string[]
  actions: ResolutionAction[]
  severity: 'info' | 'warning' | 'error' | 'critical'
}

<ProblemResolutionAlert
  problem={problem}
  patronId={patronId}
  itemId={itemId}
  onResolutionComplete={(result) => {...}}
  onOverride={(actionType) => {...}}
/>
```

Displays intelligent error messages and one-click resolution buttons.

### Updated Components

#### `CheckoutModal`
- Shows `ProblemResolutionAlert` when checkout errors occur
- Captures problem details from error response
- Provides callbacks for resolution actions
- Maintains color-coded problem severity

### Error Response Handling

The frontend API client (`staff-api.ts`) now preserves full error response:

```typescript
export async function staffCheckoutItem(
  token: string,
  patronId: number,
  barcode: string
): Promise<Checkout> {
  try {
    // ... fetch code
  } catch (error) {
    if (isApiError(error)) {
      const err = new Error(error.detail || 'Checkout failed') as any
      err.response = error  // Preserve full response with details
      throw err
    }
    throw error
  }
}
```

## Problem Types and Solutions

### 1. Item on Hold

**Triggered When**: Patron tries to checkout item that's on hold for someone else

**Shows**:
- Hold patron name
- Position in hold queue
- Item title

**Solutions**:
- Suggest patron place hold when available
- Look for another copy
- Check Out Anyway (override)

### 2. Outstanding Fines

**Triggered When**:
- Patron has fine balance (legacy mode)
- Patron has overdue items >14 days (fine-free mode)

**Shows**:
- Total unpaid amount or overdue count
- Number of fines
- Days overdue
- Breakdown by fine type

**Solutions**:
- Collect payment
- Waive fines (if appropriate)
- Override fine block
- Renew overdue items

### 3. Card Expired

**Triggered When**: Patron's library card expiration date has passed

**Shows**:
- Expiration date
- Days expired
- Card info

**Solutions**:
- Renew card (extends expiration by 365 days)
- Verify ID and proceed (staff verification)

### 4. Checkout Limit Exceeded

**Triggered When**: Patron has max checkouts already

**Shows**:
- Current checkout count
- Max limit per role
- List of items checked out with due dates

**Solutions**:
- Return an item first
- Swap items (return one, checkout another)
- Allow temporary exception

### 5. Item Missing/Lost/Damaged

**Triggered When**: Item marked as lost, damaged, or withdrawn

**Shows**:
- Current item status
- Item title and barcode

**Solutions**:
- Check if misplaced
- Check physical condition
- Update status to available
- Check Out Anyway (override)

### 6. Patron Suspended

**Triggered When**: Patron account suspended for overdue items

**Shows**:
- Suspension reason
- Suspension end date
- Days remaining

**Solutions**:
- Return overdue items
- Extend due dates
- Clear suspension
- Override suspension

### 7. Patron Blocked

**Triggered When**: Patron account is permanently blocked

**Shows**:
- Block reason
- Block date

**Solutions**:
- Contact supervisor (no direct override)

### 8. Patron Deceased

**Triggered When**: Patron marked as deceased

**Shows**:
- Account status

**Solutions**:
- Contact management (no override)

## Staff Workflow

### Before (Old Way)

1. Staff scans item
2. Generic error: "Item is not available"
3. Staff must manually check:
   - Is it on hold? (Query holds table)
   - Is patron blocked? (Check patron status)
   - Do they have fines? (Check fines table)
   - Are they at checkout limit? (Count checkouts)
4. Staff finds the actual issue
5. Staff manually performs action (or tells patron to come back later)

### After (New Way)

1. Staff scans item
2. Intelligent error alert appears:
   - **Title**: "This item is ON HOLD for Jane Smith"
   - **Details**: Position #1 in queue
   - **Suggested Solutions**: Place hold, check for copies
   - **One-Click Actions**: "Check Out Anyway"
3. Staff clicks "Check Out Anyway" if overriding
4. System records the override reason
5. Checkout completes (or user places hold instead)

**Time Saved**: ~2-3 minutes per issue

## Audit Trail

All override and resolution actions are logged:

```python
logger.info(f"Staff override fine block for patron {patron_id}. Reason: {override_reason}")
logger.info(f"Staff waived ${total_waived:.2f} in fines for patron {patron_id}. Reason: {waive_reason}")
logger.info(f"Staff verified ID and overrode expired card for patron {patron_id}")
logger.info(f"Staff swapped items for patron {patron_id}: returned {old_item_id}, checked out {new_item_id}")
```

## Configuration

No configuration changes required. The system uses existing:
- Checkout limits (from role settings)
- Fine-free mode setting
- Overdue grace period (14 days)
- Card expiration settings

## Future Enhancements

1. **Machine Learning**: Learn common overrides and auto-suggest
2. **Patron Communication**: Auto-email when hold is ready
3. **Bulk Actions**: Waive fines for multiple patrons
4. **Analytics**: Track override frequency by issue type
5. **Custom Rules**: Library can configure when to auto-allow overrides
6. **Mobile**: Mobile-friendly resolution workflow

## Testing Scenarios

Test cases are provided in the backend and frontend test files:

### Backend
```python
# Test item on hold
# Test fine block (both modes)
# Test card expiration
# Test checkout limit
# Test item status
# Test patron suspension
# Test patron blocked
# Test patron deceased
```

### Frontend
```typescript
// Test problem alert display
// Test resolution action buttons
// Test input fields for actions requiring data
// Test loading states
// Test error handling
// Test successful action completion
```

## Support

For questions or issues:

1. Check the error message and suggested solutions
2. Try a suggested solution or one-click action
3. If issue persists, contact library IT support
4. For policy questions, contact circulation manager
