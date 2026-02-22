import { useAuth } from '../contexts/AuthContext'
import {
  useCheckouts,
  useHolds,
  useFinesSummary,
} from '../hooks/useAccountData'
import { useState } from 'react'
import { ChevronDown, LogOut, Settings } from 'lucide-react'
import toast from 'react-hot-toast'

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
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 py-6 px-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            My Account
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {user?.first_name} {user?.last_name}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-500">{user?.email}</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Quick Status Card */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
            Quick Status
          </h2>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Checkouts</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {checkouts.data?.length || 0}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Holds</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {holds.data?.length || 0}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Fines Owed</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                ${finesSummary.data?.total_fines || '0.00'}
              </p>
            </div>
          </div>
        </div>

        {/* Checkouts Section */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
            Your Checkouts
          </h2>
          {checkouts.isLoading ? (
            <p className="text-gray-600 dark:text-gray-400">Loading...</p>
          ) : checkouts.data && checkouts.data.length > 0 ? (
            <>
              <div className="space-y-3 mb-4">
                {checkouts.data.slice(0, 3).map((checkout) => (
                  <div
                    key={checkout.id}
                    className="border border-gray-200 dark:border-gray-700 rounded p-4"
                  >
                    <p className="font-medium text-gray-900 dark:text-white">
                      {checkout.item_title}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Due: {new Date(checkout.due_date).toLocaleDateString()}
                    </p>
                    <button className="mt-2 px-3 py-1 text-sm bg-lsc-brown text-white rounded hover:bg-lsc-brown/90 transition-colors">
                      Renew
                    </button>
                  </div>
                ))}
              </div>
              {checkouts.data.length > 3 && (
                <button className="text-lsc-brown dark:text-lsc-cream font-medium text-sm hover:underline">
                  View All Checkouts →
                </button>
              )}
            </>
          ) : (
            <p className="text-gray-600 dark:text-gray-400">No active checkouts</p>
          )}
        </div>

        {/* Holds Section */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
            Your Holds
          </h2>
          {holds.isLoading ? (
            <p className="text-gray-600 dark:text-gray-400">Loading...</p>
          ) : holds.data && holds.data.length > 0 ? (
            <>
              <div className="space-y-3 mb-4">
                {holds.data.slice(0, 2).map((hold) => (
                  <div
                    key={hold.id}
                    className="border border-gray-200 dark:border-gray-700 rounded p-4"
                  >
                    <p className="font-medium text-gray-900 dark:text-white">
                      {hold.item_title}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Position: {hold.queue_position}
                      {hold.is_ready && ' ✓ Ready for pickup!'}
                    </p>
                  </div>
                ))}
              </div>
              {holds.data.length > 2 && (
                <button className="text-lsc-brown dark:text-lsc-cream font-medium text-sm hover:underline">
                  View All Holds →
                </button>
              )}
            </>
          ) : (
            <p className="text-gray-600 dark:text-gray-400">No active holds</p>
          )}
        </div>

        {/* Settings & Logout */}
        <div className="flex gap-3">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <Settings className="w-4 h-4" />
            Settings
            <ChevronDown className={`w-4 h-4 transition-transform ${showSettings ? 'rotate-180' : ''}`} />
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Log Out
          </button>
        </div>

        {/* Settings Panel (progressive disclosure) */}
        {showSettings && (
          <div className="mt-6 bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
              Settings
            </h3>
            <div className="space-y-3">
              <button className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                Change Password
              </button>
              <button className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                Notification Preferences
              </button>
              <button className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                Accessibility Settings
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
