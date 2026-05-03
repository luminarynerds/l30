/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useRef, useState, useId } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Check, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { placeHold, type CatalogItem } from '@/api/api'
import { listBranches } from '@/api/branch-api'
import { useAuth } from '@/contexts/AuthContext'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'
import { formatItemType } from './ItemOverview'
import { useRelatedFormats } from '../hooks/useRelatedFormats'
import { Button } from '@/components/ui/Button'
import { friendlyErrorMessage } from '@/utils/friendlyError'
import { useJourneyTracker } from '@/hooks/useJourneyTracker'
import { t } from '@/i18n'

interface PlaceHoldModalProps {
  item: CatalogItem
  onClose: () => void
  onSuccess: () => void
}

export function PlaceHoldModal({
  item,
  onClose,
  onSuccess,
}: PlaceHoldModalProps): React.ReactElement {
  const { explicitConfirmations, announceToScreenReader } = useUnifiedAccessibility()
  const { trackStage } = useJourneyTracker({ journeyType: 'search_to_hold' })
  const modalRef = useRef<HTMLDivElement>(null)
  const { formats } = useRelatedFormats(item)
  const [selectedItemId, setSelectedItemId] = useState(item.id)
  const [selectedBranchId, setSelectedBranchId] = useState<number | undefined>(undefined)
  const [mutationError, setMutationError] = useState('')
  const mutationErrorRef = useRef<HTMLParagraphElement>(null)
  const holdErrorId = useId()

  useEffect(() => {
    if (mutationError && mutationErrorRef.current) {
      mutationErrorRef.current.focus()
    }
  }, [mutationError])

  // Reset selected item if the modal item changes
  useEffect(() => setSelectedItemId(item.id), [item.id])

  const { data: branches } = useQuery({
    queryKey: ['branches-pickup'],
    queryFn: () => listBranches({ active_only: true }),
    staleTime: 300_000,
  })

  // Focus trap
  useEffect(() => {
    const modal = modalRef.current
    if (!modal) return

    const focusableElements = modal.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    const firstElement = focusableElements[0]
    const lastElement = focusableElements[focusableElements.length - 1]

    firstElement?.focus()
    trackStage('hold_initiated', { item_id: item.id, title: item.title })

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
      if (e.key === 'Tab') {
        if (e.shiftKey && document.activeElement === firstElement) {
          e.preventDefault()
          lastElement?.focus()
        } else if (!e.shiftKey && document.activeElement === lastElement) {
          e.preventDefault()
          firstElement?.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const { token } = useAuth()

  const mutation = useMutation({
    mutationFn: () => placeHold(token!, selectedItemId, selectedBranchId),
    onSuccess: () => {
      trackStage('hold_placed', { item_id: selectedItemId })
      toast.success(t('toast.indie.holdPlacedSuccessfully'))
      announceToScreenReader('Hold placed successfully')
      onSuccess()
      onClose()
    },
    onError: (error: Error) => {
      trackStage('hold_initiated', { item_id: selectedItemId }, 'HOLD_FAILED')
      const msg = friendlyErrorMessage(error)
      setMutationError(msg)
      toast.error(msg)
      announceToScreenReader('Failed to place hold')
    },
  })

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hold-modal-title"
    >
      <div
        ref={modalRef}
        className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full p-6"
      >
        <h2 id="hold-modal-title" className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          Place Hold
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          Would you like to place a hold on "{item.title}"?
        </p>
        {item.status !== 'available' && (
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4 p-3 bg-earth-50 dark:bg-earth-800/20 rounded-lg">
            This item is currently {item.status.replace('_', ' ')}. You will be notified when it
            becomes available. No pressure - take your time deciding.
          </p>
        )}
        {explicitConfirmations && (
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
            You can cancel this hold at any time from your account page.
          </p>
        )}
        {mutationError && (
          <p
            ref={mutationErrorRef}
            id={holdErrorId}
            tabIndex={-1}
            role="alert"
            className="text-sm text-red-600 dark:text-red-400 mt-1 mb-3"
          >
            {mutationError}
          </p>
        )}
        <div className="space-y-4 mb-4">
          <div>
            <label htmlFor="hold-format" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
              Format
            </label>
            <select
              id="hold-format"
              value={selectedItemId}
              onChange={(e) => { setSelectedItemId(Number(e.target.value)); if (mutationError) setMutationError('') }}
              aria-describedby={mutationError ? holdErrorId : undefined}
              className="w-full px-3 py-2 text-sm border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            >
              {formats.length > 0 ? (
                formats.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}{f.status === 'available' ? ' — Available' : ''}
                  </option>
                ))
              ) : (
                <option value={item.id}>{formatItemType(item.item_type)}</option>
              )}
            </select>
          </div>
          <div>
            <label htmlFor="pickup-location" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
              Pickup location
            </label>
            <select
              id="pickup-location"
              value={selectedBranchId ?? ''}
              onChange={(e) => setSelectedBranchId(e.target.value ? Number(e.target.value) : undefined)}
              aria-describedby={mutationError ? holdErrorId : undefined}
              className="w-full px-3 py-2 text-sm border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            >
              <option value="">Default (home branch)</option>
              {branches?.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button variant="primary"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
                Placing Hold...
              </>
            ) : (
              <>
                <Check aria-hidden="true" className="w-4 h-4" />
                Confirm Hold
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
