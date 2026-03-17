import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle, Users, Clock, Archive, Radio } from 'lucide-react'
import { useAmaList } from '@/hooks/useAma'

const STATUS_TABS = [
  { key: 'upcoming', label: 'Upcoming', icon: Clock },
  { key: 'live', label: 'Live Now', icon: Radio },
  { key: 'archived', label: 'Archived', icon: Archive },
] as const

type StatusTab = typeof STATUS_TABS[number]['key']

export default function AmaListingPage() {
  const [activeTab, setActiveTab] = useState<StatusTab>('upcoming')
  const { data, isLoading } = useAmaList(activeTab)

  const items = data?.items ?? []

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
          Author AMAs
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Live Q&A sessions with authors. Submit questions, upvote your favorites, and read the answers.
        </p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700 mb-6" role="tablist">
        <div className="flex gap-1">
          {STATUS_TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              role="tab"
              aria-selected={activeTab === key}
              onClick={() => setActiveTab(key)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === key
                  ? 'border-lsc-orange text-lsc-orange dark:text-lsc-orange-light'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
              {key === 'live' && items.length > 0 && activeTab === 'live' && (
                <span className="ml-1 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse bg-gray-100 dark:bg-gray-800 rounded-xl h-64" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-16 text-gray-500 dark:text-gray-400">
          <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-40" />
          <p className="text-lg">No {activeTab} AMAs right now.</p>
          {activeTab === 'upcoming' && (
            <p className="mt-2 text-sm">Check back soon for upcoming author Q&A sessions.</p>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((ama) => (
            <Link
              key={ama.id}
              to={`/amas/${ama.id}`}
              className="group block bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-shadow"
            >
              {ama.event_image_url && (
                <div className="h-40 overflow-hidden">
                  <img
                    src={ama.event_image_url}
                    alt=""
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
              )}
              <div className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  {ama.status === 'live' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded-full">
                      <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
                      LIVE
                    </span>
                  )}
                  {ama.status === 'grace_period' && (
                    <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 rounded-full">
                      Grace Period
                    </span>
                  )}
                  {ama.status === 'archived' && (
                    <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400 rounded-full">
                      Archived
                    </span>
                  )}
                </div>

                <h3 className="font-semibold text-gray-900 dark:text-gray-100 group-hover:text-lsc-orange transition-colors line-clamp-2">
                  {ama.event_title}
                </h3>

                <div className="flex items-center gap-2 mt-3">
                  {ama.author.photo_url ? (
                    <img src={ama.author.photo_url} alt="" className="w-8 h-8 rounded-full object-cover" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-lsc-orange/10 dark:bg-lsc-orange/20 flex items-center justify-center">
                      <Users className="w-4 h-4 text-lsc-orange" />
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{ama.author.name}</p>
                    {ama.author.is_guest && (
                      <p className="text-xs text-gray-500 dark:text-gray-400">Guest Author</p>
                    )}
                  </div>
                </div>

                {ama.event_start_time && (
                  <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                    {new Date(ama.event_start_time).toLocaleDateString(undefined, {
                      weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
                    })}
                  </p>
                )}

                <div className="flex items-center gap-4 mt-3 text-xs text-gray-500 dark:text-gray-400">
                  <span className="flex items-center gap-1">
                    <MessageCircle className="w-3.5 h-3.5" />
                    {ama.total_questions} questions
                  </span>
                  <span>{ama.total_answered} answered</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
