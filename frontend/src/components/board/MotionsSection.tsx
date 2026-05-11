/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState, useEffect, useCallback } from 'react'
import { API_BASE } from '@/api/types';
import {
  Plus,
  Edit2,
  Gavel,
  AlertCircle,
  Loader2,
  CheckCircle,
  XCircle,
  Clock,
  Hand,
  FileText,
  ChevronDown,
} from 'lucide-react'
import toast from 'react-hot-toast'
import ConfirmDialog from '../ConfirmDialog'
import MotionForm from './MotionForm'
import type { MotionFormData } from './MotionForm'
import api from '../../api/api'
import { useTranslation } from '@/i18n'

export interface BoardMotion {
  id: number
  motion_number: string
  title: string
  description?: string
  motion_text: string
  motion_type: 'main' | 'amendment' | 'subsidiary' | 'privileged' | 'incidental'
  status: 'draft' | 'pending' | 'seconded' | 'under_discussion' | 'called_to_vote' | 'passed' | 'failed' | 'tabled' | 'withdrawn' | 'referred'
  meeting_id?: number
  meeting_title?: string
  introduced_by_id?: number
  introduced_by_name?: string
  seconded_by_id?: number
  seconded_by_name?: string
  introduced_date: string
  vote_date?: string
  votes_for?: number
  votes_against?: number
  votes_abstain?: number
  requires_supermajority: boolean
  parent_motion_id?: number
}

export interface BoardResolution {
  id: number
  resolution_number: string
  title: string
  preamble?: string
  resolution_text: string
  status: 'draft' | 'adopted' | 'superseded' | 'rescinded'
  adopted_date?: string
  effective_date?: string
  motion_id?: number
  superseded_by_id?: number
}

interface MotionsSectionProps {
  token: string | null
  userRole: string
}

const statusLabels: Record<string, string> = {
  pending: 'Pending',
  seconded: 'Seconded',
  under_discussion: 'Under Discussion',
  called_to_vote: 'Called to Vote',
  passed: 'Passed',
  failed: 'Failed',
  tabled: 'Tabled',
  withdrawn: 'Withdrawn',
  referred: 'Referred',
  draft: 'Draft',
}

type TabType = 'motions' | 'resolutions'

