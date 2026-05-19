/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useCallback } from 'react'
import { Mail } from 'lucide-react'
import { useTranslation } from '../../i18n/I18nContext'
import { subscribeToNewsletter } from '@/api/marketing-api'

type SubscribeStatus = 'idle' | 'submitting' | 'success' | 'error'

export function FooterNewsletterForm() {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<SubscribeStatus>('idle')

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || status === 'submitting') return
    setStatus('submitting')
    try {
      await subscribeToNewsletter({ email, consent_source: 'newsletter_form' })
      setStatus('success')
      setEmail('')
    } catch {
      setStatus('error')
    }
  }, [email, status])

  return (
    <div data-focus-hide className="border-t border-[#2A2A28] pt-6 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
        <div className="flex items-center gap-3 sm:flex-1">
          <Mail aria-hidden="true" className="w-5 h-5 text-[#A8A8A2] shrink-0" />
          <div>
            <p className="text-sm text-white font-medium">{t('footer.stayUpdated')}</p>
            <p className="text-xs text-[#908F89] mt-0.5">{t('footer.newsletterDesc')}</p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="flex gap-2 w-full sm:w-auto sm:max-w-md" noValidate>
          <label htmlFor="footer-newsletter-email" className="sr-only">{t('footer.emailPlaceholder')}</label>
          <input
            id="footer-newsletter-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('footer.emailPlaceholder')}
            disabled={status === 'submitting'}
            aria-describedby="footer-newsletter-status"
            className="flex-1 min-w-0 bg-[#1a1a1a] text-white text-sm px-3 py-2 rounded-lg border border-[#2A2A28] placeholder:text-[#6B6B66] focus:outline-none focus:border-lsc-rose disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={status === 'submitting' || !email}
            className="px-4 py-2 bg-lsc-rose hover:bg-status-warning-600 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {status === 'submitting' ? t('footer.subscribing') : t('footer.subscribe')}
          </button>
        </form>
      </div>
      <p id="footer-newsletter-status" role="status" aria-live="polite" className="text-xs mt-2 min-h-[1rem]">
        {status === 'success' && <span className="text-[#4ADE80]">{t('footer.subscribeSuccess')}</span>}
        {status === 'error' && <span className="text-[#E8836A]">{t('footer.subscribeError')}</span>}
      </p>
    </div>
  )
}
