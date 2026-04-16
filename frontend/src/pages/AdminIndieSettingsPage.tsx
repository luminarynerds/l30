/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Settings, Save, DollarSign, Users, Shield } from 'lucide-react'
import toast from 'react-hot-toast'
import { AdminShell } from '../components/shells/AdminShell';
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'
import { useTranslation} from '@/i18n'

interface PlatformSettings {
  commission_rate: number
  min_payout_threshold: number
  max_upload_size_mb: number
  auto_approve_verified: boolean
  require_isbn: boolean
  max_active_submissions: number
  stripe_connected_count: number
  total_authors: number
  verified_authors: number
  pending_authors: number
  suspended_authors: number
}

export default function AdminIndieSettingsPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [form, setForm] = useState({
    commission_rate: 0.30,
    min_payout_threshold: 25,
    max_upload_size_mb: 100,
    auto_approve_verified: false,
    require_isbn: false,
    max_active_submissions: 10,
  })

  const { data: settings, isLoading } = useQuery<PlatformSettings>({
    queryKey: ['indie-admin-settings'],
    queryFn: () => api.get<PlatformSettings>(`${API_BASE}/indie/admin/settings`),
    staleTime: 5 * 60 * 1000,
  })

  useEffect(() => {
    if (settings) {
      setForm({
        commission_rate: settings.commission_rate,
        min_payout_threshold: settings.min_payout_threshold,
        max_upload_size_mb: settings.max_upload_size_mb,
        auto_approve_verified: settings.auto_approve_verified,
        require_isbn: settings.require_isbn,
        max_active_submissions: settings.max_active_submissions,
      })
    }
  }, [settings])

  const updateMutation = useMutation({
    mutationFn: (updates: Partial<typeof form>) =>
      api.put(`${API_BASE}/indie/admin/settings`, updates),
    onSuccess: () => {
      toast.success(t('toast.settingsUpdated'))
      queryClient.invalidateQueries({ queryKey: ['indie-admin-settings'] })
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : t('toast.adminSiteSettings.failedToUpdateSettings'))
    },
  })

  const handleSave = () => updateMutation.mutate(form)

  const stats = [
    { label: 'Total Authors', value: settings?.total_authors ?? 0, icon: Users },
    { label: 'Verified', value: settings?.verified_authors ?? 0, icon: Shield },
    { label: 'Pending', value: settings?.pending_authors ?? 0, icon: Users },
    { label: 'Stripe Connected', value: settings?.stripe_connected_count ?? 0, icon: DollarSign },
  ]

  return (
    <AdminShell title="Indie Platform Settings">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-lsc-header dark:text-earth-50 flex items-center gap-2">
            <Settings className="h-6 w-6" /> Indie Platform Settings
          </h1>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-white dark:bg-earth-800 rounded-lg p-4 border border-earth-200 dark:border-earth-700">
              <div className="flex items-center gap-2 text-sm text-earth-600 dark:text-earth-400">
                <s.icon className="h-4 w-4" /> {s.label}
              </div>
              <div className="text-2xl font-bold text-lsc-header dark:text-earth-50 mt-1">{s.value}</div>
            </div>
          ))}
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-earth-600">Loading settings...</div>
        ) : (
          <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6 space-y-6">
            <h2 className="text-lg font-semibold text-lsc-header dark:text-earth-50">Platform Configuration</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                  Commission Rate (%)
                </label>
                <input
                  type="number"
                  min={0} max={1} step={0.01}
                  value={form.commission_rate}
                  onChange={(e) => setForm({ ...form, commission_rate: parseFloat(e.target.value) })}
                  className="w-full rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-3 py-2 text-lsc-header dark:text-earth-100"
                />
                <p className="text-xs text-earth-600 mt-1">{(form.commission_rate * 100).toFixed(0)}% platform fee</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                  Min Payout Threshold ($)
                </label>
                <input
                  type="number"
                  min={0} step={1}
                  value={form.min_payout_threshold}
                  onChange={(e) => setForm({ ...form, min_payout_threshold: parseFloat(e.target.value) })}
                  className="w-full rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-3 py-2 text-lsc-header dark:text-earth-100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                  Max Upload Size (MB)
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.max_upload_size_mb}
                  onChange={(e) => setForm({ ...form, max_upload_size_mb: parseInt(e.target.value) })}
                  className="w-full rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-3 py-2 text-lsc-header dark:text-earth-100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                  Max Active Submissions
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.max_active_submissions}
                  onChange={(e) => setForm({ ...form, max_active_submissions: parseInt(e.target.value) })}
                  className="w-full rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-3 py-2 text-lsc-header dark:text-earth-100"
                />
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={form.auto_approve_verified}
                  onChange={(e) => setForm({ ...form, auto_approve_verified: e.target.checked })}
                  className="h-4 w-4 rounded border-earth-300 text-lsc-blue"
                />
                <label className="text-sm text-earth-700 dark:text-earth-300">{t('admin.adminIndieSettings.autoApproveVerifiedAuthorSubmissions')}</label>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={form.require_isbn}
                  onChange={(e) => setForm({ ...form, require_isbn: e.target.checked })}
                  className="h-4 w-4 rounded border-earth-300 text-lsc-blue"
                />
                <label className="text-sm text-earth-700 dark:text-earth-300">{t('admin.adminIndieSettings.requireIsbnForSubmissions')}</label>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-earth-200 dark:border-earth-700">
              <button
                onClick={handleSave}
                disabled={updateMutation.isPending}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-blue text-white rounded-lg hover:bg-lsc-blue/90 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  )
}
