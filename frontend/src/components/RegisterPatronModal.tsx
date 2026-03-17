import React, { useState } from 'react'
import { Loader2, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { API_BASE } from '../api/types'

interface RegisterPatronData {
  email: string
  password: string
  first_name: string
  last_name: string
  phone?: string
  address?: string
}

async function registerPatron(token: string, data: RegisterPatronData): Promise<void> {
  const res = await fetch(`${API_BASE}/staff/patrons/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Registration failed' }))
    throw new Error(err.detail || 'Registration failed')
  }
}
import { useFormModal } from '../hooks/useFormModal'
import { VALIDATORS } from '../utils/validation'
import { Modal } from './ui/Modal'
import { notifySuccess } from '../utils/toastNotifications'

interface RegisterPatronModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export default function RegisterPatronModal({
  isOpen,
  onClose,
  onSuccess,
}: RegisterPatronModalProps): React.ReactElement | null {
  const { token } = useAuth()
  const [showPassword, setShowPassword] = useState(false)

  const form = useFormModal<RegisterPatronData>({
    initialData: {
      email: '',
      password: '',
      first_name: '',
      last_name: '',
      phone: '',
      address: '',
    },
    onValidate: (data) => {
      const errors: Record<string, string> = {}
      const emailError = VALIDATORS.email(data.email)
      if (emailError) errors.email = emailError
      const passwordError = VALIDATORS.password(data.password)
      if (passwordError) errors.password = passwordError
      if (!data.first_name.trim()) errors.first_name = 'First name is required'
      if (!data.last_name.trim()) errors.last_name = 'Last name is required'
      return errors
    },
    onSuccess: () => {
      form.resetForm()
      notifySuccess('Patron registered successfully')
      onSuccess()
      onClose()
    },
  })

  if (!isOpen) return null

  const handleFormSubmit = form.handleSubmit(async (data) => {
    if (!token) throw new Error('Not authenticated')
    // Strip empty optional fields
    const payload: RegisterPatronData = {
      email: data.email,
      password: data.password,
      first_name: data.first_name,
      last_name: data.last_name,
    }
    if (data.phone) payload.phone = data.phone
    if (data.address) payload.address = data.address
    await registerPatron(token, payload)
  })

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Register New Patron"
      size="md"
    >
      <form onSubmit={handleFormSubmit} className="space-y-4">
        {/* Email */}
        <div>
          <label htmlFor="reg-patron-email" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
            Email <span className="text-red-600" aria-label="required">*</span>
          </label>
          <input
            type="email"
            id="reg-patron-email"
            name="email"
            value={form.formData.email}
            onChange={form.handleChange}
            placeholder="patron@example.com"
            aria-required="true"
            aria-invalid={!!form.errors.email}
            aria-describedby={form.errors.email ? 'reg-patron-email-error' : undefined}
            className={`w-full px-4 py-2 rounded-lg border bg-white dark:bg-earth-700 text-earth-700 dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-lsc-orange transition-colors ${
              form.errors.email
                ? 'border-red-500 dark:border-red-400'
                : 'border-earth-300 dark:border-earth-500'
            }`}
          />
          {form.errors.email && (
            <p id="reg-patron-email-error" role="alert" className="text-red-600 dark:text-red-400 text-sm mt-1">
              {form.errors.email}
            </p>
          )}
        </div>

        {/* Password */}
        <div>
          <label htmlFor="reg-patron-password" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
            Password <span className="text-red-600" aria-label="required">*</span>
          </label>
          <div className="relative">
            <input
              id="reg-patron-password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={form.formData.password}
              onChange={form.handleChange}
              placeholder="At least 8 characters"
              maxLength={128}
              aria-required="true"
              aria-invalid={!!form.errors.password}
              aria-describedby={form.errors.password ? 'reg-patron-password-error' : undefined}
              className={`w-full px-4 py-2 pr-12 rounded-lg border bg-white dark:bg-earth-700 text-earth-700 dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-lsc-orange transition-colors ${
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
            <p id="reg-patron-password-error" role="alert" className="text-red-600 dark:text-red-400 text-sm mt-1">
              {form.errors.password}
            </p>
          )}
        </div>

        {/* First Name */}
        <div>
          <label htmlFor="reg-patron-first-name" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
            First Name <span className="text-red-600" aria-label="required">*</span>
          </label>
          <input
            id="reg-patron-first-name"
            type="text"
            name="first_name"
            value={form.formData.first_name}
            onChange={form.handleChange}
            placeholder="Jane"
            aria-required="true"
            aria-invalid={!!form.errors.first_name}
            aria-describedby={form.errors.first_name ? 'reg-patron-first-name-error' : undefined}
            className={`w-full px-4 py-2 rounded-lg border bg-white dark:bg-earth-700 text-earth-700 dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-lsc-orange transition-colors ${
              form.errors.first_name
                ? 'border-red-500 dark:border-red-400'
                : 'border-earth-300 dark:border-earth-500'
            }`}
          />
          {form.errors.first_name && (
            <p id="reg-patron-first-name-error" role="alert" className="text-red-600 dark:text-red-400 text-sm mt-1">
              {form.errors.first_name}
            </p>
          )}
        </div>

        {/* Last Name */}
        <div>
          <label htmlFor="reg-patron-last-name" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
            Last Name <span className="text-red-600" aria-label="required">*</span>
          </label>
          <input
            id="reg-patron-last-name"
            type="text"
            name="last_name"
            value={form.formData.last_name}
            onChange={form.handleChange}
            placeholder="Doe"
            aria-required="true"
            aria-invalid={!!form.errors.last_name}
            aria-describedby={form.errors.last_name ? 'reg-patron-last-name-error' : undefined}
            className={`w-full px-4 py-2 rounded-lg border bg-white dark:bg-earth-700 text-earth-700 dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-lsc-orange transition-colors ${
              form.errors.last_name
                ? 'border-red-500 dark:border-red-400'
                : 'border-earth-300 dark:border-earth-500'
            }`}
          />
          {form.errors.last_name && (
            <p id="reg-patron-last-name-error" role="alert" className="text-red-600 dark:text-red-400 text-sm mt-1">
              {form.errors.last_name}
            </p>
          )}
        </div>

        {/* Phone (optional) */}
        <div>
          <label htmlFor="reg-patron-phone" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
            Phone
          </label>
          <input
            id="reg-patron-phone"
            type="tel"
            name="phone"
            value={form.formData.phone || ''}
            onChange={form.handleChange}
            placeholder="(555) 867-5309"
            className="w-full px-4 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-700 text-earth-700 dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-lsc-orange transition-colors"
          />
        </div>

        {/* Address (optional) */}
        <div>
          <label htmlFor="reg-patron-address" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
            Address
          </label>
          <input
            id="reg-patron-address"
            type="text"
            name="address"
            value={form.formData.address || ''}
            onChange={form.handleChange}
            placeholder="123 Main St, Town, ST 12345"
            className="w-full px-4 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-700 text-earth-700 dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-lsc-orange transition-colors"
          />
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
            className="flex-1 px-4 py-2 rounded-lg border border-earth-300 dark:border-earth-500 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/50 dark:hover:bg-earth-700 transition-colors disabled:opacity-50 font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={form.loading}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors disabled:opacity-50 font-medium"
          >
            {form.loading && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
            {form.loading ? 'Registering...' : 'Register Patron'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
