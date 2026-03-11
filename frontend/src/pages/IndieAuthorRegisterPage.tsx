/**
 * Indie Author Registration Page
 * Register as an indie author to upload and share ebooks
 */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import {
  User,
  Globe,
  BookOpen,
  ShieldCheck,
  AlertCircle,
  CheckCircle,
  Loader2,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/i18n'
import { registerAsAuthor, getFiscalSponsorInfo } from '@/api/domains/content/indie-api'

export default function IndieAuthorRegisterPage(): React.ReactElement {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [penName, setPenName] = useState('')
  const [bio, setBio] = useState('')
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [agreementAccepted, setAgreementAccepted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const { t } = useTranslation()

  const sponsorQuery = useQuery({
    queryKey: ['indie', 'fiscal-sponsor'],
    queryFn: getFiscalSponsorInfo,
  })

  if (!user) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-amber-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          {t('indieAuthorRegister.signInRequired')}
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          {t('indieAuthorRegister.signInRequiredDesc')}
        </p>
        <Link
          to="/login"
          className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
        >
          {t('indieAuthorRegister.signIn')}
        </Link>
      </div>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!penName.trim() || !agreementAccepted) return

    setSubmitting(true)
    setError(null)
    try {
      await registerAsAuthor({
        pen_name: penName.trim(),
        bio: bio.trim() || undefined,
        website_url: websiteUrl.trim() || undefined,
        agreement_accepted: agreementAccepted,
      })
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('indieAuthorRegister.registrationFailed'))
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          {t('indieAuthorRegister.youreIn')}
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          {t('indieAuthorRegister.youreInDesc')}
        </p>
        <Link
          to="/indie/dashboard"
          className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
        >
          {t('indieAuthorRegister.goToDashboard')}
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
          {t('indieAuthorRegister.shareYourStories')}
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
          {t('indieAuthorRegister.shareYourStoriesDesc')}
        </p>
      </div>

      {/* Benefits */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4 text-center">
          <BookOpen className="w-8 h-8 mx-auto mb-2 text-lsc-orange" />
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{t('indieAuthorRegister.realReaders')}</h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
            {t('indieAuthorRegister.realReadersDesc')}
          </p>
        </div>
        <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4 text-center">
          <ShieldCheck className="w-8 h-8 mx-auto mb-2 text-lsc-orange" />
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{t('indieAuthorRegister.youGetPaid')}</h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
            {t('indieAuthorRegister.youGetPaidDesc')}{' '}
            {sponsorQuery.data?.sponsor_name
              ? t('indieAuthorRegister.youGetPaidSponsor', { sponsor: sponsorQuery.data.sponsor_name })
              : t('indieAuthorRegister.youGetPaidDefault')}
          </p>
        </div>
        <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4 text-center">
          <Globe className="w-8 h-8 mx-auto mb-2 text-lsc-orange" />
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{t('indieAuthorRegister.beyondYourZipCode')}</h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
            {t('indieAuthorRegister.beyondYourZipCodeDesc')}
          </p>
        </div>
      </div>

      {/* Registration Form */}
      <form onSubmit={handleSubmit} className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 space-y-5">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          {t('indieAuthorRegister.authorRegistration')}
        </h2>

        {error && (
          <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}

        <div>
          <label htmlFor="pen-name" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
            {t('indieAuthorRegister.penName')} <span className="text-red-500">*</span>
          </label>
          <input
            id="pen-name"
            type="text"
            required
            value={penName}
            onChange={(e) => setPenName(e.target.value)}
            placeholder={t('indieAuthorRegister.penNamePlaceholder')}
            className="w-full px-4 py-2.5 rounded-lg border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/40 dark:placeholder:text-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
          />
        </div>

        <div>
          <label htmlFor="bio" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
            {t('indieAuthorRegister.bio')}
          </label>
          <textarea
            id="bio"
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder={t('indieAuthorRegister.bioPlaceholder')}
            className="w-full px-4 py-2.5 rounded-lg border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/40 dark:placeholder:text-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-orange resize-y"
          />
        </div>

        <div>
          <label htmlFor="website" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
            {t('indieAuthorRegister.website')}
          </label>
          <input
            id="website"
            type="url"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            placeholder="https://yourwebsite.com"
            className="w-full px-4 py-2.5 rounded-lg border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/40 dark:placeholder:text-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
          />
        </div>

        <div className="flex items-start gap-3">
          <input
            id="agreement"
            type="checkbox"
            checked={agreementAccepted}
            onChange={(e) => setAgreementAccepted(e.target.checked)}
            className="mt-1 w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
            required
          />
          <label htmlFor="agreement" className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
            {t('indieAuthorRegister.agreementText')}{' '}
            <Link to="/terms" className="text-lsc-orange dark:text-lsc-orange-light hover:underline">
              {t('indieAuthorRegister.termsOfService')}
            </Link>
            {' '}{t('indieAuthorRegister.agreementSuffix')}
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting || !penName.trim() || !agreementAccepted}
          className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {t('indieAuthorRegister.submitting')}
            </>
          ) : (
            t('indieAuthorRegister.registerAsAuthor')
          )}
        </button>
      </form>

      {/* What happens next */}
      <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-6">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          {t('indieAuthorRegister.whatHappensNext')}
        </h2>
        <ol className="space-y-3">
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-lsc-orange text-white rounded-full flex items-center justify-center text-sm font-medium">
              1
            </span>
            <div>
              <p className="font-medium text-lsc-dark dark:text-lsc-cream">{t('indieAuthorRegister.step1Title')}</p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                {t('indieAuthorRegister.step1Desc')}
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-lsc-orange text-white rounded-full flex items-center justify-center text-sm font-medium">
              2
            </span>
            <div>
              <p className="font-medium text-lsc-dark dark:text-lsc-cream">{t('indieAuthorRegister.step2Title')}</p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                {t('indieAuthorRegister.step2Desc')}
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-lsc-orange text-white rounded-full flex items-center justify-center text-sm font-medium">
              3
            </span>
            <div>
              <p className="font-medium text-lsc-dark dark:text-lsc-cream">{t('indieAuthorRegister.step3Title')}</p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                {t('indieAuthorRegister.step3Desc')}
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-lsc-orange text-white rounded-full flex items-center justify-center text-sm font-medium">
              4
            </span>
            <div>
              <p className="font-medium text-lsc-dark dark:text-lsc-cream">{t('indieAuthorRegister.step4Title')}</p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                {t('indieAuthorRegister.step4Desc')}
              </p>
            </div>
          </li>
        </ol>
      </div>
    </div>
  )
}
