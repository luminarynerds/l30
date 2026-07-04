/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { WifiOff, CheckCircle2, RefreshCw, AlertTriangle } from 'lucide-react'
import { useOfflineCheckout } from '@/hooks/useOfflineCheckout'
import { useAuth } from '@/contexts/AuthContext'
import { getAccessToken } from '@/utils/tokenStore'

interface OfflineBannerProps {
  isOffline: boolean
  isDeparted?: boolean
}

export function OfflineBanner({ isOffline, isDeparted = false }: OfflineBannerProps) {
  const { user } = useAuth()
  const staffId = user?.id?.toString() || ''
  const { queueStats, isSyncing, lastSyncResults, syncNow } = useOfflineCheckout(staffId)

  const pendingCount = queueStats.pending
  const conflictCount = queueStats.conflict
  const showBanner = isOffline || isDeparted || pendingCount > 0

  if (!showBanner) return null

  const handleSyncNow = async () => {
    // In-memory token store is the only real token source (localStorage
    // never held one; the old 'lsc_auth_token' read here was always null,
    // which made this button a silent no-op).
    const token = getAccessToken()
    if (token) await syncNow(token)
  }

  const syncDisabled = isOffline || isSyncing || pendingCount === 0

  let label: string
  if (isDeparted) {
    label = 'BOOKMOBILE -- OFFLINE'
  } else if (isOffline) {
    label = 'Offline'
  } else {
    label = 'Pending sync'
  }

  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-status-warning-50 dark:bg-status-warning-900/20 border-b border-status-warning-200 dark:border-status-warning-800 text-sm">
      <WifiOff className="w-4 h-4 text-status-warning-600 dark:text-status-warning-400 shrink-0" />
      <span className="font-semibold text-status-warning-800 dark:text-status-warning-300">{label}</span>

      {pendingCount > 0 && (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-semibold bg-status-warning-200 dark:bg-status-warning-700 text-status-warning-900 dark:text-status-warning-100">
          {pendingCount} pending
        </span>
      )}

      {conflictCount > 0 && (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs font-semibold bg-status-danger-200 dark:bg-status-danger-800 text-status-danger-900 dark:text-status-danger-100">
          <AlertTriangle className="w-3 h-3" />
          {conflictCount} conflicts
        </span>
      )}

      {!isOffline && !isDeparted && pendingCount === 0 && lastSyncResults && (
        <span className="inline-flex items-center gap-1 text-status-success-700 dark:text-status-success-400">
          <CheckCircle2 className="w-4 h-4" />
          All synced
        </span>
      )}

      <button
        onClick={handleSyncNow}
        disabled={syncDisabled}
        className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium bg-status-warning-100 dark:bg-status-warning-800 text-status-warning-900 dark:text-status-warning-100 hover:bg-status-warning-200 dark:hover:bg-status-warning-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
        Sync Now
      </button>
    </div>
  )
}

export default OfflineBanner
