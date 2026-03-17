/**
 * OverDrive Availability Badge
 * Displays availability status for OverDrive titles in catalog search results
 */
import React, { useEffect, useState } from 'react'
import { Smartphone, Clock, Loader2, CheckCircle } from 'lucide-react'
import { getOverDriveAvailability, OverDriveAvailability } from '../../api/overdrive-api'

interface OverDriveAvailabilityBadgeProps {
  overdriveId: string
  compact?: boolean
}

export const OverDriveAvailabilityBadge: React.FC<OverDriveAvailabilityBadgeProps> = ({
  overdriveId,
  compact = false,
}) => {
  const [availability, setAvailability] = useState<OverDriveAvailability | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    async function fetchAvailability() {
      setLoading(true)
      try {
        const data = await getOverDriveAvailability(overdriveId)
        if (mounted) {
          setAvailability(data)
        }
      } catch {
        // Silently fail - badge just won't show
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    fetchAvailability()

    return () => {
      mounted = false
    }
  }, [overdriveId])

  if (loading) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-earth-100 dark:bg-earth-800 text-earth-600 dark:text-earth-300 rounded">
        <Loader2 className="w-3 h-3 motion-safe:animate-spin" />
        {!compact && <span>Checking...</span>}
      </span>
    )
  }

  if (!availability) {
    return null
  }

  // Available now
  if (availability.is_available) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded font-medium">
        <CheckCircle className="w-3 h-3" />
        {compact ? 'eBook' : 'eBook Available'}
      </span>
    )
  }

  // On waitlist
  if (availability.copies_owned > 0) {
    const waitText = availability.estimated_wait_days
      ? `~${availability.estimated_wait_days}d wait`
      : `${availability.number_of_holds} holds`

    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded font-medium">
        <Clock className="w-3 h-3" />
        {compact ? waitText : `eBook: ${waitText}`}
      </span>
    )
  }

  return null
}

interface OverDriveQuickInfoProps {
  overdriveId: string
  onBorrow?: () => void
  onPlaceHold?: () => void
}

export const OverDriveQuickInfo: React.FC<OverDriveQuickInfoProps> = ({
  overdriveId,
  onBorrow,
  onPlaceHold,
}) => {
  const [availability, setAvailability] = useState<OverDriveAvailability | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    async function fetchAvailability() {
      setLoading(true)
      try {
        const data = await getOverDriveAvailability(overdriveId)
        if (mounted) {
          setAvailability(data)
        }
      } catch {
        // Silently fail
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    fetchAvailability()

    return () => {
      mounted = false
    }
  }, [overdriveId])

  if (loading) {
    return (
      <div className="p-3 bg-sage/10 dark:bg-sage/5 rounded-xl">
        <div className="flex items-center gap-2 text-sm text-brand-dark/70 dark:text-brand-cream/70">
          <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
          Checking digital availability...
        </div>
      </div>
    )
  }

  if (!availability) {
    return null
  }

  return (
    <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl border border-earth-200 dark:border-earth-700">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 bg-earth-100 dark:bg-earth-800 rounded-full flex items-center justify-center flex-shrink-0">
          <Smartphone className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
        </div>
        <div className="flex-1">
          <h4 className="font-semibold text-brand-dark dark:text-brand-cream text-sm">
            Digital Edition Available
          </h4>
          <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 mt-0.5">
            via OverDrive / Libby
          </p>

          <div className="flex items-center gap-4 mt-2 text-xs text-brand-dark/70 dark:text-brand-cream/70">
            <span>
              {availability.copies_available} of {availability.copies_owned} available
            </span>
            {availability.number_of_holds > 0 && (
              <span>{availability.number_of_holds} on waitlist</span>
            )}
          </div>

          <div className="mt-3 flex items-center gap-2">
            {availability.is_available ? (
              <button
                onClick={onBorrow}
                className="px-3 py-1.5 bg-brand-accent text-white text-xs font-medium rounded-lg hover:bg-brand-accent/90 transition-colors"
              >
                Borrow eBook
              </button>
            ) : (
              <button
                onClick={onPlaceHold}
                className="px-3 py-1.5 bg-brand-accent text-white text-xs font-medium rounded-lg hover:bg-brand-accent/90 transition-colors"
              >
                Place Hold
              </button>
            )}
            {availability.estimated_wait_days && !availability.is_available && (
              <span className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                ~{availability.estimated_wait_days} day wait
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
