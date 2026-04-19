/**
 * Staff Editorial Manager Page
 * Route: /staff/indie-editorial (staff only)
 * CRUD for editorial features with type management, reordering, and publish controls.
 */
import { useState, useCallback, useMemo } from 'react'
import FocusTrap from 'focus-trap-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Newspaper, Plus, Pencil, Trash2, Eye, EyeOff, ArrowUp, ArrowDown, ChevronDown, ChevronUp, Loader2, AlertCircle, X, Settings } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { getEditorialFeatures, getEditorialTypes, createEditorialFeature, updateEditorialFeature, deleteEditorialFeature, reorderEditorialFeatures, createEditorialType, updateEditorialType, type EditorialFeatureResponse, type EditorialFeatureTypeResponse } from '@/api/domains/content/indie-engagement-api'
import { AdminShell } from '../components/shells/AdminShell'
import { t } from '@/i18n'

interface FeatureFormData {
  title: string
  subtitle: string
  body: string
  feature_type_id: number | ''
  cover_image_url: string
  linked_author_id: string
  linked_ebook_ids: string
  is_published: boolean
  expires_at: string
  display_priority: number
}

const EMPTY_FORM: FeatureFormData = {
  title: '', subtitle: '', body: '', feature_type_id: '', cover_image_url: '',
  linked_author_id: '', linked_ebook_ids: '', is_published: false, expires_at: '', display_priority: 0,
}

