import React, { useState, useRef, useCallback } from 'react'
import { X, Loader2, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import FocusTrap from 'focus-trap-react'
import { createUser, type CreateUserData } from '../services/staff-api'
import { useAuth } from '../contexts/AuthContext'

interface AddUserModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

const ROLES = ['SUPER_ADMIN', 'ADMIN', 'STAFF', 'PATRON']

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
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const emailInputRef = useRef<HTMLInputElement>(null)

  // Handle Escape key
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && !loading) {
      onClose()
    }
  }, [loading, onClose])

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

  const dialogTitleId = 'add-user-modal-title'

  return (
    <FocusTrap
      focusTrapOptions={{
        initialFocus: () => emailInputRef.current,
        allowOutsideClick: true,
        escapeDeactivates: false,
        fallbackFocus: () => closeButtonRef.current || document.body,
        returnFocusOnDeactivate: true,
      }}
    >
      <div
        className="fixed inset-0 z-40"
        role="presentation"
        onKeyDown={handleKeyDown}
      >
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black/50"
          aria-hidden="true"
          onClick={() => !loading && onClose()}
        />

        {/* Modal */}
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={dialogTitleId}
            className="bg-white dark:bg-earth-800 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto shadow-xl"
          >
            {/* Header */}
            <div className="sticky top-0 flex items-center justify-between p-6 border-b border-lsc-200 dark:border-lsc-700 bg-white dark:bg-earth-800">
              <h2
                id={dialogTitleId}
                className="text-xl font-bold text-lsc-dark dark:text-lsc-cream"
              >
                Add New User
              </h2>
              <button
                ref={closeButtonRef}
                onClick={onClose}
                disabled={loading}
                className="p-1 hover:bg-lsc-cream/50 dark:hover:bg-earth-700 rounded-lg transition-colors disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                aria-label="Close add user modal"
              >
                <X className="w-5 h-5 text-lsc-dark dark:text-lsc-cream" aria-hidden="true" />
              </button>
            </div>

          {/* Content */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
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
                className={`w-full px-4 py-2 rounded-lg border bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/50 focus:outline-none focus:ring-2 focus:ring-lsc-orange transition-colors ${
                  errors.email
                    ? 'border-red-500 dark:border-red-400'
                    : 'border-lsc-200 dark:border-lsc-700'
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
                Password *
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
                  className={`w-full px-4 py-2 rounded-lg border bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/50 focus:outline-none focus:ring-2 focus:ring-lsc-orange transition-colors ${
                    errors.password
                      ? 'border-red-500 dark:border-red-400'
                      : 'border-lsc-200 dark:border-lsc-700'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-lsc-dark/50 dark:text-lsc-cream/50 hover:text-lsc-dark dark:hover:text-lsc-cream"
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-600 dark:text-red-400 text-sm mt-1">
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
                className="w-full px-4 py-2 rounded-lg border border-lsc-200 dark:border-lsc-700 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/50 focus:outline-none focus:ring-2 focus:ring-lsc-orange transition-colors"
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
                className="w-full px-4 py-2 rounded-lg border border-lsc-200 dark:border-lsc-700 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/50 focus:outline-none focus:ring-2 focus:ring-lsc-orange transition-colors"
              />
            </div>

            {/* Role */}
            <div>
              <label htmlFor="add-user-role" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Role *
              </label>
              <select
                id="add-user-role"
                name="role"
                value={formData.role}
                onChange={handleChange}
                className={`w-full px-4 py-2 rounded-lg border bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange transition-colors ${
                  errors.role
                    ? 'border-red-500 dark:border-red-400'
                    : 'border-lsc-200 dark:border-lsc-700'
                }`}
              >
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
              {errors.role && (
                <p className="text-red-600 dark:text-red-400 text-sm mt-1">
                  {errors.role}
                </p>
              )}
            </div>

            {/* Submit Error */}
            {errors.submit && (
              <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <p className="text-red-700 dark:text-red-400 text-sm">
                  {errors.submit}
                </p>
              </div>
            )}

            {/* Buttons */}
            <div className="flex gap-3 pt-4 border-t border-lsc-200 dark:border-lsc-700">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="flex-1 px-4 py-2 rounded-lg border border-lsc-200 dark:border-lsc-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/50 dark:hover:bg-earth-700 transition-colors disabled:opacity-50 font-medium"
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
          </div>
        </div>
      </div>
    </FocusTrap>
  )
}
