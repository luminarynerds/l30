import { Book, Clock, DollarSign, AlertCircle, Loader2, RefreshCw, BookMarked, BookOpen, ClipboardList, ChevronRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from '@/i18n'
import type { Checkout, Hold } from '../../services/api'
import type { EbookBorrow } from '@/api/domains/content/indie-api'
import type { MyEventRegistration, FinesSummary } from '../../services/api'

const GENRE_LABELS: Record<string, string> = {
  fiction: 'Fiction',
  mystery: 'Mystery & Thriller',
  'sci-fi': 'Sci-Fi & Fantasy',
  romance: 'Romance',
  biography: 'Biography & Memoir',
  history: 'History',
  children: "Children's",
  art: 'Art & Design',
  travel: 'Travel & Culture',
  science: 'Science & Nature',
  adventure: 'Action & Adventure',
  music: 'Music & Film',
}

type UnifiedCheckoutItem =
  | { type: 'library'; data: Checkout }
  | { type: 'indie'; data: EbookBorrow }

interface OverviewTabProps {
  user: { first_name: string; onboarding_completed_at?: string | null }
  checkouts: Checkout[]
  indieBorrows: EbookBorrow[]
  holds: Hold[]
  finesSummary: FinesSummary
  myEvents: MyEventRegistration[]
  unifiedCheckouts: UnifiedCheckoutItem[]
  checkoutsLoading: boolean
  indieBorrowsLoading: boolean
  holdsLoading: boolean
  eventsLoading: boolean
  onboardingStatus?: { preferred_genres?: string[] }
  onSetTab: (tab: string) => void
  formatDate: (dateStr: string) => string
  isOverdue: (dueDate: string) => boolean
}

export function OverviewTab({
  user,
  checkouts,
  indieBorrows,
  holds,
  finesSummary,
  myEvents,
  unifiedCheckouts,
  checkoutsLoading,
  indieBorrowsLoading,
  holdsLoading,
  eventsLoading,
  onboardingStatus,
  onSetTab,
  formatDate,
  isOverdue,
}: OverviewTabProps): React.ReactElement {
  const { t } = useTranslation()

  return (
    <div>
      {user?.onboarding_completed_at && (
        <section className="bg-lsc-cream/50 dark:bg-lsc-brown/20 rounded-xl p-4 md:p-6 border border-lsc-orange/20 dark:border-lsc-orange/10 mb-6">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-serif font-bold text-base md:text-lg text-lsc-dark dark:text-lsc-cream">
              {t('home.welcome.greeting', { name: user.first_name })}
            </h2>
            <Link
              to="/account/preferences"
              className="text-xs text-sage-800 dark:text-lsc-orange-light font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange rounded px-2 py-1"
            >
              {t('home.welcome.customize')} →
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              onClick={() => onSetTab('holds')}
              className="flex items-center gap-2 p-3 rounded-lg bg-white dark:bg-earth-800 border border-transparent hover:border-lsc-orange dark:hover:border-lsc-orange motion-safe:transition-all"
            >
              <ClipboardList className="w-4 h-4 text-sage-700 dark:text-lsc-orange flex-shrink-0" aria-hidden="true" />
              <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                {t('home.welcome.myHolds')}
              </span>
            </button>

            <button
              onClick={() => onSetTab('checkouts')}
              className="flex items-center gap-2 p-3 rounded-lg bg-white dark:bg-earth-800 border border-transparent hover:border-lsc-orange dark:hover:border-lsc-orange motion-safe:transition-all"
            >
              <RefreshCw className="w-4 h-4 text-sage-700 dark:text-lsc-orange flex-shrink-0" aria-hidden="true" />
              <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                {t('home.welcome.renewItems')}
              </span>
            </button>

            {onboardingStatus?.preferred_genres?.slice(0, 2).map((genre) => (
              <Link
                key={genre}
                to={`/catalog?genre=${encodeURIComponent(genre)}`}
                className="flex items-center gap-2 p-3 rounded-lg bg-white dark:bg-earth-800 border border-transparent hover:border-lsc-orange dark:hover:border-lsc-orange motion-safe:transition-all"
              >
                <BookOpen className="w-4 h-4 text-sage-700 dark:text-lsc-orange flex-shrink-0" aria-hidden="true" />
                <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate" title={GENRE_LABELS[genre] || genre}>
                  {GENRE_LABELS[genre] || genre}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">{t('account.accountOverview')}</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-sage/10 dark:bg-sage/20 rounded-xl p-4">
          <div className="flex items-center gap-3 mb-2">
            <Book className="w-6 h-6 text-lsc-dark/70 dark:text-lsc-cream/70" />
            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('account.activeCheckouts')}</span>
          </div>
          <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
            {checkouts.filter(c => c.status === 'active' || c.status === 'overdue').length + indieBorrows.length}
          </p>
        </div>

        <div className="bg-amber/10 dark:bg-amber-900/20 rounded-xl p-4">
          <div className="flex items-center gap-3 mb-2">
            <Clock className="w-6 h-6 text-amber" />
            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('account.activeHolds')}</span>
          </div>
          <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
            {holds.filter(h => h.status === 'pending' || h.status === 'ready').length}
          </p>
        </div>

        <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4">
          <div className="flex items-center gap-3 mb-2">
            <DollarSign className="w-6 h-6 text-red-600 dark:text-red-400" />
            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('account.outstandingFines')}</span>
          </div>
          <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">${Number(finesSummary.total_outstanding ?? 0).toFixed(2)}</p>
        </div>
      </div>

      <div className="mb-8">
        <button
          onClick={() => onSetTab('ebooks')}
          className="flex items-center gap-4 p-4 bg-lsc-orange/5 dark:bg-lsc-orange/10 rounded-xl border border-lsc-orange/20 hover:border-lsc-orange/40 transition-colors text-left w-full"
        >
          <BookMarked className="w-8 h-8 text-lsc-orange flex-shrink-0" />
          <div>
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream">{t('account.myEbooks')}</p>
            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">{t('account.viewAllBorrowedEbooks')}</p>
          </div>
          <ChevronRight className="w-5 h-5 text-lsc-orange/50 ml-auto" />
        </button>
      </div>

      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">{t('account.recentCheckouts')}</h3>
          {(checkoutsLoading && indieBorrowsLoading) ? (
            <div role="status"><Loader2 className="w-6 h-6 animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" /><span className="sr-only">{t('account.loadingCheckouts')}</span></div>
          ) : unifiedCheckouts.length === 0 ? (
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('account.noActiveCheckouts')}</p>
          ) : (
            <div className="space-y-2">
              {unifiedCheckouts.slice(0, 3).map(item => {
                const key = item.type === 'library' ? `lib-${item.data.id}` : `indie-${item.data.id}`
                const title = item.type === 'library' ? item.data.item_title : item.data.ebook_title
                const dueDate = item.type === 'library' ? item.data.due_date : item.data.due_at
                return (
                  <div key={key} className="flex items-center justify-between p-3 bg-cream dark:bg-earth-800 rounded-xl">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-full ${
                        item.type === 'library'
                          ? 'bg-[#e0f2fe] text-[#075985] dark:bg-[#0c4a6e]/50 dark:text-[#bae6fd]'
                          : 'bg-[#ede9fe] text-[#5b21b6] dark:bg-[#4c1d95]/50 dark:text-[#c4b5fd]'
                      }`}>
                        {item.type === 'library' ? t('account.book') : t('account.ebook')}
                      </span>
                      <div>
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream">{title}</p>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('account.due', { date: formatDate(dueDate) })}</p>
                      </div>
                    </div>
                    {isOverdue(dueDate) && (
                      <AlertCircle className="w-5 h-5 text-red-600" />
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div>
          <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">{t('account.activeHolds')}</h3>
          {holdsLoading ? (
            <div role="status"><Loader2 className="w-6 h-6 animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" /><span className="sr-only">{t('account.loadingHolds')}</span></div>
          ) : holds.length === 0 ? (
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('account.noActiveHolds')}</p>
          ) : (
            <div className="space-y-2">
              {holds.slice(0, 3).map(hold => (
                <div key={hold.id} className="flex items-center justify-between p-3 bg-cream dark:bg-earth-800 rounded-xl">
                  <div>
                    <p className="font-medium text-lsc-dark dark:text-lsc-cream">{hold.item_title}</p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {hold.status === 'ready' ? t('account.readyForPickup') : t('account.position', { position: hold.position })}
                    </p>
                  </div>
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    hold.status === 'ready' ? 'bg-green-100 text-green-800' : 'bg-amber/20 text-amber'
                  }`}>
                    {hold.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {myEvents.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">{t('account.myUpcomingEvents')}</h3>
            {eventsLoading ? (
              <div role="status"><Loader2 className="w-6 h-6 animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" /><span className="sr-only">{t('account.loadingEvents')}</span></div>
            ) : (
              <div className="space-y-2">
                {myEvents.slice(0, 4).map((reg) => {
                  const eventDate = new Date(reg.event_start_time ?? '')
                  const now = new Date()
                  const diffDays = Math.ceil((eventDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
                  const isToday = diffDays === 0
                  const isTomorrow = diffDays === 1

                  return (
                    <a
                      key={reg.id}
                      href={`/events/${reg.event_id}`}
                      className={`flex items-center gap-4 p-3 rounded-xl bg-lsc-cream/50 dark:bg-earth-700/50 hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors ${
                        isToday ? 'ring-2 ring-lsc-orange' : ''
                      }`}
                    >
                      <div className={`text-center flex-shrink-0 rounded-xl p-2 min-w-[48px] ${
                        isToday ? 'bg-lsc-orange text-white' : 'bg-lsc-cream dark:bg-earth-700'
                      }`}>
                        <span className={`text-xs font-medium ${isToday ? 'text-white/90' : 'text-lsc-orange'}`}>
                          {eventDate.toLocaleDateString('en-US', { month: 'short' })}
                        </span>
                        <span className={`block text-lg font-bold ${isToday ? 'text-white' : 'text-lsc-dark dark:text-lsc-cream'}`}>
                          {eventDate.getDate()}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate" title={reg.event_title}>
                          {reg.event_title}
                        </p>
                        <div className="flex items-center gap-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {eventDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                          </span>
                          {reg.event_location && (
                            <span className="flex items-center gap-1 truncate" title={reg.event_location}>
                              <MapPin className="w-3 h-3 flex-shrink-0" />
                              <span className="truncate">{reg.event_location}</span>
                            </span>
                          )}
                          <span className={`px-2 py-0.5 rounded-full font-medium ${
                            isToday ? 'bg-lsc-orange/20 text-lsc-orange' :
                            isTomorrow ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300' :
                            'bg-lsc-cream dark:bg-earth-600 text-lsc-dark/60 dark:text-lsc-cream/60'
                          }`}>
                            {isToday ? t('account.today') : isTomorrow ? t('account.tomorrow') : t('account.inDays', { count: diffDays })}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-lsc-dark/30 flex-shrink-0" />
                    </a>
                  )
                })}
              </div>
            )}
            {myEvents.length > 4 && (
              <a
                href="/events"
                className="block text-center text-sm text-lsc-orange hover:text-lsc-orange/80 py-2"
              >
                {t('account.viewAllRegisteredEvents', { count: myEvents.length })}
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
