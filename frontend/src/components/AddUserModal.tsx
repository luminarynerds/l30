import React, { useState, useRef } from 'react'
import { Loader2, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import { createUser, type CreateUserData } from '../api/staff-api'
import { useAuth } from '../contexts/AuthContext'
import { useFormModal } from '../hooks/useFormModal'
import { extractErrorMessage } from '../lib/api-helpers'
import { VALIDATORS } from '../utils/validation'
import { Modal } from './ui/Modal'
import { USER_ROLES, USER_PASSWORD_CONSTRAINTS, USER_EMAIL_PATTERN } from '../constants/userManagement'
import { notifySuccess, notifyError, TOAST_MESSAGES } from '../utils/toastNotifications'

interface AddUserModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export default function AddUserModal({
  isOpen,
  onClose,
  onSuccess,
}: AddUserModalProps): React.ReactElement | null {
  const { token } = useAuth()
  const [showPassword, setShowPassword] = useState(false)

  const form = useFormModal<CreateUserData>({
    initialData: {
      email: '',
      password: '',
      first_name: '',
      last_name: '',
      role: 'PATRON',
    },
    onValidate: (data) => {
      const errors: Record<string, string> = {}
      const emailError = VALIDATORS.email(data.email)
      if (emailError) errors.email = emailError
      const passwordError = VALIDATORS.password(data.password)
      if (passwordError) errors.password = passwordError
      if (!data.role) errors.role = 'Role is required'
      return errors
    },
    onSuccess: () => {
      form.resetForm()
      notifySuccess(TOAST_MESSAGES.user.createSuccess)
      onSuccess()
      onClose()
    },
  })

  if (!isOpen) return null

  const handleFormSubmit = form.handleSubmit(async (data) => {
    if (!token) throw new Error('Not authenticated')
    await createUser(token, data)
  })

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add New User"
      size="md"
    >
      <form onSubmit={handleFormSubmit} className="space-y-4">
        {/* Email */}
        <div>
          <label htmlFor="add-user-email" className="block text-sm font-semibold text-brand-dark dark:text-brand-cream mb-2">
            Email <span className="text-red-600" aria-label="required">*</span>
          </label>
          <input
            type="email"
            id="add-user-email"
            name="email"
            value={form.formData.email}
            onChange={form.handleChange}
            placeholder="user@example.com"
            aria-required="true"
            aria-invalid={!!form.errors.email}
            aria-describedby={form.errors.email ? 'add-user-email-error' : undefined}
            className={`w-full px-4 py-2 rounded-lg border bg-white dark:bg-earth-700 text-earth-700 dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-brand-accent transition-colors ${
              form.errors.email
                ? 'border-red-500 dark:border-red-400'
                : 'border-earth-300 dark:border-earth-500'
            }`}
          />
          {form.errors.email && (
            <p id="add-user-email-error" role="alert" className="text-red-600 dark:text-red-400 text-sm mt-1">
              {form.errors.email}
            </p>
          )}
        </div>

        {/* Password */}
        <div>
          <label htmlFor="add-user-password" className="block text-sm font-semibold text-brand-dark dark:text-brand-cream mb-2">
            Password <span className="text-red-600" aria-label="required">*</span>
          </label>
          <div className="relative">
            <input
              id="add-user-password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={form.formData.password}
              onChange={form.handleChange}
              placeholder="At least 8 characters"
              maxLength={128}
              aria-required="true"
              aria-invalid={!!form.errors.password}
              aria-describedby={form.errors.password ? 'add-user-password-error' : undefined}
              className={`w-full px-4 py-2 pr-12 rounded-lg border bg-white dark:bg-earth-700 text-earth-700 dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-brand-accent transition-colors ${
                form.errors.password
                  ? 'border-red-500 dark:border-red-400'
                  : 'border-earth-300 dark:border-earth-500'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-earth-600 dark:text-earth-300 hover:text-earth-700 dark:hover:text-cream-200"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? (
                <EyeOff className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Eye className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
          {form.errors.password && (
            <p id="add-user-password-error" role="alert" className="text-red-600 dark:text-red-400 text-sm mt-1">
              {form.errors.password}
            </p>
          )}
        </div>

        {/* First Name */}
        <div>
          <label htmlFor="add-user-first-name" className="block text-sm font-semibold text-brand-dark dark:text-brand-cream mb-2">
            First Name
          </label>
          <input
            id="add-user-first-name"
            type="text"
            name="first_name"
            value={form.formData.first_name}
            onChange={form.handleChange}
            placeholder="John"
            className="w-full px-4 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-700 text-earth-700 dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-brand-accent transition-colors"
          />
        </div>

        {/* Last Name */}
        <div>
          <label htmlFor="add-user-last-name" className="block text-sm font-semibold text-brand-dark dark:text-brand-cream mb-2">
            Last Name
          </label>
          <input
            id="add-user-last-name"
            type="text"
            name="last_name"
            value={form.formData.last_name}
            onChange={form.handleChange}
            placeholder="Doe"
            className="w-full px-4 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-700 text-earth-700 dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-brand-accent transition-colors"
          />
        </div>

        {/* Role */}
        <div>
          <label htmlFor="add-user-role" className="block text-sm font-semibold text-brand-dark dark:text-brand-cream mb-2">
            Role <span className="text-red-600" aria-label="required">*</span>
          </label>
          <select
            id="add-user-role"
            name="role"
            value={form.formData.role}
            onChange={form.handleChange}
            aria-required="true"
            aria-invalid={!!form.errors.role}
            aria-describedby={form.errors.role ? 'add-user-role-error' : undefined}
            className={`w-full px-4 py-2 rounded-lg border bg-white dark:bg-earth-700 text-earth-700 dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent transition-colors ${
              form.errors.role
                ? 'border-red-500 dark:border-red-400'
                : 'border-earth-300 dark:border-earth-500'
            }`}
          >
            {USER_ROLES.map((role) => (
              <option key={role} value={role} className="bg-white dark:bg-earth-700 text-earth-700 dark:text-brand-cream">
                {role}
              </option>
            ))}
          </select>
          {form.errors.role && (
            <p id="add-user-role-error" role="alert" className="text-red-600 dark:text-red-400 text-sm mt-1">
              {form.errors.role}
            </p>
          )}
        </div>

        {/* Submit Error */}
        {form.errors.submit && (
          <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg" role="alert">
            <p className="text-red-700 dark:text-red-400 text-sm">
              {form.errors.submit}
            </p>
          </div>
        )}

        {/* Buttons */}
        <div className="flex gap-3 pt-4 border-t border-earth-200 dark:border-earth-700">
          <button
            type="button"
            onClick={onClose}
            disabled={form.loading}
            className="flex-1 px-4 py-2 rounded-lg border border-earth-300 dark:border-earth-500 text-brand-dark dark:text-brand-cream hover:bg-brand-cream/50 dark:hover:bg-earth-700 transition-colors disabled:opacity-50 font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={form.loading}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg transition-colors disabled:opacity-50 font-medium"
          >
            {form.loading && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
            {form.loading ? 'Creating...' : 'Create User'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
