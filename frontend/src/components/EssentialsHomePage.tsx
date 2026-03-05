import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { BookOpen, Calendar, MessageCircle, User } from 'lucide-react'

// Library hours configuration (matches LibraryStatusBanner)
const LIBRARY_HOURS: Record<number, { open: number; close: number }> = {
  0: { open: 13, close: 17 },  // Sunday: 1 PM - 5 PM
  1: { open: 9, close: 20 },   // Monday: 9 AM - 8 PM
  2: { open: 9, close: 20 },   // Tuesday: 9 AM - 8 PM
  3: { open: 9, close: 20 },   // Wednesday: 9 AM - 8 PM
  4: { open: 9, close: 20 },   // Thursday: 9 AM - 8 PM
  5: { open: 10, close: 18 },  // Friday: 10 AM - 6 PM
  6: { open: 10, close: 18 },  // Saturday: 10 AM - 6 PM
}

function formatTime(hour: number): string {
  const h = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour
  const period = hour >= 12 ? 'PM' : 'AM'
  return `${h}:00 ${period}`
}

export default function EssentialsHomePage() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()

  const hoursText = useMemo(() => {
    const now = new Date()
    const hours = LIBRARY_HOURS[now.getDay()]
    const currentTime = now.getHours() + now.getMinutes() / 60
    const isOpen = currentTime >= hours.open && currentTime < hours.close
    if (isOpen) {
      return `Open until ${formatTime(hours.close)}`
    }
    if (currentTime < hours.open) {
      return `Opens at ${formatTime(hours.open)}`
    }
    const nextDay = (now.getDay() + 1) % 7
    const nextHours = LIBRARY_HOURS[nextDay]
    return `Opens tomorrow at ${formatTime(nextHours.open)}`
  }, [])

  const essentialTasks = [
    {
      icon: BookOpen,
      title: 'Search Catalog',
      description: 'Find books, media, and resources',
      action: () => navigate('/catalog'),
    },
    {
      icon: User,
      title: 'My Account',
      description: isAuthenticated ? 'Checkouts, holds, and fines' : 'View your account',
      action: () => navigate('/account'),
    },
    {
      icon: Calendar,
      title: 'Events & Programs',
      description: 'Upcoming library activities',
      action: () => navigate('/events'),
    },
    {
      icon: MessageCircle,
      title: 'Ask a Librarian',
      description: 'Get help from our staff',
      action: () => navigate('/ask-librarian'),
    },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-lsc-cream to-white dark:from-lsc-brown/30 dark:to-gray-900">
      {/* Hero Section */}
      <div className="bg-lsc-brown text-white py-8 px-4 sm:py-10 md:py-12">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2">Little Schitt Creek Library</h1>
          <p className="text-base sm:text-lg text-lsc-cream">What would you like to do today?</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10 md:py-12">
        {/* Essential Tasks Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 md:gap-6 mb-8 sm:mb-10 md:mb-12">
          {essentialTasks.map((task) => {
            const Icon = task.icon
            return (
              <button
                key={task.title}
                onClick={task.action}
                className="p-5 sm:p-6 md:p-8 min-h-[140px] sm:min-h-[150px] bg-white/95 dark:bg-earth-800/95 rounded-xl shadow-md hover:shadow-lg transition-shadow text-left border border-earth-200 dark:border-white/10 active:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange focus-visible:ring-offset-2 dark:focus-visible:ring-offset-earth-900"
              >
                <Icon className="w-6 sm:w-7 md:w-8 h-6 sm:h-7 md:h-8 text-lsc-orange dark:text-lsc-orange-light mb-3 sm:mb-4" />
                <h2 className="text-lg sm:text-xl font-bold text-earth-900 dark:text-white mb-1 sm:mb-2">
                  {task.title}
                </h2>
                <p className="text-sm sm:text-base text-earth-700 dark:text-earth-300">{task.description}</p>
              </button>
            )
          })}
        </div>

        {/* Library Status */}
        <div className="bg-lsc-cream dark:bg-earth-800 rounded-lg p-4 sm:p-5 md:p-6 mb-8 sm:mb-10 md:mb-12">
          <p className="text-sm sm:text-base text-earth-700 dark:text-earth-300">
            <span className="font-bold">Library hours today:</span> {hoursText}
          </p>
        </div>

        {/* Call to Action for Guests */}
        {!isAuthenticated && (
          <div className="text-center">
            <p className="text-sm sm:text-base text-earth-600 dark:text-earth-300 mb-3 sm:mb-4">
              Don't have a library card?
            </p>
            <button
              onClick={() => navigate('/card-application')}
              className="px-6 sm:px-8 py-3 min-h-[44px] inline-flex items-center justify-center bg-lsc-brown text-white rounded-lg font-bold hover:bg-lsc-brown/90 active:bg-lsc-brown/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange focus-visible:ring-offset-2"
            >
              Apply for a Card
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
