import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { BookOpen, Plus, Edit2, Trash2, Loader2, Users, TrendingUp, AlertCircle, X } from 'lucide-react'
import {
  getReadingPrograms,
  createReadingProgram,
  updateReadingProgram,
  deleteReadingProgram,
  type ReadingProgram,
  type ReadingProgramCreateData,
} from '@/api/api'
import { useAuth } from '@/contexts/AuthContext'
import AdminProgramForm from '@/components/AdminProgramForm'
import toast from 'react-hot-toast'
import { useTranslation } from '@/i18n'

export default function AdminReadingProgramsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token } = useAuth()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingProgram, setEditingProgram] = useState<ReadingProgram | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null)

  // Check authorization
  if (!user || !['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(user.role)) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-brand-cream via-brand-cream to-earth-50 dark:from-brand-dark dark:via-earth-800 dark:to-brand-dark py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <AlertCircle className="w-16 h-16 text-brand-dark/70 dark:text-brand-cream/80 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream">Staff-Only Area</h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-2">{t('admin.adminReadingPrograms.staffOrAdminAccessRequired')}</p>
        </div>
      </div>
    )
  }

  // Fetch programs
  const { data: programs = [], isLoading, error } = useQuery({
    queryKey: ['admin-reading-programs'],
    queryFn: () =>
      getReadingPrograms({ active_only: false }).then((progs) =>
        // Sort by is_active first, then by start_date
        progs.sort((a, b) => {
          if (a.is_active !== b.is_active) return b.is_active ? -1 : 1
          return new Date(b.start_date).getTime() - new Date(a.start_date).getTime()
        })
      ),
    enabled: !!token,
  })

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: ReadingProgramCreateData) => createReadingProgram(token!, data),
    onSuccess: () => {
      toast.success('Program created successfully')
      queryClient.invalidateQueries({ queryKey: ['admin-reading-programs'] })
      setShowForm(false)
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: ReadingProgramCreateData }) =>
      updateReadingProgram(token!, id, data),
    onSuccess: () => {
      toast.success('Program updated successfully')
      queryClient.invalidateQueries({ queryKey: ['admin-reading-programs'] })
      setEditingProgram(null)
      setShowForm(false)
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => deleteReadingProgram(token!, id),
    onSuccess: () => {
      toast.success('Program deleted successfully')
      queryClient.invalidateQueries({ queryKey: ['admin-reading-programs'] })
      setDeleteConfirm(null)
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const handleCreateProgram = async (data: ReadingProgramCreateData) => {
    await createMutation.mutateAsync(data)
  }

  const handleUpdateProgram = async (data: ReadingProgramCreateData) => {
    if (!editingProgram) return
    await updateMutation.mutateAsync({ id: editingProgram.id, data })
  }

  const handleDeleteProgram = (id: number) => {
    deleteMutation.mutate(id)
  }

  const activePrograms = programs.filter((p) => p.is_active)
  const inactivePrograms = programs.filter((p) => !p.is_active)

  if (!showForm && !editingProgram) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">
              Manage Reading Programs
            </h1>
            <p className="text-brand-dark/70 dark:text-brand-cream/80">{t('admin.adminReadingPrograms.createEditAndManageLibrary')}</p>
          </div>
          <button
            onClick={() => {
              setEditingProgram(null)
              setShowForm(true)
            }}
            className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl flex items-center gap-2 transition-colors font-medium"
          >
            <Plus className="w-5 h-5" />
            Create Program
          </button>
        </div>

        {/* Loading state */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
          </div>
        ) : error ? (
          <div className="p-4 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-xl flex gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p>{t('admin.adminReadingPrograms.failedToLoadProgramsPlease')}</p>
          </div>
        ) : programs.length === 0 ? (
          <div className="text-center py-12">
            <BookOpen className="w-16 h-16 text-brand-dark/70 dark:text-brand-cream/70 mx-auto mb-4" />
            <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">No programs found</p>
            <button
              onClick={() => setShowForm(true)}
              className="text-brand-accent hover:text-brand-accent/80 font-medium"
            >
              Create the first program →
            </button>
          </div>
        ) : (
          <>
            {/* Active programs */}
            {activePrograms.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
                  <div className="w-2 h-2 bg-brand-accent rounded-full" />
                  Active Programs ({activePrograms.length})
                </h2>
                <ProgramsTable
                  programs={activePrograms}
                  onEdit={(program) => {
                    setEditingProgram(program)
                    setShowForm(true)
                  }}
                  onDelete={setDeleteConfirm}
                />
              </div>
            )}

            {/* Inactive programs */}
            {inactivePrograms.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
                  <div className="w-2 h-2 bg-brand-dark/30 dark:bg-brand-cream/30 rounded-full" />
                  Inactive Programs ({inactivePrograms.length})
                </h2>
                <ProgramsTable
                  programs={inactivePrograms}
                  onEdit={(program) => {
                    setEditingProgram(program)
                    setShowForm(true)
                  }}
                  onDelete={setDeleteConfirm}
                />
              </div>
            )}
          </>
        )}

        {/* Delete confirmation */}
        {deleteConfirm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full p-6">
              <h2 className="text-lg font-serif font-semibold text-brand-dark dark:text-brand-cream mb-2">Delete Program?</h2>
              <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
                This action cannot be undone. All associated data will be permanently deleted.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  disabled={deleteMutation.isPending}
                  className="flex-1 px-4 py-2 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream/80 rounded-xl hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDeleteProgram(deleteConfirm)}
                  disabled={deleteMutation.isPending}
                  className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  {deleteMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    'Delete'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-serif font-bold text-brand-dark dark:text-brand-cream">
          {editingProgram ? 'Edit Program' : 'Create Program'}
        </h1>
        <button
          onClick={() => {
            setShowForm(false)
            setEditingProgram(null)
          }}
          className="p-2 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-full transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5 text-brand-dark dark:text-brand-cream" />
        </button>
      </div>

      <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
        <AdminProgramForm
          {...(editingProgram && { program: editingProgram })}
          onSubmit={editingProgram ? handleUpdateProgram : handleCreateProgram}
          onCancel={() => {
            setShowForm(false)
            setEditingProgram(null)
          }}
          isLoading={createMutation.isPending || updateMutation.isPending}
        />
      </div>
    </div>
  )
}

