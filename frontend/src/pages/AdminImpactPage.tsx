/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import {
  Target,
  CheckCircle2,
  Clock,
  PlusCircle,
} from 'lucide-react'

import { AdminShell } from '@/components/shells/AdminShell'
import {
  CrudTable,
  FormModal,
  PageHeaderWithRefresh,
  StatusBadge,
  TextField,
  SelectField,
} from '@/components/admin'
import { isApiError } from '@/lib/api-client'
import {
  approveIndicator,
  createIndicator,
  listIndicators,
} from '@/api/domains/admin/impact-api'
import type {
  Cadence,
  DirectionBetter,
  GeographicScopeType,
  OutcomeIndicator,
  OutcomeIndicatorCreate,
} from '@/api/domains/admin/impact-api'

const DIRECTION_OPTIONS: ReadonlyArray<{ value: DirectionBetter; label: string }> = [
  { value: 'up', label: 'Up is better' },
  { value: 'down', label: 'Down is better' },
]

const CADENCE_OPTIONS: ReadonlyArray<{ value: Cadence; label: string }> = [
  { value: 'annual', label: 'Annual' },
  { value: 'semi_annual', label: 'Semi-annual' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'monthly', label: 'Monthly' },
]

const SCOPE_OPTIONS: ReadonlyArray<{ value: GeographicScopeType; label: string }> = [
  { value: 'service_area', label: 'Library service area' },
  { value: 'county', label: 'County' },
  { value: 'school_district', label: 'School district' },
  { value: 'zip', label: 'ZIP code' },
  { value: 'census_tract', label: 'Census tract' },
  { value: 'custom', label: 'Custom' },
]

const EMPTY_DRAFT: OutcomeIndicatorCreate = {
  slug: '',
  name: '',
  description: '',
  unit: '%',
  direction_better: 'up',
  cadence: 'annual',
  geographic_scope_type: 'service_area',
  primary_source: '',
  source_url: '',
  requires_board_approval: false,
}

function describeError(err: unknown, fallback: string): string {
  if (isApiError(err)) return err.detail || err.message || fallback
  if (err instanceof Error) return err.message || fallback
  return fallback
}

function statusBadge(row: OutcomeIndicator) {
  if (row.approved_at) {
    return <StatusBadge label="Approved" tone="success" icon={CheckCircle2} />
  }
  return <StatusBadge label="Draft" tone="warning" icon={Clock} />
}

function scopeLabel(value: GeographicScopeType): string {
  const opt = SCOPE_OPTIONS.find((o) => o.value === value)
  return opt?.label ?? value
}

