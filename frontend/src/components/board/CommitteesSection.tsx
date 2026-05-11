/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState, useEffect, useCallback } from 'react'
import { API_BASE } from '@/api/types';
import {
  Plus,
  Edit2,
  Trash2,
  Users,
  AlertCircle,
  Loader2,
  ChevronRight,
  UserPlus,
  UserMinus,
} from 'lucide-react'
import toast from 'react-hot-toast'
import ConfirmDialog from '../ConfirmDialog'
import CommitteeForm from './CommitteeForm'
import api from '../../api/api'
import { useTranslation } from '@/i18n'

export interface CommitteeMember {
  id: number
  board_member_id: number
  board_member_name?: string
  role: 'chair' | 'vice_chair' | 'secretary' | 'member'
  appointed_date: string
  term_end_date?: string
  is_active: boolean
}

export interface Committee {
  id: number
  name: string
  description?: string
  committee_type: 'standing' | 'ad_hoc' | 'advisory' | 'subcommittee'
  status: 'active' | 'inactive' | 'dissolved'
  purpose?: string
  meeting_schedule?: string
  chair_id?: number
  chair_name?: string
  max_members?: number
  min_members?: number
  established_date?: string
  dissolution_date?: string
  is_public: boolean
  parent_committee_id?: number
  members?: CommitteeMember[]
}

interface CommitteesSectionProps {
  token: string | null
  userRole: string
}

