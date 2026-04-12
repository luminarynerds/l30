/* eslint-disable react-hooks/set-state-in-effect */
/**
 * AuthorUpdateForm
 * Modal form for creating / editing author updates.
 */
import { useState, useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { X, Send, Save, Loader2 } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import {
  createUpdate,
  editUpdate,
  publishUpdate,
  getUpdateTypes,
  type AuthorUpdateResponse,
} from '@/api/domains/content/indie-engagement-api'
import { getMyEbooks, type IndieEbook } from '@/api/indie-api'
import toast from 'react-hot-toast'
import { t } from '@/i18n'

interface AuthorUpdateFormProps {
  isOpen: boolean
  onClose: () => void
  update?: AuthorUpdateResponse
  onSaved: () => void
}

export default function AuthorUpdateForm({
  isOpen,
  onClose,
  update,
  onSaved,
}: AuthorUpdateFormProps): React.ReactElement | null {
  const queryClient = useQueryClient()
  const isEditing = !!update

  const [typeId, setTypeId] = useState<number>(update?.update_type ? 0 : 0)
  const [title, setTitle] = useState(update?.title || '')
  const [body, setBody] = useState(update?.body || '')
  const [imageUrl, setImageUrl] = useState(update?.image_url || '')
  const [linkedEbookId, setLinkedEbookId] = useState<number | undefined>(
    update?.linked_ebook?.id
  )
  const [linkedEventId, _setLinkedEventId] = useState<number | undefined>(
    update?.linked_event?.id
  )

  const { data: updateTypes } = useQuery({
    queryKey: ['indie-update-types'],
    queryFn: getUpdateTypes,
    enabled: isOpen,
  })

  const { data: myBooks } = useQuery({
    queryKey: ['my-ebooks'],
    queryFn: () => getMyEbooks(),
    enabled: isOpen,
  })

  // Set initial type from update or default to first available
  useEffect(() => {
    if (update) {
      const matchType = updateTypes?.find(
        (t) => t.slug === update.update_type.slug
      )
      if (matchType) setTypeId(matchType.id)
    } else if (updateTypes && updateTypes.length > 0 && typeId === 0) {
      setTypeId(updateTypes[0]!.id)
    }
  }, [updateTypes, update, typeId])

  const selectedType = updateTypes?.find((t) => t.id === typeId)
  const maxLen = selectedType?.max_body_length || 500

  const createMutation = useMutation({
    mutationFn: (publish: boolean) => {
      const payload = {
        update_type_id: typeId,
        ...(title ? { title } : {}),
        body,
        ...(imageUrl ? { image_url: imageUrl } : {}),
        ...(linkedEbookId ? { linked_ebook_id: linkedEbookId } : {}),
        ...(linkedEventId ? { linked_event_id: linkedEventId } : {}),
      }
      if (isEditing && update) {
        return editUpdate(update.id, payload).then((res) =>
          publish ? publishUpdate(res.id) : res
        )
      }
      return createUpdate(payload).then((res) =>
        publish ? publishUpdate(res.id) : res
      )
    },
    onSuccess: (_, publish) => {
      toast.success(publish ? t('toast.indie.updatePublished') : t('toast.indie.draftSaved'))
      queryClient.invalidateQueries({ queryKey: ['indie-my-updates'] })
      queryClient.invalidateQueries({ queryKey: ['indie-updates'] })
      onSaved()
      onClose()
    },
    onError: (err: Error) => {
      toast.error(err.message || t('toast.indie.failedToSaveUpdate'))
    },
  })

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit update' : 'Create update'}
    >
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-lsc-border dark:border-earth-700">
          <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            {isEditing ? 'Edit Update' : 'Create Update'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-lsc-cream dark:hover:bg-earth-700"
            aria-label={t('aria.authModals.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Type selector */}
          <div>
            <label
              htmlFor="update-type"
              className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
            >
              Type
            </label>
            <select
              id="update-type"
              value={typeId}
              onChange={(e) => setTypeId(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
            >
              {updateTypes
                ?.filter((t) => t.is_active)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
            </select>
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="update-title"
              className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
            >
              Title (optional)
            </label>
            <input
              id="update-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              placeholder={t('placeholder.indie.giveYourUpdateA')}
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/40 dark:placeholder:text-lsc-cream/40"
            />
          </div>

          {/* Body */}
          <div>
            <label
              htmlFor="update-body"
              className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
            >
              Message
            </label>
            <textarea
              id="update-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={maxLen}
              rows={5}
              placeholder={t('placeholder.indie.whatWouldYouLike')}
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/40 dark:placeholder:text-lsc-cream/40 resize-y"
            />
            <div
              className={clsx(
                'text-xs text-right mt-1',
                body.length > maxLen * 0.9
                  ? 'text-red-500'
                  : 'text-lsc-dark/50 dark:text-lsc-cream/50'
              )}
            >
              {body.length}/{maxLen}
            </div>
          </div>

          {/* Image URL (if type allows) */}
          {selectedType?.allow_image !== false && (
            <div>
              <label
                htmlFor="update-image"
                className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
              >
                Image URL (optional)
              </label>
              <input
                id="update-image"
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder={t('placeholder.indie.httpsexamplecomimagejpg')}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/40 dark:placeholder:text-lsc-cream/40"
              />
            </div>
          )}

          {/* Link ebook */}
          <div>
            <label
              htmlFor="update-ebook"
              className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
            >
              Link a book (optional)
            </label>
            <select
              id="update-ebook"
              value={linkedEbookId || ''}
              onChange={(e) =>
                setLinkedEbookId(
                  e.target.value ? Number(e.target.value) : undefined
                )
              }
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
            >
              <option value="">None</option>
              {myBooks?.map((book: IndieEbook) => (
                <option key={book.id} value={book.id}>
                  {book.title}
                </option>
              ))}
            </select>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => createMutation.mutate(false)}
              disabled={!body.trim() || createMutation.isPending}
              className="flex-1 py-2.5 border border-lsc-border dark:border-earth-700 rounded-lg font-medium text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {createMutation.isPending ? (
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save Draft
            </button>
            <button
              onClick={() => createMutation.mutate(true)}
              disabled={!body.trim() || createMutation.isPending}
              className="flex-1 py-2.5 bg-lsc-orange text-white rounded-lg font-medium hover:bg-lsc-orange/90 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {createMutation.isPending ? (
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Publish
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
