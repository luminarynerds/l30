import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CreditCard, Search, Loader2, Trash2, Upload, Plus, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { AdminShell } from '../components/shells/AdminShell'
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'
import { useAuth } from '@/contexts/AuthContext'
import { t } from '@/i18n'

interface CollectibleCard {
  id: number
  serial_number: string
  cached_title: string | null
  cached_author_name: string | null
  cached_cover_url: string | null
  edition: 'STANDARD' | 'LIMITED' | 'SIGNED'
  is_signed: boolean
  owner_id: number | null
  issued_at: string | null
  print_count: number
}

interface CardsResponse {
  cards: CollectibleCard[]
  total: number
  page: number
}

const EDITION_COLORS: Record<string, string> = {
  STANDARD: 'bg-earth-100 text-earth-700 dark:bg-earth-700 dark:text-earth-300',
  LIMITED: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  SIGNED: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
}

export default function AdminIndieCardsPage() {
  const queryClient = useQueryClient()
  const { token } = useAuth()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)
  const [uploadingCardId, setUploadingCardId] = useState<number | null>(null)

  // Create form state
  const [ebookId, setEbookId] = useState('')
  const [ownerId, setOwnerId] = useState('')
  const [edition, setEdition] = useState<'STANDARD' | 'LIMITED' | 'SIGNED'>('STANDARD')
  const [isSigned, setIsSigned] = useState(false)

  const fileInputRefs = useRef<Record<number, HTMLInputElement | null>>({})

  // Fetch cards
  const { data, isLoading } = useQuery<CardsResponse>({
    queryKey: ['indie-cards-admin', page, search],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page) })
      if (search) params.set('search', search)
      return api.get(`${API_BASE}/indie/collectible-cards/admin/all?${params}`)
    },
    staleTime: 30_000,
  })

  // Create card
  const createMutation = useMutation({
    mutationFn: (body: { ebook_id: number; owner_id?: number; edition: string; is_signed: boolean }) =>
      api.post(`${API_BASE}/indie/collectible-cards/admin`, body),
    onSuccess: () => {
      toast.success(t('toast.adminIndieCards.cardIssued'))
      setShowCreate(false)
      setEbookId('')
      setOwnerId('')
      setEdition('STANDARD')
      setIsSigned(false)
      queryClient.invalidateQueries({ queryKey: ['indie-cards-admin'] })
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : t('toast.adminIndieCards.failedToCreateCard'))
    },
  })

  const handleCreate = () => {
    const ebook_id = parseInt(ebookId, 10)
    if (!ebookId || isNaN(ebook_id)) {
      toast.error(t('toast.adminIndieCards.ebookIdIsRequired'))
      return
    }
    createMutation.mutate({
      ebook_id,
      ...(ownerId ? { owner_id: parseInt(ownerId, 10) } : {}),
      edition,
      is_signed: isSigned,
    })
  }

  // Delete card
  const deleteMutation = useMutation({
    mutationFn: (cardId: number) => api.delete(`${API_BASE}/indie/collectible-cards/admin/${cardId}`),
    onSuccess: () => {
      toast.success(t('toast.adminIndieCards.cardDeleted'))
      setConfirmDeleteId(null)
      queryClient.invalidateQueries({ queryKey: ['indie-cards-admin'] })
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : t('toast.adminIndieCards.deleteFailed'))
    },
  })

  // Upload art
  const handleArtUpload = async (cardId: number, file: File) => {
    setUploadingCardId(cardId)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch(`${API_BASE}/indie/collectible-cards/admin/${cardId}/art`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.detail || `Upload failed (${res.status})`)
      }
      toast.success(t('toast.adminIndieCards.artUploaded'))
      queryClient.invalidateQueries({ queryKey: ['indie-cards-admin'] })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('toast.adminIndieCards.uploadFailed'))
    } finally {
      setUploadingCardId(null)
    }
  }

  const totalPages = data ? Math.ceil(data.total / 20) : 0

  return (
    <AdminShell title="Collectible Cards">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-lsc-header dark:text-earth-50 flex items-center gap-2">
            <CreditCard className="h-6 w-6" /> Collectible Cards
          </h1>
          <button
            onClick={() => setShowCreate((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-2 bg-lsc-orange text-white rounded-lg text-sm hover:bg-lsc-orange/90"
          >
            {showCreate ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showCreate ? 'Cancel' : 'Issue Card'}
          </button>
        </div>

        {/* Create form */}
        {showCreate && (
          <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-4 space-y-4">
            <h2 className="font-semibold text-lsc-header dark:text-earth-100">Issue New Card</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-earth-600 mb-1">Ebook ID *</label>
                <input
                  type="number"
                  value={ebookId}
                  onChange={(e) => setEbookId(e.target.value)}
                  placeholder={t('placeholder.adminIndieCards.eg42')}
                  className="w-full rounded border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-3 py-2 text-sm text-lsc-header dark:text-earth-100"
                />
              </div>
              <div>
                <label className="block text-xs text-earth-600 mb-1">Owner ID (optional)</label>
                <input
                  type="number"
                  value={ownerId}
                  onChange={(e) => setOwnerId(e.target.value)}
                  placeholder={t('placeholder.adminIndieCards.patronUserId')}
                  className="w-full rounded border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-3 py-2 text-sm text-lsc-header dark:text-earth-100"
                />
              </div>
              <div>
                <label className="block text-xs text-earth-600 mb-1">Edition</label>
                <select
                  value={edition}
                  onChange={(e) => setEdition(e.target.value as typeof edition)}
                  className="w-full rounded border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-3 py-2 text-sm text-lsc-header dark:text-earth-100"
                >
                  <option value="STANDARD">Standard</option>
                  <option value="LIMITED">Limited</option>
                  <option value="SIGNED">Signed</option>
                </select>
              </div>
              <div className="flex items-center gap-2 pt-5">
                <input
                  id="is-signed"
                  type="checkbox"
                  checked={isSigned}
                  onChange={(e) => setIsSigned(e.target.checked)}
                  className="h-4 w-4 rounded border-earth-300 text-lsc-orange"
                />
                <label htmlFor="is-signed" className="text-sm text-earth-700 dark:text-earth-300">
                  Signed copy
                </label>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                onClick={handleCreate}
                disabled={createMutation.isPending}
                className="px-4 py-2 bg-lsc-orange text-white rounded-lg text-sm hover:bg-lsc-orange/90 disabled:opacity-50"
              >
                {createMutation.isPending ? 'Issuing...' : 'Issue Card'}
              </button>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-earth-600" />
          <input
            type="text"
            placeholder={t('placeholder.adminIndieCards.searchByTitleAuthor')}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-header dark:text-earth-100"
          />
        </div>

        {/* Cards table */}
        {isLoading ? (
          <div className="text-center py-12">
            <Loader2 className="h-6 w-6 animate-spin mx-auto text-earth-600" />
          </div>
        ) : !data?.cards.length ? (
          <div className="text-center py-12 text-earth-600">No cards found</div>
        ) : (
          <div className="space-y-3">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-earth-200 dark:border-earth-700 text-left">
                    <th className="pb-2 font-medium text-earth-600 w-12"></th>
                    <th className="pb-2 font-medium text-earth-600">Title / Author</th>
                    <th className="pb-2 font-medium text-earth-600">Serial</th>
                    <th className="pb-2 font-medium text-earth-600">Edition</th>
                    <th className="pb-2 font-medium text-earth-600 text-right">Print #</th>
                    <th className="pb-2 font-medium text-earth-600">Owner ID</th>
                    <th className="pb-2 font-medium text-earth-600">Issued</th>
                    <th className="pb-2 font-medium text-earth-600 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-earth-100 dark:divide-earth-700">
                  {data.cards.map((card) => (
                    <tr key={card.id} className="text-lsc-header dark:text-earth-100">
                      <td className="py-2 pr-2">
                        <div className="w-10 h-14 bg-earth-100 dark:bg-earth-700 rounded overflow-hidden flex items-center justify-center shrink-0">
                          {card.cached_cover_url ? (
                            <img src={card.cached_cover_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <CreditCard className="h-4 w-4 text-earth-600" />
                          )}
                        </div>
                      </td>
                      <td className="py-2 pr-3 max-w-xs">
                        <div className="font-medium truncate" title={card.cached_title ?? '\u2014'}>{card.cached_title ?? '\u2014'}</div>
                        <div className="text-xs text-earth-600 truncate" title={card.cached_author_name ?? ''}>{card.cached_author_name ?? ''}</div>
                      </td>
                      <td className="py-2 pr-3 font-mono text-xs whitespace-nowrap">{card.serial_number}</td>
                      <td className="py-2 pr-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${EDITION_COLORS[card.edition] ?? ''}`}>
                          {card.edition}
                        </span>
                        {card.is_signed && (
                          <span className="ml-1 px-1.5 py-0.5 rounded text-xs bg-purple-50 text-purple-600 dark:bg-purple-900/20 dark:text-purple-400">
                            signed
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-3 text-right text-earth-600">{card.print_count}</td>
                      <td className="py-2 pr-3 text-earth-600">{card.owner_id ?? '\u2014'}</td>
                      <td className="py-2 pr-3 text-xs text-earth-600 whitespace-nowrap">
                        {card.issued_at ? new Date(card.issued_at).toLocaleDateString() : '\u2014'}
                      </td>
                      <td className="py-2">
                        <div className="flex items-center gap-1 justify-end">
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/gif,image/webp"
                            ref={(el) => { fileInputRefs.current[card.id] = el }}
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (file) handleArtUpload(card.id, file)
                              e.target.value = ''
                            }}
                          />
                          <button
                            onClick={() => fileInputRefs.current[card.id]?.click()}
                            disabled={uploadingCardId === card.id}
                            title="Upload art"
                            className="p-1.5 rounded text-earth-600 hover:bg-earth-100 dark:hover:bg-earth-700 disabled:opacity-50"
                          >
                            {uploadingCardId === card.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Upload className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(card.id)}
                            title="Delete card"
                            className="p-1.5 rounded text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex justify-between items-center pt-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1 text-sm rounded border border-earth-300 dark:border-earth-600 disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-sm text-earth-600">Page {page} of {totalPages}</span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1 text-sm rounded border border-earth-300 dark:border-earth-600 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delete confirmation modal */}
      {confirmDeleteId !== null && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-earth-800 rounded-xl p-6 max-w-sm w-full mx-4 shadow-lg">
            <h3 className="text-lg font-semibold text-lsc-header dark:text-earth-100 mb-2">Delete Card?</h3>
            <p className="text-sm text-earth-600 mb-6">
              This will permanently delete card #{confirmDeleteId}. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="flex-1 px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg text-sm text-lsc-header dark:text-earth-100"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(confirmDeleteId)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700 disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  )
}
