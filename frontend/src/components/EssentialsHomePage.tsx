import { useMemo, useState } from 'react'
import { useTranslation} from '@/i18n'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'

import { Search } from 'lucide-react'

// Library hours configuration (matches LibraryStatusBanner)
const LIBRARY_HOURS: Record<number, { open: number; close: number }> = {
  0: { open: 9, close: 20 },   // Sunday: 9 AM - 8 PM
  1: { open: 9, close: 20 },   // Monday: 9 AM - 8 PM
  2: { open: 9, close: 20 },   // Tuesday: 9 AM - 8 PM
  3: { open: 9, close: 20 },   // Wednesday: 9 AM - 8 PM
  4: { open: 9, close: 20 },   // Thursday: 9 AM - 8 PM
  5: { open: 10, close: 18 },  // Friday: 10 AM - 6 PM
  6: { open: 10, close: 18 },  // Saturday: 10 AM - 6 PM
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function formatTime(hour: number): string {
  const h = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour
  const period = hour >= 12 ? 'PM' : 'AM'
  return `${h}:00 ${period}`
}

export default function EssentialsHomePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const [searchQuery, setSearchQuery] = useState('')

  const now = useMemo(() => new Date(), [])
  const today = now.getDay()

  const { isOpen, statusText } = useMemo(() => {
    const hours = LIBRARY_HOURS[today] ?? { open: 9, close: 20 }
    const currentTime = now.getHours() + now.getMinutes() / 60
    const open = currentTime >= hours.open && currentTime < hours.close
    if (open) {
      return { isOpen: true, statusText: `Open until ${formatTime(hours.close)}` }
    }
    if (currentTime < hours.open) {
      return { isOpen: false, statusText: `Opens at ${formatTime(hours.open)}` }
    }
    const nextDay = (today + 1) % 7
    const nextHours = LIBRARY_HOURS[nextDay] ?? { open: 9, close: 20 }
    return { isOpen: false, statusText: `Opens ${DAY_NAMES[nextDay]} at ${formatTime(nextHours.open)}` }
  }, [now, today])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/catalog?q=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  return (
    <main className="min-h-screen bg-[#FAFAF8] dark:bg-[#111111]">
      {/* Search-first header area */}
      <div className="border-b border-[#E2E2DE] dark:border-[#333330] bg-white dark:bg-[#1A1A18]">
        <div className="max-w-3xl mx-auto px-4 py-12 sm:py-16">
          <h1 className="sr-only">L/30 Community Library</h1>
          {/* Status line */}
          <div className="flex items-center gap-3 mb-8 font-mono text-sm">
            <span
              className={`inline-flex items-center gap-2 px-2 py-0.5 text-xs font-medium tracking-wide uppercase ${
                isOpen
                  ? 'text-[#2B7A5F] dark:text-[#4ADE80]'
                  : 'text-[#A86060] dark:text-[#E07254]'
              }`}
              role="status"
              aria-live="polite"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isOpen ? 'bg-[#2B7A5F] dark:bg-[#4ADE80]' : 'bg-[#A86060] dark:bg-[#E07254]'
                }`}
                aria-hidden="true"
              />
              {statusText}
            </span>
            <span className="text-[#8A8A85]" aria-hidden="true">|</span>
            <time className="text-[#8A8A85]" dateTime={now.toISOString()}>
              {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </time>
          </div>

          {/* Search */}
          <form onSubmit={handleSearch} role="search" aria-label={t('components.essentialsHome.searchTheLibraryCatalog')}>
            <label htmlFor="home-search" className="block text-sm text-[#6B6B66] dark:text-[#A8A8A2] mb-3">
              Search books, media, and resources
            </label>
            <div className="flex gap-0">
              <input
                id="home-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('components.essentialsHome.titleAuthorSubjectIsbn')}
                className="flex-1 px-4 py-3 text-base bg-white dark:bg-[#1E1E1C] border border-[#C8C8C2] dark:border-[#444440] border-r-0 rounded-l-xl text-[#111111] dark:text-[#F5F5F0] placeholder:text-[#A8A8A2] dark:placeholder:text-[#6B6B66] focus:outline-none focus:border-[#A86060] dark:focus:border-[#D49898] focus:ring-1 focus:ring-[#A86060] dark:focus:ring-[#D49898]"
                autoComplete="off"
              />
              <button
                type="submit"
                className="px-5 py-3 bg-[#A86060] hover:bg-[#A53D22] text-white font-medium text-sm rounded-r-xl transition-colors focus-visible:outline-2 focus-visible:outline-[#A86060] focus-visible:outline-offset-2"
                aria-label={t('aria.essentialsHomePage.search')}
              >
                <Search className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Main content: dense, useful links */}
      <div className="max-w-3xl mx-auto px-4 py-8 sm:py-12">
        {/* Quick actions as a simple list with borders */}
        <nav aria-label={t('aria.essentialsHomePage.quickActions')}>
          <div className="border border-[#E2E2DE] dark:border-[#333330] divide-y divide-[#E2E2DE] dark:divide-[#333330] rounded-xl overflow-hidden">
            <a
              href="/catalog"
              onClick={(e) => { e.preventDefault(); navigate('/catalog') }}
              className="flex items-center justify-between px-4 py-3.5 hover:bg-[#F5F5F0] dark:hover:bg-[#1E1E1C] transition-colors group"
            >
              <div>
                <span className="text-sm font-medium text-[#111111] dark:text-[#F5F5F0]">Browse Full Catalog</span>
                <span className="block text-sm text-[#8A8A85] dark:text-[#6B6B66] mt-0.5">{t('components.essentialsHome.booksAudiobooksDvdsGamesDigital')}</span>
              </div>
              <span className="text-[#C8C8C2] dark:text-[#444440] group-hover:text-[#A86060] dark:group-hover:text-[#D49898] transition-colors" aria-hidden="true">&rarr;</span>
            </a>

            <a
              href="/account"
              onClick={(e) => { e.preventDefault(); navigate('/account') }}
              className="flex items-center justify-between px-4 py-3.5 hover:bg-[#F5F5F0] dark:hover:bg-[#1E1E1C] transition-colors group"
            >
              <div>
                <span className="text-sm font-medium text-[#111111] dark:text-[#F5F5F0]">My Account</span>
                <span className="block text-sm text-[#8A8A85] dark:text-[#6B6B66] mt-0.5">
                  {isAuthenticated ? 'Checkouts, holds, fines, reading history' : 'Sign in to view your account'}
                </span>
              </div>
              <span className="text-[#C8C8C2] dark:text-[#444440] group-hover:text-[#A86060] dark:group-hover:text-[#D49898] transition-colors" aria-hidden="true">&rarr;</span>
            </a>

            {isFeatureEnabled('events_enabled') && (
              <a
                href="/events"
                onClick={(e) => { e.preventDefault(); navigate('/events') }}
                className="flex items-center justify-between px-4 py-3.5 hover:bg-[#F5F5F0] dark:hover:bg-[#1E1E1C] transition-colors group"
              >
                <div>
                  <span className="text-sm font-medium text-[#111111] dark:text-[#F5F5F0]">Events &amp; Programs</span>
                  <span className="block text-sm text-[#8A8A85] dark:text-[#6B6B66] mt-0.5">{t('components.essentialsHome.classesReadingsKidsProgramsCommunity')}</span>
                </div>
                <span className="text-[#C8C8C2] dark:text-[#444440] group-hover:text-[#A86060] dark:group-hover:text-[#D49898] transition-colors" aria-hidden="true">&rarr;</span>
              </a>
            )}

            {isFeatureEnabled('meeting_rooms_enabled') && (
              <a
                href="/rooms"
                onClick={(e) => { e.preventDefault(); navigate('/rooms') }}
                className="flex items-center justify-between px-4 py-3.5 hover:bg-[#F5F5F0] dark:hover:bg-[#1E1E1C] transition-colors group"
              >
                <div>
                  <span className="text-sm font-medium text-[#111111] dark:text-[#F5F5F0]">Book a Room</span>
                  <span className="block text-sm text-[#8A8A85] dark:text-[#6B6B66] mt-0.5">{t('components.essentialsHome.studyRoomsMeetingSpacesRecording')}</span>
                </div>
                <span className="text-[#C8C8C2] dark:text-[#444440] group-hover:text-[#A86060] dark:group-hover:text-[#D49898] transition-colors" aria-hidden="true">&rarr;</span>
              </a>
            )}

            <a
              href="/digital"
              onClick={(e) => { e.preventDefault(); navigate('/digital') }}
              className="flex items-center justify-between px-4 py-3.5 hover:bg-[#F5F5F0] dark:hover:bg-[#1E1E1C] transition-colors group"
            >
              <div>
                <span className="text-sm font-medium text-[#111111] dark:text-[#F5F5F0]">Digital Resources</span>
                <span className="block text-sm text-[#8A8A85] dark:text-[#6B6B66] mt-0.5">{t('components.essentialsHome.databasesStreamingEBooksResearch')}</span>
              </div>
              <span className="text-[#C8C8C2] dark:text-[#444440] group-hover:text-[#A86060] dark:group-hover:text-[#D49898] transition-colors" aria-hidden="true">&rarr;</span>
            </a>

            <a
              href="/ask-librarian"
              onClick={(e) => { e.preventDefault(); navigate('/ask-librarian') }}
              className="flex items-center justify-between px-4 py-3.5 hover:bg-[#F5F5F0] dark:hover:bg-[#1E1E1C] transition-colors group"
            >
              <div>
                <span className="text-sm font-medium text-[#111111] dark:text-[#F5F5F0]">Ask a Librarian</span>
                <span className="block text-sm text-[#8A8A85] dark:text-[#6B6B66] mt-0.5">{t('components.essentialsHome.chatEmailOrCallFor')}</span>
              </div>
              <span className="text-[#C8C8C2] dark:text-[#444440] group-hover:text-[#A86060] dark:group-hover:text-[#D49898] transition-colors" aria-hidden="true">&rarr;</span>
            </a>
          </div>
        </nav>

        {/* Hours table */}
        <div className="mt-10">
          <h2 className="text-xs font-medium uppercase tracking-wider text-[#8A8A85] dark:text-[#6B6B66] mb-3">
            This week's hours
          </h2>
          <div className="border border-[#E2E2DE] dark:border-[#333330] rounded-xl overflow-hidden">
            <table className="w-full text-sm" role="table">
              <tbody>
                {[0, 1, 2, 3, 4, 5, 6].map((day) => {
                  const hours = LIBRARY_HOURS[day] ?? { open: 9, close: 20 }
                  const isToday = day === today
                  return (
                    <tr
                      key={day}
                      className={`border-b border-[#E2E2DE] dark:border-[#333330] last:border-b-0 ${
                        isToday ? 'bg-[#FEF7F5] dark:bg-[#2A1A15]' : ''
                      }`}
                    >
                      <td className={`px-4 py-2 font-mono text-xs ${isToday ? 'font-semibold text-[#A86060] dark:text-[#D49898]' : 'text-[#6B6B66] dark:text-[#A8A8A2]'}`}>
                        {DAY_NAMES[day]}
                      </td>
                      <td className={`px-4 py-2 text-right font-mono text-xs ${isToday ? 'font-semibold text-[#111111] dark:text-[#F5F5F0]' : 'text-[#4D4D4A] dark:text-[#C8C8C2]'}`}>
                        {formatTime(hours.open)} &ndash; {formatTime(hours.close)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Card signup CTA */}
        {!isAuthenticated && (
          <div className="mt-10 border border-[#E2E2DE] dark:border-[#333330] px-4 py-4 flex items-center justify-between gap-4 flex-wrap rounded-xl">
            <div>
              <p className="text-sm font-medium text-[#111111] dark:text-[#F5F5F0]">{t('components.essentialsHome.getALibraryCard')}</p>
              <p className="text-sm text-[#8A8A85] dark:text-[#6B6B66]">{t('components.essentialsHome.freeForAllResidentsApply')}</p>
            </div>
            <button
              onClick={() => navigate('/card-application')}
              className="px-4 py-2 bg-[#A86060] hover:bg-[#A53D22] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#A86060] focus-visible:outline-offset-2"
            >
              Apply now
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
