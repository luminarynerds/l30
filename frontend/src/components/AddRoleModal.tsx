import React, { useState, useRef } from 'react'
import { Loader2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { createRole } from '@/api/staff-api'
import { useAuth } from '../contexts/AuthContext'
import { AccessibleModal } from './training/AccessibleModal'

interface AddRoleModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export default function AddRoleModal({
  isOpen,
  onClose,
  onSuccess,
}: AddRoleModalProps): React.ReactElement | null {
  const { token } = useAuth()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const nameInputRef = useRef<HTMLInputElement>(null)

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
      await createRole(token, {
        name: formData.name,
        ...(formData.description ? { description: formData.description } : {}),
      })
      toast.success('Role created successfully')
      setFormData({
        name: '',
        description: '',
      })
      setErrors({})
      onSuccess()
      onClose()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to create role'
      toast.error(message)
      setErrors({ submit: message })
    } finally {
      setLoading(false)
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

  const handleClose = () => {
    setFormData({
      name: '',
      description: '',
    })
    setErrors({})
    onClose()
  }

  return (
    <AccessibleModal isOpen={isOpen} onClose={handleClose} title="Create New Role">
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
        <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-earth-200 dark:border-earth-700 sticky top-0 bg-white dark:bg-earth-800">
            <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
              Create New Role
            </h2>
            <button
              onClick={handleClose}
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
              <label htmlFor="add-role-name" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Role Name <span className="text-red-600" aria-label="required">*</span>
              </label>
              <input
                ref={nameInputRef}
                id="add-role-name"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g., Catalog Manager"
                aria-required="true"
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'add-role-name-error' : undefined}
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange bg-white dark:bg-earth-700 text-earth-700 dark:text-cream-100 placeholder-earth-500 dark:placeholder-earth-500 ${
                  errors.name
                    ? 'border-red-500 dark:border-red-500'
                    : 'border-earth-300 dark:border-earth-600'
                }`}
                disabled={loading}
                maxLength={100}
              />
              {errors.name && (
                <p id="add-role-name-error" role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.name}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <label htmlFor="add-role-description" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Description
              </label>
              <textarea
                id="add-role-description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Describe the purpose of this role..."
                rows={4}
                aria-invalid={!!errors.description}
                aria-describedby={errors.description ? 'add-role-desc-error' : 'add-role-desc-count'}
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange bg-white dark:bg-earth-700 text-earth-700 dark:text-cream-100 placeholder-earth-500 dark:placeholder-earth-500 resize-none ${
                  errors.description
                    ? 'border-red-500 dark:border-red-500'
                    : 'border-earth-300 dark:border-earth-600'
                }`}
                disabled={loading}
                maxLength={500}
              />
              <p id="add-role-desc-count" className="mt-1 text-xs text-earth-600 dark:text-earth-400">
                {formData.description.length}/500
              </p>
              {errors.description && (
                <p id="add-role-desc-error" role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.description}</p>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={handleClose}
                disabled={loading}
                className="flex-1 px-4 py-2 border border-earth-200 dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/50 dark:hover:bg-earth-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Create Role
              </button>
            </div>
          </form>
        </div>
      </div>
    </AccessibleModal>
  )
}
