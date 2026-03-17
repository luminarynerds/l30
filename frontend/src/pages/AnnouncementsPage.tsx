import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Megaphone,
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  AlertTriangle,
  Info,
  Calendar,
  Bell,
  Archive,
  Filter,
  ChevronDown,
  Loader2,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getAnnouncements,
  getAnnouncement,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  publishAnnouncement,
  archiveAnnouncement,
  type Announcement,
  type AnnouncementCreateData,
} from '@/api/api'
import { useAuth } from '@/contexts/AuthContext'
import ConfirmDialog from '@/components/ConfirmDialog'
import { useTranslation } from '@/i18n'
import { clean } from '@/lib/utils'

const CATEGORIES = [
  { value: 'general', label: 'General', icon: Info, color: 'blue' },
  { value: 'event', label: 'Event', icon: Calendar, color: 'purple' },
  { value: 'closure', label: 'Closure', icon: AlertTriangle, color: 'red' },
  { value: 'program', label: 'Program', icon: Bell, color: 'green' },
  { value: 'service', label: 'Service', icon: Info, color: 'orange' },
  { value: 'emergency', label: 'Emergency', icon: AlertTriangle, color: 'red' },
] as const

const PRIORITIES = [
  { value: 'low', label: 'Low', color: 'gray' },
  { value: 'normal', label: 'Normal', color: 'blue' },
  { value: 'high', label: 'High', color: 'orange' },
  { value: 'urgent', label: 'Urgent', color: 'red' },
] as const

