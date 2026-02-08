import { useState, useEffect, useRef } from 'react'
import { Loader2 } from 'lucide-react'

export interface EventFormData {
  title: string
  description: string
  category: string
  audience: string
  location: string
  start_time: string
  end_time: string
  registration_required: boolean
  max_attendees: string
}

interface EventFormProps {
  onSubmit: (data: EventFormData) => Promise<void>
  onCancel: () => void
  initialData?: Partial<EventFormData> | undefined
  isSubmitting?: boolean
}

interface FormErrors {
  title?: string
  start_time?: string
  end_time?: string
  max_attendees?: string
}

export default function EventForm({ onSubmit, onCancel, initialData, isSubmitting = false }: EventFormProps): React.ReactElement {
  const [formData, setFormData] = useState<EventFormData>({
    title: initialData?.title || '',
    description: initialData?.description || '',
    category: initialData?.category || '',
    audience: initialData?.audience || '',
    location: initialData?.location || '',
    start_time: initialData?.start_time || '',
    end_time: initialData?.end_time || '',
    registration_required: initialData?.registration_required || false,
    max_attendees: initialData?.max_attendees || '',
  })

  const [errors, setErrors] = useState<FormErrors>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  // Track if this is the initial mount to avoid uncontrolled->controlled issues
  const isInitialMount = useRef(true)

  useEffect(() => {
    // Skip the first render since we already initialized from initialData
    if (isInitialMount.current) {
      isInitialMount.current = false
      return
    }

    if (initialData) {
      const newFormData = {
        title: initialData.title || '',
        description: initialData.description || '',
        category: initialData.category || '',
        audience: initialData.audience || '',
        location: initialData.location || '',
        start_time: initialData.start_time || '',
        end_time: initialData.end_time || '',
        registration_required: initialData.registration_required || false,
        max_attendees: initialData.max_attendees || '',
      }
      setFormData(newFormData)
      // Reset touched state when data changes
      setTouched({})
      setErrors({})
    }
  }, [initialData])

  const validateField = (name: string, value: string | boolean): string | undefined => {
    switch (name) {
      case 'title':
        if (typeof value === 'string' && value.trim().length < 1) {
          return 'Title is required'
        }
        break
      case 'start_time':
        if (typeof value === 'string' && value) {
          const startDate = new Date(value)
          const now = new Date()
          if (startDate <= now) {
            return 'Start time must be in the future'
          }
        }
        break
      case 'end_time':
        if (typeof value === 'string' && value && formData.start_time) {
          const startDate = new Date(formData.start_time)
          const endDate = new Date(value)
          if (endDate <= startDate) {
            return 'End time must be after start time'
          }
        }
        break
      case 'max_attendees':
        if (typeof value === 'string' && value) {
          const num = parseInt(value, 10)
          if (isNaN(num) || num < 1) {
            return 'Max attendees must be a positive number'
          }
        }
        break
    }
    return undefined
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    const newValue = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value

    setFormData(prev => ({
      ...prev,
      [name]: newValue,
    }))

    if (touched[name]) {
      const error = validateField(name, newValue)
      setErrors(prev => ({
        ...prev,
        [name]: error,
      }))
    }
  }

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    const fieldValue = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value

    setTouched(prev => ({
      ...prev,
      [name]: true,
    }))

    const error = validateField(name, fieldValue)
    setErrors(prev => ({
      ...prev,
      [name]: error,
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const newErrors: FormErrors = {}
    const requiredFields = ['title', 'start_time']

    requiredFields.forEach(field => {
      const error = validateField(field, formData[field as keyof EventFormData])
      if (error) {
        newErrors[field as keyof FormErrors] = error
      }
    })

    if (formData.end_time) {
      const error = validateField('end_time', formData.end_time)
      if (error) {
        newErrors.end_time = error
      }
    }

    if (formData.max_attendees) {
      const error = validateField('max_attendees', formData.max_attendees)
      if (error) {
        newErrors.max_attendees = error
      }
    }

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required'
    }

    if (!formData.start_time) {
      newErrors.start_time = 'Start time is required'
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      setTouched({
        title: true,
        start_time: true,
        end_time: !!formData.end_time,
        max_attendees: !!formData.max_attendees,
      })
      return
    }

    await onSubmit(formData)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="title"
          className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1"
        >
          Event Title <span className="text-red-600" aria-label="required">*</span>
        </label>
        <input
          type="text"
          id="title"
          name="title"
          required
          value={formData.title}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={touched.title && !!errors.title}
          aria-describedby={touched.title && errors.title ? 'title-error' : undefined}
          maxLength={500}
          className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          placeholder="Story Time for Kids"
        />
        {touched.title && errors.title && (
          <p id="title-error" className="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">
            {errors.title}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="description"
          className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1"
        >
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          value={formData.description}
          onChange={handleChange}
          maxLength={10000}
          className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          placeholder="Event details and what to expect..."
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="category"
            className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1"
          >
            Category
          </label>
          <select
            id="category"
            name="category"
            value={formData.category}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          >
            <option value="">Select a category...</option>
            <option value="Business">Business</option>
            <option value="Makerspace">Makerspace</option>
            <option value="Storytime">Storytime</option>
            <option value="Book Club">Book Club</option>
            <option value="Tech Class">Tech Class</option>
            <option value="Workshop">Workshop</option>
            <option value="Reading">Reading</option>
            <option value="Community">Community</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="audience"
            className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1"
          >
            Audience
          </label>
          <select
            id="audience"
            name="audience"
            value={formData.audience}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          >
            <option value="">Select an audience...</option>
            <option value="Children">Children</option>
            <option value="Teens">Teens</option>
            <option value="Adults">Adults</option>
            <option value="Seniors">Seniors</option>
            <option value="Families">Families</option>
            <option value="Beginner">Beginner</option>
            <option value="All Levels">All Levels</option>
            <option value="All Ages">All Ages</option>
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="location"
          className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1"
        >
          Location
        </label>
        <input
          type="text"
          id="location"
          name="location"
          value={formData.location}
          onChange={handleChange}
          maxLength={500}
          className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          placeholder="Main Reading Room"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="start_time"
            className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1"
          >
            Start Time <span className="text-red-600" aria-label="required">*</span>
          </label>
          <input
            type="datetime-local"
            id="start_time"
            name="start_time"
            required
            value={formData.start_time}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={touched.start_time && !!errors.start_time}
            aria-describedby={touched.start_time && errors.start_time ? 'start-time-error' : undefined}
            className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          />
          {touched.start_time && errors.start_time && (
            <p id="start-time-error" className="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">
              {errors.start_time}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="end_time"
            className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1"
          >
            End Time
          </label>
          <input
            type="datetime-local"
            id="end_time"
            name="end_time"
            value={formData.end_time}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={touched.end_time && !!errors.end_time}
            aria-describedby={touched.end_time && errors.end_time ? 'end-time-error' : undefined}
            className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          />
          {touched.end_time && errors.end_time && (
            <p id="end-time-error" className="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">
              {errors.end_time}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="registration_required"
          name="registration_required"
          checked={formData.registration_required}
          onChange={handleChange}
          className="w-4 h-4 text-lsc-orange border-lsc-border dark:border-earth-700 rounded focus:ring-2 focus:ring-lsc-orange"
        />
        <label
          htmlFor="registration_required"
          className="text-sm font-medium text-lsc-dark dark:text-lsc-cream/80"
        >
          Registration Required
        </label>
      </div>

      {formData.registration_required && (
        <div>
          <label
            htmlFor="max_attendees"
            className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1"
          >
            Max Attendees <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">(optional, leave empty for unlimited)</span>
          </label>
          <input
            type="number"
            id="max_attendees"
            name="max_attendees"
            min="1"
            value={formData.max_attendees}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={touched.max_attendees && !!errors.max_attendees}
            aria-describedby={touched.max_attendees && errors.max_attendees ? 'max-attendees-error' : undefined}
            className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            placeholder="25"
          />
          {touched.max_attendees && errors.max_attendees && (
            <p id="max-attendees-error" className="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">
              {errors.max_attendees}
            </p>
          )}
        </div>
      )}

      <div className="flex gap-3 pt-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 rounded-2xl hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange text-white rounded-2xl transition-colors flex items-center justify-center gap-2"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
              Saving...
            </>
          ) : (
            initialData ? 'Update Event' : 'Create Event'
          )}
        </button>
      </div>
    </form>
  )
}
