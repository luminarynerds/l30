import { useState } from 'react'
import { BranchFinder } from '@/components/BranchFinder'
import { BranchDetailModal } from '@/components/BranchDetailModal'
import { Branch, BranchType } from '@/api/branch-api'

export function BranchesPage() {
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'bookmobile'>('all')
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)

  const handleSelectBranch = (branch: Branch) => {
    setSelectedBranch(branch)
    setIsDetailModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsDetailModalOpen(false)
    setSelectedBranch(null)
  }

  return (
    <div className="min-h-screen bg-earth-50 dark:bg-earth-900">
      {/* Header */}
      <div className="bg-white dark:bg-earth-800 border-b border-earth-200 dark:border-earth-700">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-bold text-earth-900 dark:text-earth-50">Find a Library</h1>
          <p className="mt-1 text-earth-600 dark:text-earth-400">
            Locate your nearest library branch, bookmobile, or kiosk
          </p>
        </div>
      </div>

      {/* Quick filters */}
      <div className="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex gap-2">
          <button
            onClick={() => setSelectedFilter('all')}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors min-h-[44px] ${
              selectedFilter === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-white dark:bg-earth-800 text-earth-700 dark:text-earth-200 border border-earth-300 dark:border-earth-600 hover:bg-earth-50 dark:hover:bg-earth-800'
            }`}
          >
            All Locations
          </button>
          <button
            onClick={() => setSelectedFilter('bookmobile')}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors min-h-[44px] ${
              selectedFilter === 'bookmobile'
                ? 'bg-purple-600 text-white'
                : 'bg-white dark:bg-earth-800 text-earth-700 dark:text-earth-200 border border-earth-300 dark:border-earth-600 hover:bg-earth-50 dark:hover:bg-earth-800'
            }`}
          >
            Bookmobiles Only
          </button>
        </div>
      </div>

      {/* Branch finder */}
      <div className="max-w-7xl mx-auto px-4 pb-8 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-4 sm:p-6">
          <BranchFinder
            branchTypes={selectedFilter === 'bookmobile' ? ['bookmobile'] : undefined}
            onSelectBranch={handleSelectBranch}
            showBookmobileFeatures={selectedFilter === 'bookmobile'}
          />
        </div>
      </div>

      {/* Bookmobile info section */}
      {selectedFilter === 'bookmobile' && (
        <div className="max-w-7xl mx-auto px-4 pb-8 sm:px-6 lg:px-8">
          <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-6">
            <h2 className="text-lg font-semibold text-purple-900 dark:text-purple-200 mb-2">About Our Bookmobiles</h2>
            <p className="text-purple-800 dark:text-purple-300 mb-4">
              Our bookmobiles bring library services directly to your neighborhood! Each bookmobile carries a
              rotating collection of books, audiobooks, DVDs, and more. You can also place holds and return
              items at any bookmobile stop.
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-earth-800 rounded-lg p-4">
                <h3 className="font-medium text-purple-900 dark:text-purple-200">Checkout & Returns</h3>
                <p className="text-sm text-earth-600 dark:text-earth-400 mt-1">
                  Borrow and return items at any bookmobile stop. Works even when offline!
                </p>
              </div>
              <div className="bg-white dark:bg-earth-800 rounded-lg p-4">
                <h3 className="font-medium text-purple-900 dark:text-purple-200">Library Cards</h3>
                <p className="text-sm text-earth-600 dark:text-earth-400 mt-1">
                  Sign up for a new library card or renew your existing card on the bookmobile.
                </p>
              </div>
              <div className="bg-white dark:bg-earth-800 rounded-lg p-4">
                <h3 className="font-medium text-purple-900 dark:text-purple-200">Special Programs</h3>
                <p className="text-sm text-earth-600 dark:text-earth-400 mt-1">
                  Bookmobiles host story times, summer reading programs, and community events.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Branch Detail Modal */}
      {selectedBranch && (
        <BranchDetailModal
          branch={selectedBranch}
          isOpen={isDetailModalOpen}
          onClose={handleCloseModal}
        />
      )}
    </div>
  )
}

export default BranchesPage
