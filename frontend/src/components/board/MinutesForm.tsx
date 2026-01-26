import React, { useState } from 'react'
import { X, Loader2 } from 'lucide-react'
import type { MeetingMinutes } from './MinutesSection'

interface MinutesFormProps {
  minutes?: MeetingMinutes | null
  onSubmit: (data: any) => Promise<void>
  onCancel: () => void
  loading?: boolean
}

export default function MinutesForm({
  minutes,
  onSubmit,
  onCancel,
  loading = false,
}: MinutesFormProps): React.ReactElement {
  const [formData, setFormData] = useState({
    meeting_id: minutes?.meeting_id || undefined,
    title: minutes?.title || '',
    content: minutes?.content || '',
    action_items: minutes?.action_items || '',
    attendees: minutes?.attendees || '',
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  const validate = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required'
    }
    if (!formData.content.trim()) {
      newErrors.content = 'Minutes content is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validate()) return

    try {
      setSubmitting(true)
      await onSubmit(formData)
    } finally {
      setSubmitting(false)
    }
  }

  const isLoading = submitting || loading

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-earth-800 rounded-2xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-earth-800 border-b border-lsc-200 dark:border-earth-700 p-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
            {minutes ? 'Edit Meeting Minutes' : 'Create Meeting Minutes'}
          </h2>
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="p-2 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors disabled:opacity-50"
          >
            <X className="w-6 h-6 text-lsc-dark dark:text-lsc-cream" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
              Title *
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              disabled={isLoading}
              className={`w-full px-4 py-2 rounded-lg border ${
                errors.title
                  ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                  : 'border-lsc-200 dark:border-earth-700'
              } bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange disabled:opacity-50`}
              placeholder="Board Meeting Minutes - January 2026"
            />
            {errors.title && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.title}</p>
            )}
          </div>

          {/* Attendees */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
              Attendees
            </label>
            <input
              type="text"
              name="attendees"
              value={formData.attendees}
              onChange={handleChange}
              disabled={isLoading}
              className="w-full px-4 py-2 rounded-lg border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange disabled:opacity-50"
              placeholder="List of attendees present"
            />
          </div>

          {/* Minutes Content */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
              Meeting Minutes *
            </label>
            <textarea
              name="content"
              value={formData.content}
              onChange={handleChange}
              disabled={isLoading}
              rows={8}
              className={`w-full px-4 py-2 rounded-lg border ${
                errors.content
                  ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                  : 'border-lsc-200 dark:border-earth-700'
              } bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange disabled:opacity-50 font-mono text-sm`}
              placeholder="Document the key discussion points, decisions made, and outcomes from the meeting..."
            />
            {errors.content && (
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.content}</p>
            )}
          </div>

          {/* Action Items */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
              Action Items
            </label>
            <textarea
              name="action_items"
              value={formData.action_items}
              onChange={handleChange}
              disabled={isLoading}
              rows={5}
              className="w-full px-4 py-2 rounded-lg border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange disabled:opacity-50 font-mono text-sm"
              placeholder="List action items assigned:&#10;1. [Owner] - [Action] - [Due Date]&#10;2. [Owner] - [Action] - [Due Date]"
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-4 border-t border-lsc-200 dark:border-earth-700">
            <button
              type="button"
              onClick={onCancel}
              disabled={isLoading}
              className="flex-1 px-4 py-2 rounded-lg border border-lsc-200 dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors disabled:opacity-50 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              {isLoading && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
              {minutes ? 'Update Minutes' : 'Create Minutes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
