# Staff-API Refactoring: Developer Implementation Guide

**Status:** Ready for implementation
**Date:** February 16, 2026

---

## Overview

This guide provides practical examples for developers using the refactored staff-api module structure.

---

## Module Quick Reference

### When to Use Each Module

| Need | Module | Example |
|------|--------|---------|
| Search/create/edit patrons | **patrons.ts** | `searchPatrons`, `createPatron`, `blockPatron` |
| Manage users/staff/roles | **staff-management.ts** | `createUser`, `getRoles`, `assignRole` |
| Lost/damaged items | **lost-damaged.ts** | `markItemLost`, `reportItemDamaged` |
| Checkout/checkin/holds | **circulation.ts** | `staffCheckoutItem`, `renewCheckout` |
| Fines & payments | **fines.ts** | `recordPayment`, `createPaymentPlan` |
| Reports & dashboard | **analytics.ts** | `getStaffDashboardStats`, `generateReport` |
| Catalog items | **catalog.ts** | `createCatalogItem`, `deleteCatalogItem` |

---

## Import Patterns

### Old Style (Still Works)
```typescript
// Import from main staff-api barrel
import { searchPatrons, type Patron } from '@/api/staff-api'

// This still works and will work forever
// No need to change existing code
```

### New Style (Recommended for New Code)
```typescript
// Import from specific domain module
import { searchPatrons, type Patron } from '@/api/staff-api/patrons'

// Better tree-shaking, clearer intent
// Recommended for new features
```

### Mixed Style (Also Fine)
```typescript
// Can mix both styles if needed
import { searchPatrons } from '@/api/staff-api/patrons'
import { createPaymentPlan } from '@/api/staff-api/fines'
import { getStaffDashboardStats } from '@/api/staff-api/analytics'

// Only works if module clearly defines where function lives
```

---

## Patron Management Examples

### Search for Patrons
```typescript
import { searchPatrons, type PatronSearchResult } from '@/api/staff-api/patrons'

async function findPatrons(token: string) {
  try {
    const results: PatronSearchResult = await searchPatrons(token, 'john', {
      sortBy: 'member_date',
      sortDirection: 'desc',
      memberSinceFrom: '2023-01-01',
    })

    console.log(`Found ${results.total} patrons`)
    results.patrons.forEach(patron => {
      console.log(`${patron.first_name} ${patron.last_name} (${patron.email})`)
    })
  } catch (error) {
    console.error('Search failed:', error)
  }
}
```

### Create New Patron
```typescript
import { createPatron, type Patron } from '@/api/staff-api/patrons'

async function registerNewPatron(token: string) {
  try {
    const patron: Patron = await createPatron(token, {
      email: 'john@example.com',
      first_name: 'John',
      last_name: 'Doe',
      phone: '555-1234',
      address: '123 Main St',
    })

    console.log(`Created patron: ${patron.id}`)
    return patron
  } catch (error) {
    console.error('Failed to create patron:', error)
    throw error
  }
}
```

### Block Patron
```typescript
import { blockPatron } from '@/api/staff-api/patrons'

async function blockPatronAccount(token: string, patronId: number, reason: string) {
  try {
    const response = await blockPatron(token, patronId, reason)
    console.log('Patron blocked:', response.message)
  } catch (error) {
    console.error('Failed to block patron:', error)
  }
}
```

### Get Patron Family/Linked Accounts
```typescript
import { getPatronFamily, type PatronFamilyResponse } from '@/api/staff-api/patrons'

async function viewFamilyAccounts(token: string, patronId: number) {
  try {
    const family: PatronFamilyResponse = await getPatronFamily(token, patronId)

    console.log('Parent:', family.parent_guardian?.first_name)
    console.log('Children:', family.children.length)
  } catch (error) {
    console.error('Failed to fetch family:', error)
  }
}
```

### Bulk Operations
```typescript
import { bulkWaiveFines } from '@/api/staff-api/patrons'

async function waiveLateFees(token: string, patronIds: number[]) {
  try {
    const response = await bulkWaiveFines(token, patronIds, 'Summer amnesty')
    console.log(`Waived fines for ${response.patrons_processed} patrons`)
    console.log(`Total waived: $${response.total_amount_waived}`)
  } catch (error) {
    console.error('Bulk operation failed:', error)
  }
}
```

