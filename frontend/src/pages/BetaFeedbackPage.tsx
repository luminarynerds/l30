import { useMemo, useState } from 'react'
import { MessageSquare, Bug, Lightbulb, HelpCircle, Heart, Send, CheckCircle } from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { API_BASE } from '@/api/types'
import { useTranslation } from '@/i18n'

export default function BetaFeedbackPage() {
  const { t } = useTranslation()

  const FEEDBACK_TYPES = useMemo(() => [
    { value: 'BUG', label: 'Bug Report', icon: Bug, description: t('betaFeedback.somethingIsBrokenOrNot') },
    { value: 'SUGGESTION', label: 'Suggestion', icon: Lightbulb, description: t('betaFeedback.anIdeaToMakeThings') },
    { value: 'CONFUSION', label: 'Confusing', icon: HelpCircle, description: t('betaFeedback.somethingWasHardToUnderstand') },
    { value: 'PRAISE', label: 'Something Great', icon: Heart, description: t('betaFeedback.somethingYouReallyLiked') },
    { value: 'OTHER', label: 'Other', icon: MessageSquare, description: t('betaFeedback.anythingElseOnYourMind') },
  ], [t])
  const [type, setType] = useState('')
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const token = localStorage.getItem('access_token')
      const res = await fetch(`${API_BASE}/beta-feedback/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          type,
          subject,
          description,
          page_url: document.referrer || window.location.href,
          browser_info: navigator.userAgent.slice(0, 300),
          ...(!token && email ? { email } : {}),
        }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.detail || 'Failed to submit feedback')
      }

      setSubmitted(true)
    } catch (err: any) {
      setError(err.message || "We couldn't submit your feedback just yet. Please try again in a moment.")
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <StandardPageLayout title="Thank You!" subtitle={t('betaFeedback.yourFeedbackHelpsUsBuild')} icon={CheckCircle}>
        <div className="max-w-lg mx-auto text-center py-12">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
          </div>
          <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream mb-3">Feedback received!</h2>
          <p className="text-brand-dark/70 dark:text-brand-cream/70 mb-6">
            We read every piece of feedback. If you included your email, we may follow up with questions.
          </p>
          <button
            onClick={() => { setSubmitted(false); setType(''); setSubject(''); setDescription(''); }}
            className="px-6 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 transition-colors"
          >
            Submit Another
          </button>
        </div>
      </StandardPageLayout>
    )
  }

  return (
    <StandardPageLayout title="Beta Feedback" subtitle={t('betaFeedback.helpUsShapeTheLibrary')} icon={MessageSquare}>
      <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-8 py-4">
        {/* Type Selection */}
        <fieldset>
          <legend className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-3">{t('betaFeedback.whatKindOfFeedback')}</legend>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {FEEDBACK_TYPES.map((ft) => {
              const Icon = ft.icon
              const selected = type === ft.value
              return (
                <button
                  key={ft.value}
                  type="button"
                  onClick={() => setType(ft.value)}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all text-center ${
                    selected
                      ? 'border-brand-accent bg-brand-accent/5 dark:bg-brand-accent/10'
                      : 'border-brand-border dark:border-earth-700 hover:border-brand-accent/50'
                  }`}
                >
                  <Icon className={`w-6 h-6 ${selected ? 'text-brand-accent' : 'text-brand-dark/50 dark:text-brand-cream/50'}`} />
                  <span className={`text-sm font-medium ${selected ? 'text-brand-accent' : 'text-brand-dark dark:text-brand-cream'}`}>
                    {ft.label}
                  </span>
                  <span className="text-xs text-brand-dark/50 dark:text-brand-cream/50">{ft.description}</span>
                </button>
              )
            })}
          </div>
        </fieldset>

        {/* Subject */}
        <div>
          <label htmlFor="subject" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
            Subject <span className="text-red-500">*</span>
          </label>
          <input
            id="subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Brief summary..."
            maxLength={200}
            required
            className="w-full px-4 py-3 border-2 border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-brand-dark text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
          />
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
            Details <span className="text-red-500">*</span>
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={type === 'BUG' ? 'What happened? What did you expect to happen? Steps to reproduce...' : 'Tell us more...'}
            rows={5}
            required
            minLength={10}
            className="w-full px-4 py-3 border-2 border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-brand-dark text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent resize-y"
          />
        </div>

        {/* Email (shown only if not logged in) */}
        {!localStorage.getItem('access_token') && (
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Email (optional, for follow-up)
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="w-full px-4 py-3 border-2 border-brand-border dark:border-earth-700 rounded-lg bg-white dark:bg-brand-dark text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
            />
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300 text-sm">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={!type || !subject || !description || submitting}
          className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        >
          <Send className="w-4 h-4" />
          {submitting ? 'Submitting...' : 'Send Feedback'}
        </button>
      </form>
    </StandardPageLayout>
  )
}