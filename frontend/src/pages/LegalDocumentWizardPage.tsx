import { useState, useEffect } from 'react'
import { useMutation } from '@tanstack/react-query'
import {
  Scale,
  ChevronRight,
  ChevronLeft,
  Loader2,
  CheckCircle,
  FileText,
  BookOpen,
  HelpCircle,
  RotateCcw,
  Download,
  Phone,
  AlertCircle,
  Users,
  ArrowRight,
} from 'lucide-react'
import {
  startFormFinderWizard,
  submitWizardAnswer,
  completeWizard,
  requestWizardHelp,
  type FormFinderWizardResponse,
  type FormFinderResultsResponse,
  type FormFinderQuestion,
  type LegalForm,
  type LegalGuideSummary,
  type LegalFormPacketSummary,
} from '@/api/legal-api'
import toast from 'react-hot-toast'
import { useTranslation } from '@/i18n'

type WizardStatus = 'idle' | 'loading' | 'active' | 'complete' | 'referred' | 'error'

interface WizardState {
  sessionToken: string | null
  currentStep: string | null
  status: string
  nextQuestion: FormFinderQuestion | null
  progressPercentage: number
  answers: Record<string, string | string[]>
}

function ProgressBar({ percentage }: { percentage: number }) {
  const { t } = useTranslation()
  return (
    <div className="w-full bg-brand-border dark:bg-earth-700 rounded-full h-2">
      <div
        className="bg-brand-accent h-2 rounded-full transition-all duration-500"
        style={{ width: `${Math.max(5, percentage)}%` }}
      />
    </div>
  )
}

