/**
 * Admin dashboard for library data migration management.
 *
 * Shows past migration jobs and allows starting new migrations.
 */
import { useEffect, useState } from 'react'
import { Plus, RefreshCw } from 'lucide-react'
import { StaffLayout } from '../components/staff/StaffLayout';
import { migrationApi, type MigrationHistoryResponse } from '../api/migration-api'

export default function AdminMigrationWizardPage() {
  const [history, setHistory] = useState<MigrationHistoryResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadHistory()
  }, [])

  const loadHistory = async () => {
    try {
      setLoading(true)
      const data = await migrationApi.getHistory(50, 0)
      setHistory(data)
      setError(null)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load migration history')
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
      case 'failed':
        return 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
      case 'rolled_back':
        return 'bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200'
      case 'running':
      case 'executing':
        return 'bg-earth-100 dark:bg-earth-800 text-earth-800 dark:text-lsc-orange-light/80'
      default:
        return 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
    }
  }

  return (
    <StaffLayout title="Data Migration">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Data Migration Wizard</h2>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Import data from Sirsi, Koha, or CSV sources
            </p>
          </div>
          <button
            onClick={() => (window.location.href = '/onboarding/migration')}
            className="bg-lsc-orange text-white px-6 py-2 rounded-lg hover:bg-orange-600 flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Start New Migration
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-700 p-4 rounded-lg">
            <p className="text-red-800 dark:text-red-200">Error: {error}</p>
          </div>
        )}

        {/* Migration History */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <h3 className="font-semibold text-gray-900 dark:text-white">Migration History</h3>
            <button
              onClick={loadHistory}
              disabled={loading}
              className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {loading ? (
            <div className="p-6 text-center">
              <RefreshCw className="w-8 h-8 animate-spin text-lsc-orange mx-auto" />
              <p className="text-gray-600 dark:text-gray-400 mt-2">Loading migration history...</p>
            </div>
          ) : !history || history.items.length === 0 ? (
            <div className="p-6 text-center text-gray-500 dark:text-gray-400">
              No migrations yet. Start your first migration to get started!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">
                      Filename
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">
                      Source System
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">
                      Rows
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {history.items.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {item.original_filename}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-600 dark:text-gray-400 capitalize">
                          {item.source_system}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(item.status)}`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          <span className="text-green-600 dark:text-green-400 font-medium">{item.processed_rows}</span>
                          {item.failed_rows > 0 && (
                            <>
                              {' '}
                              / <span className="text-red-600 dark:text-red-400">{item.failed_rows} failed</span>
                            </>
                          )}
                          <br />
                          <span className="text-xs text-gray-500">of {item.total_rows} total</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                        {new Date(item.created_at).toLocaleDateString()}
                        <br />
                        <span className="text-xs">
                          {new Date(item.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Info Section */}
        <div className="bg-earth-50 dark:bg-earth-900 border border-earth-200 dark:border-earth-600 rounded-lg p-6">
          <h3 className="font-semibold text-earth-900 dark:text-earth-200 mb-3">About Data Migrations</h3>
          <ul className="text-sm text-earth-800 dark:text-lsc-orange-light/80 space-y-2">
            <li>✓ Supported sources: Sirsi/Symphony, Koha, and generic CSV files</li>
            <li>✓ All migrations are validated before execution with a dry-run preview</li>
            <li>✓ Migrations can be rolled back within 24 hours of completion</li>
            <li>✓ Field mapping is automatically detected and can be customized</li>
          </ul>
        </div>
      </div>
    </StaffLayout>
  )
}
