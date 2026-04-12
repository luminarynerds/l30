/* eslint-disable react-hooks/rules-of-hooks */
import { useState, useMemo, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link2, Plus, Trash2, Loader2, ChevronDown, ChevronRight, Sparkles, FolderPlus } from 'lucide-react'
import {
  getAdminCommunityResources,
  createCommunityResource,
  updateCommunityResource,
  deleteCommunityResource,
  discoverCommunityResources,
  saveDiscoveredResources,
  type CommunityResourceLink,
  type DiscoverySuggestion,
} from '@/api/domains/admin/community-resources-api'
import { AdminShell } from '../components/shells'
import { Modal } from '../components/ui/Modal'
import toast from 'react-hot-toast'

const PAGE_CONTEXT_OPTIONS = [
  { value: 'community', label: 'Community' },
  { value: 'life_situations', label: 'Life Situations' },
  { value: 'business', label: 'Business' },
  { value: 'makerspace', label: 'Makerspace' },
] as const

function Toggle({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
        disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
      } ${checked ? 'bg-yellow-600' : 'bg-earth-200 dark:bg-earth-700'}`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  )
}

function ResourceRow({
  link,
  onUpdate,
  onDelete,
}: {
  link: CommunityResourceLink
  onUpdate: (id: number, data: Partial<CommunityResourceLink>) => void
  onDelete: (id: number) => void
}) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const urlRef = useRef<HTMLInputElement>(null)

  const handleBlur = (field: 'name' | 'url', value: string) => {
    const trimmed = value.trim()
    if (field === 'name' && trimmed !== link.name && trimmed) {
      onUpdate(link.id, { name: trimmed })
    }
    if (field === 'url') {
      const newVal = trimmed || null
      if (newVal !== link.url) {
        onUpdate(link.id, { url: newVal })
      }
    }
  }

  const handleContextToggle = (ctx: string, checked: boolean) => {
    const updated = checked
      ? [...link.page_contexts, ctx]
      : link.page_contexts.filter((c) => c !== ctx)
    onUpdate(link.id, { page_contexts: updated })
  }

  const urlEmpty = !link.url

  return (
    <div className="bg-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg p-4 space-y-3">
      <div className="flex items-start gap-3">
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-400 mb-1">Name</label>
            <input
              ref={nameRef}
              type="text"
              defaultValue={link.name}
              onBlur={(e) => handleBlur('name', e.target.value)}
              className="w-full px-3 py-1.5 text-sm border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-400 mb-1">URL</label>
            <input
              ref={urlRef}
              type="text"
              defaultValue={link.url || ''}
              placeholder="No URL set"
              onBlur={(e) => handleBlur('url', e.target.value)}
              className="w-full px-3 py-1.5 text-sm border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white placeholder:text-earth-400 dark:placeholder:text-earth-500"
            />
          </div>
        </div>
        <div className="flex items-center gap-2 pt-5">
          <span className={`text-xs px-2 py-0.5 rounded-full ${
            link.source === 'ai_suggested'
              ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
              : 'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-400'
          }`}>
            {link.source === 'ai_suggested' ? 'AI' : 'manual'}
          </span>
          {confirmDelete ? (
            <div className="flex items-center gap-1">
              <button
                onClick={() => onDelete(link.id)}
                className="text-xs px-2 py-1 bg-red-600 text-white rounded hover:bg-red-700"
              >
                Confirm
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="text-xs px-2 py-1 bg-earth-200 dark:bg-earth-700 rounded hover:bg-earth-300 dark:hover:bg-earth-600 text-earth-700 dark:text-earth-300"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmDelete(true)}
              className="p-1.5 text-earth-400 hover:text-red-600 dark:hover:text-red-400 rounded transition-colors"
              aria-label={`Delete ${link.name}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-3">
          {PAGE_CONTEXT_OPTIONS.map((opt) => (
            <label key={opt.value} className="flex items-center gap-1.5 text-xs text-earth-700 dark:text-earth-300 cursor-pointer">
              <input
                type="checkbox"
                checked={link.page_contexts.includes(opt.value)}
                onChange={(e) => handleContextToggle(opt.value, e.target.checked)}
                className="rounded border-earth-300 dark:border-earth-600"
              />
              {opt.label}
            </label>
          ))}
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <span className="text-xs text-earth-500 dark:text-earth-400">Active</span>
          <Toggle
            checked={link.is_active}
            onChange={(v) => onUpdate(link.id, { is_active: v })}
            disabled={urlEmpty}
          />
        </div>
      </div>
    </div>
  )
}

