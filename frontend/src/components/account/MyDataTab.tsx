/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect } from 'react'
import { Loader2, Download, Trash2, Eye, EyeOff, ChevronDown, ChevronUp } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { fetchApi } from '@/lib/api-client'

interface DataExport {
  profile: Record<string, unknown>
  checkouts: Record<string, unknown>[]
  holds: Record<string, unknown>[]
  fines: Record<string, unknown>[]
  reading_history: Record<string, unknown>[]
  favorites: Record<string, unknown>[]
  reading_lists: Record<string, unknown>[]
  event_registrations: Record<string, unknown>[]
  ai_conversations: Record<string, unknown>[]
  ebook_checkouts: Record<string, unknown>[]
  privacy_change_history: Record<string, unknown>[]
  exported_at: string
}

interface PrivacySettings {
  track_reading_history: boolean
  discreet_receipts: boolean
  allow_staff_access_to_history: boolean
  notification_frequency: string
}

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-cream/50 dark:hover:bg-earth-800/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="font-medium text-lsc-dark dark:text-lsc-cream">{title}</span>
          {count != null && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-lsc-dark/[.06] dark:bg-lsc-cream/10 text-lsc-dark/70 dark:text-lsc-cream/60">
              {count} {count === 1 ? 'record' : 'records'}
            </span>
          )}
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/50" /> : <ChevronDown className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/50" />}
      </button>
      {open && <div className="px-4 pb-4 border-t border-lsc-border dark:border-earth-700">{children}</div>}
    </div>
  )
}

function ProfileField({ label, value }: { label: string; value: unknown }) {
  if (value == null || value === '') return null
  const display = typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value)
  return (
    <div className="flex justify-between py-1.5 border-b border-lsc-border/30 dark:border-earth-700/30 last:border-0">
      <span className="text-sm text-lsc-dark/60 dark:text-lsc-cream/50">{label}</span>
      <span className="text-sm text-lsc-dark dark:text-lsc-cream text-right max-w-[60%] break-words">{display}</span>
    </div>
  )
}

