import React, { useState, useRef } from 'react'
import { Loader2, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import { createUser, type CreateUserData } from '../api/staff-api'
import { useAuth } from '../contexts/AuthContext'
import { Modal } from './ui/Modal'

interface AddUserModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

const ROLES = ['PATRON', 'STAFF', 'ADMIN', 'SUPER_ADMIN']

export default function AddUserModal({
  isOpen,
  onClose,
  onSuccess,
}: AddUserModalProps): React.ReactElement | null {
  const { token } = useAuth()
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState<CreateUserData>({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    role: 'PATRON',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const emailInputRef = useRef<HTMLInputElement>(null)

  if (!isOpen) return null

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email'
    }

    if (!formData.password.trim()) {
      newErrors.password = 'Password is required'
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters'
    } else if (formData.password.length > 128) {
      newErrors.password = 'Password cannot exceed 128 characters'
    }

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
      await createUser(token, formData)
      toast.success('User created successfully')
      setFormData({
        email: '',
        password: '',
        first_name: '',
        last_name: '',
        role: 'PATRON',
      })
      setErrors({})
      onSuccess()
      onClose()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to create user'
      toast.error(message)
      setErrors({ submit: message })
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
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

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add New User"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label htmlFor="add-user-email" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Email <span className="text-red-600" aria-label="required">*</span>
              </label>
              <input
                ref={emailInputRef}
                type="email"
                id="add-user-email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="user@example.com"
                aria-required="true"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'add-user-email-error' : undefined}
                className={`w-full px-4 py-2 rounded-lg border bg-white dark:bg-earth-700 text-earth-700 dark:text-cream-100 placeholder-earth-400 dark:placeholder-earth-400 focus:outline-none focus:ring-2 focus:ring-lsc-orange transition-colors ${
                  errors.email
                    ? 'border-red-500 dark:border-red-400'
                    : 'border-earth-300 dark:border-earth-600'
                }`}
              />
              {errors.email && (
                <p id="add-user-email-error" role="alert" className="text-red-600 dark:text-red-400 text-sm mt-1">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="add-user-password" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Password <span className="text-red-600" aria-label="required">*</span>
              </label>
              <div className="relative">
                <input
                  id="add-user-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="At least 8 characters"
                  maxLength={128}
                  aria-required="true"
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'add-user-password-error' : undefined}
                  className={`w-full px-4 py-2 pr-12 rounded-lg border bg-white dark:bg-earth-700 text-earth-700 dark:text-cream-100 placeholder-earth-400 dark:placeholder-earth-400 focus:outline-none focus:ring-2 focus:ring-lsc-orange transition-colors ${
                    errors.password
                      ? 'border-red-500 dark:border-red-400'
                      : 'border-earth-300 dark:border-earth-600'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-earth-500 dark:text-earth-400 hover:text-earth-700 dark:hover:text-cream-200"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Eye className="w-5 h-5" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p id="add-user-password-error" role="alert" className="text-red-600 dark:text-red-400 text-sm mt-1">
                  {errors.password}
                </p>
              )}
            </div>

            {/* First Name */}
            <div>
              <label htmlFor="add-user-first-name" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                First Name
              </label>
              <input
                id="add-user-first-name"
                type="text"
                name="first_name"
                value={formData.first_name}
                onChange={handleChange}
                placeholder="John"
                className="w-full px-4 py-2 rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 text-earth-700 dark:text-cream-100 placeholder-earth-400 dark:placeholder-earth-400 focus:outline-none focus:ring-2 focus:ring-lsc-orange transition-colors"
              />
            </div>

            {/* Last Name */}
            <div>
              <label htmlFor="add-user-last-name" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Last Name
              </label>
              <input
                id="add-user-last-name"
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
              <label htmlFor="add-user-role" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Role <span className="text-red-600" aria-label="required">*</span>
              </label>
              <select
                id="add-user-role"
                name="role"
                value={formData.role}
                onChange={handleChange}
                aria-required="true"
                aria-invalid={!!errors.role}
                aria-describedby={errors.role ? 'add-user-role-error' : undefined}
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
                <p id="add-user-role-error" role="alert" className="text-red-600 dark:text-red-400 text-sm mt-1">
                  {errors.role}
                </p>
              )}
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
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors disabled:opacity-50 font-medium"
              >
                {loading && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                {loading ? 'Creating...' : 'Create User'}
              </button>
            </div>
          </form>
    </Modal>
  )
}
