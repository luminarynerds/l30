import React, { useState, useEffect, useCallback } from 'react'
import {
  Plus,
  Edit2,
  Trash2,
  FileText,
  Loader2,
  AlertCircle,
  Eye,
  CheckCircle,
  Clock,
} from 'lucide-react'
import toast from 'react-hot-toast'
import ConfirmDialog from '../ConfirmDialog'
import MinutesForm from './MinutesForm'
import MinutesDetailModal from './MinutesDetailModal'
import api from '../../services/api'

export interface MeetingMinutes {
  id: number
  meeting_id?: number
  meeting_title?: string
  title: string
  content: string
  action_items?: string
  status: 'DRAFT' | 'APPROVED' | 'PUBLISHED'
  created_date: string
  meeting_date?: string
  attendees?: string
}

interface MinutesSectionProps {
  token: string | null
  userRole: string
}

export default function MinutesSection({
  token,
  userRole,
}: MinutesSectionProps): React.ReactElement {
  const [minutes, setMinutes] = useState<MeetingMinutes[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingMinutes, setEditingMinutes] = useState<MeetingMinutes | null>(null)
  const [selectedMinutes, setSelectedMinutes] = useState<MeetingMinutes | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: number; title: string } | null>(null)
  const [publishConfirm, setPublishConfirm] = useState<{ id: number; title: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [filterStatus, setFilterStatus] = useState<MeetingMinutes['status'] | 'ALL'>('ALL')

  const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(userRole)

  const fetchMinutes = useCallback(async () => {
    if (!token) return

    try {
      setLoading(true)
      setError(null)
      const data = await api.get(`/api/v1/board/minutes`)
      if (data && typeof data === 'object') {
        const minutes = Array.isArray(data) ? data : (data.minutes || [])
        minutes.sort(
          (a: any, b: any) => new Date(b.created_date).getTime() - new Date(a.created_date).getTime()
        )
        setMinutes(minutes)
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch minutes'
      setError(message)
      toast.error(message)
      setMinutes([])
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    fetchMinutes()
  }, [fetchMinutes])

  const handleAddMinutes = async (formData: any) => {
    if (!token) return

    try {
      setSubmitting(true)
      await api.post(`/api/v1/board/minutes`, formData)
      toast.success('Meeting minutes created successfully')
      setShowForm(false)
      await fetchMinutes()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create minutes'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdateMinutes = async (formData: any) => {
    if (!token || !editingMinutes) return

    try {
      setSubmitting(true)
      await api.put(`/api/v1/board/minutes/${editingMinutes.id}`, formData)
      toast.success('Meeting minutes updated successfully')
      setEditingMinutes(null)
      await fetchMinutes()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update minutes'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handlePublishMinutes = async () => {
    if (!token || !publishConfirm) return

    try {
      setSubmitting(true)
      await api.post(`/api/v1/board/minutes/${publishConfirm.id}/publish`, {})
      toast.success('Meeting minutes published successfully')
      setPublishConfirm(null)
      await fetchMinutes()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to publish minutes'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteMinutes = async () => {
    if (!token || !deleteConfirm) return

    try {
      setSubmitting(true)
      await api.delete(`/api/v1/board/minutes/${deleteConfirm.id}`)
      toast.success('Meeting minutes deleted successfully')
      setDeleteConfirm(null)
      await fetchMinutes()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete minutes'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const getStatusColor = (status: MeetingMinutes['status']) => {
    switch (status) {
      case 'PUBLISHED':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
      case 'APPROVED':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
      case 'DRAFT':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300'
    }
  }

  const filteredMinutes = filterStatus === 'ALL' ? minutes : minutes.filter((m) => m.status === filterStatus)

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-lsc-orange motion-safe:animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-1">
            Meeting Minutes
          </h2>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            {minutes.length} minutes on file
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => {
              setEditingMinutes(null)
              setShowForm(true)
            }}
            className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create Minutes
          </button>
        )}
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        {(['ALL', 'DRAFT', 'APPROVED', 'PUBLISHED'] as const).map((status) => (
          <button
            key={status}
            onClick={() => setFilterStatus(status)}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
              filterStatus === status
                ? 'bg-lsc-orange text-white'
                : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-earth-600'
            }`}
          >
            {status.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 rounded-lg flex gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-800 dark:text-red-300">{error}</p>
        </div>
      )}

      {/* Minutes List */}
      <div className="space-y-4">
        {filteredMinutes.length === 0 ? (
          <div className="p-8 text-center bg-white dark:bg-earth-800 rounded-lg border border-lsc-200 dark:border-earth-700">
            <FileText className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/30 mx-auto mb-3" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              {filterStatus !== 'ALL'
                ? `No ${filterStatus.toLowerCase()} minutes`
                : 'No meeting minutes'}
            </p>
          </div>
        ) : (
          filteredMinutes.map((minutesItem) => (
            <div
              key={minutesItem.id}
              className="bg-white dark:bg-earth-800 rounded-lg border border-lsc-200 dark:border-earth-700 p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">
                      {minutesItem.title}
                    </h3>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                        minutesItem.status
                      )}`}
                    >
                      {minutesItem.status}
                    </span>
                  </div>

                  {minutesItem.meeting_title && (
                    <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mb-3">
                      Meeting: {minutesItem.meeting_title}
                    </p>
                  )}

                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 line-clamp-2">
                    {minutesItem.content}
                  </p>

                  {minutesItem.action_items && (
                    <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mt-2">
                      Action items: {minutesItem.action_items.split('\n').length}
                    </p>
                  )}

                  <div className="flex items-center gap-4 text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mt-3">
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {new Date(minutesItem.created_date).toLocaleDateString()}
                    </div>
                    {minutesItem.attendees && (
                      <span>{minutesItem.attendees} attendees</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedMinutes(minutesItem)}
                    className="px-3 py-1 text-sm bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-earth-600 rounded-lg transition-colors flex items-center gap-2"
                  >
                    <Eye className="w-4 h-4" />
                    View
                  </button>

                  {isAdmin && (
                    <>
                      {minutesItem.status !== 'PUBLISHED' && (
                        <button
                          onClick={() =>
                            setPublishConfirm({
                              id: minutesItem.id,
                              title: minutesItem.title,
                            })
                          }
                          className="px-3 py-1 text-sm bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 hover:bg-green-200 dark:hover:bg-green-900/50 rounded-lg transition-colors flex items-center gap-2"
                        >
                          <CheckCircle className="w-4 h-4" />
                          Publish
                        </button>
                      )}
                      <button
                        onClick={() => setEditingMinutes(minutesItem)}
                        className="p-2 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                        aria-label={`Edit minutes ${minutesItem.title}`}
                      >
                        <Edit2 className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                      </button>
                      <button
                        onClick={() =>
                          setDeleteConfirm({
                            id: minutesItem.id,
                            title: minutesItem.title,
                          })
                        }
                        className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                        aria-label={`Delete minutes ${minutesItem.title}`}
                      >
                        <Trash2 className="w-4 h-4 text-red-600 dark:text-red-400" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Minutes Detail Modal */}
      {selectedMinutes && (
        <MinutesDetailModal
          minutes={selectedMinutes}
          onClose={() => setSelectedMinutes(null)}
          userRole={userRole}
        />
      )}

      {/* Minutes Form */}
      {(showForm || editingMinutes) && isAdmin && (
        <MinutesForm
          minutes={editingMinutes}
          onSubmit={editingMinutes ? handleUpdateMinutes : handleAddMinutes}
          onCancel={() => {
            setShowForm(false)
            setEditingMinutes(null)
          }}
          loading={submitting}
        />
      )}

      {/* Publish Confirmation */}
      <ConfirmDialog
        isOpen={!!publishConfirm}
        title="Publish Minutes?"
        message={`Are you sure you want to publish "${publishConfirm?.title}"? Published minutes cannot be edited.`}
        confirmText="Publish"
        cancelText="Cancel"
        confirmVariant="success"
        onConfirm={handlePublishMinutes}
        onCancel={() => setPublishConfirm(null)}
        loading={submitting}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteConfirm}
        title="Delete Minutes?"
        message={`Are you sure you want to delete "${deleteConfirm?.title}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        confirmVariant="danger"
        onConfirm={handleDeleteMinutes}
        onCancel={() => setDeleteConfirm(null)}
        loading={submitting}
      />
    </div>
  )
}
