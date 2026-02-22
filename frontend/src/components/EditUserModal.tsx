import React, { useState, useRef } from 'react'
import { Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { updateUser, type AdminUser, type UpdateUserData } from '../api/staff-api'
import { useAuth } from '../contexts/AuthContext'
import { Modal } from './ui/Modal'

interface EditUserModalProps {
  user: AdminUser
  onClose: () => void
  onSuccess: () => void
}

const ROLES = ['PATRON', 'STAFF', 'ADMIN', 'SUPER_ADMIN']
const STATUS_OPTIONS = [
  { value: true, label: 'Active' },
  { value: false, label: 'Inactive' },
]

export default function EditUserModal({
  user,
  onClose,
  onSuccess,
}: EditUserModalProps): React.ReactElement | null {
  const { token } = useAuth()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState<{
    first_name: string
    last_name: string
    role: string
    is_active: boolean
  }>({
    first_name: user.first_name,
    last_name: user.last_name,
    role: user.role,
    is_active: user.is_active,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const firstInputRef = useRef<HTMLInputElement>(null)

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.role) {
      newErrors.role = 'Role is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm() || !token) return

    setLoading(true)
    try {
      const updateData: UpdateUserData = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        role: formData.role,
        is_active: formData.is_active,
      }

      await updateUser(token, user.id, updateData)
      toast.success('User updated successfully')
      onSuccess()
      onClose()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to update user'
      toast.error(message)
      setErrors({ submit: message })
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target
    const finalValue = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    setFormData((prev) => ({ ...prev, [name]: finalValue }))
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[name]
        return newErrors
      })
    }
  }

  const hasChanges =
    formData.first_name !== user.first_name ||
    formData.last_name !== user.last_name ||
    formData.role !== user.role ||
    formData.is_active !== user.is_active

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Edit User"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email (Read-only) */}
            <div>
              <div className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Email
              </div>
              <div className="px-4 py-2 rounded-lg border border-earth-300 dark:border-earth-600 bg-lsc-cream/30 dark:bg-earth-700/50 text-earth-700 dark:text-cream-100">
                {user.email}
              </div>
              <p className="text-xs text-earth-500 dark:text-earth-400 mt-1">
                Email cannot be changed
              </p>
            </div>

            {/* First Name */}
            <div>
              <label htmlFor="edit-first-name" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                First Name
              </label>
              <input
                ref={firstInputRef}
                type="text"
                id="edit-first-name"
                name="first_name"
                value={formData.first_name}
                onChange={handleChange}
                placeholder="John"
                className="w-full px-4 py-2 rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 text-earth-700 dark:text-cream-100 placeholder-earth-400 dark:placeholder-earth-400 focus:outline-none focus:ring-2 focus:ring-lsc-orange transition-colors"
              />
            </div>

            {/* Last Name */}
            <div>
              <label htmlFor="edit-last-name" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Last Name
              </label>
              <input
                id="edit-last-name"
                type="text"
                name="last_name"
                value={formData.last_name}
                onChange={handleChange}
                placeholder="Doe"
                className="w-full px-4 py-2 rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 text-earth-700 dark:text-cream-100 placeholder-earth-400 dark:placeholder-earth-400 focus:outline-none focus:ring-2 focus:ring-lsc-orange transition-colors"
              />
            </div>

            {/* Role */}
            <div>
              <label htmlFor="edit-user-role" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Role <span className="text-red-600" aria-label="required">*</span>
              </label>
              <select
                id="edit-user-role"
                name="role"
                value={formData.role}
                onChange={handleChange}
                aria-required="true"
                aria-invalid={!!errors.role}
                aria-describedby={errors.role ? 'edit-user-role-error' : undefined}
                className={`w-full px-4 py-2 rounded-lg border bg-white dark:bg-earth-700 text-earth-700 dark:text-cream-100 focus:outline-none focus:ring-2 focus:ring-lsc-orange transition-colors ${
                  errors.role
                    ? 'border-red-500 dark:border-red-400'
                    : 'border-earth-300 dark:border-earth-600'
                }`}
              >
                {ROLES.map((role) => (
                  <option key={role} value={role} className="bg-white dark:bg-earth-700 text-earth-700 dark:text-cream-100">
                    {role}
                  </option>
                ))}
              </select>
              {errors.role && (
                <p id="edit-user-role-error" role="alert" className="text-red-600 dark:text-red-400 text-sm mt-1">
                  {errors.role}
                </p>
              )}
            </div>

            {/* Status */}
            <div>
              <label htmlFor="edit-user-status" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Status
              </label>
              <select
                id="edit-user-status"
                name="is_active"
                value={formData.is_active ? 'active' : 'inactive'}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    is_active: e.target.value === 'active',
                  }))
                }
                className="w-full px-4 py-2 rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 text-earth-700 dark:text-cream-100 focus:outline-none focus:ring-2 focus:ring-lsc-orange transition-colors"
              >
                {STATUS_OPTIONS.map(({ value, label }) => (
                  <option key={String(value)} value={value ? 'active' : 'inactive'} className="bg-white dark:bg-earth-700 text-earth-700 dark:text-cream-100">
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {/* Account Status Info */}
            <div className="p-3 bg-lsc-cream/50 dark:bg-earth-700/50 border border-earth-200 dark:border-earth-700 rounded-lg">
              <p className="text-xs text-lsc-dark dark:text-lsc-cream space-y-1">
                <span className="block font-semibold">Account Info:</span>
                <span className="block">
                  Locked: {user.is_locked ? 'Yes' : 'No'}
                </span>
                <span className="block">
                  Active: {formData.is_active ? 'Yes' : 'No'}
                </span>
                {user.is_locked && (
                  <span className="block text-amber-600 dark:text-amber-400">
                    Use the lock/unlock button in the main table to change lock status
                  </span>
                )}
              </p>
            </div>

            {/* Submit Error */}
            {errors.submit && (
              <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg" role="alert">
                <p className="text-red-700 dark:text-red-400 text-sm">
                  {errors.submit}
                </p>
              </div>
            )}

            {/* Buttons */}
            <div className="flex gap-3 pt-4 border-t border-earth-200 dark:border-earth-700">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="flex-1 px-4 py-2 rounded-lg border border-earth-300 dark:border-earth-600 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/50 dark:hover:bg-earth-700 transition-colors disabled:opacity-50 font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !hasChanges}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors disabled:opacity-50 font-medium"
              >
                {loading && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
    </Modal>
  )
}
