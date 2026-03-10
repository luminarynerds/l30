/**
 * Indie Author Registration Page
 * Register as an indie author to upload and share ebooks
 */
import { Link } from 'react-router-dom'
import {
  User,
  Globe,
  BookOpen,
  ShieldCheck,
  AlertCircle,
  CheckCircle,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

export default function IndieAuthorRegisterPage(): React.ReactElement {
  const { user } = useAuth()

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

      {/* Registration Form - Temporarily Disabled */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 space-y-6">
        <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-xl p-8 text-center">
          <CheckCircle className="h-16 w-16 text-earth-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-earth-800 dark:text-lsc-orange-light/80 mb-2">
            Thank You for Your Interest
          </h2>
          <p className="text-lsc-orange dark:text-lsc-orange-light mb-4">
            Author registration is temporarily unavailable while we improve our submission system.
          </p>
          <p className="text-lsc-orange dark:text-lsc-orange-light text-sm">
            Want to share your book with us? Email{' '}
            <a href="mailto:indie@littleschitt.com" className="underline hover:no-underline font-medium">
              indie@littleschitt.com
            </a>{' '}
            and we'll help you get started.
          </p>
        </div>
      </div>

      {/* What happens next */}
      <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-6">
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
                PDF, EPUB, MOBI - whatever you've got. We're not picky.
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
