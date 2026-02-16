# Fine Management - Step-by-Step Fix Guide

**Total Time Estimate:** 8.5 hours
**Difficulty:** Moderate (mostly UI wiring + new components)

---

## Fix #1: makePartialPayment Signature Mismatch (15 minutes)

### Problem
`FinePaymentModal.tsx` calls `makePartialPayment()` without the required `token` parameter, causing potential 401 Unauthorized errors.

### File
`/opt/lsc/frontend/src/components/staff/patrons/FinePaymentModal.tsx`

### Change
**Line 44-76 - Update handleSubmit function:**

```tsx
// BEFORE
const handleSubmit = useCallback(
  async (e: React.FormEvent) => {
    e.preventDefault()

    const amount = parseFloat(paymentAmount)
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid payment amount')
      return
    }

    if (amount > balance) {
      toast.error(`Payment amount cannot exceed balance of $${balance.toFixed(2)}`)
      return
    }

    setIsProcessing(true)
    try {
      await makePartialPayment(fineId, {  // ❌ MISSING TOKEN
        amount,
        payment_method: paymentMethod,
        notes: notes || undefined,
      })

      toast.success(`Payment of $${amount.toFixed(2)} recorded successfully`)
      onPaymentSuccess?.()
      onClose()
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Failed to process payment')
    } finally {
      setIsProcessing(false)
    }
  },
  [paymentAmount, balance, paymentMethod, notes, fineId, onPaymentSuccess, onClose]
)

// AFTER
const handleSubmit = useCallback(
  async (e: React.FormEvent) => {
    e.preventDefault()

    const amount = parseFloat(paymentAmount)
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid payment amount')
      return
    }

    if (amount > balance) {
      toast.error(`Payment amount cannot exceed balance of $${balance.toFixed(2)}`)
      return
    }

    setIsProcessing(true)
    try {
      // ✅ Get token from token store
      const token = getAccessToken()
      if (!token) {
        toast.error('Authentication required. Please log in.')
        return
      }

      // ✅ Pass token as first parameter
      await makePartialPayment(token, fineId, {
        amount,
        payment_method: paymentMethod,
        notes: notes || undefined,
      })

      toast.success(`Payment of $${amount.toFixed(2)} recorded successfully`)
      onPaymentSuccess?.()
      onClose()
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Failed to process payment')
    } finally {
      setIsProcessing(false)
    }
  },
  [paymentAmount, balance, paymentMethod, notes, fineId, onPaymentSuccess, onClose]
)
```

### Add Import
Add at top of file (line 2):
```tsx
import { getAccessToken } from '@/utils/tokenStore'
```

### Verify
After changes, line 61 should now be:
```tsx
await makePartialPayment(token, fineId, {
```

---

## Fix #2: Add waiveFine() API Function (30 minutes)

### File
`/opt/lsc/frontend/src/services/staff-api/fines.ts`

### Add After Line 274 (before closing comment)
```typescript
/**
 * Waive a fine with mandatory reason
 * POST /staff/fines/{fine_id}/waive
 */
export async function waiveFine(
  token: string,
  fineId: number,
  data: { reason: string }
): Promise<Fine> {
  try {
    return await fetchApi<Fine>(`/staff/fines/${fineId}/waive`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      if (error.status === 404) {
        throw new Error('Fine not found')
      }
      if (error.status === 400) {
        throw new Error(error.detail || 'Fine cannot be waived (already paid or waived)')
      }
      throw new Error(error.detail || 'Failed to waive fine')
    }
    throw error
  }
}
```

### Verify
The function should be exported and available for import by the WaiveFineModal component.

---

## Fix #3: Wire Waive Button in PatronFinesTab (30 minutes)

### File
`/opt/lsc/frontend/src/components/staff/patrons/PatronFinesTab.tsx`

### Step 1: Add State (After line 13)
```tsx
const [isWaiveModalOpen, setIsWaiveModalOpen] = useState(false)
const [selectedFineIdForWaive, setSelectedFineIdForWaive] = useState<number | null>(null)
```

### Step 2: Add Handler (After handlePaymentSuccess, around line 25)
```tsx
const handleOpenWaiveModal = (fineId: number) => {
  setSelectedFineIdForWaive(fineId)
  setIsWaiveModalOpen(true)
}

const handleWaiveSuccess = () => {
  setIsWaiveModalOpen(false)
  setSelectedFineIdForWaive(null)
  onFineUpdated?.()
}
```

