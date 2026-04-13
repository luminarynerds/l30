/* eslint-disable react-hooks/set-state-in-effect */
/**
 * IndieReadingListPage
 * Authenticated view of a patron's reading list with reorder/remove/share.
 */
import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  BookOpen,
  Trash2,
  ArrowUp,
  ArrowDown,
  Edit3,
  Check,
  X,
  Loader2,
  AlertCircle,
  Globe,
  Lock,
  Copy,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import {
  getReadingList,
  updateReadingList,
  removeFromReadingList,
  reorderReadingList,
  type ReadingListItemResponse,
} from '@/api/domains/content/indie-engagement-api'
import toast from 'react-hot-toast'
import { t } from '@/i18n'

export default function IndieReadingListPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const listId = Number(id)

  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState('')
  const [editDesc, setEditDesc] = useState('')

  const { data: list, isLoading, error } = useQuery({
    queryKey: ['reading-list', listId],
    queryFn: () => getReadingList(listId),
    enabled: !!id && !!user,
  })

  useEffect(() => {
    if (list) {
      setEditName(list.name)
      setEditDesc(list.description || '')
      document.title = `${list.name} | My Reading Lists`
    }
    return () => { document.title = 'L/30 Community Library' }
  }, [list])

  const updateMutation = useMutation({
    mutationFn: (data: { name?: string; description?: string; is_public?: boolean }) =>
      updateReadingList(listId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reading-list', listId] })
      setEditing(false)
      toast.success(t('toast.indieReadingList.listUpdated'))
    },
    onError: (err: Error) => toast.error(err.message || t('toast.failedToUpdate')),
  })

  const removeMutation = useMutation({
    mutationFn: (ebookId: number) => removeFromReadingList(listId, ebookId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reading-list', listId] })
      toast.success(t('toast.indieReadingList.bookRemoved'))
    },
    onError: (err: Error) => toast.error(err.message || t('toast.shelf.failedToRemove')),
  })

  const reorderMutation = useMutation({
    mutationFn: (items: Array<{ ebook_id: number; sort_order: number }>) =>
      reorderReadingList(listId, items),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reading-list', listId] })
    },
  })

  const handleMove = (items: ReadingListItemResponse[], index: number, direction: 'up' | 'down') => {
    const newItems = [...items]
    const swapIndex = direction === 'up' ? index - 1 : index + 1
    if (swapIndex < 0 || swapIndex >= newItems.length) return
    ;[newItems[index], newItems[swapIndex]] = [newItems[swapIndex]!, newItems[index]!]
    const reordered = newItems.map((item, i) => ({
      ebook_id: item.ebook_id,
      sort_order: i,
    }))
    reorderMutation.mutate(reordered)
  }

  const handleTogglePublic = () => {
    if (!list) return
    updateMutation.mutate({ is_public: !list.is_public })
  }

  const handleCopyShareLink = () => {
    if (!list?.share_token) return
    const url = `${window.location.origin}/indie/lists/${list.share_token}`
    navigator.clipboard.writeText(url)
    toast.success(t('toast.indieReadingList.shareLinkCopied'))
  }

  if (!user) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-12 h-12 mx-auto mb-4 text-amber-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Sign In Required
        </h1>
        <Link to="/login" className="text-lsc-orange hover:underline">
          Sign in to view your reading lists
        </Link>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (error || !list) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          List Not Found
        </h1>
        <Link to="/indie" className="text-lsc-orange hover:underline">
          Back to indie books
        </Link>
      </div>
    )
  }

  return (
    
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <nav className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
        <Link to="/indie" className="hover:text-lsc-orange hover:underline">
          Indie Books
        </Link>
        <span className="mx-2">/</span>
        <span className="text-lsc-dark dark:text-lsc-cream">My Reading Lists</span>
        <span className="mx-2">/</span>
        <span className="text-lsc-dark dark:text-lsc-cream">{list.name}</span>
      </nav>

      {/* Header */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-6">
        {editing ? (
          <div className="space-y-3">
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              aria-label={t('aria.indieReadingList.listName')}
            />
            <textarea
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              rows={2}
              placeholder={t('placeholder.indieReadingList.descriptionOptional')}
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              aria-label={t('aria.indieReadingList.listDescription')}
            />
            <div className="flex gap-2">
              <button
                onClick={() => updateMutation.mutate({ name: editName, description: editDesc })}
                className="px-4 py-2 bg-lsc-orange text-white rounded-lg flex items-center gap-2"
              >
                <Check className="w-4 h-4" /> Save
              </button>
              <button
                onClick={() => setEditing(false)}
                className="px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg flex items-center gap-2"
              >
                <X className="w-4 h-4" /> Cancel
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                  {list.name}
                </h1>
                {list.description && (
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    {list.description}
                  </p>
                )}
                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-2">
                  {list.item_count} {list.item_count === 1 ? 'book' : 'books'}
                </p>
              </div>
              <button
                onClick={() => setEditing(true)}
                className="p-2 border border-lsc-border dark:border-earth-700 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700"
                aria-label={t('aria.indieReadingList.editList')}
              >
                <Edit3 className="w-4 h-4" />
              </button>
            </div>

            {/* Share controls */}
            <div className="flex items-center gap-3 mt-4 pt-4 border-t border-lsc-border/50 dark:border-earth-700/50">
              <button
                onClick={handleTogglePublic}
                className={clsx(
                  'flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors',
                  list.is_public
                    ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200'
                    : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream'
                )}
                aria-label={list.is_public ? 'Make private' : 'Make public'}
              >
                {list.is_public ? (
                  <Globe className="w-4 h-4" />
                ) : (
                  <Lock className="w-4 h-4" />
                )}
                {list.is_public ? 'Public' : 'Private'}
              </button>

              {list.is_public && list.share_token && (
                <button
                  onClick={handleCopyShareLink}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-earth-600"
                  aria-label={t('aria.indieReadingList.copyShareLink')}
                >
                  <Copy className="w-4 h-4" />
                  Copy Link
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Book list */}
      {list.items.length > 0 ? (
        <div className="space-y-3">
          {list.items
            .sort((a, b) => a.sort_order - b.sort_order)
            .map((item, index) => (
              <div
                key={item.ebook_id}
                className="flex items-center gap-4 p-4 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700"
              >
                {/* Cover */}
                <Link
                  to={`/indie/book/${item.slug || item.ebook_id}`}
                  className="w-12 h-16 bg-lsc-cream dark:bg-lsc-brown rounded flex items-center justify-center flex-shrink-0 overflow-hidden"
                >
                  {item.cover_image_url ? (
                    <img
                      src={item.cover_image_url}
                      alt={`Cover of ${item.title}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <BookOpen className="w-6 h-6 text-lsc-orange/50" />
                  )}
                </Link>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <Link
                    to={`/indie/book/${item.slug || item.ebook_id}`}
                    className="font-medium text-lsc-dark dark:text-lsc-cream hover:text-lsc-orange truncate block"
                    title={item.title}
                  >
                    {item.title}
                  </Link>
                  {item.author_name && (
                    <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 truncate" title={`by ${item.author_name}`}>
                      by {item.author_name}
                    </p>
                  )}
                </div>

                {/* Reorder + remove */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleMove(list.items, index, 'up')}
                    disabled={index === 0}
                    className="p-1.5 rounded hover:bg-lsc-cream dark:hover:bg-earth-700 disabled:opacity-30"
                    aria-label={t('aria.indieReadingList.moveUp')}
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleMove(list.items, index, 'down')}
                    disabled={index === list.items.length - 1}
                    className="p-1.5 rounded hover:bg-lsc-cream dark:hover:bg-earth-700 disabled:opacity-30"
                    aria-label={t('aria.indieReadingList.moveDown')}
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => removeMutation.mutate(item.ebook_id)}
                    disabled={removeMutation.isPending}
                    className="p-1.5 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-red-500"
                    aria-label={`Remove ${item.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-lsc-cream/50 dark:bg-earth-800 rounded-xl">
          <BookOpen className="w-16 h-16 mx-auto mb-4 text-lsc-dark/20 dark:text-lsc-cream/20" />
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
            This list is empty
          </h3>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
            Add books from any book detail page using the &quot;Add to List&quot; button.
          </p>
          <Link
            to="/indie/discover"
            className="text-lsc-orange hover:underline"
          >
            Discover books to add
          </Link>
        </div>
      )}
    </div>
  
  )
}