function DataTable({ rows, columns }: { rows: Record<string, unknown>[]; columns: { key: string; label: string }[] }) {
  if (rows.length === 0) return <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/50 py-2">No records</p>
  return (
    <div className="overflow-x-auto mt-2">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-lsc-border dark:border-earth-700">
            {columns.map(c => (
              <th key={c.key} className="text-left py-2 pr-4 text-lsc-dark/60 dark:text-lsc-cream/50 font-medium">{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-lsc-border/20 dark:border-earth-700/20 last:border-0">
              {columns.map(c => (
                <td key={c.key} className="py-2 pr-4 text-lsc-dark dark:text-lsc-cream">
                  {row[c.key] == null ? '--' : String(row[c.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const PROFILE_LABELS: Record<string, string> = {
  email: 'Email',
  first_name: 'First name',
  last_name: 'Last name',
  phone: 'Phone',
  address: 'Address',
  library_card: 'Library card',
  date_of_birth: 'Date of birth',
  email_verified: 'Email verified',
  track_reading_history: 'Reading history tracking',
  language_preference: 'Language',
  accessibility_needs: 'Accessibility needs',
  preferred_contact_method: 'Preferred contact',
  created_at: 'Account created',
  last_login: 'Last sign-in',
}

export function MyDataTab(): React.ReactElement {
  const { token } = useAuth()
  const [data, setData] = useState<DataExport | null>(null)
  const [privacy, setPrivacy] = useState<PrivacySettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    if (!token) return
    setLoading(true)
    setError(null)
    Promise.all([
      fetchApi<DataExport>('/privacy/export', { token }),
      fetchApi<PrivacySettings>('/privacy/settings', { token }),
    ])
      .then(([exportData, privacyData]) => {
        setData(exportData)
        setPrivacy(privacyData)
      })
      .catch(() => setError('Could not load your data right now. Please try again.'))
      .finally(() => setLoading(false))
  }, [token])

  const handleDownload = async () => {
    if (!token) return
    setDownloading(true)
    try {
      const full = await fetchApi<Record<string, unknown>>('/privacy/export/complete', { token })
      const blob = new Blob([JSON.stringify(full, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `my-library-data-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setError('Could not download your data. Please try again.')
    } finally {
      setDownloading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12" role="status">
        <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
        <span className="sr-only">Loading your data...</span>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="text-center py-12">
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{error || 'Something went wrong.'}</p>
        <button onClick={() => window.location.reload()} className="mt-4 text-lsc-orange hover:underline text-sm">
          Try again
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">My Data</h2>
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">
            Everything the library stores about you, in one place.
          </p>
        </div>
        <button
          onClick={handleDownload}
          disabled={downloading}
          className="flex items-center gap-2 px-4 py-2 text-sm bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors disabled:opacity-50"
        >
          {downloading ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Download className="w-4 h-4" />}
          Download all
        </button>
      </div>

      {/* Privacy settings summary */}
      {privacy && (
        <div className="mb-6 p-4 bg-cream/50 dark:bg-earth-800/50 rounded-xl">
          <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Your privacy settings</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
              {privacy.track_reading_history ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              Reading history: {privacy.track_reading_history ? 'tracked' : 'not tracked'}
            </div>
            <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
              {privacy.discreet_receipts ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              Receipts: {privacy.discreet_receipts ? 'discreet (titles hidden)' : 'full details'}
            </div>
            <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
              {privacy.allow_staff_access_to_history ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              Staff access to history: {privacy.allow_staff_access_to_history ? 'allowed' : 'off'}
            </div>
            <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
              Notifications: {privacy.notification_frequency || 'default'}
            </div>
          </div>
          <p className="text-xs text-lsc-dark/40 dark:text-lsc-cream/40 mt-2">
            Change these in Settings &gt; Privacy.
          </p>
        </div>
      )}

      <div className="space-y-3">
        {/* Profile */}
        <Section title="Profile information">
          <div className="mt-2">
            {Object.entries(PROFILE_LABELS).map(([key, label]) => (
              <ProfileField key={key} label={label} value={data.profile[key]} />
            ))}
          </div>
        </Section>

        {/* Checkouts */}
        <Section title="Checkout history" count={data.checkouts.length}>
          <DataTable
            rows={data.checkouts}
            columns={[
              { key: 'status', label: 'Status' },
              { key: 'checked_out_at', label: 'Checked out' },
              { key: 'due_date', label: 'Due' },
              { key: 'returned_at', label: 'Returned' },
              { key: 'renewal_count', label: 'Renewals' },
            ]}
          />
        </Section>

        {/* Holds */}
        <Section title="Hold history" count={data.holds.length}>
          <DataTable
            rows={data.holds}
            columns={[
              { key: 'status', label: 'Status' },
              { key: 'position', label: 'Position' },
              { key: 'created_at', label: 'Placed' },
            ]}
          />
        </Section>

        {/* Fines */}
        <Section title="Fines" count={data.fines.length}>
          <DataTable
            rows={data.fines}
            columns={[
              { key: 'fine_type', label: 'Type' },
              { key: 'amount', label: 'Amount' },
              { key: 'amount_paid', label: 'Paid' },
              { key: 'status', label: 'Status' },
              { key: 'created_at', label: 'Date' },
            ]}
          />
        </Section>

        {/* Reading history */}
        <Section title="Reading history" count={data.reading_history.length}>
          {!data.profile.track_reading_history && (
            <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/50 py-2">
              Reading history tracking is off. Turn it on in Settings &gt; Privacy if you want to keep a record.
            </p>
          )}
          <DataTable
            rows={data.reading_history}
            columns={[
              { key: 'book_title', label: 'Title' },
              { key: 'book_author', label: 'Author' },
              { key: 'minutes', label: 'Minutes' },
              { key: 'reading_date', label: 'Date' },
            ]}
          />
        </Section>

        {/* Favorites */}
        <Section title="Favorites" count={data.favorites.length}>
          <DataTable
            rows={data.favorites}
            columns={[
              { key: 'item_id', label: 'Item ID' },
              { key: 'created_at', label: 'Added' },
            ]}
          />
        </Section>

        {/* Reading lists */}
        <Section title="Reading lists" count={data.reading_lists.length}>
          <DataTable
            rows={data.reading_lists}
            columns={[
              { key: 'name', label: 'Name' },
              { key: 'is_public', label: 'Public' },
              { key: 'created_at', label: 'Created' },
            ]}
          />
        </Section>

        {/* Events */}
        <Section title="Event registrations" count={data.event_registrations.length}>
          <DataTable
            rows={data.event_registrations}
            columns={[
              { key: 'event_id', label: 'Event' },
              { key: 'status', label: 'Status' },
              { key: 'registered_at', label: 'Registered' },
            ]}
          />
        </Section>

        {/* E-books */}
        <Section title="E-book activity" count={data.ebook_checkouts.length}>
          <DataTable
            rows={data.ebook_checkouts}
            columns={[
              { key: 'ebook_title', label: 'Title' },
              { key: 'ebook_author', label: 'Author' },
              { key: 'action', label: 'Action' },
              { key: 'recorded_at', label: 'Date' },
            ]}
          />
        </Section>

        {/* AI conversations */}
        <Section title="AI assistant conversations" count={data.ai_conversations.length}>
          <DataTable
            rows={data.ai_conversations}
            columns={[
              { key: 'user_message', label: 'Your question' },
              { key: 'detected_intent', label: 'Topic' },
              { key: 'created_at', label: 'Date' },
            ]}
          />
        </Section>
      </div>

      {/* Footer actions */}
      <div className="mt-8 pt-6 border-t border-lsc-border dark:border-earth-700">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
              Want to delete your account? You can request deletion with a 30-day grace period.
            </p>
          </div>
          <a
            href="/account?tab=settings"
            className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400 hover:underline"
          >
            <Trash2 className="w-4 h-4" />
            Account deletion
          </a>
        </div>
      </div>
    </div>
  )
}