---

## Fine Management Examples

### Record Payment
```typescript
import { recordPayment, type PaymentMethod } from '@/api/staff-api/fines'

async function acceptFinePayment(
  token: string,
  fineId: number,
  amount: number,
  method: PaymentMethod
) {
  try {
    await recordPayment(token, fineId, amount, method, 'RCPT-12345')
    console.log(`Payment recorded: $${amount} via ${method}`)
  } catch (error) {
    console.error('Payment failed:', error)
  }
}
```

### Set Up Payment Plan
```typescript
import { createPaymentPlan } from '@/api/staff-api/fines'

async function createPaymentArrangement(
  token: string,
  patronId: number,
  totalAmount: number
) {
  try {
    const plan = await createPaymentPlan(token, patronId, totalAmount, {
      frequency: 'monthly',
      installment_amount: 25.00,
    })

    console.log(`Payment plan created: ${plan.id}`)
    console.log(`Installment: $${plan.installment_amount} ${plan.frequency}`)
  } catch (error) {
    console.error('Failed to create payment plan:', error)
  }
}
```

### Waive Fine
```typescript
import { waiveFine } from '@/api/staff-api/fines'

async function writeOffFine(token: string, fineId: number, reason: string) {
  try {
    await waiveFine(token, fineId, reason)
    console.log('Fine waived')
  } catch (error) {
    console.error('Failed to waive fine:', error)
  }
}
```

---

## Circulation Examples

### Checkout Item
```typescript
import { staffCheckoutItem, type PatronCheckout } from '@/api/staff-api/circulation'

async function checkoutBook(token: string, patronId: number, barcode: string) {
  try {
    const checkout: PatronCheckout = await staffCheckoutItem(token, patronId, barcode)
    console.log(`Checked out: ${checkout.item_title}`)
    console.log(`Due: ${checkout.due_date}`)
  } catch (error) {
    console.error('Checkout failed:', error)
  }
}
```

### Renew All Checkouts
```typescript
import { renewAllCheckouts } from '@/api/staff-api/circulation'

async function renewPatronItems(token: string, patronId: number) {
  try {
    const result = await renewAllCheckouts(token, patronId)
    console.log(`Renewed: ${result.renewed_count}`)
    if (result.failed_count > 0) {
      console.log(`Failed: ${result.failed_count}`)
      result.failures.forEach(f => {
        console.log(`- ${f.item_title}: ${f.reason}`)
      })
    }
  } catch (error) {
    console.error('Renewal failed:', error)
  }
}
```

### Place Hold
```typescript
import { placeHoldForPatron } from '@/api/staff-api/circulation'

async function reserveItem(token: string, patronId: number, itemId: number) {
  try {
    const response = await placeHoldForPatron(token, patronId, itemId)
    console.log(`Hold placed: position ${response.hold.queue_position}`)
  } catch (error) {
    console.error('Hold failed:', error)
  }
}
```

---

## Lost & Damaged Item Examples

### Report Lost Item
```typescript
import { markItemLost } from '@/api/staff-api/lost-damaged'

async function reportMissingItem(
  token: string,
  checkoutId: number,
  customCost?: number
) {
  try {
    const response = await markItemLost(token, {
      checkout_id: checkoutId,
      lost_type: 'lost_by_patron',
      report_notes: 'Customer found it missing from home',
      custom_replacement_cost: customCost,
    })

    console.log(`Item marked lost: $${response.replacement_cost?.total}`)
  } catch (error) {
    console.error('Failed to mark item lost:', error)
  }
}
```

### Report Damage
```typescript
import { reportItemDamaged } from '@/api/staff-api/lost-damaged'

async function reportDamagedItem(token: string, checkoutId: number) {
  try {
    const response = await reportItemDamaged(token, {
      checkout_id: checkoutId,
      damage_description: 'Water damage to cover',
      damage_types: ['water_damage'],
    })

    console.log('Damage reported, awaiting assessment')
  } catch (error) {
    console.error('Failed to report damage:', error)
  }
}
```

### Process Found Item
```typescript
import { processFoundItem } from '@/api/staff-api/lost-damaged'

async function foundMissingItem(token: string, lostRecordId: number) {
  try {
    const response = await processFoundItem(token, {
      lost_record_id: lostRecordId,
      found_condition: 'Good condition',
    })

    console.log('Item restored to collection')
    console.log(`Patron credited: $${response.credit_amount}`)
  } catch (error) {
    console.error('Failed to process found item:', error)
  }
}
```

