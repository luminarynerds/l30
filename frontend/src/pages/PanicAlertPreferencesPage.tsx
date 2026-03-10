import React, { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchApi } from '@/lib/api-client'
import { getAccessToken } from '@/utils/tokenStore'
import { AutoSaveIndicator } from '@/components/AutoSaveIndicator'
import { getMyNotificationPreferences, setMyNotificationPreferences } from '@/api/panic-alert-api'

interface NotificationPreferences {
  id?: number
  user_id?: number
  receive_panic_alerts: boolean
  notify_via_email: boolean
  notify_via_sms: boolean
  notify_via_in_app: boolean
  notify_for_all_branches: boolean
  branch_ids: number[] | null
  sound_enabled: boolean
  vibration_enabled: boolean
}

interface Branch {
  id: number
  name: string
}

export const PanicAlertPreferencesPage: React.FC = () => {
  const [isSaving, setIsSaving] = useState(false)
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const queryClient = useQueryClient()

  // Fetch current preferences
  const { data: preferences, isLoading } = useQuery({
    queryKey: ['panic-alert-preferences'],
    queryFn: () => getMyNotificationPreferences(),
  })

  // Fetch available branches
  const { data: branches } = useQuery({
    queryKey: ['branches'],
    queryFn: async () => {
      const token = getAccessToken()
      return fetchApi<Branch[]>('/branches', { token: token ?? undefined })
    },
  })

  // Local state for form
  const [formData, setFormData] = useState<NotificationPreferences>({
    receive_panic_alerts: false,
    notify_via_email: false,
    notify_via_sms: false,
    notify_via_in_app: true,
    notify_for_all_branches: true,
    branch_ids: null,
    sound_enabled: false,
    vibration_enabled: true,
  })

  // Update form data when preferences are loaded
  useEffect(() => {
    if (preferences) {
      setFormData(preferences)
    }
  }, [preferences])

  // Auto-save mutation
  const saveMutation = useMutation({
    mutationFn: (data: NotificationPreferences) => setMyNotificationPreferences(data),
    onMutate: () => {
      setIsSaving(true)
    },
    onSuccess: () => {
      setLastSaved(new Date())
      queryClient.invalidateQueries({ queryKey: ['panic-alert-preferences'] })
    },
    onSettled: () => {
      setIsSaving(false)
    },
  })

  // Auto-save on change
  const handleChange = (field: keyof NotificationPreferences, value: any) => {
    const newData = { ...formData, [field]: value }
    setFormData(newData)
    saveMutation.mutate(newData)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-earth-600 dark:text-earth-300">Loading preferences...</div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-earth-900 dark:text-earth-50">Panic Alert Notification Preferences</h1>
        <p className="mt-2 text-earth-600 dark:text-earth-300">
          Configure how you want to be notified when a colleague triggers a panic alert.
        </p>
      </div>

      <AutoSaveIndicator isSaving={isSaving} lastSaved={lastSaved} />

      <div className="bg-white dark:bg-earth-800 shadow rounded-lg p-6 space-y-6">
        {/* Enable/Disable Notifications */}
        <div className="border-b pb-4">
          <label className="flex items-center space-x-3 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.receive_panic_alerts}
              onChange={(e) => handleChange('receive_panic_alerts', e.target.checked)}
              className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light rounded focus:ring-2 focus:ring-lsc-orange"
            />
            <div>
              <div className="font-medium text-earth-900 dark:text-earth-50">Receive panic alert notifications</div>
              <div className="text-sm text-earth-600 dark:text-earth-300">
                Enable to receive notifications when staff trigger panic alerts
              </div>
            </div>
          </label>
        </div>

        {formData.receive_panic_alerts && (
          <>
            {/* Notification Methods */}
            <div className="space-y-4">
              <h3 className="font-medium text-earth-900 dark:text-earth-50">Notification Methods</h3>

              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.notify_via_email}
                  onChange={(e) => handleChange('notify_via_email', e.target.checked)}
                  className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light rounded focus:ring-2 focus:ring-lsc-orange"
                />
                <div>
                  <div className="font-medium text-earth-900 dark:text-earth-50">Email</div>
                  <div className="text-sm text-earth-600 dark:text-earth-300">Receive email notifications</div>
                </div>
              </label>

              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.notify_via_sms}
                  onChange={(e) => handleChange('notify_via_sms', e.target.checked)}
                  className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light rounded focus:ring-2 focus:ring-lsc-orange"
                />
                <div>
                  <div className="font-medium text-earth-900 dark:text-earth-50">SMS</div>
                  <div className="text-sm text-earth-600 dark:text-earth-300">Receive text message notifications</div>
                </div>
              </label>

              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.notify_via_in_app}
                  onChange={(e) => handleChange('notify_via_in_app', e.target.checked)}
                  className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light rounded focus:ring-2 focus:ring-lsc-orange"
                />
                <div>
                  <div className="font-medium text-earth-900 dark:text-earth-50">In-app</div>
                  <div className="text-sm text-earth-600 dark:text-earth-300">Receive in-app push notifications</div>
                </div>
              </label>
            </div>

            {/* Branch Filtering */}
            <div className="space-y-4 border-t pt-4">
              <h3 className="font-medium text-earth-900 dark:text-earth-50">Branch Filtering</h3>

              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="radio"
                  checked={formData.notify_for_all_branches}
                  onChange={() => {
                    handleChange('notify_for_all_branches', true)
                    handleChange('branch_ids', null)
                  }}
                  className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light focus:ring-2 focus:ring-lsc-orange"
                />
                <div>
                  <div className="font-medium text-earth-900 dark:text-earth-50">All branches</div>
                  <div className="text-sm text-earth-600 dark:text-earth-300">Receive alerts from all library branches</div>
                </div>
              </label>

              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="radio"
                  checked={!formData.notify_for_all_branches}
                  onChange={() => handleChange('notify_for_all_branches', false)}
                  className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light focus:ring-2 focus:ring-lsc-orange"
                />
                <div>
                  <div className="font-medium text-earth-900 dark:text-earth-50">Specific branches</div>
                  <div className="text-sm text-earth-600 dark:text-earth-300">Only receive alerts from selected branches</div>
                </div>
              </label>

              {!formData.notify_for_all_branches && branches && (
                <div className="ml-7 space-y-2">
                  {branches.map((branch) => (
                    <label key={branch.id} className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.branch_ids?.includes(branch.id) || false}
                        onChange={(e) => {
                          const currentIds = formData.branch_ids || []
                          const newIds = e.target.checked
                            ? [...currentIds, branch.id]
                            : currentIds.filter((id) => id !== branch.id)
                          handleChange('branch_ids', newIds.length > 0 ? newIds : null)
                        }}
                        className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light rounded focus:ring-2 focus:ring-lsc-orange"
                      />
                      <span className="text-earth-700 dark:text-earth-200">{branch.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Sound and Vibration */}
            <div className="space-y-4 border-t pt-4">
              <h3 className="font-medium text-earth-900 dark:text-earth-50">Alert Behavior</h3>

              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.sound_enabled}
                  onChange={(e) => handleChange('sound_enabled', e.target.checked)}
                  className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light rounded focus:ring-2 focus:ring-lsc-orange"
                />
                <div>
                  <div className="font-medium text-earth-900 dark:text-earth-50">Sound notification</div>
                  <div className="text-sm text-earth-600 dark:text-earth-300">Play sound when alert is received</div>
                </div>
              </label>

              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.vibration_enabled}
                  onChange={(e) => handleChange('vibration_enabled', e.target.checked)}
                  className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light rounded focus:ring-2 focus:ring-lsc-orange"
                />
                <div>
                  <div className="font-medium text-earth-900 dark:text-earth-50">Vibration (mobile)</div>
                  <div className="text-sm text-earth-600 dark:text-earth-300">Vibrate device when alert is received</div>
                </div>
              </label>
            </div>
          </>
        )}
      </div>

      <div className="mt-6 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
        <h4 className="font-medium text-yellow-900 dark:text-yellow-200">Important</h4>
        <p className="text-sm text-yellow-800 dark:text-yellow-300 mt-1">
          Panic alerts are high-priority notifications that bypass Do Not Disturb settings.
          Only enable these notifications if you are in a position to respond to emergency situations.
        </p>
      </div>
    </div>
  )
}

export default PanicAlertPreferencesPage
