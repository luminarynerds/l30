/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * AuthorUpdateCard
 * Reusable card for the author updates feed.
 * Shows author info, update type badge, body text, linked content, and reactions.
 */
import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Heart,
  BookOpen,
  Calendar,
  Megaphone,
  Sparkles,
  Trophy,
  Eye,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { penNameToSlug } from '@/api/indie-catalog-api'
import { useAuth } from '@/contexts/AuthContext'
import {
  reactToUpdate,
  unreactToUpdate,
  type AuthorUpdateResponse,
} from '@/api/indie-engagement-api'
import toast from 'react-hot-toast'
import { t } from '@/i18n'

interface AuthorUpdateCardProps {
  update: AuthorUpdateResponse
  onReact?: (id: number) => void
  showAuthor?: boolean
}

const ICON_MAP: Record<string, React.ElementType> = {
  megaphone: Megaphone,
  sparkles: Sparkles,
  calendar: Calendar,
  trophy: Trophy,
  eye: Eye,
}

function getUpdateIcon(iconSlug: string | null): React.ElementType {
  if (!iconSlug) return Megaphone
  return ICON_MAP[iconSlug] || Megaphone
}

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 1) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString()
}

export default function AuthorUpdateCard({
  update,
  onReact,
  showAuthor = true,
}: AuthorUpdateCardProps): React.ReactElement {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [reacted, setReacted] = useState(update.user_reacted)
  const [reactionCount, setReactionCount] = useState(update.reaction_count)

  const typeIcon = useMemo(() => {
    const Icon = getUpdateIcon(update.update_type.icon ?? null)
    // eslint-disable-next-line react-hooks/static-components -- Icon is a stable module-level component from getUpdateIcon
    return <Icon className="w-3 h-3" aria-hidden="true" />
  }, [update.update_type.icon])

  const reactMutation = useMutation({
    mutationFn: () =>
      reacted ? unreactToUpdate(update.id) : reactToUpdate(update.id),
    onMutate: () => {
      setReacted(!reacted)
      setReactionCount((c) => (reacted ? c - 1 : c + 1))
    },
    onError: () => {
      setReacted(reacted)
      setReactionCount(update.reaction_count)
      toast.error(t('toast.indie.couldNotUpdateReaction'))
    },
    onSuccess: () => {
      onReact?.(update.id)
      queryClient.invalidateQueries({ queryKey: ['indie-updates'] })
    },
  })

  return (
    <article
      className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5 space-y-3"
      aria-label={`Update by ${update.author.pen_name}`}
    >
      {/* Header: Author + timestamp */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {showAuthor && (
            <Link
              to={`/indie/author/${penNameToSlug(update.author.pen_name || '')}`}
              className="flex items-center gap-3 group"
            >
              <div className="w-10 h-10 rounded-full bg-lsc-cream dark:bg-earth-700 overflow-hidden flex-shrink-0">
                {update.author.profile_image_url ? (
                  <img
                    src={update.author.profile_image_url}
                    alt={`${update.author.pen_name}'s profile photo`}
                    className="w-full h-full object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sm font-bold text-lsc-rose">
                    {update.author.pen_name?.charAt(0) || '?'}
                  </div>
                )}
              </div>
              <div>
                <span className="font-medium text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-rose transition-colors">
                  {update.author.pen_name}
                </span>
                <span className="block text-xs text-lsc-dark/70 dark:text-lsc-cream/60">
                  {formatRelativeTime(update.published_at || update.created_at)}
                </span>
              </div>
            </Link>
          )}
          {!showAuthor && (
            <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60">
              {formatRelativeTime(update.published_at || update.created_at)}
            </span>
          )}
        </div>

        {/* Type badge */}
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-lsc-cream dark:bg-earth-700 text-lsc-dark/80 dark:text-lsc-cream/80">
          {typeIcon}
          {update.update_type.label}
        </span>
      </div>

      {/* Title */}
      {update.title && (
        <h3 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          {update.title}
        </h3>
      )}

      {/* Body */}
      <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 whitespace-pre-wrap leading-relaxed">
        {update.body}
      </p>

      {/* Image */}
      {update.image_url && (
        <img
          src={update.image_url}
          alt={`Image from ${update.author.pen_name}'s update`}
          className="w-full max-h-64 object-cover rounded-lg"
          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
        />
      )}

      {/* Linked ebook */}
      {update.linked_ebook && (
        <Link
          to={`/indie/book/${update.linked_ebook.slug || update.linked_ebook.id}`}
          className="flex items-center gap-3 p-3 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors"
        >
          <div className="w-10 h-14 bg-lsc-cream dark:bg-earth-600 rounded flex items-center justify-center flex-shrink-0 overflow-hidden">
            {update.linked_ebook.cover_image_url ? (
              <img
                src={update.linked_ebook.cover_image_url}
                alt={`Cover of ${update.linked_ebook.title}`}
                className="w-full h-full object-cover"
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
              />
            ) : (
              <BookOpen className="w-5 h-5 text-lsc-rose/40" />
            )}
          </div>
          <div className="min-w-0">
            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate block" title={update.linked_ebook.title}>
              {update.linked_ebook.title}
            </span>
            <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60">
              View book
            </span>
          </div>
        </Link>
      )}

      {/* Linked event */}
      {update.linked_event && (
        <div className="flex items-center gap-3 p-3 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
          <Calendar className="w-5 h-5 text-lsc-rose flex-shrink-0" />
          <div className="min-w-0">
            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate block" title={update.linked_event.title}>
              {update.linked_event.title}
            </span>
            {update.linked_event.start_time && (
              <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60">
                {new Date(update.linked_event.start_time).toLocaleDateString(undefined, {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Draft / rejection info */}
      {update.is_draft && (
        <span className="inline-block text-xs px-2 py-1 rounded bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900 dark:text-status-warning-200">
          Draft
        </span>
      )}
      {!update.is_draft && !update.staff_approved && !update.published_at && (
        <span className="inline-block text-xs px-2 py-1 rounded bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900 dark:text-status-warning-200">
          Pending approval
        </span>
      )}
      {update.rejection_note && (
        <div className="text-xs text-status-danger-600 dark:text-status-danger-400 bg-status-danger-50 dark:bg-status-danger-900/20 rounded p-2">
          Rejected: {update.rejection_note}
        </div>
      )}

      {/* Reaction bar */}
      <div className="flex items-center gap-4 pt-2 border-t border-lsc-border/50 dark:border-earth-700/50">
        <button
          onClick={() => {
            if (!user) {
              toast.error(t('toast.indie.signInToReact'))
              return
            }
            reactMutation.mutate()
          }}
          disabled={reactMutation.isPending}
          className={clsx(
            'flex items-center gap-1.5 text-sm transition-colors',
            reacted
              ? 'text-status-danger-500'
              : 'text-lsc-dark/70 dark:text-lsc-cream/60 hover:text-status-danger-500'
          )}
          aria-label={reacted ? 'Remove reaction' : 'React with heart'}
        >
          <Heart
            className={clsx('w-4 h-4', reacted && 'fill-red-500')}
          />
          {reactionCount > 0 && <span>{reactionCount}</span>}
        </button>
      </div>
    </article>
  )
}
