import { useAuth } from '../contexts/AuthContext'
import {
  useCheckouts,
  useHolds,
  useFinesSummary,
} from '../hooks/useAccountData'
import { useState } from 'react'
import { ChevronDown, LogOut, Settings } from 'lucide-react'

export default function EssentialsAccountPage() {
  const { user, token, logout } = useAuth()
  const checkouts = useCheckouts(token)
  const holds = useHolds(token)
  const finesSummary = useFinesSummary(token)
  const [showSettings, setShowSettings] = useState(false)

  const handleLogout = () => {
    logout()
  }

  return (
    <div className="min-h-screen bg-earth-50 dark:bg-earth-900">
      {/* Header */}
      <div className="bg-white dark:bg-earth-800 border-b border-earth-200 dark:border-earth-700 py-4 sm:py-5 md:py-6 px-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl sm:text-3xl font-bold text-earth-900 dark:text-white mb-1 sm:mb-2">
            My Account
          </h1>
          <p className="text-sm sm:text-base text-earth-700 dark:text-earth-300">
            {user?.first_name} {user?.last_name}
          </p>
          <p className="text-xs sm:text-sm text-earth-600 dark:text-earth-300">{user?.email}</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-6 sm:py-7 md:py-8">
        {/* Quick Status Card */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-4 sm:p-5 md:p-6 mb-5 sm:mb-6">
          <h2 className="text-base sm:text-lg font-bold text-earth-900 dark:text-white mb-3 sm:mb-4">
            Quick Status
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
            <div>
              <p className="text-xs sm:text-sm text-earth-700 dark:text-earth-300">Checkouts</p>
              <p className="text-xl sm:text-2xl font-bold text-earth-900 dark:text-white">
                {checkouts.checkouts?.length || 0}
              </p>
            </div>
            <div>
              <p className="text-xs sm:text-sm text-earth-700 dark:text-earth-300">Holds</p>
              <p className="text-xl sm:text-2xl font-bold text-earth-900 dark:text-white">
                {holds.holds?.length || 0}
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-xs sm:text-sm text-earth-700 dark:text-earth-300">Fines Owed</p>
              <p className="text-xl sm:text-2xl font-bold text-earth-900 dark:text-white">
                ${finesSummary.finesSummary?.total_outstanding || '0.00'}
              </p>
              {Number(finesSummary.finesSummary?.total_outstanding || 0) > 0 ? (
                <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">
                  Pay at any branch or online
                </p>
              ) : (
                <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                  All clear!
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Checkouts Section */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-4 sm:p-5 md:p-6 mb-5 sm:mb-6">
          <h2 className="text-base sm:text-lg font-bold text-earth-900 dark:text-white mb-3 sm:mb-4">
            Your Checkouts
          </h2>
          {checkouts.loading ? (
            <p className="text-sm sm:text-base text-earth-700 dark:text-earth-300">Loading...</p>
          ) : checkouts.checkouts && checkouts.checkouts.length > 0 ? (
            <>
              <div className="space-y-2 sm:space-y-3 mb-3 sm:mb-4">
                {checkouts.checkouts.slice(0, 3).map((checkout) => (
                  <div
                    key={checkout.id}
                    className="border border-earth-200 dark:border-earth-700 rounded p-3 sm:p-4"
                  >
                    <p className="text-sm sm:text-base font-medium text-earth-900 dark:text-white">
                      {checkout.item_title}
                    </p>
                    <p className="text-xs sm:text-sm text-earth-700 dark:text-earth-300">
                      Due: {new Date(checkout.due_date).toLocaleDateString()}
                    </p>
                    <button className="mt-2 px-3 py-1.5 min-h-[32px] sm:min-h-[36px] text-xs sm:text-sm bg-brand-surface text-white rounded hover:bg-brand-surface/90 active:bg-brand-surface/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 dark:focus-visible:ring-offset-earth-800">
                      Renew
                    </button>
                  </div>
                ))}
              </div>
              {checkouts.checkouts.length > 3 && (
                <button className="text-sm text-brand-surface dark:text-brand-cream font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent dark:focus-visible:ring-orange-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-earth-800 rounded px-1">
                  View All Checkouts →
                </button>
              )}
            </>
          ) : (
            <p className="text-sm sm:text-base text-earth-700 dark:text-earth-300">No active checkouts</p>
          )}
        </div>

        {/* Holds Section */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-4 sm:p-5 md:p-6 mb-5 sm:mb-6">
          <h2 className="text-base sm:text-lg font-bold text-earth-900 dark:text-white mb-3 sm:mb-4">
            Your Holds
          </h2>
          {holds.loading ? (
            <p className="text-sm sm:text-base text-earth-700 dark:text-earth-300">Loading...</p>
          ) : holds.holds && holds.holds.length > 0 ? (
            <>
              <div className="space-y-2 sm:space-y-3 mb-3 sm:mb-4">
                {holds.holds.slice(0, 2).map((hold) => (
                  <div
                    key={hold.id}
                    className="border border-earth-200 dark:border-earth-700 rounded p-3 sm:p-4"
                  >
                    <p className="text-sm sm:text-base font-medium text-earth-900 dark:text-white">
                      {hold.item_title}
                    </p>
                    <p className="text-xs sm:text-sm text-earth-700 dark:text-earth-300">
                      {hold.is_ready
                        ? 'Ready for pickup! Visit any branch with your library card.'
                        : `Position ${hold.queue_position} in queue - your spot is saved, we'll notify you`}
                    </p>
                  </div>
                ))}
              </div>
              {holds.holds.length > 2 && (
                <button className="text-sm text-brand-surface dark:text-brand-cream font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent dark:focus-visible:ring-orange-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-earth-800 rounded px-1">
                  View All Holds →
                </button>
              )}
            </>
          ) : (
            <p className="text-sm sm:text-base text-earth-700 dark:text-earth-300">No active holds</p>
          )}
        </div>

        {/* Settings & Logout */}
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
          <button
            onClick={() => setShowSettings(!showSettings)}
            aria-expanded={showSettings}
            aria-controls="essentials-settings-panel"
            className="flex items-center justify-center sm:justify-start gap-2 px-4 py-2.5 min-h-[44px] bg-white dark:bg-earth-800 border border-earth-200 dark:border-earth-700 rounded-lg text-sm sm:text-base text-earth-900 dark:text-white hover:bg-earth-50 dark:hover:bg-earth-700 active:bg-earth-100 dark:active:bg-earth-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent dark:focus-visible:ring-orange-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-earth-800"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            Settings
            <ChevronDown className={`w-4 h-4 transition-transform ${showSettings ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center justify-center sm:justify-start gap-2 px-4 py-2.5 min-h-[44px] bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm sm:text-base text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 active:bg-red-200 dark:active:bg-red-900/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:focus-visible:ring-red-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-earth-800"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Log Out
          </button>
        </div>

        {/* Settings Panel (progressive disclosure) */}
        {showSettings && (
          <div id="essentials-settings-panel" className="mt-5 sm:mt-6 bg-white dark:bg-earth-800 rounded-lg shadow p-4 sm:p-5 md:p-6">
            <h3 className="text-base sm:text-lg font-bold text-earth-900 dark:text-white mb-3 sm:mb-4">
              Settings
            </h3>
            <div className="space-y-2 sm:space-y-3">
              <button className="w-full text-left px-4 py-2 min-h-[40px] sm:min-h-[44px] text-sm sm:text-base text-earth-900 dark:text-white hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-600 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent dark:focus-visible:ring-orange-500 focus-visible:ring-inset">
                Change Password
              </button>
              <button className="w-full text-left px-4 py-2 min-h-[40px] sm:min-h-[44px] text-sm sm:text-base text-earth-900 dark:text-white hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-600 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent dark:focus-visible:ring-orange-500 focus-visible:ring-inset">
                Notification Preferences
              </button>
              <button className="w-full text-left px-4 py-2 min-h-[40px] sm:min-h-[44px] text-sm sm:text-base text-earth-900 dark:text-white hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-600 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent dark:focus-visible:ring-orange-500 focus-visible:ring-inset">
                Accessibility Settings
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