export default function CommitteesSection({
  token,
  userRole,
}: CommitteesSectionProps): React.ReactElement {
  const { t } = useTranslation()
  const [committees, setCommittees] = useState<Committee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingCommittee, setEditingCommittee] = useState<Committee | null>(null)
  const [expandedCommittee, setExpandedCommittee] = useState<number | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: number; name: string } | null>(null)
  const [dissolveConfirm, setDissolveConfirm] = useState<{ id: number; name: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [filterStatus, setFilterStatus] = useState<Committee['status'] | 'ALL'>('ALL')
  const [filterType, setFilterType] = useState<Committee['committee_type'] | 'ALL'>('ALL')

  const isAdmin = ['admin', 'super_admin'].includes(userRole)
  const isSuperAdmin = userRole === 'super_admin'

  const fetchCommittees = useCallback(async () => {
    if (!token) return

    try {
      setLoading(true)
      setError(null)
      const data = await api.get(`${API_BASE}/board/committees?include_inactive=true`)
      if (data && typeof data === 'object') {
        const committees = Array.isArray(data) ? data : (data.committees || [])
        setCommittees(committees)
      }
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Unable to load committees. Please try again.'
      setError(message)
      toast.error(message)
      setCommittees([])
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    fetchCommittees()
  }, [fetchCommittees])

  const handleAddCommittee = async (formData: unknown) => {
    if (!token) return

    try {
      setSubmitting(true)
      await api.post(`${API_BASE}/board/committees`, formData)
      toast.success(t('toast.committeeCreated'))
      setShowForm(false)
      await fetchCommittees()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Unable to create committee. Please try again.'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdateCommittee = async (formData: unknown) => {
    if (!token || !editingCommittee) return

    try {
      setSubmitting(true)
      await api.put(`${API_BASE}/board/committees/${editingCommittee.id}`, formData)
      toast.success(t('toast.committeeUpdated'))
      setEditingCommittee(null)
      await fetchCommittees()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Unable to update committee. Please try again.'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteCommittee = async () => {
    if (!token || !deleteConfirm) return

    try {
      setSubmitting(true)
      await api.delete(`${API_BASE}/board/committees/${deleteConfirm.id}`)
      toast.success(t('toast.committeeDeleted'))
      setDeleteConfirm(null)
      await fetchCommittees()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Unable to delete committee. Please try again.'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDissolveCommittee = async () => {
    if (!token || !dissolveConfirm) return

    try {
      setSubmitting(true)
      await api.post(`${API_BASE}/board/committees/${dissolveConfirm.id}/dissolve?reason=Committee dissolved by administrator`)
      toast.success(t('toast.committeeDissolved'))
      setDissolveConfirm(null)
      await fetchCommittees()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Unable to dissolve committee. Please try again.'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const getStatusColor = (status: Committee['status']) => {
    switch (status) {
      case 'active':
        return 'bg-status-success-100 text-status-success-800 dark:bg-status-success-900/30 dark:text-status-success-300'
      case 'inactive':
        return 'bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/30 dark:text-status-warning-300'
      case 'dissolved':
        return 'bg-status-danger-100 text-status-danger-800 dark:bg-status-danger-900/30 dark:text-status-danger-300'
      default:
        return 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300'
    }
  }

  const getTypeColor = (type: Committee['committee_type']) => {
    switch (type) {
      case 'standing':
        return 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-lsc-rose-light'
      case 'ad_hoc':
        return 'bg-category-100 text-category-800 dark:bg-category-900/30 dark:text-category-300'
      case 'advisory':
        return 'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300'
      case 'subcommittee':
        return 'bg-lsc-rose/10 text-lsc-rose dark:bg-lsc-rose/20 dark:text-lsc-rose-light'
      default:
        return 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300'
    }
  }

  const getRoleBadge = (role: CommitteeMember['role']) => {
    switch (role) {
      case 'chair':
        return 'bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/30 dark:text-status-warning-300'
      case 'vice_chair':
        return 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-lsc-rose-light'
      case 'secretary':
        return 'bg-status-success-100 text-status-success-800 dark:bg-status-success-900/30 dark:text-status-success-300'
      default:
        return 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300'
    }
  }

  const filteredCommittees = committees.filter((c) => {
    if (filterStatus !== 'ALL' && c.status !== filterStatus) return false
    if (filterType !== 'ALL' && c.committee_type !== filterType) return false
    return true
  })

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
            Board Committees
          </h2>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            {committees.filter((c) => c.status === 'active').length} active committees
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => {
              setEditingCommittee(null)
              setShowForm(true)
            }}
            className="flex items-center gap-2 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-lg font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create Committee
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="flex flex-wrap gap-2">
          <span className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 self-center">Status:</span>
          {(['ALL', 'active', 'inactive', 'dissolved'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                filterStatus === status
                  ? 'bg-lsc-rose text-white'
                  : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-earth-600'
              }`}
            >
              {status === 'ALL' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 self-center">Type:</span>
          {(['ALL', 'standing', 'ad_hoc', 'advisory', 'subcommittee'] as const).map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                filterType === type
                  ? 'bg-lsc-rose text-white'
                  : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-earth-600'
              }`}
            >
              {type === 'ALL' ? 'All' : type.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
            </button>
          ))}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-900/50 rounded-lg flex gap-3">
          <AlertCircle className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-status-danger-800 dark:text-status-danger-300">{error}</p>
        </div>
      )}

      {/* Committees List */}
      <div className="space-y-4">
        {filteredCommittees.length === 0 ? (
          <div className="p-8 text-center bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700">
            <Users className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-3" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              No committees found matching your filters
            </p>
          </div>
        ) : (
          filteredCommittees.map((committee) => (
            <div
              key={committee.id}
              className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 overflow-hidden"
            >
              <div className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <h3 className="font-serif text-lg font-bold text-lsc-dark dark:text-lsc-cream">
                        {committee.name}
                      </h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(committee.status)}`}>
                        {committee.status}
                      </span>
                      {committee.committee_type && (
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getTypeColor(committee.committee_type)}`}>
                          {committee.committee_type.replace('_', ' ')}
                        </span>
                      )}
                    </div>

                    {committee.description && (
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-3">
                        {committee.description}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {committee.chair_name && (
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          Chair: {committee.chair_name}
                        </div>
                      )}
                      {committee.meeting_schedule && (
                        <div className="flex items-center gap-2">
                          <span>{committee.meeting_schedule}</span>
                        </div>
                      )}
                      {committee.members && (
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          {committee.members.filter((m) => m.is_active).length} members
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setExpandedCommittee(expandedCommittee === committee.id ? null : committee.id)}
                      className="flex items-center gap-1 px-3 py-1 text-sm bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-earth-600 rounded-lg transition-colors"
                    >
                      {expandedCommittee === committee.id ? 'Hide' : 'Members'}
                      <ChevronRight className={`w-4 h-4 transition-transform ${expandedCommittee === committee.id ? 'rotate-90' : ''}`} />
                    </button>

                    {isAdmin && (
                      <>
                        <button
                          onClick={() => setEditingCommittee(committee)}
                          className="p-2 hover:bg-earth-100 dark:bg-earth-800/30 dark:hover:bg-earth-800/30 rounded-lg transition-colors"
                          aria-label={`Edit committee ${committee.name}`}
                        >
                          <Edit2 className="w-4 h-4 text-lsc-rose dark:text-lsc-rose-light" aria-hidden="true" />
                        </button>
                        {committee.status === 'active' && (
                          <button
                            onClick={() => setDissolveConfirm({ id: committee.id, name: committee.name })}
                            className="p-2 hover:bg-status-warning-100 dark:bg-status-warning-900/30 dark:hover:bg-status-warning-900/30 rounded-lg transition-colors"
                            aria-label={`Dissolve committee ${committee.name}`}
                          >
                            <UserMinus className="w-4 h-4 text-status-warning-600 dark:text-status-warning-400" aria-hidden="true" />
                          </button>
                        )}
                        {isSuperAdmin && (
                          <button
                            onClick={() => setDeleteConfirm({ id: committee.id, name: committee.name })}
                            className="p-2 hover:bg-status-danger-100 dark:bg-status-danger-900/30 dark:hover:bg-status-danger-900/30 rounded-lg transition-colors"
                            aria-label={`Delete committee ${committee.name}`}
                          >
                            <Trash2 className="w-4 h-4 text-status-danger-600 dark:text-status-danger-400" aria-hidden="true" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Expanded Members Section */}
              {expandedCommittee === committee.id && (
                <div className="border-t border-lsc-border dark:border-earth-700 bg-lsc-cream/30 dark:bg-earth-900/50 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-lsc-dark dark:text-lsc-cream">Committee Members</h4>
                    {isAdmin && committee.status === 'active' && (
                      <button
                        onClick={() => toast(t('components.board.committeesSection.memberManagementComingSoon'))}
                        className="flex items-center gap-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/60 cursor-default opacity-75"
                      >
                        <UserPlus className="w-4 h-4" />
                        Add Member (Coming Soon)
                      </button>
                    )}
                  </div>
                  {committee.members && committee.members.length > 0 ? (
                    <div className="space-y-2">
                      {committee.members.filter((m) => m.is_active).map((member) => (
                        <div
                          key={member.id}
                          className="flex items-center justify-between p-3 bg-lsc-white dark:bg-earth-800 rounded-lg"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-lsc-dark dark:text-lsc-cream font-medium">
                              {member.board_member_name || `Member #${member.board_member_id}`}
                            </span>
                            {member.role && (
                              <span className={`px-2 py-0.5 rounded text-xs font-medium ${getRoleBadge(member.role)}`}>
                                {member.role.replace('_', ' ')}
                              </span>
                            )}
                          </div>
                          <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            Since {new Date(member.appointed_date).toLocaleDateString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 text-center py-4">
                      No active members in this committee
                    </p>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Committee Form */}
      {(showForm || editingCommittee) && isAdmin && (
        <CommitteeForm
          committee={editingCommittee}
          committees={committees}
          onSubmit={editingCommittee ? handleUpdateCommittee : handleAddCommittee}
          onCancel={() => {
            setShowForm(false)
            setEditingCommittee(null)
          }}
          loading={submitting}
        />
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteConfirm}
        title="Delete Committee?"
        message={`Are you sure you want to permanently delete "${deleteConfirm?.name}"? This will remove all committee records and cannot be undone. Consider dissolving instead.`}
        confirmText="Delete"
        cancelText="Cancel"
        confirmVariant="danger"
        onConfirm={handleDeleteCommittee}
        onCancel={() => setDeleteConfirm(null)}
        loading={submitting}
      />

      {/* Dissolve Confirmation */}
      <ConfirmDialog
        isOpen={!!dissolveConfirm}
        title="Dissolve Committee?"
        message={`Are you sure you want to dissolve "${dissolveConfirm?.name}"? All active members will be removed. The committee records will be preserved for historical purposes.`}
        confirmText="Dissolve"
        cancelText="Cancel"
        confirmVariant="danger"
        onConfirm={handleDissolveCommittee}
        onCancel={() => setDissolveConfirm(null)}
        loading={submitting}
      />
    </div>
  )
}