---

## Analytics & Dashboard Examples

### Get Dashboard Stats
```typescript
import { getStaffDashboardStats } from '@/api/staff-api/analytics'

async function loadDashboard(token: string) {
  try {
    const stats = await getStaffDashboardStats(token)

    console.log(`Checkouts Today: ${stats.checkouts_today}`)
    console.log(`Returns Today: ${stats.returns_today}`)
    console.log(`Overdue Items: ${stats.overdue_items}`)
    console.log(`Outstanding Fines: $${stats.outstanding_fines_total}`)
  } catch (error) {
    console.error('Failed to load dashboard:', error)
  }
}
```

### Generate Report
```typescript
import { generateCirculationReport } from '@/api/staff-api/analytics'

async function getMonthlyReport(token: string, month: string) {
  try {
    const report = await generateCirculationReport(
      token,
      `2024-${month}-01`,
      `2024-${month}-30`
    )

    console.log(`Checkouts: ${report.checkout_count}`)
    console.log(`Returns: ${report.return_count}`)
  } catch (error) {
    console.error('Report generation failed:', error)
  }
}
```

---

## Staff & User Management Examples

### Create User
```typescript
import { createUser, type CreateUserData } from '@/api/staff-api/staff-management'

async function addStaffMember(token: string) {
  try {
    const userData: CreateUserData = {
      email: 'staff@example.com',
      password: 'TempPassword123!',
      first_name: 'Jane',
      last_name: 'Smith',
      role: 'STAFF',
    }

    const user = await createUser(token, userData)
    console.log(`User created: ${user.id}`)
  } catch (error) {
    console.error('Failed to create user:', error)
  }
}
```

### Search Users
```typescript
import { searchUsers } from '@/api/staff-api/staff-management'

async function findStaffMembers(token: string, query: string) {
  try {
    const results = await searchUsers(token, query, {
      sort_by: 'name',
      role: 'STAFF',
    })

    results.users.forEach(user => {
      console.log(`${user.first_name} (${user.role})`)
    })
  } catch (error) {
    console.error('Search failed:', error)
  }
}
```

### Lock User Account
```typescript
import { lockUser } from '@/api/staff-api/staff-management'

async function lockAccount(token: string, userId: number, reason: string) {
  try {
    await lockUser(token, userId, reason)
    console.log('Account locked')
  } catch (error) {
    console.error('Failed to lock account:', error)
  }
}
```

### Manage Roles
```typescript
import { getRoles, createRole } from '@/api/staff-api/staff-management'

async function setupRoles(token: string) {
  try {
    // Get existing roles
    const roles = await getRoles(token)
    console.log(`Found ${roles.length} roles`)

    // Create new role if needed
    const newRole = await createRole(token, {
      name: 'Outreach Staff',
      description: 'Staff managing community outreach',
      permissions: ['view_patrons', 'create_events'],
    })

    console.log(`Created role: ${newRole.name}`)
  } catch (error) {
    console.error('Role management failed:', error)
  }
}
```

---

## Error Handling Best Practices

### Basic Error Handling
```typescript
import { isApiError } from '@/lib/api-client'

async function safeOperation(token: string) {
  try {
    const result = await someStaffApiFunction(token)
    return result
  } catch (error: unknown) {
    if (isApiError(error)) {
      // Handle API error
      console.error(`API Error (${error.status}): ${error.userMessage}`)
      // Show user-friendly message
      alert(error.userMessage)
    } else {
      // Handle other errors
      console.error('Unexpected error:', error)
      alert('An unexpected error occurred')
    }
  }
}
```

### Advanced Error Handling
```typescript
import { isApiError, type ApiError } from '@/lib/api-client'

async function advancedOperation(token: string, patronId: number) {
  try {
    const patron = await getPatron(token, patronId)
    return patron
  } catch (error: unknown) {
    if (isApiError(error)) {
      const apiError = error as ApiError

      // Different handling for different error types
      if (apiError.isAuthError) {
        console.error('Authentication failed - redirect to login')
        redirectToLogin()
      } else if (apiError.isNetworkError) {
        console.error('Network error - check connection')
        showNetworkErrorDialog()
      } else if (apiError.isServerError) {
        console.error('Server error - try again later')
        showServerErrorDialog()
      } else {
        console.error(`API Error: ${apiError.detail}`)
        showErrorDialog(apiError.userMessage)
      }
    } else {
      console.error('Unexpected error:', error)
    }
    throw error
  }
}
```

