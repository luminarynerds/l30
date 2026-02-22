import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { BookOpen, Calendar, MessageCircle, User } from 'lucide-react'

export default function EssentialsHomePage() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()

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
      <div className="bg-lsc-brown text-white py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-4xl font-bold mb-2">Little Schitt Creek Library</h1>
          <p className="text-lg text-lsc-cream">What would you like to do today?</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Essential Tasks Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {essentialTasks.map((task) => {
            const Icon = task.icon
            return (
              <button
                key={task.title}
                onClick={task.action}
                className="p-8 bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-lg transition-shadow text-left border border-gray-200 dark:border-gray-700"
              >
                <Icon className="w-8 h-8 text-lsc-brown mb-4" />
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                  {task.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-300">{task.description}</p>
              </button>
            )
          })}
        </div>

        {/* Library Status */}
        <div className="bg-lsc-cream dark:bg-gray-800 rounded-lg p-6 mb-12">
          <p className="text-gray-700 dark:text-gray-300">
            <span className="font-bold">Library hours today:</span> Open until 8:00 PM
          </p>
        </div>

        {/* Call to Action for Guests */}
        {!isAuthenticated && (
          <div className="text-center">
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Don't have a library card?
            </p>
            <button
              onClick={() => navigate('/card-application')}
              className="px-8 py-3 bg-lsc-brown text-white rounded-lg font-bold hover:bg-lsc-brown/90 transition-colors"
            >
              Apply for a Card
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
