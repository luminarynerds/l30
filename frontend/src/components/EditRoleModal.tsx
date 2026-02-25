import React, { useState } from 'react'
import { Loader2, X, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { updateRole, deleteRole, type Role } from '@/api/staff-api'
import { useAuth } from '../contexts/AuthContext'
import { AccessibleModal } from './training/AccessibleModal'
import ConfirmDialog from './ConfirmDialog'

interface EditRoleModalProps {
  role: Role
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export default function EditRoleModal({
  role,
  isOpen,
  onClose,
  onSuccess,
}: EditRoleModalProps): React.ReactElement | null {
  const { token } = useAuth()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: role.name,
    description: role.description || '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (!isOpen) return null

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Role name is required'
    } else if (formData.name.length > 100) {
      newErrors.name = 'Role name cannot exceed 100 characters'
    }

    if (formData.description && formData.description.length > 500) {
      newErrors.description = 'Description cannot exceed 500 characters'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm() || !token) return

    setLoading(true)
    try {
      await updateRole(token, role.id, {
        name: formData.name,
        ...(formData.description ? { description: formData.description } : {}),
      })
      toast.success('Role updated successfully')
      setErrors({})
      onSuccess()
      onClose()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to update role'
      toast.error(message)
      setErrors({ submit: message })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!token) return

    setDeleting(true)
    try {
      await deleteRole(token, role.id)
      toast.success('Role deleted successfully')
      setShowDeleteConfirm(false)
      onSuccess()
      onClose()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to delete role'
      toast.error(message)
    } finally {
      setDeleting(false)
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[name]
        return newErrors
      })
    }
  }

  const isModified =
    formData.name !== role.name || formData.description !== (role.description || '')

  return (
    <>
      <AccessibleModal isOpen={isOpen} onClose={onClose} title={`Edit ${role.name}`}>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-earth-200 dark:border-earth-700 sticky top-0 bg-white dark:bg-earth-800">
              <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
                Edit Role
              </h2>
              <button
                onClick={onClose}
                className="text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Submit Error */}
              {errors.submit && (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg" role="alert">
                  <p className="text-sm text-red-800 dark:text-red-300">{errors.submit}</p>
                </div>
              )}

              {/* Role Name */}
              <div>
                <label htmlFor="edit-role-name" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Role Name <span className="text-red-600" aria-label="required">*</span>
                </label>
                <input
                  id="edit-role-name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  aria-required="true"
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? 'edit-role-name-error' : undefined}
                  className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange bg-white dark:bg-earth-700 text-earth-700 dark:text-cream-100 ${
                    errors.name
                      ? 'border-red-500 dark:border-red-500'
                      : 'border-earth-300 dark:border-earth-600'
                  }`}
                  disabled={loading || deleting}
                  maxLength={100}
                />
                {errors.name && (
                  <p id="edit-role-name-error" role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.name}</p>
                )}
              </div>

              {/* Description */}
              <div>
                <label htmlFor="edit-role-description" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Description
                </label>
                <textarea
                  id="edit-role-description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={4}
                  aria-invalid={!!errors.description}
                  aria-describedby={errors.description ? 'edit-role-desc-error' : 'edit-role-desc-count'}
                  className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange bg-white dark:bg-earth-700 text-earth-700 dark:text-cream-100 resize-none ${
                    errors.description
                      ? 'border-red-500 dark:border-red-500'
                      : 'border-earth-300 dark:border-earth-600'
                  }`}
                  disabled={loading || deleting}
                  maxLength={500}
                />
                <p id="edit-role-desc-count" className="mt-1 text-xs text-earth-600 dark:text-earth-400">
                  {formData.description.length}/500
                </p>
                {errors.description && (
                  <p id="edit-role-desc-error" role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {errors.description}
                  </p>
                )}
              </div>

              {/* Info Box */}
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg flex gap-2">
                <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-blue-700 dark:text-blue-400">
                  {role.permissions.length} permission{role.permissions.length !== 1 ? 's' : ''} assigned to this role
                </p>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-3 pt-4">
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={loading || deleting}
                    className="flex-1 px-4 py-2 border border-earth-200 dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/50 dark:hover:bg-earth-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!isModified || loading || deleting}
                    className="flex-1 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium flex items-center justify-center gap-2"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Save Changes
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={loading || deleting}
                  className="px-4 py-2 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  Delete Role
                </button>
              </div>
            </form>
          </div>
        </div>
      </AccessibleModal>

      {showDeleteConfirm && (
        <ConfirmDialog
          isOpen={true}
          title="Delete Role"
          message={`Are you sure you want to delete the "${role.name}" role? This action cannot be undone.${
            role.permissions.length > 0
              ? ` This role currently has ${role.permissions.length} permission${role.permissions.length !== 1 ? 's' : ''} assigned.`
              : ''
          }`}
          confirmText="Delete"
          confirmVariant="danger"
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}
    </>
  )
}