function QuestionCard({
  question,
  currentAnswer,
  onAnswer,
  submitting,
}: {
  question: FormFinderQuestion
  currentAnswer?: string | string[]
  onAnswer: (answer: string | string[]) => void
  submitting: boolean
}) {
  const [localAnswer, setLocalAnswer] = useState<string | string[]>(currentAnswer ?? '')

  useEffect(() => {
    setLocalAnswer(currentAnswer ?? '')
  }, [question.slug, currentAnswer])

  const handleSubmit = () => {
    if (!localAnswer || (Array.isArray(localAnswer) && localAnswer.length === 0)) return
    onAnswer(localAnswer)
  }

  const canSubmit = Array.isArray(localAnswer)
    ? localAnswer.length > 0
    : localAnswer.trim().length > 0

  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
      <div className="mb-6">
        <p className="text-lg font-medium text-brand-dark dark:text-earth-50 leading-relaxed">
          {question.question_text}
        </p>
        {question.help_text && (
          <div className="flex items-start gap-2 mt-3 p-3 bg-earth-50 dark:bg-earth-800/20 rounded-lg">
            <HelpCircle className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" />
            <p className="text-sm text-earth-800 dark:text-brand-accent-light/80">{question.help_text}</p>
          </div>
        )}
      </div>

      {/* Question type: multiple choice / select */}
      {(question.question_type === 'select' || question.question_type === 'radio') && question.options.length > 0 && (
        <div className="space-y-2">
          {(question.options as Array<{ value: string; label: string; description?: string }>).map(option => (
            <button
              key={option.value}
              onClick={() => setLocalAnswer(option.value)}
              className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-all ${
                localAnswer === option.value
                  ? 'border-brand-accent bg-brand-accent/5 dark:bg-brand-accent/10'
                  : 'border-brand-border dark:border-earth-700 hover:border-brand-accent/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 ${
                  localAnswer === option.value
                    ? 'border-brand-accent bg-brand-accent'
                    : 'border-brand-border dark:border-earth-500'
                }`}>
                  {localAnswer === option.value && (
                    <div className="w-full h-full rounded-full bg-white dark:bg-earth-800 scale-50 block" />
                  )}
                </div>
                <div>
                  <p className="font-medium text-brand-dark dark:text-earth-50">{option.label}</p>
                  {option.description && (
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-0.5">{option.description}</p>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Question type: checkbox (multi-select) */}
      {question.question_type === 'checkbox' && question.options.length > 0 && (
        <div className="space-y-2">
          {(question.options as Array<{ value: string; label: string; description?: string }>).map(option => {
            const selected = Array.isArray(localAnswer) ? localAnswer.includes(option.value) : false
            return (
              <button
                key={option.value}
                onClick={() => {
                  const current = Array.isArray(localAnswer) ? localAnswer : []
                  if (selected) {
                    setLocalAnswer(current.filter(v => v !== option.value))
                  } else {
                    setLocalAnswer([...current, option.value])
                  }
                }}
                className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-all ${
                  selected
                    ? 'border-brand-accent bg-brand-accent/5 dark:bg-brand-accent/10'
                    : 'border-brand-border dark:border-earth-700 hover:border-brand-accent/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded border-2 flex-shrink-0 flex items-center justify-center ${
                    selected ? 'border-brand-accent bg-brand-accent' : 'border-brand-border dark:border-earth-500'
                  }`}>
                    {selected && <CheckCircle className="w-3 h-3 text-white" />}
                  </div>
                  <p className="font-medium text-brand-dark dark:text-earth-50">{option.label}</p>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {/* Question type: text input */}
      {(question.question_type === 'text' || question.question_type === 'textarea') && (
        <textarea
          value={Array.isArray(localAnswer) ? localAnswer.join(', ') : localAnswer}
          onChange={e => setLocalAnswer(e.target.value)}
          placeholder={t('legalDocumentWizard.typeYourAnswerHere')}
          rows={question.question_type === 'textarea' ? 4 : 2}
          className="w-full px-4 py-3 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50 resize-none focus:ring-2 focus:ring-brand-accent focus:border-transparent"
        />
      )}

      {/* Submit button */}
      <div className="mt-6">
        <button
          onClick={handleSubmit}
          disabled={!canSubmit || submitting}
          className="flex items-center gap-2 px-6 py-3 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 font-medium disabled:opacity-50 transition-colors"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
          ) : (
            <ChevronRight className="w-4 h-4" />
          )}
          {submitting ? 'Processing...' : 'Continue'}
        </button>
      </div>
    </div>
  )
}

function WizardResults({ results }: { results: FormFinderResultsResponse }) {
  const hasForms = results.recommended_forms.length > 0
  const hasPackets = results.recommended_packets.length > 0
  const hasGuides = results.recommended_guides.length > 0

  if (!hasForms && !hasPackets && !hasGuides) {
    return (
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-8 border border-brand-border dark:border-earth-700 text-center">
        <AlertCircle className="w-12 h-12 mx-auto text-amber-500 mb-4" />
        <h3 className="text-lg font-semibold text-brand-dark dark:text-earth-50 mb-2">
          Your situation may be complex
        </h3>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6">
          We couldn't find specific forms for your situation. This may mean you need personalized legal help.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <a
            href="/legal"
            className="flex items-center gap-2 px-5 py-2.5 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 font-medium text-sm"
          >
            <Users className="w-4 h-4" />
            Find Legal Aid
          </a>
          <a
            href="tel:18005555555"
            className="flex items-center gap-2 px-5 py-2.5 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-earth-50 rounded-xl hover:bg-brand-cream dark:hover:bg-earth-700 font-medium text-sm"
          >
            <Phone className="w-4 h-4" />
            Call Legal Aid Hotline
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-5">
        <div className="flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-green-800 dark:text-green-200 mb-1">
              We found resources for your situation
            </h3>
            <p className="text-sm text-green-700 dark:text-green-300">
              Based on your answers, here are the forms, packets, and guides most relevant to your legal situation.
              {results.jurisdiction_state && ` Showing resources for ${results.jurisdiction_state}${results.jurisdiction_county ? `, ${results.jurisdiction_county}` : ''}.`}
            </p>
          </div>
        </div>
      </div>

      {/* Recommended Forms */}
      {hasForms && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <FileText className="w-5 h-5 text-brand-accent" />
            <h2 className="text-base font-semibold text-brand-dark dark:text-earth-50">
              Recommended Forms ({results.recommended_forms.length})
            </h2>
          </div>
          <div className="space-y-3">
            {results.recommended_forms.map(form => (
              <div key={form.id} className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <p className="font-medium text-brand-dark dark:text-earth-50">
                      {form.plain_language_title || form.title}
                    </p>
                    {form.plain_language_title && form.plain_language_title !== form.title && (
                      <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">{form.title}</p>
                    )}
                    <div className="flex items-center gap-3 mt-1 text-xs text-brand-dark/70 dark:text-brand-cream/80">
                      {form.form_number && <span className="font-mono">{form.form_number}</span>}
                      {form.jurisdiction && <span>{form.jurisdiction}</span>}
                      <span className={`px-1.5 py-0.5 rounded ${form.difficulty_level === 'simple' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' : form.difficulty_level === 'moderate' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'}`}>
                        {form.difficulty_level}
                      </span>
                      {form.filing_fee !== null && form.filing_fee !== undefined && (
                        <span>Filing fee: ${form.filing_fee}</span>
                      )}
                    </div>
                    {form.when_to_use && (
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-2">{form.when_to_use}</p>
                    )}
                  </div>
                  {form.form_url && (
                    <a
                      href={form.form_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 text-sm font-medium flex-shrink-0"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommended Packets */}
      {hasPackets && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <FileText className="w-5 h-5 text-purple-600" />
            <h2 className="text-base font-semibold text-brand-dark dark:text-earth-50">
              Form Packets ({results.recommended_packets.length})
            </h2>
          </div>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">
            Form packets bundle all the forms you need for a specific legal process.
          </p>
          <div className="space-y-3">
            {results.recommended_packets.map(packet => (
              <div key={packet.id} className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium text-brand-dark dark:text-earth-50">{packet.name}</p>
                    {packet.description && (
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">{packet.description}</p>
                    )}
                    <div className="flex items-center gap-3 mt-1 text-xs text-brand-dark/70 dark:text-brand-cream/80">
                      <span>{packet.form_count} forms</span>
                      {packet.jurisdiction && <span>{packet.jurisdiction}</span>}
                      {packet.total_filing_fee !== null && packet.total_filing_fee !== undefined && (
                        <span>Total fees: ${packet.total_filing_fee}</span>
                      )}
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-xs ${packet.is_active ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' : 'bg-earth-100 dark:bg-earth-900/30 text-earth-700 dark:text-earth-300'}`}>
                    {packet.is_active ? 'Available' : 'Unavailable'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommended Guides */}
      {hasGuides && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <BookOpen className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
            <h2 className="text-base font-semibold text-brand-dark dark:text-earth-50">
              Recommended Guides ({results.recommended_guides.length})
            </h2>
          </div>
          <div className="space-y-3">
            {results.recommended_guides.map(guide => (
              <div key={guide.id} className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium text-brand-dark dark:text-earth-50">{guide.title}</p>
                    {guide.summary && (
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">{guide.summary}</p>
                    )}
                    <div className="flex items-center gap-3 mt-1 text-xs text-brand-dark/70 dark:text-brand-cream/80">
                      {guide.topic_name && <span>{guide.topic_name}</span>}
                      <span>Level: {guide.reading_level}</span>
                    </div>
                  </div>
                  <a
                    href={`/legal?guide=${guide.id}`}
                    className="flex items-center gap-1.5 px-3 py-2 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-earth-50 rounded-lg hover:bg-brand-cream dark:hover:bg-earth-700 text-sm font-medium flex-shrink-0"
                  >
                    Read <ArrowRight className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Printable Checklist */}
      {results.printable_checklist && results.printable_checklist.length > 0 && (
        <div className="bg-brand-cream dark:bg-earth-900/50 rounded-xl p-5 border border-brand-border dark:border-earth-700">
          <h3 className="font-semibold text-brand-dark dark:text-earth-50 mb-3">Your Checklist</h3>
          <div className="space-y-2">
            {(results.printable_checklist as Array<{ item: string; form_number?: string; completed: boolean }>).map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 text-sm text-brand-dark dark:text-earth-50">
                <div className="w-4 h-4 border-2 border-brand-border dark:border-earth-500 rounded flex-shrink-0" />
                <span>{item.item}</span>
                {item.form_number && <span className="font-mono text-xs text-brand-dark/60 dark:text-brand-cream/70">({item.form_number})</span>}
              </div>
            ))}
          </div>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 mt-4 px-4 py-2 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-earth-50 rounded-lg hover:bg-brand-white dark:hover:bg-earth-800 text-sm font-medium"
          >
            <Download className="w-4 h-4" />
            Print Checklist
          </button>
        </div>
      )}

      {/* Next Steps */}
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-brand-border dark:border-earth-700">
        <h3 className="font-semibold text-brand-dark dark:text-earth-50 mb-3">Need More Help?</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          <a
            href="/legal"
            className="flex items-center gap-2 px-4 py-2.5 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 text-sm font-medium"
          >
            <Users className="w-4 h-4" />
            Find Legal Aid Provider
          </a>
          <a
            href="/legal?tab=clinics"
            className="flex items-center gap-2 px-4 py-2.5 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-earth-50 rounded-xl hover:bg-brand-cream dark:hover:bg-earth-700 text-sm font-medium"
          >
            <Scale className="w-4 h-4" />
            Attend a Legal Clinic
          </a>
        </div>
      </div>
    </div>
  )
}

export default function LegalDocumentWizardPage(): React.ReactElement {
  const { t } = useTranslation()
  const [wizardStatus, setWizardStatus] = useState<WizardStatus>('idle')
  const [wizardState, setWizardState] = useState<WizardState>({
    sessionToken: null,
    currentStep: null,
    status: 'idle',
    nextQuestion: null,
    progressPercentage: 0,
    answers: {},
  })
  const [results, setResults] = useState<FormFinderResultsResponse | null>(null)
  const [helpReason, setHelpReason] = useState('')
  const [showHelpDialog, setShowHelpDialog] = useState(false)

  const startMutation = useMutation({
    mutationFn: () => startFormFinderWizard(),
    onSuccess: (data) => {
      setWizardState({
        sessionToken: data.session_token,
        currentStep: data.current_step,
        status: data.status,
        nextQuestion: data.next_question,
        progressPercentage: data.progress_percentage,
        answers: {},
      })
      setWizardStatus('active')
    },
    onError: () => {
      setWizardStatus('error')
      toast.error(t('legalDocumentWizard.failedToStartWizardPlease'))
    },
  })

  const answerMutation = useMutation({
    mutationFn: (data: { questionSlug: string; answer: string | string[] }) =>
      submitWizardAnswer(wizardState.sessionToken!, {
        question_slug: data.questionSlug,
        answer: data.answer as string,
      }),
    onSuccess: (data) => {
      setWizardState(prev => ({
        ...prev,
        currentStep: data.current_step,
        status: data.status,
        nextQuestion: data.next_question,
        progressPercentage: data.progress_percentage,
      }))

      // If wizard is complete, get results
      if (data.status === 'complete' || !data.next_question) {
        completeMutation.mutate()
      }
    },
    onError: () => toast.error(t('legalDocumentWizard.failedToSubmitAnswerPlease')),
  })

  const completeMutation = useMutation({
    mutationFn: () => completeWizard(wizardState.sessionToken!),
    onSuccess: (data) => {
      setResults(data)
      setWizardStatus('complete')
    },
    onError: () => toast.error(t('legalDocumentWizard.failedToCompleteWizardPlease')),
  })

  const helpMutation = useMutation({
    mutationFn: (reason: string) => requestWizardHelp(wizardState.sessionToken!, reason),
    onSuccess: () => {
      setWizardStatus('referred')
      setShowHelpDialog(false)
    },
    onError: () => toast.error(t('legalDocumentWizard.failedToSubmitHelpRequest')),
  })

  const handleStart = () => {
    setWizardStatus('loading')
    startMutation.mutate()
  }

  const handleAnswer = (answer: string | string[]) => {
    if (!wizardState.sessionToken || !wizardState.nextQuestion) return
    setWizardState(prev => ({
      ...prev,
      answers: { ...prev.answers, [wizardState.nextQuestion!.slug]: answer },
    }))
    answerMutation.mutate({ questionSlug: wizardState.nextQuestion.slug, answer })
  }

  const handleReset = () => {
    setWizardStatus('idle')
    setWizardState({
      sessionToken: null,
      currentStep: null,
      status: 'idle',
      nextQuestion: null,
      progressPercentage: 0,
      answers: {},
    })
    setResults(null)
    setShowHelpDialog(false)
  }

  const isSubmitting = answerMutation.isPending || completeMutation.isPending

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-brand-dark">
      {/* Header */}
      <div className="bg-brand-white dark:bg-earth-800 border-b border-brand-border dark:border-earth-700">
        <div className="max-w-3xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-brand-cream dark:bg-earth-800/30 rounded-xl">
              <Scale className="w-7 h-7 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <div>
              <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-earth-50">
                Legal Document Finder
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/80 text-sm mt-1">
                Answer a few plain-language questions to find the right forms and guides for your situation.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="max-w-3xl mx-auto px-4 pt-4">
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl p-3">
          <p className="text-xs text-amber-800 dark:text-amber-200">
            <strong>Note:</strong> This tool provides general information and helps you find legal forms. It does not provide legal advice.
            For your specific situation, please consult a qualified attorney or legal aid organization.
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Emergency Legal Help - Always Visible */}
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 mb-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-red-800 dark:text-red-200 text-sm">Emergency Legal Help</p>
              <p className="text-xs text-red-700 dark:text-red-300 mt-0.5">
                If you're in immediate danger or facing a legal emergency, call the Legal Aid Hotline:
              </p>
              <a
                href="tel:18005555555"
                className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-medium"
              >
                <Phone className="w-3 h-3" />
                1-800-555-5555 (24/7)
              </a>
            </div>
          </div>
        </div>

        {/* Idle State */}
        {wizardStatus === 'idle' && (
          <div className="space-y-6">
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-8 border border-brand-border dark:border-earth-700 text-center">
              <Scale className="w-16 h-16 mx-auto text-brand-accent mb-4" />
              <h2 className="text-xl font-semibold text-brand-dark dark:text-earth-50 mb-3">
                Find the Right Legal Forms
              </h2>
              <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6 max-w-lg mx-auto">
                This wizard will ask you a series of plain-language questions about your legal situation and
                recommend the forms, packets, and guides that match your needs.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  onClick={handleStart}
                  className="flex items-center gap-2 px-6 py-3 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 font-medium"
                >
                  Start the Wizard
                  <ChevronRight className="w-5 h-5" />
                </button>
                <a
                  href="/legal"
                  className="flex items-center gap-2 px-6 py-3 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-earth-50 rounded-xl hover:bg-brand-cream dark:hover:bg-earth-700 font-medium"
                >
                  Browse All Resources
                </a>
              </div>
            </div>

            {/* How It Works */}
            <div>
              <h3 className="text-sm font-semibold text-brand-dark/70 dark:text-brand-cream/80 mb-3 uppercase tracking-wide">How it works</h3>
              <div className="grid sm:grid-cols-3 gap-4">
                {[
                  { step: '1', title: 'Answer questions', desc: 'We ask plain-language questions about your situation.' },
                  { step: '2', title: 'Get matched', desc: 'Our system finds the forms and guides that fit your needs.' },
                  { step: '3', title: 'Download & proceed', desc: 'Access your forms, instructions, and get connected to legal aid.' },
                ].map(item => (
                  <div key={item.step} className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
                    <div className="w-7 h-7 bg-brand-accent text-white rounded-full flex items-center justify-center text-sm font-bold mb-3">
                      {item.step}
                    </div>
                    <p className="font-medium text-brand-dark dark:text-earth-50 text-sm mb-1">{item.title}</p>
                    <p className="text-xs text-brand-dark/70 dark:text-brand-cream/80">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {wizardStatus === 'loading' && (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <Loader2 className="w-10 h-10 motion-safe:animate-spin text-brand-accent mx-auto mb-4" />
              <p className="text-brand-dark/70 dark:text-brand-cream/80">{t('legalDocumentWizard.startingYourWizardSession')}</p>
            </div>
          </div>
        )}

        {/* Active Wizard */}
        {wizardStatus === 'active' && wizardState.nextQuestion && (
          <div className="space-y-6">
            {/* Progress */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  {wizardState.progressPercentage > 0 ? `${wizardState.progressPercentage}% complete` : 'Getting started...'}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowHelpDialog(true)}
                    className="flex items-center gap-1.5 text-xs text-brand-dark/70 dark:text-brand-cream/80 hover:text-brand-dark dark:hover:text-earth-50"
                  >
                    <HelpCircle className="w-4 h-4" />
                    Need help?
                  </button>
                  <button
                    onClick={handleReset}
                    className="flex items-center gap-1.5 text-xs text-brand-dark/70 dark:text-brand-cream/80 hover:text-brand-dark dark:hover:text-earth-50"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Start over
                  </button>
                </div>
              </div>
              <ProgressBar percentage={wizardState.progressPercentage} />
            </div>

            {/* Question */}
            <QuestionCard
              question={wizardState.nextQuestion}
              currentAnswer={wizardState.answers[wizardState.nextQuestion.slug]}
              onAnswer={handleAnswer}
              submitting={isSubmitting}
            />
          </div>
        )}

        {/* Processing Results */}
        {(wizardStatus === 'active' && !wizardState.nextQuestion && isSubmitting) && (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <Loader2 className="w-10 h-10 motion-safe:animate-spin text-brand-accent mx-auto mb-4" />
              <p className="text-brand-dark/70 dark:text-brand-cream/80">{t('legalDocumentWizard.findingTheBestResourcesFor')}</p>
            </div>
          </div>
        )}

        {/* Results */}
        {wizardStatus === 'complete' && results && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-brand-dark dark:text-earth-50">Your Recommended Resources</h2>
              <button
                onClick={handleReset}
                className="flex items-center gap-1.5 text-sm text-brand-dark/70 dark:text-brand-cream/80 hover:text-brand-dark dark:hover:text-earth-50"
              >
                <RotateCcw className="w-4 h-4" />
                Start Over
              </button>
            </div>
            <WizardResults results={results} />
          </div>
        )}

        {/* Referred State */}
        {wizardStatus === 'referred' && (
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-8 border border-brand-border dark:border-earth-700 text-center">
            <CheckCircle className="w-12 h-12 mx-auto text-green-600 mb-4" />
            <h2 className="text-xl font-semibold text-brand-dark dark:text-earth-50 mb-3">Help Request Submitted</h2>
            <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6 max-w-md mx-auto">
              A staff member will follow up to assist you with your legal question. In the meantime, you can also:
            </p>
            <div className="space-y-3 text-left max-w-md mx-auto">
              {[
                'Visit the library\'s legal resource desk',
                'Call the legal help line: 1-800-555-5555',
                'Schedule an appointment with the self-help center',
                'Browse available legal aid providers',
              ].map((step, idx) => (
                <div key={idx} className="flex items-start gap-2 text-sm text-brand-dark dark:text-earth-50">
                  <ChevronRight className="w-4 h-4 text-brand-accent flex-shrink-0 mt-0.5" />
                  {step}
                </div>
              ))}
            </div>
            <div className="flex gap-3 justify-center mt-6">
              <a href="/legal" className="px-5 py-2.5 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 font-medium text-sm">
                Browse Legal Resources
              </a>
              <button onClick={handleReset} className="px-5 py-2.5 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-earth-50 rounded-xl hover:bg-brand-cream dark:hover:bg-earth-700 font-medium text-sm">
                Start New Search
              </button>
            </div>
          </div>
        )}

        {/* Error State */}
        {wizardStatus === 'error' && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-8 text-center">
            <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
            <h2 className="text-xl font-semibold text-brand-dark dark:text-earth-50 mb-2">We hit a snag</h2>
            <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6">{t('legalDocumentWizard.weWereUnableToStart')}</p>
            <div className="flex gap-3 justify-center">
              <button onClick={handleReset} className="px-5 py-2.5 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 font-medium text-sm">
                Try Again
              </button>
              <a href="/legal" className="px-5 py-2.5 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-earth-50 rounded-xl hover:bg-brand-cream dark:hover:bg-earth-700 font-medium text-sm">
                Browse Resources
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Help Dialog */}
      {showHelpDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl w-full max-w-md">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-brand-dark dark:text-earth-50 mb-2">Request Human Help</h2>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-4">
                Tell us what you need help with and a staff member will follow up with you.
              </p>
              <textarea
                value={helpReason}
                onChange={e => setHelpReason(e.target.value)}
                rows={4}
                placeholder={t('legalDocumentWizard.describeWhatYouNeedHelp')}
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-earth-50 resize-none"
              />
            </div>
            <div className="flex justify-end gap-3 px-6 pb-6">
              <button
                onClick={() => setShowHelpDialog(false)}
                className="px-4 py-2 border border-brand-border dark:border-earth-700 rounded-lg text-brand-dark dark:text-earth-50 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={() => helpMutation.mutate(helpReason)}
                disabled={!helpReason.trim() || helpMutation.isPending}
                className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 text-sm font-medium disabled:opacity-50"
              >
                {helpMutation.isPending && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                Request Help
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
