/**
 * Indie POD Config Page
 * Author-facing page to manage Print-on-Demand settings for their books
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Printer,
  DollarSign,
  Loader2,
  Plus,
  CheckCircle,
  AlertCircle,
  BookOpen,
  Settings,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation} from '@/i18n'
import {
  getMyPodTitles,
  createPodConfig,
  updatePodConfig,
  getCostEstimate,
  type PodConfigCreate,
  type PodConfigResponse,
} from '@/api/pod-api'

const BINDING_TYPES = ['paperback', 'hardcover', 'coil']
const INTERIOR_TYPES = ['bw', 'color', 'premium_color']
const TRIM_SIZES = ['5.5x8.5', '6x9', '7x10', '8.5x11']
const PAPER_TYPES = ['white', 'cream', 'color']

function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}

function TitleCard({ config }: { config: PodConfigResponse }): React.ReactElement {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [showEstimate, setShowEstimate] = useState(false)

  const estimateQuery = useQuery({
    queryKey: ['pod-estimate', config.id],
    queryFn: () => getCostEstimate(config.id),
    enabled: showEstimate,
  })

  const toggleMutation = useMutation({
    mutationFn: () => updatePodConfig(config.id, { enabled: !config.enabled }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['pod-titles'] }),
  })

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 border border-lsc-border dark:border-earth-700">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-lsc-cream dark:bg-lsc-brown rounded-lg">
            <BookOpen className="w-5 h-5 text-lsc-dark dark:text-lsc-cream" />
          </div>
          <div>
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
              {t('pod.ebookId', 'Ebook')} #{config.ebook_id}
            </p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {config.binding_type} &middot; {config.trim_size} &middot; {config.paper_type}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {config.lulu_printable_id ? (
            <span className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200">
              <CheckCircle className="w-3 h-3" />
              {t('pod.luluReady', 'Lulu Ready')}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200">
              <Loader2 className="w-3 h-3 motion-safe:animate-spin" />
              {t('pod.luluPending', 'Pending Setup')}
            </span>
          )}
          <button
            onClick={() => toggleMutation.mutate()}
            disabled={toggleMutation.isPending}
            className={`text-xs px-3 py-1 rounded-full font-medium transition-colors ${
              config.enabled
                ? 'bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900 dark:text-green-200'
                : 'bg-earth-100 text-earth-600 hover:bg-earth-200 dark:bg-earth-800 dark:text-earth-400'
            }`}
          >
            {config.enabled ? t('pod.enabled', 'Enabled') : t('pod.disabled', 'Disabled')}
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
        <span className="flex items-center gap-1">
          <DollarSign className="w-4 h-4" />
          {t('pod.listPrice', 'List Price')}: {formatCents(config.list_price_cents)}
        </span>
        <span>{t('pod.interior', 'Interior')}: {config.interior_type}</span>
      </div>

      <div className="mt-3">
        <button
          onClick={() => setShowEstimate(!showEstimate)}
          className="text-sm text-lsc-blue hover:underline dark:text-lsc-blue-light"
        >
          {showEstimate ? t('pod.hideCost', 'Hide Cost Estimate') : t('pod.showCost', 'Show Cost Estimate')}
        </button>
        {showEstimate && estimateQuery.data && (
          <div className="mt-2 p-3 bg-lsc-cream/50 dark:bg-earth-700 rounded-lg text-sm space-y-1">
            <p>{t('pod.printCost', 'Print Cost')}: {formatCents(estimateQuery.data.print_cost_cents)}</p>
            <p>{t('pod.suggestedPrice', 'Suggested Price')}: {formatCents(estimateQuery.data.suggested_price_cents)}</p>
            <p>{t('pod.minPrice', 'Minimum Price')}: {formatCents(estimateQuery.data.min_price_cents)}</p>
          </div>
        )}
        {showEstimate && estimateQuery.isLoading && (
          <Loader2 className="w-4 h-4 mt-2 motion-safe:animate-spin text-lsc-dark/50 dark:text-lsc-cream/50" />
        )}
      </div>
    </div>
  )
}

function NewConfigForm({ onSuccess }: { onSuccess: () => void }): React.ReactElement {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [form, setForm] = useState({
    ebook_id: '',
    list_price_dollars: '',
    binding_type: 'paperback',
    interior_type: 'bw',
    trim_size: '6x9',
    paper_type: 'white',
  })

  const mutation = useMutation({
    mutationFn: (data: PodConfigCreate) => createPodConfig(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pod-titles'] })
      onSuccess()
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const priceCents = Math.round(parseFloat(form.list_price_dollars) * 100)
    if (!form.ebook_id || isNaN(priceCents) || priceCents <= 0) return
    mutation.mutate({
      ebook_id: parseInt(form.ebook_id, 10),
      list_price_cents: priceCents,
      binding_type: form.binding_type,
      interior_type: form.interior_type,
      trim_size: form.trim_size,
      paper_type: form.paper_type,
    })
  }

  const selectClass = 'w-full rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream px-3 py-2 text-sm'
  const labelClass = 'block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1'

  return (
    <form onSubmit={handleSubmit} className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 border border-lsc-border dark:border-earth-700 space-y-4">
      <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
        <Plus className="w-4 h-4" />
        {t('pod.enableNewTitle', 'Enable POD for a Title')}
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>{t('pod.ebookId', 'Ebook ID')}</label>
          <input
            type="number"
            required
            min={1}
            value={form.ebook_id}
            onChange={(e) => setForm({ ...form, ebook_id: e.target.value })}
            className={selectClass}
            placeholder={t('placeholder.adminIndieCards.eg42')}
          />
        </div>
        <div>
          <label className={labelClass}>{t('pod.listPriceDollars', 'List Price ($)')}</label>
          <input
            type="number"
            required
            min={0.01}
            step={0.01}
            value={form.list_price_dollars}
            onChange={(e) => setForm({ ...form, list_price_dollars: e.target.value })}
            className={selectClass}
            placeholder={t('placeholder.indiePodConfig.eg1499')}
          />
        </div>
        <div>
          <label className={labelClass}>{t('pod.bindingType', 'Binding Type')}</label>
          <select value={form.binding_type} onChange={(e) => setForm({ ...form, binding_type: e.target.value })} className={selectClass}>
            {BINDING_TYPES.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>{t('pod.interiorType', 'Interior Type')}</label>
          <select value={form.interior_type} onChange={(e) => setForm({ ...form, interior_type: e.target.value })} className={selectClass}>
            {INTERIOR_TYPES.map((i) => <option key={i} value={i}>{i}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>{t('pod.trimSize', 'Trim Size')}</label>
          <select value={form.trim_size} onChange={(e) => setForm({ ...form, trim_size: e.target.value })} className={selectClass}>
            {TRIM_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>{t('pod.paperType', 'Paper Type')}</label>
          <select value={form.paper_type} onChange={(e) => setForm({ ...form, paper_type: e.target.value })} className={selectClass}>
            {PAPER_TYPES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>

      {mutation.isError && (
        <p className="text-sm text-red-600 dark:text-red-400 flex items-center gap-1">
          <AlertCircle className="w-4 h-4" />
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          {(mutation.error as any)?.detail || t('pod.createError', 'Failed to create POD config')}
        </p>
      )}

      <button
        type="submit"
        disabled={mutation.isPending}
        className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-blue text-white rounded-lg hover:bg-lsc-blue/90 transition-colors disabled:opacity-50 text-sm font-medium"
      >
        {mutation.isPending ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Printer className="w-4 h-4" />}
        {t('pod.enablePod', 'Enable Print on Demand')}
      </button>
    </form>
  )
}

export default function IndiePodConfigPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [showForm, setShowForm] = useState(false)

  const titlesQuery = useQuery({
    queryKey: ['pod-titles'],
    queryFn: getMyPodTitles,
    enabled: !!user,
  })

  return (
    
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
            <Printer className="w-6 h-6" />
            {t('pod.title', 'Print on Demand')}
          </h1>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
            {t('pod.subtitle', 'Manage print editions of your books via Lulu')}
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-blue text-white rounded-lg hover:bg-lsc-blue/90 transition-colors text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          {t('pod.addTitle', 'Add Title')}
        </button>
      </div>

      {showForm && (
        <div className="mb-6">
          <NewConfigForm onSuccess={() => setShowForm(false)} />
        </div>
      )}

      {titlesQuery.isLoading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-dark/50 dark:text-lsc-cream/50" />
        </div>
      )}

      {titlesQuery.isError && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 text-sm text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {t('pod.loadError', 'Failed to load your POD titles')}
        </div>
      )}

      {titlesQuery.data && titlesQuery.data.length === 0 && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
          <Settings className="w-10 h-10 mx-auto text-lsc-dark/30 dark:text-lsc-cream/60 mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            {t('pod.noTitles', 'No POD titles yet. Click "Add Title" to enable print editions for your books.')}
          </p>
        </div>
      )}

      {titlesQuery.data && titlesQuery.data.length > 0 && (
        <div className="space-y-4">
          {titlesQuery.data.map((config) => (
            <TitleCard key={config.id} config={config} />
          ))}
        </div>
      )}
    </div>
  
  )
}
