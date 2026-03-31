import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Shield, AlertTriangle, CheckCircle, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useTranslation } from '@/i18n'
import { submitDmcaNotice, type DmcaNoticeResponse } from '@/api/dmca-api'
import { StaffLayout } from '../components/staff/StaffLayout'

interface FormData {
  complainant_name: string
  complainant_email: string
  ebook_id: string
  original_work_title: string
  original_work_url: string
  description_of_infringement: string
  sworn_statement: boolean
}

const initialForm: FormData = {
  complainant_name: '',
  complainant_email: '',
  ebook_id: '',
  original_work_title: '',
  original_work_url: '',
  description_of_infringement: '',
  sworn_statement: false,
}

export default function DmcaNoticePage() {
  const { t } = useTranslation()
  const [form, setForm] = useState<FormData>(initialForm)
  const [submitted, setSubmitted] = useState<DmcaNoticeResponse | null>(null)

  const mutation = useMutation({
    mutationFn: () =>
      submitDmcaNotice({
        ...form,
        ebook_id: Number(form.ebook_id),
        sworn_statement: true,
      }),
    onSuccess: (data) => {
      setSubmitted(data)
      toast.success(t('dmca.submitSuccess', 'DMCA notice submitted successfully'))
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : t('dmca.submitError', 'Failed to submit notice'))
    },
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.sworn_statement) {
      toast.error(t('dmca.swornRequired', 'Please agree to the sworn statement to continue'))
      return
    }
    if (!form.ebook_id || isNaN(Number(form.ebook_id))) {
      toast.error(t('dmca.ebookIdRequired', 'Please provide a valid ebook ID'))
      return
    }
    mutation.mutate()
  }

  const inputClass =
    'w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-earth-900 dark:text-earth-100 focus:outline-none focus:ring-2 focus:ring-lsc-orange'

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4">
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-8 text-center">
          <CheckCircle className="w-16 h-16 text-sage-600 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-earth-900 dark:text-earth-100 mb-2">
            {t('dmca.submitted', 'Notice Submitted')}
          </h1>
          <p className="text-earth-600 dark:text-earth-400 mb-4">
            {t('dmca.submittedDesc', 'Your DMCA takedown notice has been received and will be reviewed by our staff.')}
          </p>
          <p className="text-sm text-earth-500 dark:text-earth-500">
            {t('dmca.referenceId', 'Reference ID')}: <span className="font-mono font-bold">{submitted.id}</span>
          </p>
          <button
            onClick={() => {
              setSubmitted(null)
              setForm(initialForm)
            }}
            className="mt-6 px-4 py-2 rounded-lg bg-lsc-orange text-white hover:bg-lsc-orange/90 transition-colors"
          >
            {t('dmca.submitAnother', 'Submit Another Notice')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <StaffLayout title="DMCA Notice">
    <div className="max-w-2xl mx-auto py-12 px-4">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-8">
        <div className="flex items-center gap-3 mb-6">
          <Shield className="w-8 h-8 text-lsc-orange" />
          <div>
            <h1 className="text-2xl font-bold text-earth-900 dark:text-earth-100">
              {t('dmca.title', 'DMCA Takedown Notice')}
            </h1>
            <p className="text-sm text-earth-600 dark:text-earth-400">
              {t('dmca.subtitle', 'Report copyright infringement under the Digital Millennium Copyright Act')}
            </p>
          </div>
        </div>

        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4 mb-6">
          <div className="flex gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-sm text-amber-800 dark:text-amber-300">
              {t(
                'dmca.perjuryWarning',
                'Under 17 U.S.C. \u00a7 512(f), any person who knowingly materially misrepresents that material or activity is infringing may be subject to liability for damages, including costs and attorneys\u2019 fees.'
              )}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              {t('dmca.complainantName', 'Your Full Legal Name')} *
            </label>
            <input
              type="text"
              name="complainant_name"
              required
              value={form.complainant_name}
              onChange={handleChange}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              {t('dmca.complainantEmail', 'Email Address')} *
            </label>
            <input
              type="email"
              name="complainant_email"
              required
              value={form.complainant_email}
              onChange={handleChange}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              {t('dmca.ebookId', 'Ebook ID')} *
            </label>
            <input
              type="number"
              name="ebook_id"
              required
              value={form.ebook_id}
              onChange={handleChange}
              placeholder={t('dmca.ebookIdPlaceholder', 'e.g., 1234')}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              {t('dmca.originalWorkTitle', 'Original Work Title')} *
            </label>
            <input
              type="text"
              name="original_work_title"
              required
              value={form.original_work_title}
              onChange={handleChange}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              {t('dmca.originalWorkUrl', 'Original Work URL')}
            </label>
            <input
              type="url"
              name="original_work_url"
              value={form.original_work_url}
              onChange={handleChange}
              placeholder="https://"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              {t('dmca.description', 'Description of Infringement')} *
            </label>
            <textarea
              name="description_of_infringement"
              required
              rows={4}
              value={form.description_of_infringement}
              onChange={handleChange}
              placeholder={t(
                'dmca.descriptionPlaceholder',
                'Describe the copyrighted work and how it has been infringed...'
              )}
              className={inputClass}
            />
          </div>

          <div className="flex items-start gap-3 p-4 bg-earth-50 dark:bg-earth-900 rounded-lg border border-lsc-border dark:border-earth-700">
            <input
              type="checkbox"
              id="sworn_statement"
              checked={form.sworn_statement}
              onChange={(e) => setForm((prev) => ({ ...prev, sworn_statement: e.target.checked }))}
              className="mt-1 rounded border-earth-300 text-lsc-orange focus:ring-lsc-orange"
            />
            <label htmlFor="sworn_statement" className="text-sm text-earth-700 dark:text-earth-300">
              {t(
                'dmca.swornStatement',
                'I swear, under penalty of perjury, that the information in this notification is accurate and that I am the copyright owner, or am authorized to act on behalf of the owner, of an exclusive right that is allegedly infringed.'
              )}{' '}
              *
            </label>
          </div>

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {mutation.isPending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Shield className="w-5 h-5" />
            )}
            {t('dmca.submitNotice', 'Submit DMCA Notice')}
          </button>
        </form>
      </div>
    </div>
  </StaffLayout>
  )
}
