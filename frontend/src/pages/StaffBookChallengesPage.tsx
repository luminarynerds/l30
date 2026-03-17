import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Plus, Search, Filter, ChevronLeft, ChevronRight, Loader2,
  Eye, Edit, MessageSquare, BarChart3, BookOpen, AlertTriangle
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'
import {
  getChallenges,
  getChallenge,
  createChallenge,
  updateChallenge,
  addChallengeNote,
  getChallengeStats,
  CHALLENGE_STATUS_LABELS,
  CHALLENGE_OUTCOME_LABELS,
  CHALLENGE_REASON_LABELS,
  type BookChallenge,
  type BookChallengeDetail,
  type BookChallengeCreate,
  type BookChallengeUpdate,
  type ChallengeStatus,
  type ChallengeOutcome,
  type ChallengeReason,
} from '../api/api'
import { useTranslation } from '@/i18n'

const STATUS_OPTIONS: ChallengeStatus[] = [
  'RECEIVED', 'UNDER_REVIEW', 'COMMITTEE_REVIEW', 'BOARD_REVIEW',
  'RESOLVED_RETAINED', 'RESOLVED_RESTRICTED', 'RESOLVED_REMOVED', 'WITHDRAWN'
]

const OUTCOME_OPTIONS: ChallengeOutcome[] = [
  'PENDING', 'RETAINED', 'RETAINED_WITH_CHANGES', 'RESTRICTED', 'REMOVED', 'WITHDRAWN'
]

const REASON_OPTIONS: ChallengeReason[] = [
  'SEXUAL_CONTENT', 'LGBTQ_CONTENT', 'VIOLENCE', 'LANGUAGE',
  'RELIGIOUS_VIEWPOINT', 'POLITICAL_VIEWPOINT', 'AGE_INAPPROPRIATE',
  'RACISM', 'DRUGS_ALCOHOL', 'ANTI_FAMILY', 'OCCULT_SUPERNATURAL', 'OTHER'
]

