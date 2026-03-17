import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Plus, Search, Edit2, Trash2, X, Loader2, Check } from 'lucide-react'
import toast from 'react-hot-toast'
import { listStaff, createStaffMember, updateStaffMember, deleteStaffMember, type StaffMember } from '../api/api'
import ConfirmDialog from '../components/ConfirmDialog'
import { useTranslation } from '@/i18n'

const ROLES = ['STAFF', 'ADMIN', 'LIBRARIAN', 'CIRCULATION', 'CATALOGING', 'REFERENCE']

export default function StaffManagementPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token } = useAuth()
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    role: 'STAFF',
    department: '',
    is_active: true,
  })
  const [deleteStaffConfirm, setDeleteStaffConfirm] = useState<{ id: number; name: string } | null>(null)

  useEffect(() => {
    if (!user || !['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      toast.error('Admin access required')
      return
    }
    loadStaff()
  }, [user])

  const loadStaff = async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const result = await listStaff(token, 1, 100, searchQuery ? { search: searchQuery } : undefined)
      setStaff(result.staff || [])
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : 'Failed to load staff')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSearch = () => loadStaff()

  const openAddForm = () => {
    setFormData({ first_name: '', last_name: '', email: '', role: 'STAFF', department: '', is_active: true })
    setEditingId(null)
    setShowForm(true)
  }

  const openEditForm = (member: StaffMember) => {
    setFormData({
      first_name: member.first_name,
      last_name: member.last_name,
      email: member.email,
      role: member.role,
      department: member.department || '',
      is_active: member.is_active,
    })
    setEditingId(member.id)
    setShowForm(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return

    setIsSubmitting(true)
    try {
      if (editingId) {
        await updateStaffMember(token, editingId, formData)
        toast.success('Staff member updated')
      } else {
        await createStaffMember(token, formData)
        toast.success('Staff member added')
      }
      setShowForm(false)
      loadStaff()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : 'Failed to save')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!token) return

    try {
      await deleteStaffMember(token, id)
      toast.success('Staff member deleted')
      setDeleteStaffConfirm(null)
      loadStaff()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : 'Failed to delete')
    }
  }

  if (!user || !['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-brand-cream via-brand-cream to-earth-50 dark:from-brand-dark dark:via-earth-800 dark:to-brand-dark py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <p className="text-brand-dark dark:text-brand-cream">Admin access required</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-cream via-brand-cream to-earth-50 dark:from-brand-dark dark:via-earth-800 dark:to-brand-dark py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">Staff Management</h1>
            <p className="text-brand-dark/70 dark:text-brand-cream/80">{t('staffManagement.manageLibraryStaffMembers')}</p>
          </div>
          <button onClick={openAddForm} className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl flex items-center gap-2 transition-colors">
            <Plus className="w-5 h-5" />
            Add Staff
          </button>
        </div>

        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 mb-6">
          <div className="flex gap-2">
            <input type="text" placeholder={t('staffManagement.searchByNameOrEmail')} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} aria-label="Search staff" className="flex-1 px-4 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" />
            <button onClick={handleSearch} className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl flex items-center gap-2">
              <Search className="w-5 h-5" />
              Search
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-brand-accent motion-safe:animate-spin" />
          </div>
        ) : staff.length === 0 ? (
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-8 text-center">
            <p className="text-brand-dark/70 dark:text-brand-cream/80">{t('staffManagement.noStaffMembersFound')}</p>
          </div>
        ) : (
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-brand-cream dark:bg-brand-surface">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Name</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Email</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Role</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Department</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Status</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-brand-dark dark:text-brand-cream">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                  {staff.map((member) => (
                    <tr key={member.id} className="hover:bg-brand-cream dark:hover:bg-brand-surface/50 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-brand-dark dark:text-brand-cream">
                          {member.first_name} {member.last_name}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/80">{member.email}</td>
                      <td className="px-4 py-3 text-sm">
                        <span className="px-2 py-1 bg-brand-cream dark:bg-brand-surface rounded text-brand-dark dark:text-brand-cream text-xs font-medium">
                          {member.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/80">{member.department || '-'}</td>
                      <td className="px-4 py-3 text-sm">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${member.is_active ? 'bg-green-100 text-green-700' : 'bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-200'}`}>
                          {member.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => openEditForm(member)} className="p-2 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface/90 rounded-xl transition-colors" aria-label={`Edit staff member ${member.first_name} ${member.last_name}`}>
                            <Edit2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button onClick={() => setDeleteStaffConfirm({ id: member.id, name: `${member.first_name} ${member.last_name}` })} className="p-2 text-red-600 dark:text-red-400 hover:bg-red-100 dark:bg-red-900/30 dark:hover:bg-red-900/30 rounded-xl transition-colors" aria-label={`Delete staff member ${member.first_name} ${member.last_name}`}>
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b border-brand-border dark:border-earth-700">
              <h2 className="text-lg font-serif font-semibold text-brand-dark dark:text-brand-cream">
                {editingId ? 'Edit Staff Member' : 'Add Staff Member'}
              </h2>
              <button onClick={() => setShowForm(false)} className="p-1 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-full">
                <X className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/80" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-earth-300 mb-1">First Name *</label>
                  <input type="text" value={formData.first_name} onChange={(e) => setFormData({ ...formData, first_name: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-earth-300 mb-1">Last Name *</label>
                  <input type="text" value={formData.last_name} onChange={(e) => setFormData({ ...formData, last_name: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" required />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-earth-300 mb-1">Email *</label>
                <input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="staff-role-select" className="block text-sm font-medium text-brand-dark dark:text-earth-300 mb-1">Role</label>
                  <select id="staff-role-select" value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })} className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream">
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-earth-300 mb-1">Department</label>
                  <input type="text" value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })} placeholder="e.g., Circulation" className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="active" checked={formData.is_active} onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })} className="w-4 h-4" />
                <label htmlFor="active" className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                  Active
                </label>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-brand-border">
                <button type="button" onClick={() => setShowForm(false)} disabled={isSubmitting} className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-xl font-medium disabled:opacity-50">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium flex items-center gap-2 disabled:opacity-50">
                  {isSubmitting ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Check className="w-4 h-4" />}
                  {isSubmitting ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteStaffConfirm}
        title="Delete Staff Member?"
        message={`Are you sure you want to delete ${deleteStaffConfirm?.name}? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        confirmVariant="danger"
        onConfirm={() => { if (deleteStaffConfirm) handleDelete(deleteStaffConfirm.id) }}
        onCancel={() => setDeleteStaffConfirm(null)}
      />
    </div>
  )
}
