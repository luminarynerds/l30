/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState, useCallback } from 'react'
import { Copy, Trash2, Plus, RefreshCw, CheckCircle, AlertCircle, Link2, Sparkles } from 'lucide-react'
import api from '@/api/api'
import { API_BASE } from '@/api/types'
import { AdminShell } from '@/components/shells/AdminShell'

type InviteStatus = 'ACTIVE' | 'USED' | 'REVOKED' | 'EXPIRED'

interface Invite {
  id: number
  code: string
  status: InviteStatus
  label?: string | null
  max_uses: number
  use_count: number
  expires_at?: string | null
  created_at: string
  invite_url?: string | null
}

const STATUS_STYLES: Record<InviteStatus, string> = {
  ACTIVE: 'bg-sage-100 text-sage-800 dark:bg-sage-900 dark:text-sage-200',
  USED: 'bg-earth-100 text-earth-700 dark:bg-earth-700 dark:text-earth-200',
  REVOKED: 'bg-status-danger-100 text-status-danger-700 dark:bg-status-danger-900 dark:text-status-danger-200',
  EXPIRED: 'bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900 dark:text-status-warning-200',
}

export default function AdminBetaInvitesPage(): React.ReactElement {
  const [invites, setInvites] = useState<Invite[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<InviteStatus | 'ALL'>('ALL')

  const [label, setLabel] = useState('')
  const [maxUses, setMaxUses] = useState(1)
  const [expiresAt, setExpiresAt] = useState('')
  const [batchCount, setBatchCount] = useState(5)
  const [mode, setMode] = useState<'single' | 'batch'>('single')
  const [submitting, setSubmitting] = useState(false)

  const flash = (msg: string, kind: 'ok' | 'err' = 'ok') => {
    if (kind === 'ok') { setNotice(msg); setError(null) }
    else { setError(msg); setNotice(null) }
    window.setTimeout(() => { setNotice(null); setError(null) }, 3500)
  }

  const inviteUrlFor = (code: string) => `${window.location.origin}/invite/${code}`

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = statusFilter === 'ALL' ? '' : `?status=${statusFilter}`
      const data = await api.get<Invite[]>(`${API_BASE}/beta-invites/${params}`)
      setInvites(data)
    } catch (e) {
      flash((e as Error).message || 'Failed to load invites', 'err')
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  useEffect(() => { load() }, [load])

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (mode === 'single') {
        const body: Record<string, unknown> = { max_uses: maxUses }
        if (label.trim()) body.label = label.trim()
        if (expiresAt) body.expires_at = new Date(expiresAt).toISOString()
        await api.post(`${API_BASE}/beta-invites/generate`, body)
        flash('Invite generated')
      } else {
        const body: Record<string, unknown> = { count: batchCount, max_uses: maxUses }
        if (label.trim()) body.label = label.trim()
        await api.post(`${API_BASE}/beta-invites/generate-batch`, body)
        flash(`${batchCount} invites generated`)
      }
      setLabel(''); setExpiresAt('')
      await load()
    } catch (err) {
      flash((err as Error).message || 'Failed to generate invite', 'err')
    } finally {
      setSubmitting(false)
    }
  }

  const handleRevoke = async (id: number) => {
    try {
      await api.delete(`${API_BASE}/beta-invites/${id}`)
      flash('Invite revoked')
      await load()
    } catch (err) {
      flash((err as Error).message || 'Failed to revoke invite', 'err')
    }
  }

  const copy = async (text: string, kind: string) => {
    try {
      await navigator.clipboard.writeText(text)
      flash(`${kind} copied to clipboard`)
    } catch {
      flash('Copy failed', 'err')
    }
  }

  return (
    <AdminShell title="Beta Invites" subtitle="Generate and manage beta invite codes">
      <div className="space-y-6 p-4 md:p-6">
        {notice && (
          <div className="flex items-center gap-2 rounded-lg border border-sage-200 bg-sage-50 px-4 py-3 text-sm text-sage-800 dark:border-sage-800 dark:bg-sage-900/30 dark:text-sage-200">
            <CheckCircle className="h-4 w-4" />{notice}
          </div>
        )}
        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-status-danger-200 bg-status-danger-50 px-4 py-3 text-sm text-status-danger-800 dark:border-status-danger-800 dark:bg-status-danger-900/30 dark:text-status-danger-200">
            <AlertCircle className="h-4 w-4" />{error}
          </div>
        )}

        {/* Generate form */}
        <form
          onSubmit={handleGenerate}
          className="rounded-xl border border-lsc-border bg-lsc-white p-5 dark:border-earth-700 dark:bg-earth-800"
        >
          <h2 className="mb-4 flex items-center gap-2 font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            <Sparkles className="h-5 w-5 text-lsc-rose" />
            Generate Invite{mode === 'batch' ? 's' : ''}
          </h2>

          <div className="mb-4 inline-flex rounded-lg border border-lsc-border p-1 dark:border-earth-700">
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${mode === 'single' ? 'bg-lsc-rose text-white' : 'text-lsc-dark/70 dark:text-lsc-cream/70'}`}
            >Single</button>
            <button
              type="button"
              onClick={() => setMode('batch')}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${mode === 'batch' ? 'bg-lsc-rose text-white' : 'text-lsc-dark/70 dark:text-lsc-cream/70'}`}
            >Batch</button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Label (optional)</label>
              <input
                type="text"
                value={label}
                onChange={e => setLabel(e.target.value)}
                maxLength={100}
                placeholder="e.g. Oct batch, school partners"
                className="w-full rounded-lg border border-lsc-border bg-lsc-white px-3 py-2 text-sm text-lsc-dark dark:border-earth-700 dark:bg-earth-900 dark:text-lsc-cream"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Max uses per code</label>
              <input
                type="number"
                min={1}
                max={100}
                value={maxUses}
                onChange={e => setMaxUses(Math.max(1, Math.min(100, parseInt(e.target.value || '1', 10))))}
                className="w-full rounded-lg border border-lsc-border bg-lsc-white px-3 py-2 text-sm text-lsc-dark dark:border-earth-700 dark:bg-earth-900 dark:text-lsc-cream"
              />
            </div>
            {mode === 'single' ? (
              <div>
                <label className="mb-1 block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Expires (optional)</label>
                <input
                  type="datetime-local"
                  value={expiresAt}
                  onChange={e => setExpiresAt(e.target.value)}
                  className="w-full rounded-lg border border-lsc-border bg-lsc-white px-3 py-2 text-sm text-lsc-dark dark:border-earth-700 dark:bg-earth-900 dark:text-lsc-cream"
                />
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">How many codes</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={batchCount}
                  onChange={e => setBatchCount(Math.max(1, Math.min(50, parseInt(e.target.value || '1', 10))))}
                  className="w-full rounded-lg border border-lsc-border bg-lsc-white px-3 py-2 text-sm text-lsc-dark dark:border-earth-700 dark:bg-earth-900 dark:text-lsc-cream"
                />
              </div>
            )}
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-lsc-rose px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-lsc-rose/90 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {submitting ? 'Generating…' : `Generate ${mode === 'batch' ? `${batchCount} codes` : 'code'}`}
            </button>
          </div>
        </form>

        {/* Filter + refresh */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <label className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Status:</label>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as InviteStatus | 'ALL')}
              className="rounded-lg border border-lsc-border bg-lsc-white px-3 py-1.5 text-sm text-lsc-dark dark:border-earth-700 dark:bg-earth-900 dark:text-lsc-cream"
            >
              <option value="ALL">All</option>
              <option value="ACTIVE">Active</option>
              <option value="USED">Used</option>
              <option value="REVOKED">Revoked</option>
              <option value="EXPIRED">Expired</option>
            </select>
          </div>
          <button
            onClick={load}
            className="inline-flex items-center gap-2 rounded-lg border border-lsc-border px-3 py-1.5 text-sm text-lsc-dark/80 hover:bg-lsc-cream dark:border-earth-700 dark:text-lsc-cream/80 dark:hover:bg-earth-700"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'motion-safe:animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-lsc-border bg-lsc-white dark:border-earth-700 dark:bg-earth-800">
          <table className="min-w-full text-sm">
            <thead className="bg-lsc-cream/60 dark:bg-earth-900/50">
              <tr className="text-left text-xs uppercase tracking-wider text-lsc-dark/70 dark:text-lsc-cream/60">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Label</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Uses</th>
                <th className="px-4 py-3">Expires</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
              {loading && invites.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-lsc-dark/70 dark:text-lsc-cream/60">Loading…</td></tr>
              )}
              {!loading && invites.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-lsc-dark/70 dark:text-lsc-cream/60">No invites yet. Generate one above.</td></tr>
              )}
              {invites.map(inv => (
                <tr key={inv.id} className="text-lsc-dark dark:text-lsc-cream">
                  <td className="px-4 py-3 font-mono text-xs">{inv.code}</td>
                  <td className="px-4 py-3 text-lsc-dark/80 dark:text-lsc-cream/80">{inv.label || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[inv.status]}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{inv.use_count}/{inv.max_uses}</td>
                  <td className="px-4 py-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                    {inv.expires_at ? new Date(inv.expires_at).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                    {new Date(inv.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => copy(inv.code, 'Code')}
                        title="Copy code"
                        className="rounded p-1.5 text-lsc-dark/70 hover:bg-lsc-cream hover:text-lsc-rose dark:text-lsc-cream/60 dark:hover:bg-earth-700"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => copy(inviteUrlFor(inv.code), 'Invite URL')}
                        title="Copy invite URL"
                        className="rounded p-1.5 text-lsc-dark/70 hover:bg-lsc-cream hover:text-lsc-rose dark:text-lsc-cream/60 dark:hover:bg-earth-700"
                      >
                        <Link2 className="h-4 w-4" />
                      </button>
                      {inv.status === 'ACTIVE' && (
                        <button
                          onClick={() => handleRevoke(inv.id)}
                          title="Revoke invite"
                          className="rounded p-1.5 text-lsc-dark/70 hover:bg-status-danger-50 hover:text-status-danger-600 dark:text-lsc-cream/60 dark:hover:bg-status-danger-900/30"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  )
}