function ProgramsTable({
  programs,
  onEdit,
  onDelete,
}: {
  programs: ReadingProgram[]
  onEdit: (program: ReadingProgram) => void
  onDelete: (id: number) => void
}): React.ReactElement {
  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl overflow-hidden border border-brand-border dark:border-earth-700">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-brand-cream dark:bg-brand-surface">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Name</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Dates</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Goal</th>
              <th className="px-6 py-3 text-center text-sm font-semibold text-brand-dark dark:text-brand-cream">
                <Users className="w-4 h-4 inline" aria-hidden="true" /> Registered
              </th>
              <th className="px-6 py-3 text-center text-sm font-semibold text-brand-dark dark:text-brand-cream">
                <TrendingUp className="w-4 h-4 inline" aria-hidden="true" /> Activity
              </th>
              <th className="px-6 py-3 text-right text-sm font-semibold text-brand-dark dark:text-brand-cream">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border dark:divide-earth-700">
            {programs.map((program) => (
              <tr key={program.id} className="hover:bg-brand-cream dark:hover:bg-brand-surface/30 transition-colors">
                <td className="px-6 py-4">
                  <div>
                    <p className="font-medium text-brand-dark dark:text-brand-cream">{program.name}</p>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{program.age_group || 'All ages'}</p>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  {new Date(program.start_date).toLocaleDateString()} –{' '}
                  {new Date(program.end_date).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 text-sm text-brand-dark dark:text-brand-cream">
                  {program.reading_goal_value ? (
                    <>
                      {program.reading_goal_value} {program.reading_goal_type}
                    </>
                  ) : (
                    <span className="text-brand-dark/70 dark:text-brand-cream/70">-</span>
                  )}
                </td>
                <td className="px-6 py-4 text-center text-sm text-brand-dark dark:text-brand-cream font-medium">
                  {program.registration_count}
                </td>
                <td className="px-6 py-4 text-center text-sm text-brand-dark dark:text-brand-cream">
                  {program.total_minutes_read + program.total_books_read > 0 ? (
                    <span className="text-brand-accent dark:text-brand-accent-light font-medium">
                      {program.total_minutes_read} min, {program.total_books_read} books
                    </span>
                  ) : (
                    <span className="text-brand-dark/70 dark:text-brand-cream/70">-</span>
                  )}
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => onEdit(program)}
                      className="p-2 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface/50 rounded-lg transition-colors"
                      aria-label={`Edit ${program.name}`}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDelete(program.id)}
                      className="p-2 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                      aria-label={`Delete ${program.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