export default function MotionsSection({
  token,
  userRole,
}: MotionsSectionProps): React.ReactElement {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<TabType>('motions')
  const [motions, setMotions] = useState<BoardMotion[]>([])
  const [resolutions, setResolutions] = useState<BoardResolution[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingMotion, setEditingMotion] = useState<BoardMotion | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [filterStatus, setFilterStatus] = useState<string>('ALL')
  const [actionConfirm, setActionConfirm] = useState<{
    type: 'second' | 'withdraw' | 'table'
    motion: BoardMotion
  } | null>(null)

  const isAdmin = ['admin', 'super_admin'].includes(userRole)
  const isBoardMember = ['admin', 'super_admin', 'board_member'].includes(userRole)

  const fetchMotions = useCallback(async () => {
    if (!token) return

    try {
      setLoading(true)
      setError(null)
      const [motionsData, resolutionsData] = await Promise.all([
        api.get(`${API_BASE}/board/motions?include_all=true`),
        api.get(`${API_BASE}/board/resolutions`),
      ])

      if (motionsData && typeof motionsData === 'object') {
        const motionsList = Array.isArray(motionsData) ? motionsData : (motionsData.motions || [])
        motionsList.sort((a: BoardMotion, b: BoardMotion) =>
          new Date(b.introduced_date).getTime() - new Date(a.introduced_date).getTime()
        )
        setMotions(motionsList)
      }

      if (resolutionsData && typeof resolutionsData === 'object') {
        const resolutionsList = Array.isArray(resolutionsData) ? resolutionsData : (resolutionsData.resolutions || [])
        setResolutions(resolutionsList)
      }
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Unable to load motions. Please try again.'
      setError(message)
      toast.error(message)
      setMotions([])
      setResolutions([])
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    fetchMotions()
  }, [fetchMotions])

  const handleAddMotion = async (formData: MotionFormData) => {
    if (!token) return

    try {
      setSubmitting(true)
      await api.post(`${API_BASE}/board/motions`, formData)
      toast.success(t('toast.motionSubmitted'))
      setShowForm(false)
      await fetchMotions()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Unable to submit motion. Please try again.'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdateMotion = async (formData: MotionFormData) => {
    if (!token || !editingMotion) return

    try {
      setSubmitting(true)
      await api.put(`${API_BASE}/board/motions/${editingMotion.id}`, formData)
      toast.success(t('toast.motionUpdated'))
      setEditingMotion(null)
      await fetchMotions()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Unable to update motion. Please try again.'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleSecondMotion = async () => {
    if (!token || !actionConfirm || actionConfirm.type !== 'second') return

    try {
      setSubmitting(true)
      await api.post(`${API_BASE}/board/motions/${actionConfirm.motion.id}/second`)
      toast.success(t('toast.motionSeconded'))
      setActionConfirm(null)
      await fetchMotions()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Unable to second motion. Please try again.'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleWithdrawMotion = async () => {
    if (!token || !actionConfirm || actionConfirm.type !== 'withdraw') return

    try {
      setSubmitting(true)
      await api.post(`${API_BASE}/board/motions/${actionConfirm.motion.id}/withdraw`)
      toast.success(t('toast.motionWithdrawn'))
      setActionConfirm(null)
      await fetchMotions()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Unable to withdraw motion. Please try again.'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleTableMotion = async () => {
    if (!token || !actionConfirm || actionConfirm.type !== 'table') return

    try {
      setSubmitting(true)
      await api.post(`${API_BASE}/board/motions/${actionConfirm.motion.id}/table`)
      toast.success(t('toast.motionTabled'))
      setActionConfirm(null)
      await fetchMotions()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Unable to table motion. Please try again.'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const getStatusColor = (status: BoardMotion['status']) => {
    switch (status) {
      case 'passed':
        return 'bg-status-success-100 text-status-success-800 dark:bg-status-success-900/30 dark:text-status-success-300'
      case 'failed':
        return 'bg-status-danger-100 text-status-danger-800 dark:bg-status-danger-900/30 dark:text-status-danger-300'
      case 'under_discussion':
      case 'called_to_vote':
        return 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-lsc-rose-light'
      case 'pending':
      case 'seconded':
        return 'bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/30 dark:text-status-warning-300'
      case 'tabled':
      case 'referred':
        return 'bg-category-100 text-category-800 dark:bg-category-900/30 dark:text-category-300'
      case 'withdrawn':
      case 'draft':
        return 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300'
      default:
        return 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300'
    }
  }

  const getResolutionStatusColor = (status: BoardResolution['status']) => {
    switch (status) {
      case 'adopted':
        return 'bg-status-success-100 text-status-success-800 dark:bg-status-success-900/30 dark:text-status-success-300'
      case 'superseded':
        return 'bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/30 dark:text-status-warning-300'
      case 'rescinded':
        return 'bg-status-danger-100 text-status-danger-800 dark:bg-status-danger-900/30 dark:text-status-danger-300'
      default:
        return 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300'
    }
  }

  const getStatusIcon = (status: BoardMotion['status']) => {
    switch (status) {
      case 'passed':
        return <CheckCircle className="w-4 h-4" />
      case 'failed':
        return <XCircle className="w-4 h-4" />
      case 'under_discussion':
      case 'called_to_vote':
        return <Gavel className="w-4 h-4" />
      case 'pending':
        return <Clock className="w-4 h-4" />
      case 'seconded':
        return <Hand className="w-4 h-4" />
      default:
        return null
    }
  }

  const motionStatuses = ['ALL', 'pending', 'seconded', 'under_discussion', 'called_to_vote', 'passed', 'failed', 'tabled', 'withdrawn']
  const filteredMotions = filterStatus === 'ALL' ? motions : motions.filter((m) => m.status === filterStatus)

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-lsc-rose motion-safe:animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-1">
            Motions & Resolutions
          </h2>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            {motions.length} motions, {resolutions.filter((r) => r.status === 'adopted').length} adopted resolutions
          </p>
        </div>

        {isBoardMember && (
          <button
            onClick={() => {
              setEditingMotion(null)
              setShowForm(true)
            }}
            className="flex items-center gap-2 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-lg font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Submit Motion
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-lsc-border dark:border-earth-700">
        <button
          onClick={() => setActiveTab('motions')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${
            activeTab === 'motions'
              ? 'border-lsc-rose text-lsc-rose'
              : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
          }`}
        >
          <div className="flex items-center gap-2">
            <Gavel className="w-4 h-4" />
            Motions ({motions.length})
          </div>
        </button>
        <button
          onClick={() => setActiveTab('resolutions')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${
            activeTab === 'resolutions'
              ? 'border-lsc-rose text-lsc-rose'
              : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
          }`}
        >
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Resolutions ({resolutions.length})
          </div>
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-900/50 rounded-lg flex gap-3">
          <AlertCircle className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-status-danger-800 dark:text-status-danger-300">{error}</p>
        </div>
      )}

      {/* Motions Tab */}
      {activeTab === 'motions' && (
        <>
          {/* Status Filter */}
          <div className="flex flex-wrap gap-2">
            {motionStatuses.map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                  filterStatus === status
                    ? 'bg-lsc-rose text-white'
                    : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-earth-600'
                }`}
              >
                {status === 'ALL' ? 'All' : status.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
              </button>
            ))}
          </div>

          {/* Motions List */}
          <div className="space-y-4">
            {filteredMotions.length === 0 ? (
              <div className="p-8 text-center bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700">
                <Gavel className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-3" />
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                  {filterStatus !== 'ALL' ? `No ${filterStatus.replace('_', ' ')} motions` : 'No motions on record'}
                </p>
              </div>
            ) : (
              filteredMotions.map((motion) => (
                <div
                  key={motion.id}
                  className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <span className="text-sm font-mono text-lsc-dark/70 dark:text-lsc-cream/70">
                          {motion.motion_number}
                        </span>
                        <h3 className="font-serif text-lg font-bold text-lsc-dark dark:text-lsc-cream">
                          {motion.title}
                        </h3>
                        <span className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(motion.status)}`}>
                          {getStatusIcon(motion.status)}
                          {statusLabels[motion.status] || motion.status?.replace('_', ' ') || 'Unknown'}
                        </span>
                      </div>

                      <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-3 line-clamp-2" title={motion.motion_text}>
                        {motion.motion_text}
                      </p>

                      <div className="flex flex-wrap gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {motion.introduced_by_name && (
                          <div>Introduced by: <span className="font-medium">{motion.introduced_by_name}</span></div>
                        )}
                        {motion.seconded_by_name && (
                          <div>Seconded by: <span className="font-medium">{motion.seconded_by_name}</span></div>
                        )}
                        <div>{new Date(motion.introduced_date).toLocaleDateString()}</div>
                        {motion.votes_for !== undefined && motion.votes_for !== null && (
                          <div className="flex items-center gap-2">
                            <span className="text-status-success-600 dark:text-status-success-400">Yes: {motion.votes_for}</span>
                            <span className="text-status-danger-600 dark:text-status-danger-400">No: {motion.votes_against || 0}</span>
                            {motion.votes_abstain !== undefined && motion.votes_abstain > 0 && (
                              <span className="text-lsc-dark/70 dark:text-lsc-cream/70">Abstain: {motion.votes_abstain}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Action Buttons based on status */}
                      {isBoardMember && motion.status === 'pending' && (
                        <button
                          onClick={() => setActionConfirm({ type: 'second', motion })}
                          className="flex items-center gap-1 px-3 py-1 text-sm bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-800 dark:text-status-warning-300 hover:bg-status-warning-200 dark:hover:bg-status-warning-900/50 rounded-lg transition-colors"
                        >
                          <Hand className="w-4 h-4" />
                          Second
                        </button>
                      )}

                      {isAdmin && ['pending', 'seconded', 'under_discussion'].includes(motion.status) && (
                        <div className="relative group">
                          <button
                            className="flex items-center gap-1 px-3 py-1 text-sm bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-earth-600 rounded-lg transition-colors"
                          >
                            Actions
                            <ChevronDown className="w-4 h-4" />
                          </button>
                          <div className="absolute right-0 mt-1 w-40 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all z-10">
                            <button
                              onClick={() => setActionConfirm({ type: 'table', motion })}
                              className="w-full text-left px-4 py-2 text-sm hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-t-lg"
                            >
                              Table Motion
                            </button>
                            <button
                              onClick={() => setActionConfirm({ type: 'withdraw', motion })}
                              className="w-full text-left px-4 py-2 text-sm hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-b-lg text-status-danger-600 dark:text-status-danger-400"
                            >
                              Withdraw
                            </button>
                          </div>
                        </div>
                      )}

                      {isAdmin && motion.status === 'draft' && (
                        <button
                          onClick={() => setEditingMotion(motion)}
                          className="p-2 hover:bg-earth-100 dark:bg-earth-800/30 dark:hover:bg-earth-800/30 rounded-lg transition-colors"
                          aria-label={`Edit motion ${motion.title}`}
                        >
                          <Edit2 className="w-4 h-4 text-lsc-rose dark:text-lsc-rose-light" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* Resolutions Tab */}
      {activeTab === 'resolutions' && (
        <div className="space-y-4">
          {resolutions.length === 0 ? (
            <div className="p-8 text-center bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700">
              <FileText className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-3" />
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('components.board.motionsSection.noResolutionsOnRecord')}</p>
            </div>
          ) : (
            resolutions.map((resolution) => (
              <div
                key={resolution.id}
                className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <span className="text-sm font-mono text-lsc-dark/70 dark:text-lsc-cream/70">
                        {resolution.resolution_number}
                      </span>
                      <h3 className="font-serif text-lg font-bold text-lsc-dark dark:text-lsc-cream">
                        {resolution.title}
                      </h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getResolutionStatusColor(resolution.status)}`}>
                        {resolution.status}
                      </span>
                    </div>

                    {resolution.preamble && (
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm italic mb-2">
                        {resolution.preamble}
                      </p>
                    )}

                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-3 line-clamp-2" title={resolution.resolution_text}>
                      {resolution.resolution_text}
                    </p>

                    <div className="flex flex-wrap gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {resolution.adopted_date && (
                        <div>Adopted: {new Date(resolution.adopted_date).toLocaleDateString()}</div>
                      )}
                      {resolution.effective_date && (
                        <div>Effective: {new Date(resolution.effective_date).toLocaleDateString()}</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Motion Form */}
      {(showForm || editingMotion) && isBoardMember && (
        <MotionForm
          motion={editingMotion}
          onSubmit={editingMotion ? handleUpdateMotion : handleAddMotion}
          onCancel={() => {
            setShowForm(false)
            setEditingMotion(null)
          }}
          loading={submitting}
        />
      )}

      {/* Second Motion Confirmation */}
      <ConfirmDialog
        isOpen={actionConfirm?.type === 'second'}
        title="Second Motion?"
        message={`Do you want to second the motion "${actionConfirm?.motion.title}"? This will move it to discussion.`}
        confirmText="Second Motion"
        cancelText="Cancel"
        confirmVariant="primary"
        onConfirm={handleSecondMotion}
        onCancel={() => setActionConfirm(null)}
        loading={submitting}
      />

      {/* Withdraw Motion Confirmation */}
      <ConfirmDialog
        isOpen={actionConfirm?.type === 'withdraw'}
        title="Withdraw Motion?"
        message={`Are you sure you want to withdraw the motion "${actionConfirm?.motion.title}"?`}
        confirmText="Withdraw"
        cancelText="Cancel"
        confirmVariant="danger"
        onConfirm={handleWithdrawMotion}
        onCancel={() => setActionConfirm(null)}
        loading={submitting}
      />

      {/* Table Motion Confirmation */}
      <ConfirmDialog
        isOpen={actionConfirm?.type === 'table'}
        title="Table Motion?"
        message={`Are you sure you want to table the motion "${actionConfirm?.motion.title}"? It can be brought back for consideration later.`}
        confirmText="Table Motion"
        cancelText="Cancel"
        confirmVariant="primary"
        onConfirm={handleTableMotion}
        onCancel={() => setActionConfirm(null)}
        loading={submitting}
      />
    </div>
  )
}