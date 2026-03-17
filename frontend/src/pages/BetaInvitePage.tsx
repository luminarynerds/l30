import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { Sparkles, CheckCircle, XCircle, BookOpen, Users, Calendar, Search } from 'lucide-react'
import { useTranslation } from '@/i18n'
import { libraryConfig } from '../config/library'

export default function BetaInvitePage() {
  const { t } = useTranslation()
  const { code } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const [status, setStatus] = useState<'loading' | 'valid' | 'invalid'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!code) { setStatus('invalid'); setMessage('No invite code provided'); return }

    fetch(`/api/v1/beta-invites/validate/${code}`)
      .then(res => res.json())
      .then(data => {
        setStatus(data.valid ? 'valid' : 'invalid')
        setMessage(data.message)
      })
      .catch(() => {
        setStatus('invalid')
        setMessage('Could not verify invite code')
      })
  }, [code])

  const features = [
    { icon: Search, title: 'Full Catalog', desc: 'Search and browse our entire collection' },
    { icon: BookOpen, title: 'Digital Resources', desc: 'Access e-books, audiobooks, and databases' },
    { icon: Calendar, title: 'Events & Programs', desc: 'Discover and register for library events' },
    { icon: Users, title: 'Community', desc: 'Reading challenges, book clubs, and more' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-cream to-white dark:from-brand-dark dark:to-earth-900">
      <div className="max-w-2xl mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="w-16 h-16 bg-brand-accent/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Sparkles className="w-8 h-8 text-brand-accent" />
          </div>
          <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream mb-3">
            You're Invited to the Beta
          </h1>
          <p className="text-lg text-brand-dark/70 dark:text-brand-cream/70">
            {libraryConfig.city}
          </p>
        </div>

        {/* Status */}
        {status === 'loading' && (
          <div className="text-center py-8">
            <div className="w-8 h-8 border-2 border-brand-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-brand-dark/60 dark:text-brand-cream/60">Verifying your invite...</p>
          </div>
        )}

        {status === 'invalid' && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6 text-center mb-8">
            <XCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
            <h2 className="text-lg font-semibold text-red-700 dark:text-red-300 mb-1">Invite Not Valid</h2>
            <p className="text-red-600/70 dark:text-red-400/70">{message}</p>
          </div>
        )}

        {status === 'valid' && (
          <>
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-6 text-center mb-8">
              <CheckCircle className="w-10 h-10 text-green-500 mx-auto mb-3" />
              <h2 className="text-lg font-semibold text-green-700 dark:text-green-300 mb-1">{message}</h2>
              <p className="text-green-600/70 dark:text-green-400/70">{t('betaInvite.createAnAccountToGet')}</p>
            </div>

            {/* Features preview */}
            <div className="grid grid-cols-2 gap-4 mb-8">
              {features.map((f) => {
                const Icon = f.icon
                return (
                  <div key={f.title} className="p-4 bg-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
                    <Icon className="w-6 h-6 text-brand-accent mb-2" />
                    <h3 className="font-medium text-brand-dark dark:text-brand-cream text-sm">{f.title}</h3>
                    <p className="text-xs text-brand-dark/60 dark:text-brand-cream/60 mt-1">{f.desc}</p>
                  </div>
                )
              })}
            </div>

            {/* CTA */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to={`/register?invite=${code}`}
                className="flex-1 text-center px-6 py-3 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 transition-colors font-medium"
              >
                Create Account
              </Link>
              <Link
                to={`/login?invite=${code}`}
                className="flex-1 text-center px-6 py-3 border-2 border-brand-accent text-brand-accent rounded-lg hover:bg-brand-accent/5 transition-colors font-medium"
              >
                Already Have an Account
              </Link>
            </div>

            <p className="text-center text-xs text-brand-dark/40 dark:text-brand-cream/40 mt-6">
              Beta access is limited. By joining, you agree to our{' '}
              <Link to="/terms" className="underline">Terms</Link> and{' '}
              <Link to="/privacy" className="underline">Privacy Policy</Link>.
            </p>
          </>
        )}
      </div>
    </div>
  )
}