---

## React Component Examples

### Patron Search Component
```typescript
import React, { useState } from 'react'
import { searchPatrons, type Patron } from '@/api/staff-api/patrons'

export function PatronSearchComponent() {
  const [results, setResults] = useState<Patron[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSearch = async (query: string, token: string) => {
    setLoading(true)
    setError(null)

    try {
      const result = await searchPatrons(token, query)
      setResults(result.patrons)
    } catch (err) {
      setError('Failed to search patrons')
      setResults([])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      {error && <p className="error">{error}</p>}
      {loading && <p>Searching...</p>}
      <ul>
        {results.map(patron => (
          <li key={patron.id}>
            {patron.first_name} {patron.last_name}
          </li>
        ))}
      </ul>
    </div>
  )
}
```

### Fine Payment Component
```typescript
import React, { useState } from 'react'
import { recordPayment, type PaymentMethod, type Fine } from '@/api/staff-api/fines'

export function FinePaymentComponent({ fine, token }: { fine: Fine; token: string }) {
  const [amount, setAmount] = useState(fine.balance)
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const [loading, setLoading] = useState(false)

  const handlePayment = async () => {
    setLoading(true)

    try {
      await recordPayment(token, fine.id, amount, method)
      alert('Payment recorded successfully')
      // Refresh fine data
    } catch (error) {
      alert('Payment failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <p>Fine Balance: ${fine.balance}</p>

      <input
        type="number"
        value={amount}
        onChange={e => setAmount(parseFloat(e.target.value))}
        placeholder="Amount"
      />

      <select value={method} onChange={e => setMethod(e.target.value as PaymentMethod)}>
        <option value="cash">Cash</option>
        <option value="card">Card</option>
        <option value="check">Check</option>
        <option value="online">Online</option>
      </select>

      <button onClick={handlePayment} disabled={loading}>
        {loading ? 'Processing...' : 'Record Payment'}
      </button>
    </div>
  )
}
```

---

## Testing Examples

### Jest Test for Patron Search
```typescript
import { searchPatrons } from '@/api/staff-api/patrons'
import * as apiClient from '@/lib/api-client'

jest.mock('@/lib/api-client')

describe('Patron Search', () => {
  it('should search patrons', async () => {
    const mockResults = {
      patrons: [{ id: 1, first_name: 'John' }],
      total: 1,
      page: 1,
      per_page: 10,
    }

    jest.spyOn(apiClient, 'fetchApi').mockResolvedValue(mockResults)

    const results = await searchPatrons('token', 'john')

    expect(results.total).toBe(1)
    expect(results.patrons[0].first_name).toBe('John')
  })
})
```

### Integration Test
```typescript
describe('Staff API Integration', () => {
  it('should perform complete checkout flow', async () => {
    const token = 'test-token'

    // Search patron
    const patrons = await searchPatrons(token, 'test')
    const patron = patrons.patrons[0]

    // Checkout item
    const checkout = await staffCheckoutItem(token, patron.id, 'TEST-BARCODE')
    expect(checkout.due_date).toBeDefined()

    // Check fines
    const fines = await getFines(token, patron.id)
    expect(Array.isArray(fines)).toBe(true)
  })
})
```

---

## TypeScript Type Examples

### Using Type Definitions
```typescript
import {
  type Patron,
  type PatronStatus,
  type Fine,
  type FineStatus,
  type PaymentMethod,
  type LostItemRecord,
} from '@/api/staff-api'

// Function with proper typing
async function processPatron(
  token: string,
  patron: Patron,
  action: PatronStatus
): Promise<void> {
  // IDE provides autocomplete
  if (patron.is_active) {
    // Handle active patron
  }
}

// Type checking for payment
async function recordPayment(
  fineId: number,
  amount: number,
  method: PaymentMethod // 'cash' | 'card' | 'check' | 'online' | 'other'
): Promise<void> {
  // TypeScript ensures valid payment method
}

// Working with lost items
async function updateLostItem(item: LostItemRecord): Promise<void> {
  // Access typed properties safely
  console.log(item.status) // LostItemStatus type
  console.log(item.replacement_cost) // number
}
```

