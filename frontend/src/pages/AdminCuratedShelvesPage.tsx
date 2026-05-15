/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { BookOpen, Plus, Trash2, Pencil, X, Check, Eye, EyeOff, Search, ChevronDown, ChevronRight } from 'lucide-react'
import { fetchApi } from '@/lib/api-client'
import { AdminShell } from '../components/shells/AdminShell'
import toast from 'react-hot-toast'

interface ShelfAdmin {
  id: number
  title: string
  sort_order: number
  is_active: boolean
  item_count: number
}

interface ShelfItem {
  id: number
  title: string
  author: string | null
  item_type: string
  cover_url: string | null
}

interface CatalogSearchResult {
  id: number
  title: string
  author: string | null
  item_type: string
  cover_url: string | null
}

export default function AdminCuratedShelvesPage() {
  const queryClient = useQueryClient()
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<CatalogSearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)

  const { data: shelves = [], isLoading } = useQuery({
    queryKey: ['admin-curated-shelves'],
    queryFn: () => fetchApi<ShelfAdmin[]>('/admin/curated-shelves'),
  })

  const { data: shelfItems = [] } = useQuery({
    queryKey: ['admin-shelf-items', expandedId],
    queryFn: () => fetchApi<ShelfItem[]>(`/admin/curated-shelves/${expandedId}/items`),
    enabled: expandedId !== null,
  })

  const createMutation = useMutation({
    mutationFn: (title: string) =>
      fetchApi('/admin/curated-shelves', { method: 'POST', body: JSON.stringify({ title }), headers: { 'Content-Type': 'application/json' } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-curated-shelves'] })
      setNewTitle('')
      setShowCreate(false)
      toast.success('Shelf created')
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<ShelfAdmin> }) =>
      fetchApi(`/admin/curated-shelves/${id}`, { method: 'PATCH', body: JSON.stringify(data), headers: { 'Content-Type': 'application/json' } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-curated-shelves'] })
      setEditingId(null)
      toast.success('Shelf updated')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => fetchApi(`/admin/curated-shelves/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-curated-shelves'] })
      setConfirmDelete(null)
      setExpandedId(null)
      toast.success('Shelf deleted')
    },
  })

  const addItemMutation = useMutation({
    mutationFn: ({ shelfId, catalogItemId }: { shelfId: number; catalogItemId: number }) =>
      fetchApi(`/admin/curated-shelves/${shelfId}/items`, { method: 'POST', body: JSON.stringify({ catalog_item_id: catalogItemId }), headers: { 'Content-Type': 'application/json' } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-shelf-items'] })
      queryClient.invalidateQueries({ queryKey: ['admin-curated-shelves'] })
      toast.success('Item added')
    },
    onError: () => toast.error('Item already in shelf or not found'),
  })

  const removeItemMutation = useMutation({
    mutationFn: ({ shelfId, catalogItemId }: { shelfId: number; catalogItemId: number }) =>
      fetchApi(`/admin/curated-shelves/${shelfId}/items/${catalogItemId}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-shelf-items'] })
      queryClient.invalidateQueries({ queryKey: ['admin-curated-shelves'] })
      toast.success('Item removed')
    },
  })

  const searchCatalog = async () => {
    if (!searchQuery.trim()) return
    setSearching(true)
    try {
      const data = await fetchApi(`/catalog?q=${encodeURIComponent(searchQuery)}&limit=10`)
      setSearchResults(data.items || [])
    } catch {
      // Search failure: leave existing results in place
    } finally {
      setSearching(false)
    }
  }

  return (
    <AdminShell title="Curated Shelves">
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-lsc-rose" />
              Curated Shelves
            </h1>
            <p className="text-sm text-earth-600 dark:text-earth-400 mt-1">
              Themed collections shown on the catalog landing page
            </p>
          </div>
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-lg text-sm font-medium"
          >
            <Plus className="w-4 h-4" /> New Shelf
          </button>
        </div>

        {showCreate && (
          <div className="mb-4 p-4 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 flex gap-2">
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Shelf name..."
              className="flex-1 px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-sm text-lsc-dark dark:text-lsc-cream"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && newTitle.trim() && createMutation.mutate(newTitle.trim())}
            />
            <button onClick={() => newTitle.trim() && createMutation.mutate(newTitle.trim())} className="px-4 py-2 bg-lsc-rose text-white rounded-lg text-sm font-medium hover:bg-lsc-rose/90">Create</button>
            <button onClick={() => setShowCreate(false)} className="px-3 py-2 text-earth-500 hover:text-earth-700 dark:hover:text-earth-300"><X className="w-4 h-4" /></button>
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-12 text-earth-500">Loading...</div>
        ) : shelves.length === 0 ? (
          <div className="text-center py-12 text-earth-500">No shelves yet. Create one to get started.</div>
        ) : (
          <div className="space-y-2">
            {shelves.map((shelf) => (
              <div key={shelf.id} className="rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 overflow-hidden">
                {/* Shelf header */}
                <div className="flex items-center gap-3 px-4 py-3">
                  <button onClick={() => setExpandedId(expandedId === shelf.id ? null : shelf.id)} className="text-earth-400 hover:text-earth-600 dark:hover:text-earth-300">
                    {expandedId === shelf.id ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </button>

                  {editingId === shelf.id ? (
                    <div className="flex-1 flex items-center gap-2">
                      <input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="flex-1 px-2 py-1 rounded border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-900 text-sm text-lsc-dark dark:text-lsc-cream"
                        autoFocus
                      />
                      <button onClick={() => updateMutation.mutate({ id: shelf.id, data: { title: editTitle } })} className="p-1 text-status-success-600 hover:bg-status-success-50 dark:hover:bg-status-success-900/20 rounded"><Check className="w-4 h-4" /></button>
                      <button onClick={() => setEditingId(null)} className="p-1 text-earth-400 hover:bg-earth-100 dark:hover:bg-earth-700 rounded"><X className="w-4 h-4" /></button>
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center gap-3">
                      <span className="font-medium text-lsc-dark dark:text-lsc-cream">{shelf.title}</span>
                      <span className="text-xs text-earth-500 dark:text-earth-400">{shelf.item_count} items</span>
                    </div>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => updateMutation.mutate({ id: shelf.id, data: { is_active: !shelf.is_active } })}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium transition-colors ${
                        shelf.is_active
                          ? 'bg-status-success-100 text-status-success-700 dark:bg-status-success-900/30 dark:text-status-success-400 hover:bg-status-success-200'
                          : 'bg-earth-100 text-earth-500 dark:bg-earth-700 dark:text-earth-400 hover:bg-earth-200'
                      }`}
                      title={shelf.is_active ? 'Click to hide from catalog' : 'Click to show on catalog'}
                    >
                      {shelf.is_active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      {shelf.is_active ? 'Active' : 'Hidden'}
                    </button>
                    <button onClick={() => { setEditingId(shelf.id); setEditTitle(shelf.title) }} className="p-1.5 rounded hover:bg-earth-100 dark:hover:bg-earth-700 text-earth-400"><Pencil className="w-3.5 h-3.5" /></button>
                    {confirmDelete === shelf.id ? (
                      <>
                        <button onClick={() => deleteMutation.mutate(shelf.id)} className="px-2 py-1 text-xs bg-status-danger-600 text-white rounded hover:bg-status-danger-700">Delete</button>
                        <button onClick={() => setConfirmDelete(null)} className="px-2 py-1 text-xs bg-earth-200 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 rounded">Cancel</button>
                      </>
                    ) : (
                      <button onClick={() => setConfirmDelete(shelf.id)} className="p-1.5 rounded hover:bg-status-danger-50 dark:hover:bg-status-danger-900/20 text-status-danger-400"><Trash2 className="w-3.5 h-3.5" /></button>
                    )}
                  </div>
                </div>

                {/* Expanded items */}
                {expandedId === shelf.id && (
                  <div className="border-t border-earth-100 dark:border-earth-700 px-4 py-3 bg-earth-50/50 dark:bg-earth-900/30">
                    {shelfItems.length === 0 ? (
                      <p className="text-sm text-earth-500 dark:text-earth-400 py-2">No items in this shelf yet.</p>
                    ) : (
                      <div className="space-y-1.5 mb-4">
                        {shelfItems.map((item) => (
                          <div key={item.id} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-lsc-white dark:bg-earth-800">
                            {item.cover_url ? (
                              <img src={item.cover_url} alt="" className="w-8 h-12 object-cover rounded" />
                            ) : (
                              <div className="w-8 h-12 bg-earth-200 dark:bg-earth-700 rounded flex items-center justify-center">
                                <BookOpen className="w-4 h-4 text-earth-400" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate">{item.title}</div>
                              <div className="text-xs text-earth-500 dark:text-earth-400">{item.author || 'Unknown author'}</div>
                            </div>
                            <button
                              onClick={() => removeItemMutation.mutate({ shelfId: shelf.id, catalogItemId: item.id })}
                              className="p-1 text-status-danger-400 hover:text-status-danger-600 hover:bg-status-danger-50 dark:hover:bg-status-danger-900/20 rounded"
                              title="Remove from shelf"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add item search */}
                    <div className="pt-2 border-t border-earth-100 dark:border-earth-700">
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-earth-400" />
                          <input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && searchCatalog()}
                            placeholder="Search catalog to add items..."
                            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-sm text-lsc-dark dark:text-lsc-cream"
                          />
                        </div>
                        <button onClick={searchCatalog} disabled={searching} className="px-3 py-1.5 bg-lsc-rose text-white text-sm rounded-lg hover:bg-lsc-rose/90 disabled:opacity-50">
                          {searching ? '...' : 'Search'}
                        </button>
                      </div>
                      {searchResults.length > 0 && (
                        <div className="mt-2 space-y-1 max-h-48 overflow-y-auto">
                          {searchResults.map((item) => (
                            <div key={item.id} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-lsc-white dark:bg-earth-800 hover:bg-earth-50 dark:hover:bg-earth-700/50">
                              <div className="flex-1 min-w-0">
                                <div className="text-sm text-lsc-dark dark:text-lsc-cream truncate">{item.title}</div>
                                <div className="text-xs text-earth-500">{item.author || 'Unknown'} · {item.item_type}</div>
                              </div>
                              <button
                                onClick={() => addItemMutation.mutate({ shelfId: shelf.id, catalogItemId: item.id })}
                                className="px-2 py-1 text-xs bg-lsc-rose text-white rounded hover:bg-lsc-rose/90"
                              >
                                Add
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  )
}
