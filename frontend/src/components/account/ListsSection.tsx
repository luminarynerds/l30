/**
 * Reading Lists Tab
 * Displays user's reading lists with deletion functionality
 */
import React from 'react'
import {
  RefreshCw,
  Loader2,
  List,
  Calendar,
  Book,
  Trash2,
} from 'lucide-react'
import { ReadingList } from '../../services/api'

interface ListsSectionProps {
  lists: ReadingList[]
  loading: boolean
  deletingId: number | null
  onRefresh: () => void
  onDelete: (listId: number) => void
}

/**
 * Formats date to localized string
 */
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export const ListsSection: React.FC<ListsSectionProps> = ({
  lists,
  loading,
  deletingId,
  onRefresh,
  onDelete,
}) => {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
          My Reading Lists
        </h2>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 hover:text-lsc-dark transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'motion-safe:animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
        </div>
      ) : lists.length === 0 ? (
        <div className="text-center py-12">
          <List className="w-12 h-12 text-sage/30 mx-auto mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No reading lists yet</p>
        </div>
      ) : (
        <div className="space-y-4">
          {lists.map((list) => (
            <div
              key={list.id}
              className="p-4 rounded-2xl border-2 border-sage/20 bg-cream dark:bg-earth-800"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream text-lg">
                    {list.name}
                  </h3>
                  {list.description && (
                    <p className="text-lsc-dark/70 text-sm mt-1">{list.description}</p>
                  )}
                  <div className="flex items-center gap-4 mt-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    <div className="flex items-center gap-1">
                      <Book className="w-4 h-4" />
                      <span>
                        {list.item_count} {list.item_count === 1 ? 'item' : 'items'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      <span>Created: {formatDate(list.created_at)}</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => onDelete(list.id)}
                  disabled={deletingId === list.id}
                  className="ml-4 px-4 py-2 bg-red-600 text-white rounded-2xl hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {deletingId === list.id ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
