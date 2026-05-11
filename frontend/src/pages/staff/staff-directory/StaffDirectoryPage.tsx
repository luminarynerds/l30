/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts'
import { useStaff } from './hooks/useStaff'
import { StaffList } from './components/StaffList'
import { StaffDetailModal } from './components/StaffDetailModal'
import { Search } from 'lucide-react'
import { useTranslation } from '@/i18n'

export default function StaffDirectoryPage() {
  const { t } = useTranslation()
  const { token } = useAuth()
  const {
    staffList,
    isLoadingList,
    selectedStaff,
    isLoadingDetail,
    totalStaff,
    currentPage,
    perPage,
    searchQuery,
    setSearchQuery,
    loadStaff,
    selectStaff,
    setSelectedStaff,
  } = useStaff(token)

  const [localSearchQuery, setLocalSearchQuery] = useState('')

  useEffect(() => {
    loadStaff(1)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery])

  const handleSearch = () => {
    setSearchQuery(localSearchQuery)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  const totalPages = Math.ceil(totalStaff / perPage)

  return (
    <div className="min-h-screen bg-lsc-white dark:bg-lsc-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-serif text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
            Staff Directory
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            View and manage staff member information
          </p>
        </div>

        {/* Search */}
        <div className="mb-8">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
              <input
                type="text"
                placeholder={t('staffDirectory.searchByNameEmailOr')}
                aria-label={t('staffDirectory.searchByNameEmailOr2')}
                value={localSearchQuery}
                onChange={(e) => setLocalSearchQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-lsc-cream dark:border-lsc-brown/50 bg-lsc-white dark:bg-lsc-brown/20 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose"
              />
            </div>
            <button
              onClick={handleSearch}
              className="px-6 py-2 rounded-lg bg-lsc-rose text-white hover:bg-lsc-rose/90 transition-colors font-medium"
            >
              Search
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Staff List */}
          <div className="lg:col-span-1">
            <div className="bg-lsc-white dark:bg-lsc-brown/30 rounded-xl p-6 border border-lsc-cream dark:border-lsc-brown/50">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                  Staff Members
                </h2>
                <span className="text-xs px-2 py-1 bg-lsc-rose/20 dark:bg-lsc-rose/30 text-lsc-rose rounded">
                  {totalStaff}
                </span>
              </div>

              <StaffList
                staff={staffList}
                isLoading={isLoadingList}
                onSelectStaff={selectStaff}
                {...(selectedStaff?.id != null ? { selectedId: selectedStaff.id } : {})}
              />

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex gap-2 mt-6 justify-center">
                  <button
                    onClick={() => loadStaff(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1 || isLoadingList}
                    className="px-3 py-1 text-sm rounded bg-lsc-cream dark:bg-lsc-brown/50 text-lsc-dark dark:text-lsc-cream disabled:opacity-50 hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/60 transition-colors"
                  >
                    Prev
                  </button>
                  <span className="px-3 py-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    onClick={() => loadStaff(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages || isLoadingList}
                    className="px-3 py-1 text-sm rounded bg-lsc-cream dark:bg-lsc-brown/50 text-lsc-dark dark:text-lsc-cream disabled:opacity-50 hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/60 transition-colors"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Detail View */}
          <div className="lg:col-span-2">
            {selectedStaff ? (
              <div className="bg-lsc-white dark:bg-lsc-brown/30 rounded-xl p-6 border border-lsc-cream dark:border-lsc-brown/50 sticky top-8">
                <h2 className="font-serif text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">
                  {selectedStaff.first_name} {selectedStaff.last_name}
                </h2>

                {isLoadingDetail ? (
                  <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
                    Loading details...
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Basic Info */}
                    <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
                      <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">
                        Information
                      </h3>
                      <div className="space-y-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        <p>
                          <span className="font-medium">Role:</span> {selectedStaff.role}
                        </p>
                        <p>
                          <span className="font-medium">Email:</span>{' '}
                          <a
                            href={`mailto:${selectedStaff.email}`}
                            className="text-lsc-rose hover:underline"
                          >
                            {selectedStaff.email}
                          </a>
                        </p>
                        {selectedStaff.phone && (
                          <p>
                            <span className="font-medium">Phone:</span> {selectedStaff.phone}
                          </p>
                        )}
                        {selectedStaff.department && (
                          <p>
                            <span className="font-medium">Department:</span>{' '}
                            {selectedStaff.department}
                          </p>
                        )}
                        {selectedStaff.address && (
                          <p>
                            <span className="font-medium">Address:</span> {selectedStaff.address}
                          </p>
                        )}
                        <p>
                          <span className="font-medium">Status:</span>{' '}
                          <span
                            className={`inline-block px-2 py-1 rounded text-xs ${
                              selectedStaff.is_active
                                ? 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-700 dark:text-status-success-300'
                                : 'bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-700 dark:text-status-danger-300'
                            }`}
                          >
                            {selectedStaff.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Permissions */}
                    {selectedStaff.permissions && selectedStaff.permissions.length > 0 && (
                      <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
                        <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">
                          Permissions
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {selectedStaff.permissions.map((perm) => (
                            <span
                              key={perm}
                              className="inline-block px-3 py-1 bg-lsc-rose/20 dark:bg-lsc-rose/30 text-lsc-dark dark:text-lsc-cream text-xs rounded-full font-medium"
                            >
                              {perm}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-lsc-white dark:bg-lsc-brown/30 rounded-xl p-6 border border-lsc-cream dark:border-lsc-brown/50 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
                <p>{t('staffDirectory.selectAStaffMemberTo')}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal for full details */}
      <StaffDetailModal
        staff={selectedStaff}
        isLoading={isLoadingDetail}
        onClose={() => setSelectedStaff(null)}
      />
    </div>
  )
}
