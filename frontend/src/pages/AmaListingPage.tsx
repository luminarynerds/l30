import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle, Users, Clock, Archive, Radio, ChevronRight } from 'lucide-react'
import { useAmaList } from '@/hooks/useAma'
import { clsx } from '@/utils/helpers'

const STATUS_TABS = [
  { key: 'all', label: 'All', icon: MessageCircle },
  { key: 'live', label: 'Live Now', icon: Radio },
  { key: 'upcoming', label: 'Upcoming', icon: Clock },
  { key: 'archived', label: 'Past', icon: Archive },
] as const

type StatusTab = typeof STATUS_TABS[number]['key']

function StatusBadge({ status }: { status: string }) {
  if (status === 'live') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded-full">
        <span className="w-1.5 h-1.5 bg-red-500 rounded-full motion-safe:animate-pulse" aria-hidden="true" />
        LIVE
      </span>
    )
  }
  if (status === 'grace_period') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 rounded-full">
        Grace Period
      </span>
    )
  }
  if (status === 'upcoming') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 rounded-full">
        <Clock className="w-3 h-3" aria-hidden="true" /> Upcoming
      </span>
    )
  }
  if (status === 'archived') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold bg-earth-100 text-earth-600 dark:bg-earth-800 dark:text-earth-300 rounded-full">
        Archived
      </span>
    )
  }
  return null
}

export default function AmaListingPage() {
  const [activeTab, setActiveTab] = useState<StatusTab>('all')
  const statusParam = activeTab === 'all' ? undefined : activeTab
  const { data, isLoading } = useAmaList(statusParam)

  const items = data?.items ?? []

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Hero Section */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl border border-lsc-border dark:border-earth-700 p-8 md:p-12">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center flex-shrink-0">
            <MessageCircle className="w-7 h-7 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Author AMAs
            </h1>
            <p className="text-lsc-dark/60 dark:text-lsc-cream/70 mt-2 max-w-2xl text-sm md:text-base">
              Live Q&A sessions with authors. Submit your questions, upvote your favorites, and read thoughtful answers from the writers you love.
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <nav className="flex gap-1 border-b border-lsc-border dark:border-earth-700" aria-label="AMA status filter">
        {STATUS_TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            role="tab"
            aria-selected={activeTab === key}
            onClick={() => setActiveTab(key)}
            className={clsx(
              'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
              activeTab === key
                ? 'border-lsc-orange text-lsc-orange dark:text-lsc-orange-light'
                : 'border-transparent text-lsc-dark/60 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream hover:border-lsc-border dark:hover:border-earth-600'
            )}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
            {label}
            {key === 'live' && items.length > 0 && activeTab === 'live' && (
              <span className="ml-1 w-2 h-2 bg-red-500 rounded-full motion-safe:animate-pulse" aria-hidden="true" />
            )}
          </button>
        ))}
      </nav>

      {/* Content */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 bg-lsc-cream dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" aria-hidden="true" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-16">
          <MessageCircle className="w-12 h-12 mx-auto mb-4 text-lsc-dark/30 dark:text-lsc-cream/30" aria-hidden="true" />
          <p className="text-lg font-medium text-lsc-dark/60 dark:text-lsc-cream/70">
            {activeTab === 'all' ? 'No AMAs available yet.' : `No ${activeTab} AMAs right now.`}
          </p>
          {(activeTab === 'upcoming' || activeTab === 'all') && (
            <p className="mt-2 text-sm text-lsc-dark/50 dark:text-lsc-cream/60">
              Check back soon for upcoming author Q&A sessions.
            </p>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((ama) => (
            <Link
              key={ama.id}
              to={`/amas/${ama.id}`}
              className="group block bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden hover:shadow-lg hover:border-lsc-orange/30 dark:hover:border-lsc-orange/30 transition-all"
            >
              {ama.event_image_url && (
                <div className="h-40 overflow-hidden">
                  <img
                    src={ama.event_image_url}
                    alt=""
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    loading="lazy"
                  />
                </div>
              )}
              <div className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <StatusBadge status={ama.status} />
                </div>

                <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light transition-colors line-clamp-2">
                  {ama.event_title}
                </h3>

                <div className="flex items-center gap-2 mt-3">
                  {ama.author.photo_url ? (
                    <img src={ama.author.photo_url} alt="" className="w-8 h-8 rounded-full object-cover" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center">
                      <Users className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{ama.author.name}</p>
                    {ama.author.is_guest && (
                      <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60">Guest Author</p>
                    )}
                  </div>
                </div>

                {ama.event_start_time && (
                  <p className="mt-3 text-xs text-lsc-dark/50 dark:text-lsc-cream/60 flex items-center gap-1">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    {new Date(ama.event_start_time).toLocaleDateString(undefined, {
                      weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
                    })}
                  </p>
                )}

                <div className="flex items-center justify-between mt-3 pt-3 border-t border-lsc-border dark:border-earth-700">
                  <div className="flex items-center gap-4 text-xs text-lsc-dark/50 dark:text-lsc-cream/60">
                    <span className="flex items-center gap-1">
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      {ama.total_questions} questions
                    </span>
                    <span>{ama.total_answered} answered</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-lsc-dark/30 dark:text-lsc-cream/40 group-hover:text-lsc-orange transition-colors" aria-hidden="true" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
