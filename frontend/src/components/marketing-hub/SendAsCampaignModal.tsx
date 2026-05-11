/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useId, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { AlertCircle, ChevronDown, ChevronRight, Loader2 } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import {
  createCampaign,
  type CampaignCreate,
  type MarketingCampaign,
} from '@/api/marketing-api'
import type { SavedContent } from '@/api/marketing-hub-api'

interface SendAsCampaignModalProps {
  savedContent: SavedContent | null
  token: string
  onClose: () => void
}

type CampaignType = MarketingCampaign['campaign_type']

const CAMPAIGN_TYPE_OPTIONS: { value: CampaignType; label: string }[] = [
  { value: 'newsletter', label: 'Newsletter' },
  { value: 'promotion', label: 'Promotion' },
  { value: 'announcement', label: 'Announcement' },
  { value: 'event', label: 'Event' },
  { value: 'survey', label: 'Survey' },
]

const inputBaseClasses =
  'w-full rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream px-3 py-2 focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:border-transparent motion-safe:transition-colors'

const labelBaseClasses =
  'block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1'

const helperBaseClasses = 'mt-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/70'

function deriveDefaultName(saved: SavedContent | null): string {
  if (!saved) return ''
  if (saved.title && saved.title.trim().length > 0) return saved.title
  const snippet = saved.generated_text.slice(0, 60).trim()
  return `${snippet}${snippet.length === 60 ? '…' : ''} — draft`
}

