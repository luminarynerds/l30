/**
 * Indie Author Profile Edit Page
 * Allows authors to update their profile information
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import {
  ArrowLeft,
  AlertCircle,
  Loader2,
  CheckCircle,
  Globe,
  BookMarked,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/Button'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import {
  getMyAuthorProfile,
  updateMyAuthorProfile,
} from '@/api/indie-api'
import { useTranslation} from '@/i18n'
import { clean } from '@/lib/utils'

export default function IndieAuthorEditProfilePage(): React.ReactElement {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [formData, setFormData] = useState({
    pen_name: '',
    bio: '',
    profile_image_url: '',
    website_url: '',
    goodreads_url: '',
    amazon_author_url: '',
  })

  const [errors, setErrors] = useState<Record<string, string>>({})

  // Fetch current profile
  const { data: profile, isLoading, error } = useQuery({
    queryKey: ['author-profile-edit'],
    queryFn: getMyAuthorProfile,
  })

  // Initialize form when profile loads
  if (profile && !formData.pen_name) {
    setFormData({
      pen_name: profile.pen_name || '',
      bio: profile.bio || '',
      profile_image_url: profile.profile_image_url || '',
      website_url: profile.website_url || '',
      goodreads_url: profile.goodreads_url || '',
      amazon_author_url: profile.amazon_author_url || '',
    })
  }

  // Update profile mutation
  const updateMutation = useMutation({
    mutationFn: updateMyAuthorProfile,
    onSuccess: () => {
      toast.success(t('toast.indieAuthorEditProfile.profileUpdatedSuccessfully'))
      navigate('/indie/dashboard')
    },
    onError: (error: Error) => {
      toast.error(error.message || t('toast.indieAuthorEditProfile.failedToUpdateProfile'))
    },
  })

  if (!user) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-amber-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Sign In Required
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          Sign in to edit your author profile.
        </p>
        <Button onClick={() => navigate('/login')}>Sign In</Button>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (error || !profile) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Profile Not Found
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          {error ? 'Error loading profile' : 'You need to register as an author first.'}
        </p>
        <Button onClick={() => navigate('/indie/dashboard')}>
          Back to Dashboard
        </Button>
      </div>
    )
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }))
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: '',
      }))
    }
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.pen_name.trim()) {
      newErrors.pen_name = 'Pen name is required'
    }
    if (formData.pen_name.trim().length < 2) {
      newErrors.pen_name = 'Pen name must be at least 2 characters'
    }

    if (formData.bio && formData.bio.length > 1000) {
      newErrors.bio = 'Bio must be 1000 characters or less'
    }

    const urlPattern = /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z0-9-]+(\/.*)?$/i
    if (formData.website_url && !urlPattern.test(formData.website_url)) {
      newErrors.website_url = 'Please enter a valid website URL'
    }
    if (formData.goodreads_url && !urlPattern.test(formData.goodreads_url)) {
      newErrors.goodreads_url = 'Please enter a valid Goodreads URL'
    }
    if (formData.amazon_author_url && !urlPattern.test(formData.amazon_author_url)) {
      newErrors.amazon_author_url = 'Please enter a valid Amazon author URL'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      toast.error(t('indieAuthorEditProfile.pleaseFixTheErrorsBelow'))
      return
    }

    updateMutation.mutate(clean({
      pen_name: formData.pen_name,
      bio: formData.bio || undefined,
      profile_image_url: formData.profile_image_url || undefined,
      website_url: formData.website_url || undefined,
      goodreads_url: formData.goodreads_url || undefined,
      amazon_author_url: formData.amazon_author_url || undefined,
    }))
  }

  return (
    
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/indie/dashboard')}
          className="p-2 hover:bg-lsc-cream dark:hover:bg-earth-800 rounded-lg transition-colors"
          aria-label={t('aria.indieAuthorEditProfile.backToDashboard')}
        >
          <ArrowLeft className="w-5 h-5 text-lsc-dark dark:text-lsc-cream" />
        </button>
        <div>
          <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Edit Your Profile
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
            Help readers get to know you better
          </p>
        </div>
      </div>

      {/* Verification Status */}
      {profile.verification_status === 'verified' && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-4 flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-green-800 dark:text-green-200">
              Profile Verified
            </h3>
            <p className="text-sm text-green-700 dark:text-green-300 mt-0.5">
              Your profile has been approved. Updates will take effect immediately.
            </p>
          </div>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 space-y-6">
        {/* Pen Name */}
        <div>
          <label htmlFor="pen_name" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
            Pen Name *
          </label>
          <input
            type="text"
            id="pen_name"
            name="pen_name"
            value={formData.pen_name}
            onChange={handleChange}
            placeholder={t('placeholder.indieAuthorEditProfile.yourAuthorName')}
            className={clsx(
              'w-full px-4 py-2 rounded-lg border-2 transition-colors',
              'bg-lsc-white dark:bg-earth-700',
              'text-lsc-dark dark:text-lsc-cream',
              errors.pen_name
                ? 'border-red-500 dark:border-red-600'
                : 'border-lsc-border dark:border-earth-600 focus:border-lsc-orange'
            )}
          />
          {errors.pen_name && (
            <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.pen_name}</p>
          )}
          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">
            How you'll be credited in the library
          </p>
        </div>

        {/* Bio */}
        <div>
          <label htmlFor="bio" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
            Bio
          </label>
          <textarea
            id="bio"
            name="bio"
            value={formData.bio}
            onChange={handleChange}
            placeholder={t('indieAuthorEditProfile.tellUsAboutYourselfWhat')}
            maxLength={1000}
            rows={5}
            className={clsx(
              'w-full px-4 py-2 rounded-lg border-2 transition-colors resize-none',
              'bg-lsc-white dark:bg-earth-700',
              'text-lsc-dark dark:text-lsc-cream',
              errors.bio
                ? 'border-red-500 dark:border-red-600'
                : 'border-lsc-border dark:border-earth-600 focus:border-lsc-orange'
            )}
          />
          <div className="flex items-center justify-between mt-1">
            <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
              {formData.bio.length}/1000 characters
            </p>
            {errors.bio && (
              <p className="text-sm text-red-600 dark:text-red-400">{errors.bio}</p>
            )}
          </div>
        </div>

        {/* Profile Image URL */}
        <div>
          <label htmlFor="profile_image_url" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
            Profile Image URL
          </label>
          <input
            type="url"
            id="profile_image_url"
            name="profile_image_url"
            value={formData.profile_image_url}
            onChange={handleChange}
            placeholder={t('placeholder.indieAuthorEditProfile.httpsexamplecomyourphotojpg')}
            className={clsx(
              'w-full px-4 py-2 rounded-lg border-2 transition-colors',
              'bg-lsc-white dark:bg-earth-700',
              'text-lsc-dark dark:text-lsc-cream',
              'border-lsc-border dark:border-earth-600 focus:border-lsc-orange'
            )}
          />
          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">
            Direct link to your author photo (JPG, PNG, etc.)
          </p>
        </div>

        {/* Website */}
        <div>
          <label htmlFor="website_url" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
            <Globe className="w-4 h-4" />
            Website
          </label>
          <input
            type="url"
            id="website_url"
            name="website_url"
            value={formData.website_url}
            onChange={handleChange}
            placeholder={t('placeholder.indieAuthorEditProfile.httpsyourwebsitecom')}
            className={clsx(
              'w-full px-4 py-2 rounded-lg border-2 transition-colors',
              'bg-lsc-white dark:bg-earth-700',
              'text-lsc-dark dark:text-lsc-cream',
              errors.website_url
                ? 'border-red-500 dark:border-red-600'
                : 'border-lsc-border dark:border-earth-600 focus:border-lsc-orange'
            )}
          />
          {errors.website_url && (
            <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.website_url}</p>
          )}
        </div>

        {/* Goodreads */}
        <div>
          <label htmlFor="goodreads_url" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
            <BookMarked className="w-4 h-4" />
            Goodreads Profile
          </label>
          <input
            type="url"
            id="goodreads_url"
            name="goodreads_url"
            value={formData.goodreads_url}
            onChange={handleChange}
            placeholder={t('placeholder.indieAuthorEditProfile.httpsgoodreadscomauthorshow')}
            className={clsx(
              'w-full px-4 py-2 rounded-lg border-2 transition-colors',
              'bg-lsc-white dark:bg-earth-700',
              'text-lsc-dark dark:text-lsc-cream',
              errors.goodreads_url
                ? 'border-red-500 dark:border-red-600'
                : 'border-lsc-border dark:border-earth-600 focus:border-lsc-orange'
            )}
          />
          {errors.goodreads_url && (
            <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.goodreads_url}</p>
          )}
        </div>

        {/* Amazon */}
        <div>
          <label htmlFor="amazon_author_url" className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
            Amazon Author Page
          </label>
          <input
            type="url"
            id="amazon_author_url"
            name="amazon_author_url"
            value={formData.amazon_author_url}
            onChange={handleChange}
            placeholder={t('placeholder.indieAuthorEditProfile.httpsamazoncomauthor')}
            className={clsx(
              'w-full px-4 py-2 rounded-lg border-2 transition-colors',
              'bg-lsc-white dark:bg-earth-700',
              'text-lsc-dark dark:text-lsc-cream',
              errors.amazon_author_url
                ? 'border-red-500 dark:border-red-600'
                : 'border-lsc-border dark:border-earth-600 focus:border-lsc-orange'
            )}
          />
          {errors.amazon_author_url && (
            <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.amazon_author_url}</p>
          )}
        </div>

        {/* Form Actions */}
        <div className="flex items-center gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
          <Button
            type="submit"
            isLoading={updateMutation.isPending}
            loadingAction="save"
            className="flex-1"
          >
            Save Changes
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/indie/dashboard')}
            disabled={updateMutation.isPending}
            className="flex-1"
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  
  )
}