export default function StaffEditorialManagerPage(): React.ReactElement {
  const qc = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<FeatureFormData>(EMPTY_FORM)
  const [showTypes, setShowTypes] = useState(false)
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)
  const [newTypeSlug, setNewTypeSlug] = useState('')
  const [newTypeLabel, setNewTypeLabel] = useState('')

  const { data: featuresRaw, isLoading, error } = useQuery({
    queryKey: ['staff-editorial-features'],
    queryFn: () => getEditorialFeatures(1),
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const features: EditorialFeatureResponse[] = useMemo(() => Array.isArray(featuresRaw) ? featuresRaw : (featuresRaw as any)?.items ?? [], [featuresRaw])

  const { data: types } = useQuery<EditorialFeatureTypeResponse[]>({
    queryKey: ['editorial-types'],
    queryFn: getEditorialTypes,
  })

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title: form.title,
        ...(form.subtitle ? { subtitle: form.subtitle } : {}),
        body: form.body,
        feature_type_id: Number(form.feature_type_id),
        ...(form.cover_image_url ? { cover_image_url: form.cover_image_url } : {}),
        ...(form.linked_author_id ? { linked_author_id: Number(form.linked_author_id) } : {}),
        ...(form.linked_ebook_ids ? { linked_ebook_ids: form.linked_ebook_ids.split(',').map(Number) } : {}),
        is_published: form.is_published,
        ...(form.expires_at ? { expires_at: form.expires_at } : {}),
        display_priority: form.display_priority,
      }
      if (editingId) {
        return updateEditorialFeature(editingId, payload)
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return createEditorialFeature(payload as any)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['staff-editorial-features'] })
      closeModal()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteEditorialFeature(id),
    onMutate: async (deletedId) => {
      await qc.cancelQueries({ queryKey: ['staff-editorial-features'] })
      const queryKey = ['staff-editorial-features']
      const previous = qc.getQueryData<EditorialFeatureResponse[] | { items: EditorialFeatureResponse[] }>(queryKey)
      if (previous) {
        const isArray = Array.isArray(previous)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const items = isArray ? previous : (previous as any)?.items ?? []
        const filtered = items.filter((f: { id: number }) => f.id !== deletedId)
        const newData = isArray ? filtered : { ...previous, items: filtered }
        qc.setQueryData(queryKey, newData)
      }
      return { previous, queryKey }
    },
    onSuccess: () => {
      setDeleteConfirmId(null)
    },
    onError: (_err, _id, context) => {
      if (context?.previous) {
        qc.setQueryData(context.queryKey, context.previous)
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['staff-editorial-features'] })
    },
  })

  const reorderMutation = useMutation({
    mutationFn: (items: { id: number; display_priority: number }[]) => reorderEditorialFeatures(items),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['staff-editorial-features'] }),
  })

  const createTypeMutation = useMutation({
    mutationFn: () => createEditorialType({ slug: newTypeSlug, label: newTypeLabel }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['editorial-types'] })
      setNewTypeSlug('')
      setNewTypeLabel('')
    },
  })

  const toggleTypeMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) => updateEditorialType(id, { is_active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['editorial-types'] }),
  })

  const closeModal = useCallback(() => {
    setShowModal(false)
    setEditingId(null)
    setForm(EMPTY_FORM)
  }, [])

  const openCreate = useCallback(() => {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setShowModal(true)
  }, [])

  const openEdit = useCallback((f: EditorialFeatureResponse) => {
    setForm({
      title: f.title,
      subtitle: f.subtitle || '',
      body: f.body,
      feature_type_id: f.feature_type?.id || '',
      cover_image_url: f.cover_image_url || '',
      linked_author_id: f.linked_author_id ? String(f.linked_author_id) : '',
      linked_ebook_ids: f.linked_ebook_ids?.join(',') || '',
      is_published: f.is_published,
      expires_at: f.expires_at || '',
      display_priority: f.display_priority,
    })
    setEditingId(f.id)
    setShowModal(true)
  }, [])

  const movePriority = useCallback((featureId: number, direction: 'up' | 'down') => {
    const sorted = [...features].sort((a, b) => a.display_priority - b.display_priority)
    const idx = sorted.findIndex((f) => f.id === featureId)
    if (idx < 0) return
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1
    if (swapIdx < 0 || swapIdx >= sorted.length) return
    const items = sorted.map((f, i) => {
      if (i === idx) return { id: f.id, display_priority: swapIdx }
      if (i === swapIdx) return { id: f.id, display_priority: idx }
      return { id: f.id, display_priority: i }
    })
    reorderMutation.mutate(items)
  }, [features, reorderMutation])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Error Loading</h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">Could not load editorial features.</p>
      </div>
    )
  }

  return (

    <AdminShell title="Editorial Manager">    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          <Newspaper className="w-6 h-6 text-lsc-orange" aria-hidden="true" />
          Editorial Manager
        </h1>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg font-medium hover:bg-lsc-orange/90 transition-colors">
          <Plus className="w-4 h-4" /> New Feature
        </button>
      </div>

      {/* Features table */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-lsc-cream dark:bg-earth-700">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-lsc-dark dark:text-lsc-cream">Title</th>
                <th className="text-left px-4 py-3 font-medium text-lsc-dark dark:text-lsc-cream">Type</th>
                <th className="text-left px-4 py-3 font-medium text-lsc-dark dark:text-lsc-cream">Status</th>
                <th className="text-left px-4 py-3 font-medium text-lsc-dark dark:text-lsc-cream">Priority</th>
                <th className="text-left px-4 py-3 font-medium text-lsc-dark dark:text-lsc-cream">Created</th>
                <th className="text-right px-4 py-3 font-medium text-lsc-dark dark:text-lsc-cream">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
              {features.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-lsc-dark/50 dark:text-lsc-cream/50">No editorial features yet. Create your first one.</td></tr>
              ) : (
                features.sort((a, b) => a.display_priority - b.display_priority).map((f) => (
                  <tr key={f.id} className="hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-lsc-dark dark:text-lsc-cream line-clamp-1" title={f.title}>{f.title}</div>
                      {f.subtitle && <div className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 line-clamp-1" title={f.subtitle}>{f.subtitle}</div>}
                    </td>
                    <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/70">{f.feature_type?.label || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={clsx('inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full', f.is_published ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300')}>
                        {f.is_published ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        {f.is_published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <span className="text-lsc-dark/60 dark:text-lsc-cream/60">{f.display_priority}</span>
                        <button onClick={() => movePriority(f.id, 'up')} className="p-0.5 hover:bg-lsc-cream dark:hover:bg-earth-600 rounded" aria-label={t('aria.indieReadingList.moveUp')}><ArrowUp className="w-3.5 h-3.5" /></button>
                        <button onClick={() => movePriority(f.id, 'down')} className="p-0.5 hover:bg-lsc-cream dark:hover:bg-earth-600 rounded" aria-label={t('aria.indieReadingList.moveDown')}><ArrowDown className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-lsc-dark/60 dark:text-lsc-cream/60 whitespace-nowrap">{new Date(f.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(f)} className="p-1.5 hover:bg-lsc-cream dark:hover:bg-earth-600 rounded-lg transition-colors" aria-label={t('aria.staffEditorialManager.edit')}><Pencil className="w-4 h-4 text-lsc-dark/60 dark:text-lsc-cream/60" /></button>
                        {deleteConfirmId === f.id ? (
                          <div className="flex items-center gap-1">
                            <button onClick={() => deleteMutation.mutate(f.id)} className="text-xs px-2 py-1 bg-red-500 text-white rounded">Confirm</button>
                            <button onClick={() => setDeleteConfirmId(null)} className="text-xs px-2 py-1 bg-lsc-cream dark:bg-earth-600 rounded">Cancel</button>
                          </div>
                        ) : (
                          <button onClick={() => setDeleteConfirmId(f.id)} className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors" aria-label={t('aria.ui.delete')}><Trash2 className="w-4 h-4 text-red-500" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Type management (collapsible) */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm">
        <button onClick={() => setShowTypes(!showTypes)} className="w-full flex items-center justify-between px-4 py-3 text-left">
          <span className="flex items-center gap-2 font-medium text-lsc-dark dark:text-lsc-cream">
            <Settings className="w-4 h-4 text-lsc-orange" aria-hidden="true" />
            Feature Types
          </span>
          {showTypes ? <ChevronUp className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/50" /> : <ChevronDown className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/50" />}
        </button>
        {showTypes && (
          <div className="px-4 pb-4 space-y-3">
            {types?.map((t) => (
              <div key={t.id} className="flex items-center justify-between py-2 border-b border-lsc-border dark:border-earth-700 last:border-0">
                <div>
                  <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{t.label}</span>
                  <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 ml-2">({t.slug})</span>
                </div>
                <button onClick={() => toggleTypeMutation.mutate({ id: t.id, is_active: !t.is_active })} className={clsx('text-xs px-3 py-1 rounded-full font-medium', t.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300')}>
                  {t.is_active ? 'Active' : 'Disabled'}
                </button>
              </div>
            ))}
            <div className="flex gap-2 pt-2">
              <input value={newTypeSlug} onChange={(e) => setNewTypeSlug(e.target.value)} placeholder={t('placeholder.staffEditorialManager.slug')} className="flex-1 text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-1.5 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream" />
              <input value={newTypeLabel} onChange={(e) => setNewTypeLabel(e.target.value)} placeholder={t('placeholder.staffEditorialManager.label')} className="flex-1 text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-1.5 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream" />
              <button onClick={() => createTypeMutation.mutate()} disabled={!newTypeSlug || !newTypeLabel} className="px-3 py-1.5 bg-lsc-orange text-white text-sm rounded-lg disabled:opacity-50">Add</button>
            </div>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        // eslint-disable-next-line jsx-a11y/click-events-have-key-events
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={closeModal}>
          <FocusTrap active={showModal} focusTrapOptions={{ escapeDeactivates: true }}>
          {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
          <div role="dialog" aria-modal="true" aria-labelledby="editorial-modal-title" className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-lsc-border dark:border-earth-700">
              <h2 id="editorial-modal-title" className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">{editingId ? 'Edit Feature' : 'New Feature'}</h2>
              <button onClick={closeModal} className="p-1 hover:bg-lsc-cream dark:hover:bg-earth-600 rounded" aria-label={t('aria.authModals.close')}><X className="w-5 h-5" /></button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Title *</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream" />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Subtitle</label>
                <input value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} className="w-full border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream" />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Body *</label>
                <textarea value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} rows={8} className="w-full border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream font-mono text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Type *</label>
                  <select value={form.feature_type_id} onChange={(e) => setForm({ ...form, feature_type_id: e.target.value ? Number(e.target.value) : '' })} className="w-full border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream">
                    <option value="">Select type</option>
                    {types?.filter((t) => t.is_active).map((t) => (<option key={t.id} value={t.id}>{t.label}</option>))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Cover Image URL</label>
                  <input value={form.cover_image_url} onChange={(e) => setForm({ ...form, cover_image_url: e.target.value })} className="w-full border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Linked Author ID</label>
                  <input value={form.linked_author_id} onChange={(e) => setForm({ ...form, linked_author_id: e.target.value })} placeholder={t('placeholder.adminIndieCards.eg42')} className="w-full border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Linked Ebook IDs</label>
                  <input value={form.linked_ebook_ids} onChange={(e) => setForm({ ...form, linked_ebook_ids: e.target.value })} placeholder={t('placeholder.staffEditorialManager.eg123')} className="w-full border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Expiration Date</label>
                  <input type="date" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} className="w-full border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream" />
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream cursor-pointer">
                    <input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} className="rounded border-lsc-border dark:border-earth-600 text-lsc-orange focus:ring-lsc-orange" />
                    Published
                  </label>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-lsc-border dark:border-earth-700">
              <button onClick={closeModal} className="px-4 py-2 text-sm font-medium text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-600 rounded-lg transition-colors">Cancel</button>
              <button onClick={() => saveMutation.mutate()} disabled={!form.title || !form.body || !form.feature_type_id || saveMutation.isPending} className="px-4 py-2 text-sm font-medium bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 transition-colors">
                {saveMutation.isPending ? 'Saving...' : editingId ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
          </FocusTrap>
        </div>
      )}
    </div>
  </AdminShell>
  )
}