---

## Common Patterns

### Pattern 1: Load, Transform, Display
```typescript
async function displayPatronInfo(token: string, patronId: number) {
  try {
    // Load
    const patron = await getPatron(token, patronId)

    // Transform
    const displayName = `${patron.first_name} ${patron.last_name}`
    const accountStatus = patron.is_active ? 'Active' : 'Inactive'

    // Display
    console.log(`${displayName} (${accountStatus})`)
    console.log(`Email: ${patron.email}`)
    console.log(`Fines: $${patron.fines_balance}`)
  } catch (error) {
    console.error('Failed to display patron:', error)
  }
}
```

### Pattern 2: Batch Operations
```typescript
async function processMultiplePatrons(
  token: string,
  patronIds: number[],
  action: (id: number) => Promise<void>
) {
  const results = { success: 0, failed: 0 }

  for (const id of patronIds) {
    try {
      await action(id)
      results.success++
    } catch (error) {
      results.failed++
      console.error(`Failed for patron ${id}:`, error)
    }
  }

  console.log(`Processed: ${results.success} succeeded, ${results.failed} failed`)
  return results
}
```

### Pattern 3: Conditional Logic
```typescript
async function handlePatron(token: string, patron: Patron) {
  // Check patron status and take action
  if (patron.patron_status === 'blocked') {
    console.log('Patron is blocked')
  } else if (patron.fines_balance > 100) {
    // Handle high fines
    const plan = await createPaymentPlan(token, patron.id, patron.fines_balance)
  } else if (patron.current_checkouts > 20) {
    // Handle high checkout count
    await sendNotification(token, patron.id, 'Nearing checkout limit')
  } else {
    // Normal operations
    await staffCheckoutItem(token, patron.id, 'BARCODE')
  }
}
```

---

## Troubleshooting

### Import Error: "Cannot find module"
```typescript
// WRONG (module doesn't exist)
import { something } from '@/api/staff-api/not-a-module'

// RIGHT (module exists)
import { something } from '@/api/staff-api/patrons'
```

### Type Not Found
```typescript
// WRONG
import { Patron } from '@/api/staff-api/fines'

// RIGHT (Patron is in patrons module)
import { type Patron } from '@/api/staff-api/patrons'
```

### Old Import Still Works
```typescript
// This still works (uses barrel export)
import { Patron } from '@/api/staff-api'

// But this is clearer (specific module)
import { type Patron } from '@/api/staff-api/patrons'
```

---

## Cheat Sheet

```typescript
// PATRONS
import { searchPatrons, getPatron, createPatron, blockPatron } from '@/api/staff-api/patrons'

// CIRCULATION
import { staffCheckoutItem, renewCheckout, placeHoldForPatron } from '@/api/staff-api/circulation'

// FINES
import { recordPayment, createPaymentPlan, waiveFine } from '@/api/staff-api/fines'

// LOST & DAMAGED
import { markItemLost, reportItemDamaged, getMendingQueue } from '@/api/staff-api/lost-damaged'

// ANALYTICS
import { getStaffDashboardStats, generateReport } from '@/api/staff-api/analytics'

// STAFF
import { createUser, getRoles, lockUser } from '@/api/staff-api/staff-management'

// CATALOG
import { createCatalogItem, updateCatalogItem } from '@/api/staff-api/catalog'

// UTILITIES
import { fetchApi, isApiError } from '@/lib/api-client'
```

---

## Summary

The refactored staff-api structure provides:

1. **Clear Organization:** Each module has single responsibility
2. **Easy Navigation:** Find functions by module name
3. **Better Typing:** Clearer types from domain modules
4. **Backward Compatible:** Old imports continue to work
5. **Future Ready:** Easy to add new domains
6. **Team Friendly:** Clear structure for collaboration

**Remember:**
- Old imports work forever ✓
- New code should use direct imports ✓
- All types available from both import paths ✓
- Error handling is consistent ✓
- Ask for help if unclear ✓

---

**Date:** February 16, 2026
**Status:** READY FOR USE
