import React from 'react'
import { X, CheckCircle } from 'lucide-react'
import type { VoteItem } from './VotingSection'

interface VotingDetailModalProps {
  vote: VoteItem
  onClose: () => void
  userRole: string
}

export default function VotingDetailModal({
  vote,
  onClose,
}: VotingDetailModalProps): React.ReactElement {
  const totalVotes = (vote.votes_for || 0) + (vote.votes_against || 0) + (vote.votes_abstain || 0)
  const forPercent = totalVotes > 0 ? ((vote.votes_for || 0) / totalVotes) * 100 : 0
  const againstPercent = totalVotes > 0 ? ((vote.votes_against || 0) / totalVotes) * 100 : 0
  const abstainPercent = totalVotes > 0 ? ((vote.votes_abstain || 0) / totalVotes) * 100 : 0

  const passed = (vote.votes_for || 0) > (vote.votes_against || 0)

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-earth-800 border-b border-earth-200 dark:border-earth-700 p-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
            Vote Details
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-brand-dark dark:text-brand-cream" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Title and Status */}
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h3 className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                {vote.title}
              </h3>
              <span
                className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                  vote.status
                )}`}
              >
                {vote.status}
              </span>
            </div>
            {vote.description && (
              <p className="text-brand-dark/70 dark:text-brand-cream/70">{vote.description}</p>
            )}
          </div>

          {/* Result Status */}
          {vote.status === 'CLOSED' && (
            <div
              className={`p-4 rounded-lg ${
                passed
                  ? 'bg-green-100 dark:bg-green-900/30'
                  : 'bg-red-100 dark:bg-red-900/30'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle
                  className={`w-5 h-5 ${
                    passed
                      ? 'text-green-700 dark:text-green-300'
                      : 'text-red-700 dark:text-red-300'
                  }`}
                />
                <span
                  className={`font-semibold ${
                    passed
                      ? 'text-green-800 dark:text-green-200'
                      : 'text-red-800 dark:text-red-200'
                  }`}
                >
                  {passed ? 'Motion Passed' : 'Motion Failed'}
                </span>
              </div>
              <p
                className={`text-sm ${
                  passed
                    ? 'text-green-700 dark:text-green-300'
                    : 'text-red-700 dark:text-red-300'
                }`}
              >
                {vote.votes_for} votes for, {vote.votes_against} votes against,{' '}
                {vote.votes_abstain} abstentions
              </p>
            </div>
          )}

          {/* Vote Results */}
          <div className="space-y-4">
            <h4 className="font-semibold text-brand-dark dark:text-brand-cream">Vote Results</h4>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-green-700 dark:text-green-300">
                  For ({vote.votes_for || 0})
                </span>
                <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                  {forPercent.toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-earth-200 dark:bg-earth-700 rounded-full h-3">
                <div
                  className="bg-green-600 h-3 rounded-full transition-all"
                  style={{ width: `${forPercent}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-red-700 dark:text-red-300">
                  Against ({vote.votes_against || 0})
                </span>
                <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                  {againstPercent.toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-earth-200 dark:bg-earth-700 rounded-full h-3">
                <div
                  className="bg-red-600 h-3 rounded-full transition-all"
                  style={{ width: `${againstPercent}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-amber-700 dark:text-amber-300">
                  Abstain ({vote.votes_abstain || 0})
                </span>
                <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                  {abstainPercent.toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-earth-200 dark:bg-earth-700 rounded-full h-3">
                <div
                  className="bg-amber-600 h-3 rounded-full transition-all"
                  style={{ width: `${abstainPercent}%` }}
                />
              </div>
            </div>

            <div className="pt-2 border-t border-earth-200 dark:border-earth-700">
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                Total Votes: <span className="font-semibold">{totalVotes}</span>
              </p>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-earth-200 dark:border-earth-700">
            <div>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                Created
              </p>
              <p className="font-medium text-brand-dark dark:text-brand-cream">
                {new Date(vote.created_date).toLocaleDateString()}
              </p>
            </div>
            {vote.due_date && (
              <div>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  Due Date
                </p>
                <p className="font-medium text-brand-dark dark:text-brand-cream">
                  {new Date(vote.due_date).toLocaleDateString()}
                </p>
              </div>
            )}
          </div>

          {/* Close Button */}
          <div className="pt-4 border-t border-earth-200 dark:border-earth-700">
            <button
              onClick={onClose}
              className="w-full px-4 py-2 rounded-lg border border-earth-200 dark:border-earth-700 text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-earth-700 transition-colors font-medium"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function getStatusColor(status: string) {
  switch (status) {
    case 'OPEN':
      return 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-brand-accent-light'
    case 'CLOSED':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
    case 'PENDING':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
    default:
      return 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300'
  }
}