export default function AnnouncementsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const isStaff = user?.role === 'staff' || user?.role === 'admin' || user?.role === 'super_admin'

  const [page, setPage] = useState(1)
  const [categoryFilter, setCategoryFilter] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null)
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<Announcement | null>(null)

  // Form state
  const [formData, setFormData] = useState<AnnouncementCreateData>({
    title: '',
    content: '',
    summary: '',
    category: 'general',
    priority: 'normal',
    expires_at: '',
    pinned: false,
  })

  // Queries
  const { data: announcementsData, isLoading } = useQuery({
    queryKey: ['announcements', page, categoryFilter, isStaff],
    queryFn: () => getAnnouncements(clean({
      ...(categoryFilter ? { category: categoryFilter } : {}),
      status: isStaff ? undefined : 'published',
      page,
      per_page: 10,
    })),
  })

  // Mutations
  const createMutation = useMutation({
    mutationFn: createAnnouncement,
    onSuccess: () => {
      toast.success('Announcement created')
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
      setShowModal(false)
      resetForm()
    },
    onError: () => toast.error(t('announcements.failedToCreateAnnouncement')),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<AnnouncementCreateData> }) => updateAnnouncement(id, data),
    onSuccess: () => {
      toast.success('Announcement updated')
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
      setShowModal(false)
      setEditingAnnouncement(null)
      resetForm()
    },
    onError: () => toast.error(t('announcements.failedToUpdateAnnouncement')),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteAnnouncement,
    onSuccess: () => {
      toast.success('Announcement deleted')
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
      setDeleteConfirm(null)
    },
    onError: () => toast.error(t('announcements.failedToDeleteAnnouncement')),
  })

  const publishMutation = useMutation({
    mutationFn: publishAnnouncement,
    onSuccess: () => {
      toast.success('Announcement published')
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
    },
    onError: () => toast.error(t('announcements.failedToPublishAnnouncement')),
  })

  const archiveMutation = useMutation({
    mutationFn: archiveAnnouncement,
    onSuccess: () => {
      toast.success('Announcement archived')
      queryClient.invalidateQueries({ queryKey: ['announcements'] })
    },
    onError: () => toast.error(t('announcements.failedToArchiveAnnouncement')),
  })

  const resetForm = () => {
    setFormData({
      title: '',
      content: '',
      summary: '',
      category: 'general',
      priority: 'normal',
      expires_at: '',
      pinned: false,
    })
  }

  const openEditModal = (announcement: Announcement) => {
    setEditingAnnouncement(announcement)
    setFormData({
      title: announcement.title,
      content: announcement.content,
      summary: announcement.summary || '',
      category: announcement.category,
      priority: announcement.priority,
      expires_at: announcement.expires_at?.split('T')[0] || '',
      pinned: announcement.pinned,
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

  const getCategoryBadge = (category: string) => {
    const cat = CATEGORIES.find(c => c.value === category)
    const colors: Record<string, string> = {
      blue: 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-lsc-orange-light',
      purple: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
      red: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
      green: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
      orange: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
    }
    return colors[cat?.color || 'blue']
  }

  const getPriorityBadge = (priority: string) => {
    const colors: Record<string, string> = {
      low: 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300',
      normal: 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-lsc-orange-light',
      high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
      urgent: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    }
    return colors[priority] || colors.normal
  }

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      draft: 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300',
      published: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
      archived: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
    }
    return colors[status] || colors.draft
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
          {isStaff && (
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
            Filter by Category
            <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>
          {showFilters && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={() => setCategoryFilter('')}
                className={`px-3 py-1 rounded-full text-sm ${
                  !categoryFilter ? 'bg-lsc-orange text-white' : 'bg-white dark:bg-earth-800 text-earth-600 dark:text-earth-300'
                }`}
              >
                All
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => setCategoryFilter(cat.value)}
                  className={`px-3 py-1 rounded-full text-sm flex items-center gap-1 ${
                    categoryFilter === cat.value
                      ? 'bg-lsc-orange text-white'
                      : 'bg-white dark:bg-earth-800 text-earth-600 dark:text-earth-300'
                  }`}
                >
                  <cat.icon className="w-3 h-3" />
                  {cat.label}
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
                className={`bg-white dark:bg-earth-800 rounded-lg shadow-sm border border-earth-200 dark:border-earth-700 p-6 ${
                  announcement.pinned ? 'ring-2 ring-lsc-orange' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getCategoryBadge(announcement.category)}`}>
                        {announcement.category}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getPriorityBadge(announcement.priority)}`}>
                        {announcement.priority}
                      </span>
                      {isStaff && (
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(announcement.status)}`}>
                          {announcement.status}
                        </span>
                      )}
                      {announcement.pinned && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-lsc-orange/20 text-lsc-orange">
                          Pinned
                        </span>
                      )}
                    </div>
                    <h2
                      className="text-xl font-semibold text-earth-900 dark:text-earth-100 cursor-pointer hover:text-lsc-orange"
                      onClick={() => setSelectedAnnouncement(announcement)}
                    >
                      {announcement.title}
                    </h2>
                    {announcement.summary && (
                      <p className="mt-2 text-earth-600 dark:text-earth-300">{announcement.summary}</p>
                    )}
                    <div className="mt-3 flex items-center gap-4 text-sm text-earth-600 dark:text-earth-300">
                      <span>{new Date(announcement.created_at).toLocaleDateString()}</span>
                      {announcement.expires_at && (
                        <span>Expires: {new Date(announcement.expires_at).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                  {isStaff && (
                    <div className="flex items-center gap-1">
                      {announcement.status === 'draft' && (
                        <button
                          onClick={() => publishMutation.mutate(announcement.id)}
                          className="p-2 text-green-600 hover:bg-green-50 dark:bg-green-900/20 dark:hover:bg-green-900/20 rounded-lg"
                          title="Publish"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      )}
                      {announcement.status === 'published' && (
                        <button
                          onClick={() => archiveMutation.mutate(announcement.id)}
                          className="p-2 text-yellow-600 hover:bg-yellow-50 dark:bg-yellow-900/20 dark:hover:bg-yellow-900/20 rounded-lg"
                          title="Archive"
                        >
                          <Archive className="w-4 h-4" />
                        </button>
                      )}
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
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">Summary</label>
                  <input
                    type="text"
                    value={formData.summary}
                    onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                    placeholder={t('announcements.briefSummaryForPreview')}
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
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">Category</label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value as unknown })}
                      className="w-full px-3 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-700 text-earth-900 dark:text-earth-100"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat.value} value={cat.value}>{cat.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">Priority</label>
                    <select
                      value={formData.priority}
                      onChange={(e) => setFormData({ ...formData, priority: e.target.value as unknown })}
                      className="w-full px-3 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-700 text-earth-900 dark:text-earth-100"
                    >
                      {PRIORITIES.map((pri) => (
                        <option key={pri.value} value={pri.value}>{pri.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">Expiration Date</label>
                  <input
                    type="date"
                    value={formData.expires_at}
                    onChange={(e) => setFormData({ ...formData, expires_at: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-700 text-earth-900 dark:text-earth-100"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="pinned"
                    checked={formData.pinned}
                    onChange={(e) => setFormData({ ...formData, pinned: e.target.checked })}
                    className="rounded border-earth-300 dark:border-earth-500"
                  />
                  <label htmlFor="pinned" className="text-sm text-earth-700 dark:text-earth-300">Pin to top</label>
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
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getCategoryBadge(selectedAnnouncement.category)}`}>
                    {selectedAnnouncement.category}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getPriorityBadge(selectedAnnouncement.priority)}`}>
                    {selectedAnnouncement.priority}
                  </span>
                </div>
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
                  {selectedAnnouncement.expires_at && (
                    <p>Expires: {new Date(selectedAnnouncement.expires_at).toLocaleDateString()}</p>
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
          onConfirm={() => deleteConfirm && deleteMutation.mutate(deleteConfirm.id)}
          title="Delete Announcement"
          message={`Are you sure you want to delete "${deleteConfirm?.title}"? This action cannot be undone.`}
          confirmLabel="Delete"
          confirmVariant="danger"
        />
      </div>
    </div>
  )
}