export default function AdminCommunityResourcesPage() {
  const queryClient = useQueryClient()
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set())
  const [showDiscover, setShowDiscover] = useState(false)
  const [selectedSuggestions, setSelectedSuggestions] = useState<Set<number>>(new Set())
  const [showAddCategory, setShowAddCategory] = useState(false)
  const [newCatKey, setNewCatKey] = useState('')
  const [newCatLabel, setNewCatLabel] = useState('')

  const { data: links = [], isLoading, error } = useQuery({
    queryKey: ['admin-community-resources'],
    queryFn: getAdminCommunityResources,
  })

  const grouped = useMemo(() => {
    const map = new Map<string, { label: string; links: CommunityResourceLink[] }>()
    for (const link of links) {
      const existing = map.get(link.category)
      if (existing) {
        existing.links.push(link)
      } else {
        map.set(link.category, { label: link.category_label, links: [link] })
      }
    }
    // Sort links within each category by sort_order
    for (const group of map.values()) {
      group.links.sort((a, b) => a.sort_order - b.sort_order)
    }
    return map
  }, [links])

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<CommunityResourceLink> }) =>
      updateCommunityResource(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-community-resources'] })
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to update'),
  })

  const createMutation = useMutation({
    mutationFn: createCommunityResource,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-community-resources'] })
      toast.success('Link added')
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to create'),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteCommunityResource,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-community-resources'] })
      toast.success('Link deleted')
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to delete'),
  })

  const discoverMutation = useMutation({
    mutationFn: discoverCommunityResources,
    onSuccess: () => {
      setSelectedSuggestions(new Set())
    },
    onError: (err: Error) => toast.error(err.message || 'Discovery failed. Is Ollama running?'),
  })

  const saveSuggestionsMutation = useMutation({
    mutationFn: saveDiscoveredResources,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-community-resources'] })
      setShowDiscover(false)
      toast.success('Suggestions saved')
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to save suggestions'),
  })

  const handleUpdate = (id: number, data: Partial<CommunityResourceLink>) => {
    updateMutation.mutate({ id, data })
  }

  const handleDelete = (id: number) => {
    deleteMutation.mutate(id)
  }

  const handleAddLink = (category: string, categoryLabel: string) => {
    const categoryLinks = grouped.get(category)
    const nextOrder = categoryLinks ? Math.max(...categoryLinks.links.map((l) => l.sort_order), 0) + 1 : 0
    createMutation.mutate({
      category,
      category_label: categoryLabel,
      name: 'New Link',
      page_contexts: ['community'],
      sort_order: nextOrder,
    })
  }

  const handleAddCategory = () => {
    const key = newCatKey.trim().toLowerCase().replace(/\s+/g, '_')
    const label = newCatLabel.trim()
    if (!key || !label) {
      toast.error('Both key and label are required')
      return
    }
    if (grouped.has(key)) {
      toast.error('Category already exists')
      return
    }
    createMutation.mutate({
      category: key,
      category_label: label,
      name: 'New Link',
      page_contexts: ['community'],
      sort_order: 0,
    })
    setNewCatKey('')
    setNewCatLabel('')
    setShowAddCategory(false)
  }

  const toggleCategory = (cat: string) => {
    setCollapsedCategories((prev) => {
      const next = new Set(prev)
      if (next.has(cat)) next.delete(cat)
      else next.add(cat)
      return next
    })
  }

  const handleDiscover = () => {
    setShowDiscover(true)
    discoverMutation.mutate()
  }

  const handleSaveSelected = () => {
    if (!discoverMutation.data) return
    const selected = discoverMutation.data.suggestions.filter((_, i) => selectedSuggestions.has(i))
    if (selected.length === 0) {
      toast.error('Select at least one suggestion')
      return
    }
    saveSuggestionsMutation.mutate(selected)
  }

  const toggleSuggestion = (idx: number) => {
    setSelectedSuggestions((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
  }

  return (
    <AdminShell
      title="Community Resources"
      subtitle="Manage community resource links shown on public pages"
      icon={<Link2 className="w-8 h-8 text-yellow-600" />}
      loading={isLoading}
      error={error ? (error as Error).message : null}
      actions={
        <button
          onClick={handleDiscover}
          disabled={discoverMutation.isPending}
          className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors disabled:opacity-50 text-sm font-medium"
        >
          {discoverMutation.isPending ? (
            <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          Discover Resources
        </button>
      }
    >
      <div className="space-y-4">
        {grouped.size === 0 && !isLoading && (
          <div className="text-center py-12 text-earth-500 dark:text-earth-400">
            <Link2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No community resources yet. Add a category or discover resources to get started.</p>
          </div>
        )}

        {Array.from(grouped.entries()).map(([category, { label, links: categoryLinks }]) => {
          const collapsed = collapsedCategories.has(category)
          return (
            <div key={category} className="bg-lsc-cream/50 dark:bg-earth-900/50 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
              <button
                onClick={() => toggleCategory(category)}
                className="w-full flex items-center justify-between px-5 py-3 hover:bg-lsc-cream dark:hover:bg-earth-800 transition-colors"
              >
                <div className="flex items-center gap-2">
                  {collapsed ? (
                    <ChevronRight className="w-5 h-5 text-earth-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-earth-400" />
                  )}
                  <h2 className="text-lg font-semibold text-earth-900 dark:text-white">{label}</h2>
                  <span className="text-xs text-earth-500 dark:text-earth-400">
                    ({categoryLinks.length} link{categoryLinks.length !== 1 ? 's' : ''})
                  </span>
                </div>
              </button>
              {!collapsed && (
                <div className="px-5 pb-4 space-y-3">
                  {categoryLinks.map((link) => (
                    <ResourceRow
                      key={link.id}
                      link={link}
                      onUpdate={handleUpdate}
                      onDelete={handleDelete}
                    />
                  ))}
                  <button
                    onClick={() => handleAddLink(category, label)}
                    disabled={createMutation.isPending}
                    className="flex items-center gap-1.5 text-sm text-lsc-orange hover:text-lsc-orange/80 font-medium transition-colors disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    Add Link
                  </button>
                </div>
              )}
            </div>
          )
        })}

        {/* Add Category */}
        <div className="pt-2">
          {showAddCategory ? (
            <div className="bg-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg p-4 space-y-3">
              <h3 className="text-sm font-semibold text-earth-900 dark:text-white">New Category</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-earth-600 dark:text-earth-400 mb-1">Category Key</label>
                  <input
                    type="text"
                    value={newCatKey}
                    onChange={(e) => setNewCatKey(e.target.value)}
                    placeholder="e.g. health_wellness"
                    className="w-full px-3 py-1.5 text-sm border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white placeholder:text-earth-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-earth-600 dark:text-earth-400 mb-1">Display Label</label>
                  <input
                    type="text"
                    value={newCatLabel}
                    onChange={(e) => setNewCatLabel(e.target.value)}
                    placeholder="e.g. Health & Wellness"
                    className="w-full px-3 py-1.5 text-sm border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white placeholder:text-earth-400"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleAddCategory}
                  disabled={createMutation.isPending}
                  className="px-3 py-1.5 text-sm bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  Create Category
                </button>
                <button
                  onClick={() => { setShowAddCategory(false); setNewCatKey(''); setNewCatLabel('') }}
                  className="px-3 py-1.5 text-sm bg-earth-200 dark:bg-earth-700 hover:bg-earth-300 dark:hover:bg-earth-600 text-earth-700 dark:text-earth-300 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowAddCategory(true)}
              className="flex items-center gap-1.5 text-sm text-earth-500 hover:text-earth-700 dark:text-earth-400 dark:hover:text-earth-200 font-medium transition-colors"
            >
              <FolderPlus className="w-4 h-4" />
              Add Category
            </button>
          )}
        </div>
      </div>

      {/* Discover Modal */}
      <Modal
        isOpen={showDiscover}
        onClose={() => setShowDiscover(false)}
        title="Discover Community Resources"
        size="xl"
        footer={
          discoverMutation.data ? (
            <>
              <button
                onClick={() => setShowDiscover(false)}
                className="px-4 py-2 text-sm bg-earth-200 dark:bg-earth-700 hover:bg-earth-300 dark:hover:bg-earth-600 text-earth-700 dark:text-earth-300 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveSelected}
                disabled={saveSuggestionsMutation.isPending || selectedSuggestions.size === 0}
                className="px-4 py-2 text-sm bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {saveSuggestionsMutation.isPending && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                Save Selected ({selectedSuggestions.size})
              </button>
            </>
          ) : undefined
        }
      >
        {discoverMutation.isPending && (
          <div className="flex flex-col items-center py-12 gap-3">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin text-purple-600" />
            <p className="text-sm text-earth-600 dark:text-earth-400">
              AI is discovering local resources...
            </p>
            <p className="text-xs text-earth-500 dark:text-earth-500">
              This may take up to 30 seconds
            </p>
          </div>
        )}
        {discoverMutation.isError && (
          <div className="text-center py-8">
            <p className="text-red-600 dark:text-red-400 text-sm">
              {(discoverMutation.error as Error)?.message || 'Discovery failed. Make sure Ollama is running and a zip code is configured.'}
            </p>
          </div>
        )}
        {discoverMutation.data && (
          <div className="space-y-3">
            <p className="text-sm text-earth-600 dark:text-earth-400">
              Found {discoverMutation.data.suggestions.length} suggestions for{' '}
              {discoverMutation.data.city}, {discoverMutation.data.state} ({discoverMutation.data.zip_code})
            </p>
            {discoverMutation.data.suggestions.length === 0 ? (
              <p className="text-sm text-earth-500 py-4">No suggestions found.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {discoverMutation.data.suggestions.map((suggestion: DiscoverySuggestion, idx: number) => (
                  <label
                    key={idx}
                    className="flex items-start gap-3 p-3 rounded-lg border border-lsc-border dark:border-earth-700 hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedSuggestions.has(idx)}
                      onChange={() => toggleSuggestion(idx)}
                      className="mt-1 rounded border-earth-300 dark:border-earth-600"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-earth-900 dark:text-white">{suggestion.name}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-400">
                          {suggestion.category_label}
                        </span>
                      </div>
                      {suggestion.url && (
                        <a
                          href={suggestion.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-lsc-orange hover:underline truncate block"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {suggestion.url}
                        </a>
                      )}
                      {suggestion.description && (
                        <p className="text-xs text-earth-500 dark:text-earth-400 mt-1">{suggestion.description}</p>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </AdminShell>
  )
}