export function SendAsCampaignModal({
  savedContent,
  token,
  onClose,
}: SendAsCampaignModalProps) {
  const isOpen = savedContent !== null

  const [name, setName] = useState(() => deriveDefaultName(savedContent))
  const [subject, setSubject] = useState('')
  const [campaignType, setCampaignType] = useState<CampaignType>('newsletter')
  const [content, setContent] = useState(() => savedContent?.generated_text ?? '')
  const [description, setDescription] = useState('')
  const [showMore, setShowMore] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)

  const ids = {
    name: useId(),
    nameHelp: useId(),
    nameError: useId(),
    subject: useId(),
    subjectHelp: useId(),
    subjectError: useId(),
    campaignType: useId(),
    campaignTypeHelp: useId(),
    content: useId(),
    contentHelp: useId(),
    contentError: useId(),
    description: useId(),
    descriptionHelp: useId(),
    moreOptions: useId(),
    formError: useId(),
  }

  const mutation = useMutation<MarketingCampaign, Error, CampaignCreate>({
    mutationFn: (data) => createCampaign(token, data),
    onSuccess: () => {
      toast.success('Draft campaign created. Open the Campaign Manager to send it.')
      onClose()
    },
    onError: (error) => {
      toast.error(error.message || 'Could not create draft campaign')
    },
  })

  // Reset form state whenever the saved content identity changes (a different
  // item is selected, or the modal is reopened with a new item).
  useEffect(() => {
    if (savedContent === null) return
    setName(deriveDefaultName(savedContent))
    setSubject('')
    setCampaignType('newsletter')
    setContent(savedContent.generated_text)
    setDescription('')
    setShowMore(false)
    setValidationError(null)
    mutation.reset()
    // We intentionally key off savedContent.id so reopening with the same item
    // re-initializes the form. mutation.reset is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedContent?.id])

  // Field-level validation messages
  const fieldErrors = (() => {
    if (!validationError) return { name: null, subject: null, content: null }
    const trimmedName = name.trim()
    const trimmedSubject = subject.trim()
    const trimmedContent = content.trim()
    return {
      name: trimmedName.length === 0 ? 'Name is required.' : null,
      subject: trimmedSubject.length === 0 ? 'Subject line is required.' : null,
      content: trimmedContent.length === 0 ? 'Email body is required.' : null,
    }
  })()

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (mutation.isPending) return

    const trimmedName = name.trim()
    const trimmedSubject = subject.trim()
    const trimmedContent = content.trim()

    if (!trimmedName || !trimmedSubject || !trimmedContent) {
      setValidationError('Please fill in the required fields below.')
      return
    }
    setValidationError(null)

    const payload: CampaignCreate = {
      name: trimmedName,
      subject: trimmedSubject,
      content: trimmedContent,
      campaign_type: campaignType,
      target_interests: [],
    }
    const trimmedDescription = description.trim()
    if (trimmedDescription) payload.description = trimmedDescription

    mutation.mutate(payload)
  }

  const handleClose = () => {
    if (mutation.isPending) return
    onClose()
  }

  if (!isOpen) return null

  const isPending = mutation.isPending
  const moreOptionsExpanded = showMore

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Send as campaign"
      size="2xl"
      dismissible={!isPending}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          Create a draft email campaign from this saved content. You can review and send
          it from the Campaign Manager.
        </p>

        {validationError && (
          <div
            id={ids.formError}
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-status-danger-300 dark:border-status-danger-800 bg-status-danger-50 dark:bg-status-danger-900/20 px-3 py-2 text-sm text-status-danger-700 dark:text-status-danger-300"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 flex-shrink-0" />
            <span>
              <span className="font-semibold">Error:</span> {validationError}
            </span>
          </div>
        )}

        {/* Name */}
        <div>
          <label htmlFor={ids.name} className={labelBaseClasses}>
            Campaign name <span aria-hidden="true">*</span>
          </label>
          <input
            id={ids.name}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            aria-required="true"
            aria-invalid={fieldErrors.name ? 'true' : undefined}
            aria-describedby={`${ids.nameHelp}${fieldErrors.name ? ` ${ids.nameError}` : ''}`}
            disabled={isPending}
            maxLength={200}
            className={inputBaseClasses}
          />
          <p id={ids.nameHelp} className={helperBaseClasses}>
            An internal label so staff can find this campaign later.
          </p>
          {fieldErrors.name && (
            <p
              id={ids.nameError}
              role="alert"
              className="mt-1 flex items-center gap-1 text-xs text-status-danger-700 dark:text-status-danger-300"
            >
              <AlertCircle aria-hidden="true" className="h-3.5 w-3.5" />
              <span>
                <span className="font-semibold">Error:</span> {fieldErrors.name}
              </span>
            </p>
          )}
        </div>

        {/* Subject */}
        <div>
          <label htmlFor={ids.subject} className={labelBaseClasses}>
            Subject line <span aria-hidden="true">*</span>
          </label>
          <input
            id={ids.subject}
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
            aria-required="true"
            aria-invalid={fieldErrors.subject ? 'true' : undefined}
            aria-describedby={`${ids.subjectHelp}${fieldErrors.subject ? ` ${ids.subjectError}` : ''}`}
            disabled={isPending}
            maxLength={200}
            className={inputBaseClasses}
          />
          <p id={ids.subjectHelp} className={helperBaseClasses}>
            The subject patrons see in their inbox. Keep it short and punchy.
          </p>
          {fieldErrors.subject && (
            <p
              id={ids.subjectError}
              role="alert"
              className="mt-1 flex items-center gap-1 text-xs text-status-danger-700 dark:text-status-danger-300"
            >
              <AlertCircle aria-hidden="true" className="h-3.5 w-3.5" />
              <span>
                <span className="font-semibold">Error:</span> {fieldErrors.subject}
              </span>
            </p>
          )}
        </div>

        {/* Campaign type */}
        <div>
          <label htmlFor={ids.campaignType} className={labelBaseClasses}>
            Campaign type
          </label>
          <select
            id={ids.campaignType}
            value={campaignType}
            onChange={(e) => setCampaignType(e.target.value as CampaignType)}
            disabled={isPending}
            aria-describedby={ids.campaignTypeHelp}
            className={inputBaseClasses}
          >
            {CAMPAIGN_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <p id={ids.campaignTypeHelp} className={helperBaseClasses}>
            Used for analytics and to filter campaigns later.
          </p>
        </div>

        {/* Content */}
        <div>
          <label htmlFor={ids.content} className={labelBaseClasses}>
            Email body <span aria-hidden="true">*</span>
          </label>
          <textarea
            id={ids.content}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            aria-required="true"
            aria-invalid={fieldErrors.content ? 'true' : undefined}
            aria-describedby={`${ids.contentHelp}${fieldErrors.content ? ` ${ids.contentError}` : ''}`}
            disabled={isPending}
            rows={8}
            className={`${inputBaseClasses} font-mono text-sm`}
          />
          <p id={ids.contentHelp} className={helperBaseClasses}>
            The body of the email. Edit freely — the saved content is your starting point.
          </p>
          {fieldErrors.content && (
            <p
              id={ids.contentError}
              role="alert"
              className="mt-1 flex items-center gap-1 text-xs text-status-danger-700 dark:text-status-danger-300"
            >
              <AlertCircle aria-hidden="true" className="h-3.5 w-3.5" />
              <span>
                <span className="font-semibold">Error:</span> {fieldErrors.content}
              </span>
            </p>
          )}
        </div>

        {/* More options disclosure */}
        <div>
          <button
            type="button"
            onClick={() => setShowMore((v) => !v)}
            aria-expanded={moreOptionsExpanded}
            aria-controls={ids.moreOptions}
            disabled={isPending}
            className="inline-flex items-center gap-1 text-sm font-medium text-lsc-dark dark:text-lsc-cream hover:text-lsc-rose motion-safe:transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-rose rounded-lg px-1 py-0.5"
          >
            {moreOptionsExpanded ? (
              <ChevronDown aria-hidden="true" className="h-4 w-4" />
            ) : (
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            )}
            {moreOptionsExpanded ? 'Hide more options' : 'Show more options'}
          </button>

          {moreOptionsExpanded && (
            <div id={ids.moreOptions} className="mt-3 space-y-4">
              <div>
                <label htmlFor={ids.description} className={labelBaseClasses}>
                  Internal description
                </label>
                <textarea
                  id={ids.description}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={isPending}
                  rows={2}
                  aria-describedby={ids.descriptionHelp}
                  className={inputBaseClasses}
                />
                <p id={ids.descriptionHelp} className={helperBaseClasses}>
                  Optional notes for your team. Patrons never see this.
                </p>
              </div>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                Audience targeting and scheduling can be set in the Campaign Manager
                after the draft is created.
              </p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="px-4 py-2 text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg motion-safe:transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-rose disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            aria-busy={isPending ? 'true' : undefined}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-lsc-rose hover:bg-lsc-rose/90 disabled:opacity-50 rounded-lg motion-safe:transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2 dark:focus:ring-offset-earth-800"
          >
            {isPending ? (
              <>
                <Loader2
                  aria-hidden="true"
                  className="h-4 w-4 motion-safe:animate-spin"
                />
                <span>Creating…</span>
              </>
            ) : (
              <span>Create draft campaign</span>
            )}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default SendAsCampaignModal