export default function StaffBookChallengesPage() {
  const { t } = useTranslation()
  const { accessToken } = useAuth()
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<ChallengeStatus | ''>('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedChallenge, setSelectedChallenge] = useState<BookChallengeDetail | null>(null)
  const [newNote, setNewNote] = useState('')

  const perPage = 20

  // Fetch challenges
  const { data: challengesData, isLoading } = useQuery({
    queryKey: ['staffChallenges', page, statusFilter],
    queryFn: () => getChallenges(accessToken!, { page, perPage, status: statusFilter || undefined }),
    enabled: !!accessToken,
  })

  // Fetch stats
  const { data: stats } = useQuery({
    queryKey: ['staffChallengeStats'],
    queryFn: () => getChallengeStats(accessToken!),
    enabled: !!accessToken,
  })

  // Create challenge mutation
  const createMutation = useMutation({
    mutationFn: (data: BookChallengeCreate) => createChallenge(accessToken!, data),
    onSuccess: () => {
      toast.success('Challenge created')
      queryClient.invalidateQueries({ queryKey: ['staffChallenges'] })
      queryClient.invalidateQueries({ queryKey: ['staffChallengeStats'] })
      setShowCreateModal(false)
    },
    onError: () => toast.error(t('staffBookChallenges.failedToCreateChallenge')),
  })

  // Update challenge mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: BookChallengeUpdate }) =>
      updateChallenge(accessToken!, id, data),
    onSuccess: () => {
      toast.success('Challenge updated')
      queryClient.invalidateQueries({ queryKey: ['staffChallenges'] })
      queryClient.invalidateQueries({ queryKey: ['staffChallengeStats'] })
      if (selectedChallenge) {
        loadChallengeDetail(selectedChallenge.id)
      }
    },
    onError: () => toast.error(t('staffBookChallenges.failedToUpdateChallenge')),
  })

  // Add note mutation
  const addNoteMutation = useMutation({
    mutationFn: ({ challengeId, note }: { challengeId: number; note: string }) =>
      addChallengeNote(accessToken!, challengeId, note, true),
    onSuccess: () => {
      toast.success('Note added')
      setNewNote('')
      if (selectedChallenge) {
        loadChallengeDetail(selectedChallenge.id)
      }
    },
    onError: () => toast.error(t('staffBookChallenges.failedToAddNote')),
  })

  const loadChallengeDetail = useCallback(async (id: number) => {
    try {
      const detail = await getChallenge(accessToken!, id)
      setSelectedChallenge(detail)
      setShowDetailModal(true)
    } catch {
      toast.error(t('staffBookChallenges.failedToLoadChallengeDetails'))
    }
  }, [accessToken])

  const getStatusColor = (status: ChallengeStatus) => {
    if (status.startsWith('RESOLVED')) return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
    if (status === 'WITHDRAWN') return 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300'
    if (status === 'BOARD_REVIEW') return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
    if (status === 'COMMITTEE_REVIEW') return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
    return 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-brand-accent-light'
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream flex items-center gap-3">
            <AlertTriangle className="w-8 h-8 text-brand-accent" />
            Book Challenge Tracking
          </h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-1">
            Manage and track formal challenges to library materials
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 transition-colors"
        >
          <Plus className="w-5 h-5" />
          New Challenge
        </button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-brand-white dark:bg-earth-800 rounded-lg p-4 border border-brand-border dark:border-earth-700">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 className="w-5 h-5 text-brand-accent" />
              <span className="text-sm text-brand-dark/70 dark:text-brand-cream/80">Total</span>
            </div>
            <div className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
              {stats.total_challenges}
            </div>
          </div>
          <div className="bg-brand-white dark:bg-earth-800 rounded-lg p-4 border border-brand-border dark:border-earth-700">
            <div className="flex items-center gap-2 mb-2">
              <Loader2 className="w-5 h-5 text-earth-500" />
              <span className="text-sm text-brand-dark/70 dark:text-brand-cream/80">Pending</span>
            </div>
            <div className="text-2xl font-bold text-brand-accent dark:text-brand-accent-light">
              {stats.pending_challenges}
            </div>
          </div>
          <div className="bg-brand-white dark:bg-earth-800 rounded-lg p-4 border border-brand-border dark:border-earth-700">
            <div className="flex items-center gap-2 mb-2">
              <BookOpen className="w-5 h-5 text-green-500" />
              <span className="text-sm text-brand-dark/70 dark:text-brand-cream/80">Retained</span>
            </div>
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {(stats.outcomes?.RETAINED || 0) + (stats.outcomes?.RETAINED_WITH_CHANGES || 0)}
            </div>
          </div>
          <div className="bg-brand-white dark:bg-earth-800 rounded-lg p-4 border border-brand-border dark:border-earth-700">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              <span className="text-sm text-brand-dark/70 dark:text-brand-cream/80">This Year</span>
            </div>
            <div className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
              {stats.resolved_this_year}
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-brand-white dark:bg-earth-800 rounded-lg p-4 border border-brand-border dark:border-earth-700 mb-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-brand-dark/50 dark:text-brand-cream/70" />
            <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">Filter:</span>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as ChallengeStatus | '')
              setPage(1)
            }}
            aria-label={t('staffBookChallenges.filterByChallengeStatus')}
            className="px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{CHALLENGE_STATUS_LABELS[status]}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Challenges Table */}
      <div className="bg-brand-white dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
          </div>
        ) : challengesData && challengesData.items.length > 0 ? (
          <>
            <table className="w-full">
              <thead className="bg-brand-cream dark:bg-earth-700">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-brand-dark dark:text-brand-cream">Title</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-brand-dark dark:text-brand-cream">Author</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-brand-dark dark:text-brand-cream">Reason</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-brand-dark dark:text-brand-cream">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-brand-dark dark:text-brand-cream">Date</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-brand-dark dark:text-brand-cream">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                {challengesData.items.map((challenge: BookChallenge) => (
                  <tr key={challenge.id} className="hover:bg-brand-cream/50 dark:hover:bg-earth-700/50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-brand-dark dark:text-brand-cream">
                        {challenge.title}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                      {challenge.author || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs px-2 py-1 bg-brand-cream dark:bg-earth-700 rounded">
                        {CHALLENGE_REASON_LABELS[challenge.primary_reason as ChallengeReason] || challenge.primary_reason}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${getStatusColor(challenge.status)}`}>
                        {CHALLENGE_STATUS_LABELS[challenge.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                      {new Date(challenge.date_received).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => loadChallengeDetail(challenge.id)}
                        className="p-2 text-brand-accent hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg transition-colors"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            <div className="flex items-center justify-between px-4 py-3 border-t border-brand-border dark:border-earth-700">
              <div className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                Showing {((page - 1) * perPage) + 1} - {Math.min(page * perPage, challengesData.total)} of {challengesData.total}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 rounded-lg hover:bg-brand-cream dark:hover:bg-earth-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="text-sm text-brand-dark dark:text-brand-cream">
                  Page {page} of {challengesData.pages}
                </span>
                <button
                  onClick={() => setPage(p => Math.min(challengesData.pages, p + 1))}
                  disabled={page >= challengesData.pages}
                  className="p-2 rounded-lg hover:bg-brand-cream dark:hover:bg-earth-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="p-12 text-center">
            <AlertTriangle className="w-12 h-12 text-brand-accent/50 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-brand-dark dark:text-brand-cream mb-2">
              No Challenges Found
            </h3>
            <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
              {statusFilter ? 'No challenges match this filter.' : 'No challenges have been recorded yet.'}
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90"
            >
              <Plus className="w-5 h-5" />
              Record First Challenge
            </button>
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <CreateChallengeModal
          onClose={() => setShowCreateModal(false)}
          onCreate={(data) => createMutation.mutate(data)}
          isLoading={createMutation.isPending}
        />
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedChallenge && (
        <ChallengeDetailModal
          challenge={selectedChallenge}
          onClose={() => {
            setShowDetailModal(false)
            setSelectedChallenge(null)
          }}
          onUpdate={(data) => updateMutation.mutate({ id: selectedChallenge.id, data })}
          onAddNote={(note) => addNoteMutation.mutate({ challengeId: selectedChallenge.id, note })}
          newNote={newNote}
          setNewNote={setNewNote}
          isUpdating={updateMutation.isPending}
          isAddingNote={addNoteMutation.isPending}
        />
      )}
    </div>
  )
}

// Create Challenge Modal
function CreateChallengeModal({
  onClose,
  onCreate,
  isLoading,
}: {
  onClose: () => void
  onCreate: (data: BookChallengeCreate) => void
  isLoading: boolean
}) {
  const [formData, setFormData] = useState<BookChallengeCreate>({
    title: '',
    author: '',
    isbn: '',
    primary_reason: 'OTHER',
    challenger_complaint: '',
    challenger_name: '',
    challenger_is_patron: true,
    challenger_contact: '',
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onCreate(formData)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-brand-border dark:border-earth-700">
          <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream">
            Record New Challenge
          </h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                Book Title *
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                Author
              </label>
              <input
                type="text"
                value={formData.author || ''}
                onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Primary Reason for Challenge *
            </label>
            <select
              required
              value={formData.primary_reason}
              onChange={(e) => setFormData({ ...formData, primary_reason: e.target.value as ChallengeReason })}
              className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
            >
              {REASON_OPTIONS.map(reason => (
                <option key={reason} value={reason}>{CHALLENGE_REASON_LABELS[reason]}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Challenger's Complaint
            </label>
            <textarea
              rows={3}
              value={formData.challenger_complaint || ''}
              onChange={(e) => setFormData({ ...formData, challenger_complaint: e.target.value })}
              className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
              placeholder={t('staffBookChallenges.summaryOfTheChallengerS')}
            />
          </div>

          <div className="border-t border-brand-border dark:border-earth-700 pt-4">
            <h3 className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-3">
              Challenger Information (Optional)
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={formData.challenger_name || ''}
                  onChange={(e) => setFormData({ ...formData, challenger_name: e.target.value })}
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
                />
              </div>
              <div>
                <label className="block text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-1">
                  Contact
                </label>
                <input
                  type="text"
                  value={formData.challenger_contact || ''}
                  onChange={(e) => setFormData({ ...formData, challenger_contact: e.target.value })}
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
                  placeholder="Email or phone"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 mt-3">
              <input
                type="checkbox"
                checked={formData.challenger_is_patron}
                onChange={(e) => setFormData({ ...formData, challenger_is_patron: e.target.checked })}
                className="rounded"
              />
              <span className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                Challenger is a library patron
              </span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-brand-border dark:border-earth-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 disabled:opacity-50 flex items-center gap-2"
            >
              {isLoading && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
              Create Challenge
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Challenge Detail Modal
function ChallengeDetailModal({
  challenge,
  onClose,
  onUpdate,
  onAddNote,
  newNote,
  setNewNote,
  isUpdating,
  isAddingNote,
}: {
  challenge: BookChallengeDetail
  onClose: () => void
  onUpdate: (data: BookChallengeUpdate) => void
  onAddNote: (note: string) => void
  newNote: string
  setNewNote: (note: string) => void
  isUpdating: boolean
  isAddingNote: boolean
}) {
  const [editMode, setEditMode] = useState(false)
  const [editData, setEditData] = useState<BookChallengeUpdate>({
    status: challenge.status,
    outcome: challenge.outcome,
    resolution_summary: challenge.resolution_summary,
    is_public: challenge.is_public,
    public_title: challenge.public_title,
    public_summary: challenge.public_summary,
    lessons_learned: challenge.lessons_learned,
  })

  const handleSave = () => {
    onUpdate(editData)
    setEditMode(false)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream">
              {challenge.title}
            </h2>
            {challenge.author && (
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">by {challenge.author}</p>
            )}
          </div>
          <button
            onClick={() => setEditMode(!editMode)}
            className="p-2 text-brand-accent hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg"
          >
            <Edit className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Status & Outcome */}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                Status
              </label>
              {editMode ? (
                <select
                  value={editData.status || challenge.status}
                  onChange={(e) => setEditData({ ...editData, status: e.target.value as ChallengeStatus })}
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
                >
                  {STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{CHALLENGE_STATUS_LABELS[status]}</option>
                  ))}
                </select>
              ) : (
                <span className="text-brand-dark dark:text-brand-cream">
                  {CHALLENGE_STATUS_LABELS[challenge.status]}
                </span>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                Outcome
              </label>
              {editMode ? (
                <select
                  value={editData.outcome || challenge.outcome}
                  onChange={(e) => setEditData({ ...editData, outcome: e.target.value as ChallengeOutcome })}
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
                >
                  {OUTCOME_OPTIONS.map(outcome => (
                    <option key={outcome} value={outcome}>{CHALLENGE_OUTCOME_LABELS[outcome]}</option>
                  ))}
                </select>
              ) : (
                <span className="text-brand-dark dark:text-brand-cream">
                  {CHALLENGE_OUTCOME_LABELS[challenge.outcome]}
                </span>
              )}
            </div>
          </div>

          {/* Challenge Details */}
          <div>
            <h3 className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
              Challenge Details
            </h3>
            <div className="bg-brand-cream dark:bg-earth-700 rounded-lg p-4 space-y-2 text-sm">
              <div><strong>Reason:</strong> {CHALLENGE_REASON_LABELS[challenge.primary_reason as ChallengeReason]}</div>
              <div><strong>Date Received:</strong> {new Date(challenge.date_received).toLocaleDateString()}</div>
              {challenge.date_resolved && (
                <div><strong>Date Resolved:</strong> {new Date(challenge.date_resolved).toLocaleDateString()}</div>
              )}
              {challenge.challenger_complaint && (
                <div><strong>Complaint:</strong> {challenge.challenger_complaint}</div>
              )}
            </div>
          </div>

          {/* Resolution Summary */}
          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Resolution Summary
            </label>
            {editMode ? (
              <textarea
                rows={3}
                value={editData.resolution_summary || ''}
                onChange={(e) => setEditData({ ...editData, resolution_summary: e.target.value })}
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
              />
            ) : (
              <p className="text-brand-dark/80 dark:text-brand-cream/90">
                {challenge.resolution_summary || 'No resolution summary yet.'}
              </p>
            )}
          </div>

          {/* Public Story Settings */}
          {editMode && (
            <div className="border-t border-brand-border dark:border-earth-700 pt-4">
              <h3 className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-3">
                Public Story (for Banned Books page)
              </h3>
              <label className="flex items-center gap-2 mb-3">
                <input
                  type="checkbox"
                  checked={editData.is_public}
                  onChange={(e) => setEditData({ ...editData, is_public: e.target.checked })}
                  className="rounded"
                />
                <span className="text-sm text-brand-dark dark:text-brand-cream">
                  Make this challenge story public
                </span>
              </label>
              {editData.is_public && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-1">
                      Public Title (optional, defaults to book title)
                    </label>
                    <input
                      type="text"
                      value={editData.public_title || ''}
                      onChange={(e) => setEditData({ ...editData, public_title: e.target.value })}
                      className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-1">
                      Public Summary
                    </label>
                    <textarea
                      rows={2}
                      value={editData.public_summary || ''}
                      onChange={(e) => setEditData({ ...editData, public_summary: e.target.value })}
                      className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-1">
                      Lessons Learned
                    </label>
                    <textarea
                      rows={2}
                      value={editData.lessons_learned || ''}
                      onChange={(e) => setEditData({ ...editData, lessons_learned: e.target.value })}
                      className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Notes Section */}
          <div className="border-t border-brand-border dark:border-earth-700 pt-4">
            <h3 className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-3 flex items-center gap-2">
              <MessageSquare className="w-4 h-4" />
              Notes & Timeline
            </h3>
            <div className="space-y-3 mb-4">
              {challenge.notes && challenge.notes.length > 0 ? (
                challenge.notes.map((note) => (
                  <div key={note.id} className="bg-brand-cream dark:bg-earth-700 rounded-lg p-3">
                    <p className="text-sm text-brand-dark dark:text-brand-cream">{note.note}</p>
                    <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 mt-1">
                      {new Date(note.created_at).toLocaleString()}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">No notes yet.</p>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Add a note..."
                className="flex-1 px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
              />
              <button
                onClick={() => newNote && onAddNote(newNote)}
                disabled={!newNote || isAddingNote}
                className="px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 disabled:opacity-50"
              >
                {isAddingNote ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : 'Add'}
              </button>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-brand-border dark:border-earth-700 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg"
          >
            Close
          </button>
          {editMode && (
            <button
              onClick={handleSave}
              disabled={isUpdating}
              className="px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 disabled:opacity-50 flex items-center gap-2"
            >
              {isUpdating && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
              Save Changes
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
