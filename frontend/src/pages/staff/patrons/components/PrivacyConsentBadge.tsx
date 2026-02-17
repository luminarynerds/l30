import { useEffect, useState } from 'react'
import { Loader2, Shield, AlertCircle } from 'lucide-react'
import { fetchApi } from '@/lib/api-client'
import toast from 'react-hot-toast'

interface PrivacyConsentBadgeProps {
  patronId: number
  token: string | null
}

interface StaffAccessStatus {
  patron_id: number
  can_view_history: boolean
  privacy_level: 'public' | 'limited' | 'private'
  last_access_by_staff?: string
  last_access_date?: string
}

export function PrivacyConsentBadge({ patronId, token }: PrivacyConsentBadgeProps) {
  const [status, setStatus] = useState<StaffAccessStatus | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    loadAccessStatus()
  }, [patronId, token])

  const loadAccessStatus = async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const data = await fetchApi<StaffAccessStatus>(
        `/staff/patrons/${patronId}/staff-access-status`,
        { token }
      )
      setStatus(data)
    } catch {
      // If endpoint is not available, we'll just not show the badge
      setStatus(null)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading || !status) {
    return null
  }

  const colors =
    status.privacy_level === 'private'
      ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/30'
      : status.privacy_level === 'limited'
        ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 border border-yellow-200 dark:border-yellow-800/30'
        : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800/30'

  const icon =
    status.privacy_level === 'private' ? (
      <AlertCircle className="w-3 h-3" />
    ) : (
      <Shield className="w-3 h-3" />
    )

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium ${colors}`}
      title={
        status.can_view_history
          ? 'Patron allows staff to view history'
          : 'Patron restricts staff history access'
      }
    >
      {icon}
      <span>
        {status.privacy_level === 'private'
          ? 'Privacy Restricted'
          : status.privacy_level === 'limited'
            ? 'Limited Privacy'
            : 'History Accessible'}
      </span>
    </div>
  )
}