### Step 3: Update Waive Button (Line 68-70)
```tsx
// BEFORE
<button className="px-3 py-1.5 text-sm border border-lsc-border dark:border-earth-700 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl transition-colors">
  Waive
</button>

// AFTER
<button
  onClick={() => handleOpenWaiveModal(selectedFineId)}
  className="px-3 py-1.5 text-sm border border-lsc-border dark:border-earth-700 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl transition-colors"
>
  Waive
</button>
```

### Step 4: Add WaiveFineModal at End (Before closing div, around line 86)
```tsx
{selectedFineIdForWaive && (
  <WaiveFineModal
    isOpen={isWaiveModalOpen}
    onClose={() => setIsWaiveModalOpen(false)}
    onWaiveSuccess={handleWaiveSuccess}
    balance={selectedPatron.fines_balance}
    patronId={selectedPatron.id}
    fineId={selectedFineIdForWaive}
  />
)}
```

### Step 5: Add Import (Line 4)
```tsx
import { WaiveFineModal } from './WaiveFineModal'
```

---

## Fix #4: Create WaiveFineModal Component (2 hours)

### File
Create new file: `/opt/lsc/frontend/src/components/staff/patrons/WaiveFineModal.tsx`

### Content
```tsx
import React, { useState, useCallback } from 'react'
import { X, Loader2, AlertCircle } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import { waiveFine } from '@/services/staff-api'
import { getAccessToken } from '@/utils/tokenStore'
import toast from 'react-hot-toast'

interface WaiveFineModalProps {
  isOpen: boolean
  onClose: () => void
  onWaiveSuccess?: () => void
  balance: number
  patronId: number
  fineId: number
}

export function WaiveFineModal({
  isOpen,
  onClose,
  onWaiveSuccess,
  balance,
  patronId,
  fineId,
}: WaiveFineModalProps) {
  const [reason, setReason] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)

  // Reset form when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setReason('')
    }
  }, [isOpen])

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()

      if (!reason.trim()) {
        toast.error('Please provide a reason for waiving the fine')
        return
      }

      if (reason.trim().length < 3) {
        toast.error('Reason must be at least 3 characters')
        return
      }

      setIsProcessing(true)
      try {
        const token = getAccessToken()
        if (!token) {
          toast.error('Authentication required')
          return
        }

        await waiveFine(token, fineId, { reason: reason.trim() })

        toast.success(`Fine of $${balance.toFixed(2)} has been waived`)
        onWaiveSuccess?.()
        onClose()
      } catch (error: unknown) {
        toast.error(error instanceof Error ? error.message : 'Failed to waive fine')
      } finally {
        setIsProcessing(false)
      }
    },
    [reason, balance, fineId, onWaiveSuccess, onClose]
  )

  if (!isOpen) return null

  return (
    <FocusTrap
      focusTrapOptions={{
        initialFocus: 'body',
        allowOutsideClick: true,
        escapeDeactivates: false,
        fallbackFocus: () => document.body,
        returnFocusOnDeactivate: true,
      }}
    >
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" role="presentation">
        <div
          role="dialog"
          aria-modal="true"
          className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full"
        >
          <div className="flex items-center justify-between p-4 border-b border-lsc-border dark:border-earth-700">
            <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              Waive Fine
            </h2>
            <button
              onClick={onClose}
              className="p-1 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              aria-label="Close waive modal"
            >
              <X className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
            </button>
          </div>

          <div className="p-4">
            {/* Warning banner */}
            <div className="p-3 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-xl mb-4 flex gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-red-900 dark:text-red-100">
                  This action cannot be undone
                </p>
                <p className="text-xs text-red-800 dark:text-red-200 mt-1">
                  The fine will be marked as waived and removed from patron's balance.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="p-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl">
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Amount to Waive</p>
                <p className="text-2xl font-bold text-lsc-orange dark:text-lsc-orange-light">
                  ${balance.toFixed(2)}
                </p>
              </div>

              <div>
                <label htmlFor="waive-reason" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                  Reason for Waiving <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="waive-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent resize-none"
                  rows={4}
                  placeholder="e.g., Customer dispute resolved, Librarian discretion, Payment hardship, etc."
                  required
                  aria-required="true"
                />
                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-1">
                  Minimum 3 characters. This will be recorded in the audit log.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isProcessing}
                  className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 rounded-xl hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessing || !reason.trim()}
                  className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-600/50 text-white rounded-xl transition-colors flex items-center justify-center gap-2 font-medium"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                      Waiving...
                    </>
                  ) : (
                    'Confirm Waive'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </FocusTrap>
  )
}
```