export default function AdminImpactPage() {
  const [indicators, setIndicators] = useState<OutcomeIndicator[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [draft, setDraft] = useState<OutcomeIndicatorCreate>(EMPTY_DRAFT)
  const [saving, setSaving] = useState(false)

  const [approveTarget, setApproveTarget] = useState<OutcomeIndicator | null>(null)
  const [boardLink, setBoardLink] = useState<string>('')
  const [approving, setApproving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const rows = await listIndicators({ limit: 200 })
      setIndicators(rows)
    } catch (err) {
      setError(describeError(err, 'Failed to load indicators.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const handleCreate = useCallback(async () => {
    setSaving(true)
    try {
      const payload: OutcomeIndicatorCreate = {
        ...draft,
        primary_source: draft.primary_source?.trim() || undefined,
        source_url: draft.source_url?.trim() || undefined,
      }
      const created = await createIndicator(payload)
      setIndicators((prev) => [created, ...prev])
      setCreateOpen(false)
      setDraft(EMPTY_DRAFT)
      toast.success(`Indicator "${created.slug}" drafted.`)
    } catch (err) {
      toast.error(describeError(err, 'Could not create indicator.'))
    } finally {
      setSaving(false)
    }
  }, [draft])

  const openApprove = useCallback((row: OutcomeIndicator) => {
    setApproveTarget(row)
    setBoardLink('')
  }, [])

  const handleApprove = useCallback(async () => {
    if (!approveTarget) return
    setApproving(true)
    try {
      const linkId = boardLink.trim()
      const payload = linkId ? { board_decision_link_id: Number(linkId) } : {}
      const updated = await approveIndicator(approveTarget.id, payload)
      setIndicators((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r)),
      )
      setApproveTarget(null)
      setBoardLink('')
      toast.success(`Approved "${updated.slug}".`)
    } catch (err) {
      toast.error(describeError(err, 'Could not approve indicator.'))
    } finally {
      setApproving(false)
    }
  }, [approveTarget, boardLink])

  const columns = useMemo(
    () => [
      {
        key: 'slug',
        header: 'Slug',
        render: (row: OutcomeIndicator) => (
          <span className="font-mono text-sm">{row.slug}</span>
        ),
      },
      {
        key: 'name',
        header: 'Name',
        render: (row: OutcomeIndicator) => (
          <div>
            <div className="font-medium">{row.name}</div>
            <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
              {row.description.length > 120
                ? `${row.description.slice(0, 117)}...`
                : row.description}
            </div>
          </div>
        ),
      },
      {
        key: 'scope',
        header: 'Scope',
        render: (row: OutcomeIndicator) => (
          <span className="text-sm">{scopeLabel(row.geographic_scope_type)}</span>
        ),
      },
      {
        key: 'cadence',
        header: 'Cadence',
        render: (row: OutcomeIndicator) => (
          <span className="text-sm capitalize">
            {row.cadence.replace('_', '-')}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        render: statusBadge,
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        label: 'Approve',
        icon: CheckCircle2,
        onClick: openApprove,
        tone: 'primary' as const,
        disabled: (row: OutcomeIndicator) => row.approved_at !== null,
        ariaLabel: (row: OutcomeIndicator) =>
          row.approved_at
            ? `Indicator ${row.slug} already approved`
            : `Approve indicator ${row.slug}`,
      },
    ],
    [openApprove],
  )

  const approveDisabled =
    approving ||
    (approveTarget?.requires_board_approval === true && !boardLink.trim()) ||
    (!!boardLink.trim() && Number.isNaN(Number(boardLink.trim())))

  return (
    <AdminShell
      title="Impact measurement"
      subtitle="Outcome indicators the library claims contribution to."
      icon={<Target className="h-7 w-7 text-lsc-rose" aria-hidden="true" />}
    >
      <PageHeaderWithRefresh
        title="Outcome indicators"
        subtitle="Draft proposals here; director-level approval moves an indicator from Draft to Approved."
        onRefresh={() => void load()}
        refreshing={loading}
        actions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-lsc-rose text-white hover:bg-lsc-rose/90 focus:outline-none focus:ring-2 focus:ring-lsc-rose"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            New indicator
          </button>
        }
      />

      {error && (
        <div
          role="alert"
          className="bg-status-danger-50 dark:bg-status-danger-900/30 border border-status-danger-300 dark:border-status-danger-700 rounded-lg p-4 text-status-danger-800 dark:text-status-danger-200"
        >
          {error}
        </div>
      )}

      <CrudTable
        rows={indicators}
        columns={columns}
        actions={actions}
        getRowKey={(row) => row.id}
        loading={loading}
        emptyLabel="No outcome indicators yet. Propose the first one to get started."
        emptyIcon={Target}
        ariaLabel="Outcome indicators"
      />

      <FormModal
        open={createOpen}
        title="Propose outcome indicator"
        onClose={() => {
          setCreateOpen(false)
          setDraft(EMPTY_DRAFT)
        }}
        onSave={handleCreate}
        saving={saving}
        saveLabel="Save draft"
        size="lg"
      >
        <div className="space-y-4">
          <TextField
            label="Slug"
            value={draft.slug}
            onChange={(v) => setDraft((d) => ({ ...d, slug: v }))}
            placeholder="adult_literacy_rate_county"
            help="Lowercase letters, digits, and underscores. Used in URLs and reports."
          />
          <TextField
            label="Name"
            value={draft.name}
            onChange={(v) => setDraft((d) => ({ ...d, name: v }))}
            placeholder="Adult literacy rate (county)"
          />
          <div>
            <label
              htmlFor="impact-description"
              className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1"
            >
              Description
            </label>
            <textarea
              id="impact-description"
              value={draft.description}
              onChange={(e) =>
                setDraft((d) => ({ ...d, description: e.target.value }))
              }
              rows={3}
              placeholder="Share of adults with basic prose literacy."
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextField
              label="Unit"
              value={draft.unit}
              onChange={(v) => setDraft((d) => ({ ...d, unit: v }))}
              placeholder="%"
              help="e.g. %, per_1000, count"
            />
            <SelectField<DirectionBetter>
              label="Direction"
              value={draft.direction_better}
              onChange={(v) => setDraft((d) => ({ ...d, direction_better: v }))}
              options={DIRECTION_OPTIONS}
              help="Which way is good?"
            />
            <SelectField<Cadence>
              label="Cadence"
              value={draft.cadence}
              onChange={(v) => setDraft((d) => ({ ...d, cadence: v }))}
              options={CADENCE_OPTIONS}
            />
            <SelectField<GeographicScopeType>
              label="Geographic scope"
              value={draft.geographic_scope_type}
              onChange={(v) =>
                setDraft((d) => ({ ...d, geographic_scope_type: v }))
              }
              options={SCOPE_OPTIONS}
            />
          </div>
          <TextField
            label="Primary source"
            value={draft.primary_source ?? ''}
            onChange={(v) => setDraft((d) => ({ ...d, primary_source: v }))}
            placeholder="ACS 5yr S1501"
            help="What dataset will feed this indicator?"
          />
          <TextField
            label="Source URL"
            value={draft.source_url ?? ''}
            onChange={(v) => setDraft((d) => ({ ...d, source_url: v }))}
            type="url"
            placeholder="https://data.census.gov/..."
          />
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={draft.requires_board_approval}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  requires_board_approval: e.target.checked,
                }))
              }
              className="rounded border-lsc-border dark:border-earth-700 text-lsc-rose focus:ring-lsc-rose"
            />
            <span className="text-sm">
              Requires board approval (cite-in-publication indicator)
            </span>
          </label>
        </div>
      </FormModal>

      <FormModal
        open={approveTarget !== null}
        title={
          approveTarget
            ? `Approve "${approveTarget.name}"`
            : 'Approve outcome indicator'
        }
        onClose={() => {
          setApproveTarget(null)
          setBoardLink('')
        }}
        onSave={handleApprove}
        saving={approving || approveDisabled}
        saveLabel="Approve"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
            Approval lets staff cite this indicator in published claims and
            board reports. Audit log records who approved and when.
          </p>
          {approveTarget?.requires_board_approval && (
            <div
              role="note"
              className="bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-300 dark:border-status-warning-700 rounded-lg p-3 text-sm text-status-warning-800 dark:text-status-warning-200"
            >
              This indicator was proposed as requiring board approval; a board
              decision link ID is required below.
            </div>
          )}
          <TextField
            label={
              approveTarget?.requires_board_approval
                ? 'Board decision link ID (required)'
                : 'Board decision link ID (optional)'
            }
            value={boardLink}
            onChange={setBoardLink}
            placeholder="123"
            help="Integer ID of the board_decision_link row attesting this approval."
          />
        </div>
      </FormModal>
    </AdminShell>
  )
}
