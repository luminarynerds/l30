/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Sparkles, CheckCircle, XCircle, BookOpen, Users, Calendar, Search } from 'lucide-react'
import { useTranslation } from '@/i18n'
import { useBranding } from '@/contexts/BrandingContext'
import { fetchApi } from '@/api/fetchApi'

export default function BetaInvitePage() {
  const branding = useBranding()
  const { t } = useTranslation()
  const { code } = useParams<{ code: string }>()
  const [status, setStatus] = useState<'loading' | 'valid' | 'invalid'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!code) { setStatus('invalid'); setMessage('No invite code provided'); return }

    fetchApi(`/beta-invites/validate/${code}`)
      .then((data: { valid: boolean; message: string }) => {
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
    <div className="min-h-screen bg-gradient-to-b from-lsc-cream to-white dark:from-lsc-dark dark:to-earth-900">
      <div className="max-w-2xl mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="w-16 h-16 bg-lsc-rose/10 rounded-xl flex items-center justify-center mx-auto mb-6">
            <Sparkles className="w-8 h-8 text-lsc-rose" />
          </div>
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
            You're Invited to the Beta
          </h1>
          <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/70">
            {branding.library_name}
          </p>
        </div>

        {/* Status */}
        {status === 'loading' && (
          <div className="text-center py-8">
            <div className="w-8 h-8 border-2 border-lsc-rose border-t-transparent rounded-full motion-safe:animate-spin mx-auto mb-4" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Verifying your invite...</p>
          </div>
        )}

        {status === 'invalid' && (
          <div className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl p-6 text-center mb-8">
            <XCircle className="w-10 h-10 text-status-danger-500 mx-auto mb-3" />
            <h2 className="font-serif text-lg font-semibold text-status-danger-700 dark:text-status-danger-300 mb-1">Invite Not Valid</h2>
            <p className="text-status-danger-600/70 dark:text-status-danger-400/70">{message}</p>
          </div>
        )}

        {status === 'valid' && (
          <>
            <div className="bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-xl p-6 text-center mb-8">
              <CheckCircle className="w-10 h-10 text-status-success-500 mx-auto mb-3" />
              <h2 className="font-serif text-lg font-semibold text-status-success-700 dark:text-status-success-300 mb-1">{message}</h2>
              <p className="text-status-success-600/70 dark:text-status-success-400/70">{t('betaInvite.createAnAccountToGet')}</p>
            </div>

            {/* Features preview */}
            <div className="grid grid-cols-2 gap-4 mb-8">
              {features.map((f) => {
                const Icon = f.icon
                return (
                  <div key={f.title} className="p-4 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700">
                    <Icon className="w-6 h-6 text-lsc-rose mb-2" />
                    <h3 className="font-medium text-lsc-dark dark:text-lsc-cream text-sm">{f.title}</h3>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 mt-1">{f.desc}</p>
                  </div>
                )
              })}
            </div>

            {/* CTA */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to={`/register?invite=${code}`}
                className="flex-1 text-center px-6 py-3 bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 transition-colors font-medium"
              >
                Create Account
              </Link>
              <Link
                to={`/login?invite=${code}`}
                className="flex-1 text-center px-6 py-3 border-2 border-lsc-rose text-lsc-rose rounded-lg hover:bg-lsc-rose/5 transition-colors font-medium"
              >
                Already Have an Account
              </Link>
            </div>

            <p className="text-center text-xs text-lsc-dark/70 dark:text-lsc-cream/60 mt-6">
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
