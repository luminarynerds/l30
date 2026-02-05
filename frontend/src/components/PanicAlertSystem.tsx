import React, { useEffect } from 'react'
import { DiscretePanicButton } from './DiscretePanicButton'
import { usePanicAlert } from '@/contexts/PanicAlertContext'
import { usePanicAlertShortcut } from '@/hooks/usePanicAlertShortcut'

interface PanicAlertSystemProps {
  /**
   * Enable keyboard shortcut (Ctrl+Shift+H)
   */
  enableKeyboardShortcut?: boolean

  /**
   * Show the discreet panic button
   */
  showButton?: boolean

  /**
   * Button position
   */
  buttonPosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

  /**
   * Require double-tap on button
   */
  buttonRequireDoubleTap?: boolean

  /**
   * Require hold on button
   */
  buttonRequireHold?: boolean

  /**
   * Hold duration (ms)
   */
  holdDurationMs?: number

  /**
   * Callback when alert is triggered
   */
  onAlertTriggered?: () => void
}

/**
 * Panic Alert System
 *
 * Complete discreet panic alert system that:
 * - Provides keyboard shortcut (Ctrl+Shift+H)
 * - Provides hidden UI button
 * - Supports mobile shake gesture
 * - Requires double-tap or hold to prevent accidents
 * - No visible change on screen when triggered
 * - Works even if system is slow/frozen
 *
 * This component should be included at the top level of the staff interface,
 * ideally in the main App or a staff-specific layout component.
 */
export const PanicAlertSystem: React.FC<PanicAlertSystemProps> = ({
  enableKeyboardShortcut = true,
  showButton = true,
  buttonPosition = 'bottom-right',
  buttonRequireDoubleTap = true,
  buttonRequireHold = false,
  holdDurationMs = 500,
  onAlertTriggered,
}) => {
  const { lastAlertTriggered, error } = usePanicAlert()

  // Setup keyboard shortcut
  usePanicAlertShortcut({
    enabled: enableKeyboardShortcut,
    onTriggered: onAlertTriggered,
    requireHold: true, // Always require hold for keyboard
    holdDurationMs: 500,
  })

  // Log errors silently (don't show to user)
  useEffect(() => {
    if (error) {
      console.error('[PanicAlert] Error:', error)
    }
  }, [error])

  // When alert is triggered, log to service worker if available
  // This ensures it's recorded even if main thread is frozen
  useEffect(() => {
    if (lastAlertTriggered && 'serviceWorker' in navigator) {
      navigator.serviceWorker.controller?.postMessage({
        type: 'PANIC_ALERT',
        alertId: lastAlertTriggered.id,
        timestamp: lastAlertTriggered.created_at,
      })
    }
  }, [lastAlertTriggered])

  return (
    <>
      {/* Discreet button in corner */}
      <DiscretePanicButton
        visible={showButton}
        position={buttonPosition}
        requireDoubleTap={buttonRequireDoubleTap}
        requireHold={buttonRequireHold}
        holdDurationMs={holdDurationMs}
        onTriggered={onAlertTriggered}
      />

      {/* No visible UI changes - system is silent */}
    </>
  )
}
