/**
 * Indie Author Registration Page
 * Register as an indie author to upload and share ebooks
 */
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import {
  User,
  Globe,
  BookOpen,
  ShieldCheck,
  AlertCircle,
  Loader2,
  CheckCircle,
  FileText,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import { registerAsAuthor } from '@/services/indie-api'

export default function IndieAuthorRegisterPage(): React.ReactElement {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [formData, setFormData] = useState({
    pen_name: '',
    bio: '',
    website_url: '',
    goodreads_url: '',
    amazon_author_url: '',
    agreement_accepted: false,
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [showAgreement, setShowAgreement] = useState(false)

  const registerMutation = useMutation({
    mutationFn: registerAsAuthor,
    onSuccess: () => {
      toast.success('Successfully registered as an indie author!')
      navigate('/indie/dashboard')
    },
    onError: (error: unknown) => {
      toast.error(error.message || 'Registration failed')
    },
  })

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.pen_name.trim()) {
      newErrors.pen_name = 'Pen name is required'
    } else if (formData.pen_name.length < 2) {
      newErrors.pen_name = 'Pen name must be at least 2 characters'
    }

    if (!formData.agreement_accepted) {
      newErrors.agreement = 'You must accept the author agreement'
    }

    // Validate URLs if provided
    const urlPattern = /^https?:\/\/.+/
    if (formData.website_url && !urlPattern.test(formData.website_url)) {
      newErrors.website_url = 'Please enter a valid URL (starting with http:// or https://)'
    }
    if (formData.goodreads_url && !urlPattern.test(formData.goodreads_url)) {
      newErrors.goodreads_url = 'Please enter a valid URL'
    }
    if (formData.amazon_author_url && !urlPattern.test(formData.amazon_author_url)) {
      newErrors.amazon_author_url = 'Please enter a valid URL'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (validateForm()) {
      const data: Parameters<typeof registerAsAuthor>[0] = {
        pen_name: formData.pen_name.trim(),
        agreement_accepted: formData.agreement_accepted,
      }
      if (formData.bio.trim()) data.bio = formData.bio.trim()
      if (formData.website_url.trim()) data.website_url = formData.website_url.trim()
      if (formData.goodreads_url.trim()) data.goodreads_url = formData.goodreads_url.trim()
      if (formData.amazon_author_url.trim()) data.amazon_author_url = formData.amazon_author_url.trim()
      registerMutation.mutate(data)
    }
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-amber-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Sign In Required
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          You need to be signed in to register as an indie author.
        </p>
        <Link
          to="/login"
          className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
        >
          Sign In
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <div className="inline-flex items-center justify-center p-3 bg-lsc-orange/10 rounded-full mb-4">
          <User className="w-8 h-8 text-lsc-orange" />
        </div>
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Share Your Stories With Us
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
          We believe everyone has a story worth telling. You wrote a book? That's amazing.
          Let's get it on our shelves (digital ones, anyway) so your neighbors can read it.
        </p>
      </div>

      {/* Benefits */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4 text-center">
          <BookOpen className="w-8 h-8 mx-auto mb-2 text-lsc-orange" />
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Real Readers</h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
            People who actually finish books. Wild, we know.
          </p>
        </div>
        <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4 text-center">
          <ShieldCheck className="w-8 h-8 mx-auto mb-2 text-lsc-orange" />
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">No Cost</h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
            Free. Always has been. We're a library, remember?
          </p>
        </div>
        <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4 text-center">
          <Globe className="w-8 h-8 mx-auto mb-2 text-lsc-orange" />
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Local Love</h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
            Your book, recommended by someone who knows you
          </p>
        </div>
      </div>

      {/* Registration Form */}
      <form onSubmit={handleSubmit} className="bg-lsc-white dark:bg-earth-800 rounded-2xl p-6 space-y-6">
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Author Profile
        </h2>

        {/* Pen Name */}
        <div>
          <label htmlFor="pen_name" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
            Pen Name / Author Name <span className="text-red-500">*</span>
          </label>
          <input
            id="pen_name"
            type="text"
            value={formData.pen_name}
            onChange={(e) => setFormData({ ...formData, pen_name: e.target.value })}
            placeholder="How readers will see your name"
            className={clsx(
              'w-full px-4 py-2 rounded-lg border bg-lsc-white dark:bg-earth-900',
              errors.pen_name
                ? 'border-red-500 focus:ring-red-500'
                : 'border-lsc-border dark:border-earth-700 focus:ring-lsc-orange'
            )}
          />
          {errors.pen_name && (
            <p className="mt-1 text-sm text-red-500">{errors.pen_name}</p>
          )}
        </div>

        {/* Bio */}
        <div>
          <label htmlFor="bio" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
            Author Bio
          </label>
          <textarea
            id="bio"
            value={formData.bio}
            onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
            placeholder="Tell readers about yourself and your writing..."
            rows={4}
            maxLength={5000}
            className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 focus:ring-lsc-orange"
          />
          <p className="mt-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
            {formData.bio.length}/5000 characters
          </p>
        </div>

        {/* External Links */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
            External Links (Optional)
            <span className="font-normal text-lsc-dark/70 dark:text-lsc-cream/70 ml-2">
              These help verify your author identity
            </span>
          </h3>

          <div>
            <label htmlFor="website_url" className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">
              Personal Website
            </label>
            <input
              id="website_url"
              type="url"
              value={formData.website_url}
              onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
              placeholder="https://yourwebsite.com"
              className={clsx(
                'w-full px-4 py-2 rounded-lg border bg-lsc-white dark:bg-earth-900',
                errors.website_url
                  ? 'border-red-500'
                  : 'border-lsc-border dark:border-earth-700'
              )}
            />
            {errors.website_url && (
              <p className="mt-1 text-sm text-red-500">{errors.website_url}</p>
            )}
          </div>

          <div>
            <label htmlFor="goodreads_url" className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">
              Goodreads Author Profile
            </label>
            <input
              id="goodreads_url"
              type="url"
              value={formData.goodreads_url}
              onChange={(e) => setFormData({ ...formData, goodreads_url: e.target.value })}
              placeholder="https://goodreads.com/author/..."
              className={clsx(
                'w-full px-4 py-2 rounded-lg border bg-lsc-white dark:bg-earth-900',
                errors.goodreads_url
                  ? 'border-red-500'
                  : 'border-lsc-border dark:border-earth-700'
              )}
            />
            {errors.goodreads_url && (
              <p className="mt-1 text-sm text-red-500">{errors.goodreads_url}</p>
            )}
          </div>

          <div>
            <label htmlFor="amazon_author_url" className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-1">
              Amazon Author Page
            </label>
            <input
              id="amazon_author_url"
              type="url"
              value={formData.amazon_author_url}
              onChange={(e) => setFormData({ ...formData, amazon_author_url: e.target.value })}
              placeholder="https://amazon.com/author/..."
              className={clsx(
                'w-full px-4 py-2 rounded-lg border bg-lsc-white dark:bg-earth-900',
                errors.amazon_author_url
                  ? 'border-red-500'
                  : 'border-lsc-border dark:border-earth-700'
              )}
            />
            {errors.amazon_author_url && (
              <p className="mt-1 text-sm text-red-500">{errors.amazon_author_url}</p>
            )}
          </div>
        </div>

        {/* Author Agreement */}
        <div className="border border-lsc-border dark:border-earth-700 rounded-lg p-4 space-y-3">
          <div className="flex items-start gap-3">
            <input
              id="agreement"
              type="checkbox"
              checked={formData.agreement_accepted}
              onChange={(e) => setFormData({ ...formData, agreement_accepted: e.target.checked })}
              className="mt-1 w-4 h-4 rounded text-lsc-orange focus:ring-lsc-orange"
            />
            <label htmlFor="agreement" className="text-sm text-lsc-dark dark:text-lsc-cream">
              I agree to the{' '}
              <button
                type="button"
                onClick={() => setShowAgreement(!showAgreement)}
                className="text-lsc-orange hover:underline inline-flex items-center gap-1"
              >
                <FileText className="w-3 h-3" />
                Indie Author Agreement
              </button>
            </label>
          </div>
          {errors.agreement && (
            <p className="text-sm text-red-500">{errors.agreement}</p>
          )}

          {showAgreement && (
            <div className="mt-3 p-4 bg-lsc-cream dark:bg-earth-900 rounded-lg text-sm text-lsc-dark/80 dark:text-lsc-cream/80 space-y-2 max-h-64 overflow-y-auto">
              <h4 className="font-semibold">Indie Author Agreement v1.0</h4>
              <p>By registering as an indie author, you agree to the following:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Original Work:</strong> You certify that all content you upload is your original work or you have the rights to distribute it.</li>
                <li><strong>No Plagiarism:</strong> You will not upload plagiarized, stolen, or public domain works claiming them as your own.</li>
                <li><strong>Content Guidelines:</strong> Your content will not contain illegal material, hate speech, or content that violates our community guidelines.</li>
                <li><strong>Accurate Metadata:</strong> You will provide accurate titles, descriptions, and content ratings for your ebooks.</li>
                <li><strong>Review Process:</strong> You understand that all submissions are subject to AI and human review before publication.</li>
                <li><strong>Removal Rights:</strong> The library reserves the right to remove any content that violates these terms.</li>
                <li><strong>DMCA Compliance:</strong> You will respond promptly to any copyright concerns and the library will comply with DMCA takedown requests.</li>
                <li><strong>Non-Exclusive:</strong> This is a non-exclusive license. You retain all rights to your work and may publish elsewhere.</li>
              </ul>
              <p className="pt-2">
                Violation of these terms may result in removal of your author privileges and content.
              </p>
            </div>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={registerMutation.isPending}
          className="w-full py-3 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {registerMutation.isPending ? (
            <>
              <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
              Registering...
            </>
          ) : (
            <>
              <CheckCircle className="w-5 h-5" />
              Register as Author
            </>
          )}
        </button>
      </form>

      {/* What happens next */}
      <div className="bg-lsc-cream dark:bg-earth-800 rounded-2xl p-6">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          So What Happens After You Sign Up?
        </h2>
        <ol className="space-y-3">
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-lsc-orange text-white rounded-full flex items-center justify-center text-sm font-medium">
              1
            </span>
            <div>
              <p className="font-medium text-lsc-dark dark:text-lsc-cream">We Say Hello</p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                Our staff reviews your profile. Usually takes a day or two. We're thorough, not slow.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-lsc-orange text-white rounded-full flex items-center justify-center text-sm font-medium">
              2
            </span>
            <div>
              <p className="font-medium text-lsc-dark dark:text-lsc-cream">Upload Your Book</p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                PDF, EPUB, MOBI — whatever you've got. We're not picky.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-lsc-orange text-white rounded-full flex items-center justify-center text-sm font-medium">
              3
            </span>
            <div>
              <p className="font-medium text-lsc-dark dark:text-lsc-cream">Quick Quality Check</p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                Our robots (and humans) make sure everything looks good. No spam, no scams.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-lsc-orange text-white rounded-full flex items-center justify-center text-sm font-medium">
              4
            </span>
            <div>
              <p className="font-medium text-lsc-dark dark:text-lsc-cream">You're Published!</p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                Your book goes live. Tell your mom. She'll be so proud.
              </p>
            </div>
          </li>
        </ol>
      </div>
    </div>
  )
}
