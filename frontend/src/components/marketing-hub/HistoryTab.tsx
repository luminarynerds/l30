import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Clock,
  Mail,
  Star,
  Trash2,
  Copy,
  Loader2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getSavedContent,
  deleteSavedContent,
  toggleFavorite,
  getContentTypeLabel,
  CONTENT_TYPE_OPTIONS,
  type ContentType,
  type SavedContent,
} from '@/api/marketing-hub-api'
import { useTranslation } from '@/i18n'
import { clean } from '@/lib/utils'
import ConfirmDialog from '@/components/ConfirmDialog'
import { SendAsCampaignModal } from './SendAsCampaignModal'

export function HistoryTab({ token }: { token: string }): React.ReactElement {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [filterType, setFilterType] = useState<string>('all')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<SavedContent | null>(null)
  const [sendAsCampaign, setSendAsCampaign] = useState<SavedContent | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['marketing-hub-history', filterType, favoritesOnly],
    queryFn: () =>
      getSavedContent(
        token,
        clean({
          content_type: filterType !== 'all' ? (filterType as ContentType) : undefined,
          favorites_only: favoritesOnly,
          limit: 50,
        }),
      ),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteSavedContent(token, id),
    onSuccess: () => {
      toast.success(t('toast.marketingHub.contentDeleted'))
      queryClient.invalidateQueries({ queryKey: ['marketing-hub-history'] })
      setDeleteConfirm(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const favoriteMutation = useMutation({
    mutationFn: (id: number) => toggleFavorite(token, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-hub-history'] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(t('toast.copiedToClipboard'))
    } catch {
      toast.error(t('marketingHub.failedToCopyToClipboard'))
    }
  }

  const items = data?.items ?? []

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
        <div className="flex gap-3">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            aria-label="Filter by content type"
            className="px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          >
            <option value="all">All Types</option>
            {CONTENT_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setFavoritesOnly(!favoritesOnly)}
            aria-pressed={favoritesOnly}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange ${
              favoritesOnly
                ? 'bg-yellow-100 dark:bg-yellow-900/30 border-yellow-300 dark:border-yellow-700 text-yellow-800 dark:text-yellow-300'
                : 'border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/70'
            }`}
          >
            <Star aria-hidden="true" className={`w-4 h-4 ${favoritesOnly ? 'fill-current' : ''}`} />
            Favorites
          </button>
        </div>
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
          {data?.total ?? 0} saved items
        </p>
      </div>

      {/* Content List */}
      {isLoading ? (
        <div className="flex justify-center py-12" role="status" aria-live="polite">
          <Loader2 aria-hidden="true" className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
          <span className="sr-only">Loading saved content…</span>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 text-center border border-lsc-border dark:border-earth-700">
          <Clock aria-hidden="true" className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-4 opacity-50" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            {favoritesOnly
              ? 'No favorite content yet'
              : 'No saved content yet. Generate some content and save it.'}
          </p>
        </div>
      ) : (
        <ul className="space-y-4 list-none p-0">
          {items.map((item) => (
            <li
              key={item.id}
              className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 border-b border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-lsc-orange/10 text-lsc-orange">
                    {getContentTypeLabel(item.content_type)}
                  </span>
                  {item.title && (
                    <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                      {item.title}
                    </span>
                  )}
                  <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                    {new Date(item.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => favoriteMutation.mutate(item.id)}
                    aria-pressed={item.is_favorite}
                    aria-label={item.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
                    className="p-2 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                  >
                    <Star
                      aria-hidden="true"
                      className={`w-4 h-4 ${
                        item.is_favorite
                          ? 'text-yellow-500 fill-current'
                          : 'text-lsc-dark/60 dark:text-lsc-cream/70'
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSendAsCampaign(item)}
                    aria-label="Send as campaign"
                    title="Send as campaign"
                    className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                  >
                    <Mail aria-hidden="true" className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.generated_text)}
                    aria-label="Copy content to clipboard"
                    title="Copy to clipboard"
                    className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                  >
                    <Copy aria-hidden="true" className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirm(item)}
                    aria-label="Delete saved content"
                    title="Delete"
                    className="p-2 text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <Trash2 aria-hidden="true" className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="p-4">
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                  Prompt:{' '}
                  {item.user_prompt.length > 120
                    ? item.user_prompt.slice(0, 120) + '…'
                    : item.user_prompt}
                </p>
                <div className="whitespace-pre-wrap text-lsc-dark dark:text-lsc-cream leading-relaxed text-sm">
                  {item.generated_text}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        isOpen={!!deleteConfirm}
        title="Delete Content?"
        message="This will permanently delete this saved content. This action cannot be undone."
        confirmText="Delete"
        confirmVariant="danger"
        onConfirm={() => {
          if (deleteConfirm) deleteMutation.mutate(deleteConfirm.id)
        }}
        onCancel={() => setDeleteConfirm(null)}
        loading={deleteMutation.isPending}
      />

      <SendAsCampaignModal
        savedContent={sendAsCampaign}
        token={token}
        onClose={() => setSendAsCampaign(null)}
      />
    </div>
  )
}
