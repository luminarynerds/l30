/* eslint-disable jsx-a11y/click-events-have-key-events */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Megaphone,
  Plus,
  Edit,
  Trash2,
  Eye,
  Archive,
  Filter,
  ChevronDown,
  Loader2,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  toggleAnnouncement,
  type Announcement,
  type AnnouncementCreateData,
} from '@/api/announcements-api'
import { useAuth } from '@/contexts/AuthContext'
import ConfirmDialog from '@/components/ConfirmDialog'
import { useTranslation} from '@/i18n'
import { clean } from '@/lib/utils'

const PRIORITIES = [
  { value: 'normal', label: 'Normal', color: 'blue' },
  { value: 'important', label: 'Important', color: 'orange' },
  { value: 'urgent', label: 'Urgent', color: 'red' },
] as const

export default function AnnouncementsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'

  const [page, setPage] = useState(1)
  const [priorityFilter, setPriorityFilter] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null)
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<Announcement | null>(null)

  // Form state
  const [formData, setFormData] = useState<AnnouncementCreateData>({
    title: '',
    content: '',
    priority: 'normal',
    ends_at: '',
  })

  // Queries
  const { data: announcementsData, isLoading } = useQuery({
    queryKey: ['announcements', page, priorityFilter, isAdmin],
    queryFn: () => getAnnouncements(clean({
      ...(priorityFilter ? { priority: priorityFilter } : {}),
      active_only: !isAdmin,
      page,
      per_page: 10,
    })),
  })

  // Mutations
  const createMutation = useMutation({
    mutationFn: createAnnouncement,
    onSuccess: () => {
      toast.success(t('toast.announcements.announcementCreated'))
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
      setShowModal(false)
      resetForm()
    },
    onError: () => toast.error(t('announcements.failedToCreateAnnouncement')),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<AnnouncementCreateData> }) => updateAnnouncement(id, data),
    onSuccess: () => {
      toast.success(t('toast.announcements.announcementUpdated'))
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
      setShowModal(false)
      setEditingAnnouncement(null)
      resetForm()
    },
    onError: () => toast.error(t('announcements.failedToUpdateAnnouncement')),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteAnnouncement,
    onMutate: async (deletedId) => {
      await queryClient.cancelQueries({ queryKey: ['announcements'] })
      const queryKey = ['announcements', page, priorityFilter, isAdmin]
      const previous = queryClient.getQueryData<{ items: Announcement[]; total: number; page: number }>(queryKey)
      if (previous) {
        queryClient.setQueryData(queryKey, {
          ...previous,
          items: previous.items.filter(a => a.id !== deletedId),
          total: previous.total - 1,
        })
      }
      return { previous, queryKey }
    },
    onSuccess: () => {
      toast.success(t('toast.announcements.announcementDeleted'))
      setDeleteConfirm(null)
    },
    onError: (_err, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(context.queryKey, context.previous)
      }
      toast.error(t('announcements.failedToDeleteAnnouncement'))
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
    },
  })

  const toggleMutation = useMutation({
    mutationFn: toggleAnnouncement,
    onSuccess: (data) => {
      toast.success(data?.active ? 'Announcement activated' : 'Announcement deactivated')
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
    },
    onError: () => toast.error(t('announcements.failedToUpdateAnnouncement')),
  })

  const resetForm = () => {
    setFormData({
      title: '',
      content: '',
      priority: 'normal',
      ends_at: '',
    })
  }

  const openEditModal = (announcement: Announcement) => {
    setEditingAnnouncement(announcement)
    setFormData({
      title: announcement.title,
      content: announcement.content,
      priority: announcement.priority,
      ends_at: announcement.ends_at?.split('T')[0] || '',
    })
    setShowModal(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (editingAnnouncement) {
      updateMutation.mutate({ id: editingAnnouncement.id, data: formData })
    } else {
      createMutation.mutate(formData)
    }
  }

  const getPriorityBadge = (priority: string) => {
    const colors: Record<string, string> = {
      normal: 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-lsc-orange-light',
      important: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
      urgent: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    }
    return colors[priority] || colors.normal
  }

  return (
    <div className="min-h-screen bg-earth-50 dark:bg-earth-900">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-earth-900 dark:text-earth-100 flex items-center gap-3">
              <Megaphone className="w-8 h-8 text-lsc-orange" />
              Announcements
            </h1>
            <p className="text-earth-600 dark:text-earth-300 mt-1">{t('announcements.libraryNewsAndUpdates')}</p>
          </div>
          {isAdmin && (
            <button
              onClick={() => { resetForm(); setEditingAnnouncement(null); setShowModal(true) }}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-lsc-orange text-white hover:bg-lsc-orange/90"
            >
              <Plus className="w-4 h-4" />
              New Announcement
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="mb-6">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 text-earth-600 dark:text-earth-300 hover:text-earth-900 dark:hover:text-earth-100"
          >
            <Filter className="w-4 h-4" />
            Filter by Priority
            <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>
          {showFilters && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={() => setPriorityFilter('')}
                className={`px-3 py-1 rounded-full text-sm ${
                  !priorityFilter ? 'bg-lsc-orange text-white' : 'bg-white dark:bg-earth-800 text-earth-600 dark:text-earth-300'
                }`}
              >
                All
              </button>
              {PRIORITIES.map((pri) => (
                <button
                  key={pri.value}
                  onClick={() => setPriorityFilter(pri.value)}
                  className={`px-3 py-1 rounded-full text-sm ${
                    priorityFilter === pri.value
                      ? 'bg-lsc-orange text-white'
                      : 'bg-white dark:bg-earth-800 text-earth-600 dark:text-earth-300'
                  }`}
                >
                  {pri.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Announcements List */}
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
          </div>
        ) : (
          <div className="space-y-4">
            {announcementsData?.items.map((announcement) => (
              <div
                key={announcement.id}
                className="bg-white dark:bg-earth-800 rounded-lg shadow-sm border border-earth-200 dark:border-earth-700 p-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getPriorityBadge(announcement.priority)}`}>
                        {announcement.priority}
                      </span>
                      {isAdmin && (
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          announcement.active
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                            : 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300'
                        }`}>
                          {announcement.active ? 'Active' : 'Inactive'}
                        </span>
                      )}
                    </div>
                    // eslint-disable-next-line jsx-a11y/click-events-have-key-events
                    <h2
                      className="text-xl font-semibold text-earth-900 dark:text-earth-100 cursor-pointer hover:text-lsc-orange"
                      onClick={() => setSelectedAnnouncement(announcement)}
                    >
                      {announcement.title}
                    </h2>
                    <div className="mt-3 flex items-center gap-4 text-sm text-earth-600 dark:text-earth-300">
                      <span>{new Date(announcement.created_at).toLocaleDateString()}</span>
                      {announcement.ends_at && (
                        <span>Expires: {new Date(announcement.ends_at).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => toggleMutation.mutate(announcement.id)}
                        className={`p-2 rounded-lg ${
                          announcement.active
                            ? 'text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20'
                            : 'text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20'
                        }`}
                        title={announcement.active ? 'Deactivate' : 'Activate'}
                      >
                        {announcement.active ? (
                          <Archive className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        onClick={() => openEditModal(announcement)}
                        className="p-2 text-earth-600 dark:text-earth-300 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700 rounded-lg"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(announcement)}
                        className="p-2 text-red-500 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 rounded-lg"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {announcementsData?.items.length === 0 && (
              <div className="text-center py-12 bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
                <Megaphone className="w-12 h-12 text-earth-300 dark:text-earth-300 mx-auto mb-4" />
                <p className="text-earth-600 dark:text-earth-300">No announcements found.</p>
              </div>
            )}
          </div>
        )}

        {/* Pagination */}
        {announcementsData && announcementsData.total > 10 && (
          <div className="mt-6 flex items-center justify-between">
            <p className="text-sm text-earth-600 dark:text-earth-300">
              Page {page} of {Math.ceil(announcementsData.total / 10)}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                className="px-3 py-1 rounded bg-white dark:bg-earth-800 text-earth-600 dark:text-earth-300 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page * 10 >= announcementsData.total}
                className="px-3 py-1 rounded bg-white dark:bg-earth-800 text-earth-600 dark:text-earth-300 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* Create/Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-earth-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden">
              <div className="p-4 border-b border-earth-200 dark:border-earth-700 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-100">
                  {editingAnnouncement ? 'Edit Announcement' : 'New Announcement'}
                </h3>
                <button onClick={() => { setShowModal(false); setEditingAnnouncement(null) }} className="text-earth-600 hover:text-earth-700 dark:text-earth-200 dark:hover:text-earth-200">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-4 space-y-4 overflow-y-auto max-h-[70vh]">
                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">Title *</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-700 text-earth-900 dark:text-earth-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">Content *</label>
                  <textarea
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    required
                    rows={6}
                    className="w-full px-3 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-700 text-earth-900 dark:text-earth-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value as 'normal' | 'important' | 'urgent' })}
                    className="w-full px-3 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-700 text-earth-900 dark:text-earth-100"
                  >
                    {PRIORITIES.map((pri) => (
                      <option key={pri.value} value={pri.value}>{pri.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">Expiration Date</label>
                  <input
                    type="date"
                    value={formData.ends_at}
                    onChange={(e) => setFormData({ ...formData, ends_at: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-700 text-earth-900 dark:text-earth-100"
                  />
                </div>
              </form>
              <div className="p-4 border-t border-earth-200 dark:border-earth-700 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); setEditingAnnouncement(null) }}
                  className="px-4 py-2 rounded-lg border border-earth-300 dark:border-earth-500 text-earth-700 dark:text-earth-300"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="px-4 py-2 rounded-lg bg-lsc-orange text-white hover:bg-lsc-orange/90 disabled:opacity-50"
                >
                  {createMutation.isPending || updateMutation.isPending ? (
                    <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                  ) : editingAnnouncement ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* View Detail Modal */}
        {selectedAnnouncement && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-earth-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden">
              <div className="p-4 border-b border-earth-200 dark:border-earth-700 flex items-center justify-between">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getPriorityBadge(selectedAnnouncement.priority)}`}>
                  {selectedAnnouncement.priority}
                </span>
                <button onClick={() => setSelectedAnnouncement(null)} className="text-earth-600 hover:text-earth-700 dark:text-earth-200 dark:hover:text-earth-200">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 overflow-y-auto max-h-[70vh]">
                <h2 className="text-2xl font-bold text-earth-900 dark:text-earth-100 mb-4">{selectedAnnouncement.title}</h2>
                <div className="prose dark:prose-invert max-w-none">
                  <p className="whitespace-pre-wrap text-earth-700 dark:text-earth-300">{selectedAnnouncement.content}</p>
                </div>
                <div className="mt-6 pt-4 border-t border-earth-200 dark:border-earth-700 text-sm text-earth-600 dark:text-earth-300">
                  <p>Posted: {new Date(selectedAnnouncement.created_at).toLocaleString()}</p>
                  {selectedAnnouncement.ends_at && (
                    <p>Expires: {new Date(selectedAnnouncement.ends_at).toLocaleDateString()}</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation */}
        <ConfirmDialog
          isOpen={!!deleteConfirm}
          onClose={() => setDeleteConfirm(null)}
          onConfirm={() => { if (deleteConfirm) deleteMutation.mutate(deleteConfirm.id) }}
          title="Delete Announcement"
          message={`Are you sure you want to delete "${deleteConfirm?.title}"? This action cannot be undone.`}
          confirmLabel="Delete"
          confirmVariant="danger"
        />
      </div>
    </div>
  )
}