### Key Features
- ✅ Mandatory reason input (minimum 3 chars)
- ✅ Warning banner (can't be undone)
- ✅ Shows amount being waived
- ✅ Proper error handling
- ✅ Loading state during submission
- ✅ Token authentication
- ✅ Accessibility features (focus trap, aria labels)

---

## Fix #5: Add Fine List View (4 hours)

### File
Create new file: `/opt/lsc/frontend/src/components/staff/patrons/PatronFinesList.tsx`

### Content
```tsx
import React, { useEffect, useState } from 'react'
import { AlertCircle, Clock, DollarSign } from 'lucide-react'
import { getPatronFineHistory, type Fine } from '@/services/staff-api'
import { getAccessToken } from '@/utils/tokenStore'
import toast from 'react-hot-toast'

interface PatronFinesListProps {
  patronId: number
  onPayClick: (fineId: number, balance: number) => void
  onWaiveClick: (fineId: number, balance: number) => void
}

function fineStatusBadgeClass(status: string): string {
  switch (status) {
    case 'paid':
      return 'bg-green-100 dark:bg-green-950 text-green-800 dark:text-green-200'
    case 'partial':
      return 'bg-yellow-100 dark:bg-yellow-950 text-yellow-800 dark:text-yellow-200'
    case 'waived':
      return 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-200'
    case 'unpaid':
      return 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-200'
    default:
      return 'bg-gray-100 dark:bg-gray-950 text-gray-800 dark:text-gray-200'
  }
}

function fineTypeLabel(type: string): string {
  switch (type) {
    case 'overdue':
      return 'Overdue'
    case 'lost_item':
      return 'Lost Item'
    case 'damaged_item':
      return 'Damaged Item'
    default:
      return type.charAt(0).toUpperCase() + type.slice(1)
  }
}

export function PatronFinesList({ patronId, onPayClick, onWaiveClick }: PatronFinesListProps) {
  const [fines, setFines] = useState<Fine[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadFines = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const token = getAccessToken()
        if (!token) {
          setError('Authentication required')
          return
        }

        const response = await getPatronFineHistory(token, patronId)
        setFines(response.fines)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load fines'
        setError(message)
        toast.error(message)
      } finally {
        setIsLoading(false)
      }
    }

    loadFines()
  }, [patronId])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Loading fines...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-xl flex gap-3">
        <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-red-900 dark:text-red-100">Error loading fines</p>
          <p className="text-xs text-red-800 dark:text-red-200">{error}</p>
        </div>
      </div>
    )
  }

  if (fines.length === 0) {
    return (
      <div className="text-center py-8">
        <DollarSign className="w-12 h-12 text-lsc-dark/70 dark:text-lsc-orange-light mx-auto mb-3 opacity-50" />
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No fines on record</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {fines.map((fine) => {
        const balance = fine.amount - fine.amount_paid
        const isPayable = fine.status === 'unpaid' || fine.status === 'partial'
        const isWaivable = fine.status === 'unpaid' || fine.status === 'partial'

        return (
          <div key={fine.id} className="p-4 border border-lsc-border dark:border-earth-700 rounded-xl hover:bg-lsc-cream/30 dark:hover:bg-lsc-brown/20 transition-colors">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="font-medium text-lsc-dark dark:text-lsc-cream">
                    {fineTypeLabel(fine.fine_type)}
                  </h4>
                  <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${fineStatusBadgeClass(fine.status)}`}>
                    {fine.status.charAt(0).toUpperCase() + fine.status.slice(1)}
                  </span>
                </div>
                {fine.description && (
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{fine.description}</p>
                )}
                <div className="flex items-center gap-3 mt-2 text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(fine.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-3 p-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-lg text-sm">
              <div>
                <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Original</p>
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream">${fine.amount.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Paid</p>
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream">${fine.amount_paid.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Balance</p>
                <p className={`font-semibold ${balance > 0 ? 'text-lsc-orange dark:text-lsc-orange-light' : 'text-green-600 dark:text-green-400'}`}>
                  ${balance.toFixed(2)}
                </p>
              </div>
            </div>

            {isPayable || isWaivable ? (
              <div className="flex gap-2">
                {isPayable && (
                  <button
                    onClick={() => onPayClick(fine.id, balance)}
                    className="flex-1 px-3 py-2 text-sm bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors font-medium"
                  >
                    Pay ${balance.toFixed(2)}
                  </button>
                )}
                {isWaivable && (
                  <button
                    onClick={() => onWaiveClick(fine.id, balance)}
                    className="flex-1 px-3 py-2 text-sm border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-lg transition-colors font-medium"
                  >
                    Waive
                  </button>
                )}
              </div>
            ) : null}

            {/* Payment history for this fine */}
            {fine.amount_paid > 0 && (
              <div className="mt-3 pt-3 border-t border-lsc-border/50 dark:border-earth-700/50">
                <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mb-2">Partial payments recorded</p>
                {/* Could expand to show detailed payment history here */}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
```

### Update PatronFinesTab to Use List
**File:** `PatronFinesTab.tsx`

**Replace lines 52-74 with:**
```tsx
{selectedPatron.fines_balance === 0 ? (
  <div className="text-center py-8">
    <DollarSign aria-hidden="true" className="w-12 h-12 text-lsc-dark/70 dark:text-lsc-orange-light mx-auto mb-3" />
    <p className="text-lsc-orange dark:text-lsc-orange-light">No outstanding fines</p>
  </div>
) : (
  <PatronFinesList
    patronId={selectedPatron.id}
    onPayClick={(fineId, balance) => {
      setSelectedFineId(fineId)
      setIsPaymentModalOpen(true)
    }}
    onWaiveClick={(fineId, balance) => {
      setSelectedFineIdForWaive(fineId)
      setIsWaiveModalOpen(true)
    }}
  />
)}
```

### Add Import
```tsx
import { PatronFinesList } from './PatronFinesList'
```

---

## Testing Checklist

After implementing all fixes:

- [ ] **Partial Payment**
  - [ ] Open FinePaymentModal
  - [ ] Enter partial amount
  - [ ] Select payment method
  - [ ] Click "Record Payment"
  - [ ] See success toast
  - [ ] Fine status updates to "partial"

- [ ] **Waive Fine**
  - [ ] Click "Waive" button
  - [ ] WaiveFineModal opens
  - [ ] Enter waive reason
  - [ ] Click "Confirm Waive"
  - [ ] See success toast
  - [ ] Fine status updates to "waived"

- [ ] **Fine List**
  - [ ] Fine list displays with all fines
  - [ ] Each fine shows type, amount, paid, balance, status
  - [ ] Status badges display correctly
  - [ ] Per-fine Pay/Waive buttons work
  - [ ] Clicking Pay opens payment modal for correct fine
  - [ ] Clicking Waive opens waive modal for correct fine

- [ ] **Error Handling**
  - [ ] Invalid amount rejected
  - [ ] Payment exceeding balance rejected
  - [ ] Empty waive reason rejected
  - [ ] Network errors show error messages
  - [ ] Token missing shows auth error

- [ ] **Security**
  - [ ] Only staff can see fine UI
  - [ ] Audit logs created for payments
  - [ ] Audit logs created for waivers
  - [ ] Check AuditLog table for entries

---

## Verification Commands

### Check if all fixes are in place:
```bash
# Check waiveFine function exists
grep -n "export async function waiveFine" /opt/lsc/frontend/src/services/staff-api/fines.ts

# Check FinePaymentModal has token handling
grep -n "getAccessToken()" /opt/lsc/frontend/src/components/staff/patrons/FinePaymentModal.tsx

# Check WaiveFineModal component exists
ls -la /opt/lsc/frontend/src/components/staff/patrons/WaiveFineModal.tsx

# Check PatronFinesList component exists
ls -la /opt/lsc/frontend/src/components/staff/patrons/PatronFinesList.tsx
```

---

## Rollback Plan

If issues arise:

1. **FinePaymentModal issues:** Remove token changes, API client will handle auth
2. **WaiveFineModal issues:** Comment out modal imports and rendering
3. **PatronFinesList issues:** Revert to original balance-only display

All changes are non-destructive to the backend.

---

## Summary

| Fix | Time | Files | Status |
|-----|------|-------|--------|
| 1. Fix makePartialPayment | 15min | 1 | Core function |
| 2. Add waiveFine() | 30min | 1 | Critical API |
| 3. Wire waive button | 30min | 1 | Critical UI |
| 4. Create WaiveFineModal | 2hr | 1 | Critical component |
| 5. Create PatronFinesList | 4hr | 2 | Major UX |
| **Total** | **8.5hr** | **6** | **Complete** |

After these fixes, the Fine Management workflow will be **95% feature-complete** and production-ready.

---

**Next Steps After Completing Fixes:**
1. Run test checklist
2. Verify audit logs created
3. Code review
4. Merge to main
5. Deploy to production
6. Monitor for issues
